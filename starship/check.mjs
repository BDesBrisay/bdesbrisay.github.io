// Run from any directory with Node. The hosted campaign reads the source files directly.
import {readFile, writeFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';

const root=new URL('../',import.meta.url);
const read=path=>readFile(new URL(path,root),'utf8');
const projects=runInNewContext((await read('PROJECTS.js'))+'\nPROJECTS');
const catalog=JSON.parse(await read('starship/missions.json'));
const biomes=new Set(['caldera','harbor','alpine','metro']);
const rigs=new Set(['scanner','array','mill','vault','beacon','drone']);
const ids=new Set(),errors=[];
let variations=0;

function checkRecord(spec,where){
  if(!spec||typeof spec!=='object'||Array.isArray(spec)){errors.push(where+' must be an object');return;}
  if(spec.biome!==undefined&&!biomes.has(spec.biome))errors.push(where+' has an unknown biome');
  if(spec.rig!==undefined&&!rigs.has(spec.rig))errors.push(where+' has an unknown rig');
  if(spec.activity!==undefined){
    const choices={wash:['clean','partial'],claim:['win','partial'],dip:['win','fair','high','partial'],camera:['win','partial'],tower:['win','partial'],call:['win','partial'],tasks:['win','partial'],flyer:['win','partial'],crow:['win','partial'],vote:['win','no'],door:['win','wrong','miss'],library:['win']};
    if(!Object.hasOwn(choices,spec.activity)){errors.push(where+' has an unknown activity');return;}
    if(spec.activity!=='wash')for(const field of ['action','hint'])if(!spec[field]?.trim())errors.push(where+' needs '+field);
    for(const field of ['brief','customer'])if(typeof spec[field]!=='string'||!spec[field].trim())errors.push(where+' needs '+field);
    for(const key of ['left',...choices[spec.activity]]){
      const end=spec.endings?.[key];
      if(![end?.line,end?.receipt].every(t=>typeof t==='string'&&t.trim()))errors.push(where+' needs a line and receipt for '+key);
    }
  }
  if(spec.seed!==undefined&&!Number.isFinite(spec.seed))errors.push(where+' needs a numeric seed');
  if(spec.steps!==undefined){
    if(!Array.isArray(spec.steps)||spec.steps.length!==2)errors.push(where+' needs two steps');
    else for(const [i,step] of spec.steps.entries()){
      for(const field of ['label','action','result'])if(typeof step?.[field]!=='string'||!step[field].trim())errors.push(where+' step '+(i+1)+' needs '+field);
    }
  }
  if(spec.reading!==undefined && typeof spec.reading!=='string')errors.push(where+' needs a text reading');
  if(spec.record!==undefined){
    const record=spec.record;
    if(typeof record?.lead!=='string'||!record.lead.trim())errors.push(where+' needs a résumé lead');
    if(!Array.isArray(record?.notes)||record.notes.length!==2||
      !record.notes.every(note=>[note?.title,note?.text].every(v=>typeof v==='string'&&v.trim()))){
      errors.push(where+' needs two field notes, each with a title and text');
    }
  }
  const check=spec.check;
  if(check!=null && (typeof check.prompt!=='string'||typeof check.reading!=='string'||!Array.isArray(check.options)||
    check.options.length!==2||!check.options.every(o=>typeof o==='string'&&o.trim())||![0,1].includes(check.answer))){
    errors.push(where+' needs a reading, prompt, two options, and an answer index of 0 or 1');
  }
}
for(const project of projects){
  if(typeof project.id!=='string'||!project.id.trim()||ids.has(project.id))errors.push('Missing or duplicate project ID '+project.id);
  ids.add(project.id);
}
for(const [id,mission] of Object.entries(catalog)){
  checkRecord(mission,id);
  const variants=mission?.variants??[];
  if(!Array.isArray(variants)){errors.push(id+' variants must be an array');continue;}
  const names=new Set(['main']);
  for(const variant of variants){
    const key=variant?.id;
    if(typeof key!=='string'||!key.trim()||names.has(key))errors.push(id+' has a missing, reserved, or duplicate variation ID');
    names.add(key);checkRecord(variant,id+'/'+key);variations++;
  }
}
if(errors.length){console.error(errors.join('\n'));process.exitCode=1;}
else{
  if(process.argv.includes('--sync-offline')){
    const html=new URL('starship.html',root);
    let source=await readFile(html,'utf8');
    for(const [id,value] of [['resume-data',projects],['mission-data',catalog]]){
      const block=new RegExp('(<script id="'+id+'" type="application/json">)[\\s\\S]*?(</script>)');
      if(!block.test(source))throw new Error('Missing offline snapshot '+id);
      const json=JSON.stringify(value).replaceAll('<','\\u003c');
      source=source.replace(block,(_,open,close)=>open+json+close);
    }
    await writeFile(html,source);console.log('Updated offline project and mission snapshots.');
  }
  const authored=projects.filter(p=>Object.hasOwn(catalog,p.id)).length;
  console.log(projects.length+' projects, '+authored+' authored missions, '+(projects.length-authored)+' automatic missions, '+variations+' alternate assignments.');
}
