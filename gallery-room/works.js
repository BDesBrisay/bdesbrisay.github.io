// Five or more artworks for every project. The first of each list is described in exhibits.js.
// PICKS says which one visitors see: 0 is the first. gallery.html?choose flips through all of them.
import { EXHIBITS } from './exhibits.js';

export const LETTERS = 'ABCDEFGHI';
export const PICKS = { fulcrum: 1, inspectmind: 2, ready: 1, blazebuddies: 1, donedingo: 5, soapely: 4, appearix: 1, presearch: 5, magnifyprogress: 5, realid: 5 };

// size is how much of its half of the wall a work fills, so a medal stays a medal and a tapestry a tapestry.
const w = (art, title, medium, note, look = 1, size = 1, extra) => ({ art, title, medium, note, look, size, ...extra });
const MORE = {
  profile: [
    w('rings', 'Growth Rings', 'Walnut, brass pins, engraved tags', 'One ring for every year of writing code. The pins mark where each project begins.', .9, 0.82),
    w('oils', 'Sitter Unavailable', 'Oil on linen', 'The profile photo, repainted with a wide brush and no undo.', .8, 0.62),
    w('strata', 'Core Sample', 'Marble, walnut, brass, glass, concrete, steel', 'A drill core through a full stack, from the ground to the screen.', .7, 1),
    w('crt', 'Bedtime, Fifth Grade', 'Photograph', 'One lamp off, one screen on.', .8, 1, { room: { key: { from: [3.1, 6.2, 3.9], spread: 1.5, power: 1.5, color: '#8fb0ff', gobo: 'window' }, top: { at: [.5, 1.5], half: 2, power: .04, color: '#8fb0ff' }, left: { color: '#6d8cff', power: .10 }, right: { color: '#6d8cff', power: .22 } } })
  ],
  fulcrum: [
    w('birds', 'Renewal Season', 'Policy pages, folded', 'Paperwork at one end of the wall. Something lighter at the other. Nothing was added on the way across.', 1.35, 1, { hang: null, words: [.655, .205, .29], room: { back: '#7a4a12', side: '#c9821f', ceiling: '#8a5614', floor: { kind: 'resin', color: '#6f4510', gloss: 2.2 }, bare: true, key: { from: [-1.0, 5.6], spread: 1.02, power: 1.25, color: '#fff0d6', gobo: 'wash' }, top: { at: [.62, 2.3], half: 1.5, power: .9, color: '#ffe3b4' }, left: { color: '#ffc061', power: .42 }, right: { color: '#ffb950', power: .55 } }, dress(add, P, d) { add(P.lever({ w: d.narrow ? 1.5 : 1.75 }), { x: d.narrow ? .1 : .66, z: 2.3, turn: .12 }); } }),
    w('marbles', 'Throughput', 'Oak, brass, steel balls', 'Every ball gets to the right tray without anyone touching it.', 1.2, 0.92),
    w('erasure', 'You Are Covered', 'Ink on a printed policy', 'An insurance policy with everything crossed out except the part that matters.', .7, 0.66),
    w('umbrella', 'Act of God', 'Umbrella of policy pages, brass rain', 'It keeps the rain off exactly as well as the wording allows.', 1.3, 1)
  ],
  greenline: [
    w('forest', 'Candlestick Forest', 'Oil on three canvases', 'A year of prices, planted as trees.', .9, 0.9),
    w('flaps', 'If, Then', 'Split-flap display', 'The rules run themselves. All you hear is the board turning over.', 1, 0.82),
    w('seismo', 'Aftershock', 'Chart paper, brass pen, oak drum', 'The pen draws the market. The green line is where the rule steps in.', 1.1, 1),
    w('rods', 'Order Book', 'Anodised aluminium rods', 'Buyers on the left, sellers on the right, and the gap where a trade happens.', 1.1, 1)
  ],
  inspectmind: [
    w('cyanotype', 'As Built, As Found', 'Two cyanotypes', 'The same beam twice: how it was drawn, and how it was on the day.', .8, 0.8),
    w('crack', 'Repaired', 'Concrete, gold', 'A crack is usually the thing you hide. This one was found, traced and filled with gold, and now it is the most valuable part of the wall.', 1.5, 1, { hang: null, words: [.60, .1, .36], room: { back: '#4a4743', side: '#837e77', ceiling: '#6a6661', floor: { kind: 'slab', color: '#6b6761', gloss: 1.8 }, key: { from: [-2.4, 4.6, 4.2], to: [-.24, .55], spread: .92, power: 1.0, color: '#ffeccf', gobo: 'pool' }, haze: .016, fill: { power: .3, color: '#dfe6f5' }, top: { from: [.30, 1.0, 2.2], at: [-.1, 0], y: 2.2, half: 2.7, power: .55, color: '#ffd9a4' }, left: { color: '#cfd6e6', power: .30 }, right: { color: '#ffc48a', power: .42 } }, dress(add, P, d) { add(P.worklamp({ h: .62 }), { x: d.narrow ? .5 : .04, z: 1.3, turn: .3 }); add(P.cone(), { x: d.narrow ? -.7 : .74, z: 1.35 }); if (!d.narrow) add(P.cone(), { x: .88, z: .85, turn: .3 }); } }),
    w('hats', 'Site Meeting', 'Sixty hard hats', 'Fifty-nine people built it. The white hat is there to check.', 1.2, 1, { light: 1.3 }),
    w('xray', 'House, Lateral View', 'Radiograph, lightbox', 'Everything an inspector wishes they could see.', .9, 0.66)
  ],
  ready: [
    w('fibre', 'Bundle', 'Museum board, optical fibre, brass', 'A model of a village, with a line from every door. The lines run downhill to one cable, the cable opens, and every fibre in it ends in a star.', 1.9, 1, { hang: null, words: [.055, .1, .36], dress() {}, room: { back: '#0c1c33', side: '#184a66', floor: { kind: 'resin', color: '#0a1826', gloss: 2.7 }, bare: true, key: { from: [-2.2, 4.4, 4.2], to: [.32, .06], spread: .74, power: .85, color: '#b9d6ff' }, top: { from: [.9, 2.6], at: [.1, .9], half: 3.4, power: .28, color: '#cfe0ff' }, left: { color: '#4f8fd0', power: .16 }, right: { color: '#4f8fd0', power: .20 } } }),
    w('wires', 'Party Line', 'Screenprint on paper', 'The first broadband users in the county were birds.', .9, 0.72),
    w('contour', 'Coverage Map', 'Birch plywood, brass, small lights', 'A valley cut layer by layer, with the last house at the end of the road connected.', 1, 0.92),
    w('switchboard', 'Number, Please', 'Steel, brass jacks, cotton cord', 'The first internet service provider was a person with very quick hands.', 1, 0.7)
  ],
  blazebuddies: [
    w('cans', 'End to End', 'Two tin cans, forty feet of rope', 'The oldest private channel there is. Whatever goes in at one end comes out at the other, and nobody in the middle can hear it. Look closely, then click the rope.', 1.9, 1, { hang: null, words: [.055, .1, .33], dress() {}, room: { back: '#4b3a80', side: '#6a53a8', battens: null, ceiling: '#43346f', floor: { kind: 'resin', color: '#3a2d63', gloss: 2.0 }, trim: '#31265a', key: { from: [-2.6, 5.4, 4.4], to: [.30, .42], spread: .90, power: 1.35, color: '#ffeadd', gobo: 'pool' }, top: { from: [-.6, 3.4], at: [-.1, 1.6], half: 3.0, power: .45, color: '#ffe3ea' }, left: { color: '#c9b3ff', power: .40 }, right: { color: '#ffb3c8', power: .46 }, fill: { power: .45, color: '#ffe6e0' } } }),
    w('loom', 'Howl, Seven Seconds', 'Wool tapestry', 'The sound of one wolf, woven from low notes to high.', .9, 1),
    w('moons', 'Same Moon', 'Two photographs', 'Two people on a call, looking up at the same time.', .8, 0.88),
    w('ember', 'Ember', 'Cut acrylic, light', 'The Howlix flame, built from the inside out.', 1, 0.8)
  ],
  donedingo: [
    w('tracks', 'Nearly There', 'Oil on canvas', 'Somebody has been down this road already.', .9, 0.86),
    w('notes', 'Backlog', 'Sticky notes', 'Every task on the wall, and every one of them the dingo.', 1, 1),
    w('medal', 'Five out of Five', 'Cast bronze', 'Awarded for finishing.', .7, 0.46, { light: 2.3 }),
    w('dominoes', 'Dependencies', 'Photograph', 'The first one is the only hard one.', .8, 0.7),
    w('sunrise', 'Four of Five', 'Oak, cherry, walnut, brass, light', 'Five steps up to a plan. Four of them are ticked. The dingo has stopped to look at the last one, which is always the tall one.', 1.75, 1, { hang: null, words: [.055, .1, .34], dress() {}, room: { back: '#6b3a1e', backKind: 'satin', side: '#5a2c18', sideKind: 'satin', battens: null, ceiling: '#5a2c18', bare: true, floor: { kind: 'resin', color: '#2a140c', gloss: 2.4 }, key: { from: [-1.6, 4.4, 4.4], to: [.26, .30], spread: .74, power: 1.0, color: '#ffe2bd', gobo: 'pool' }, top: { from: [-.2, 3.2], at: [-.1, .9], half: 3.2, power: .30, color: '#ffd2a0' }, left: { color: '#ff9a58', power: .20 }, right: { color: '#ff8a48', power: .26 }, fill: { power: .25, color: '#ffd9b8' } } })
  ],
  soapely: [
    w('beads', 'After the Rinse', 'Photograph', 'A fresh coat of wax, about ninety seconds later.', .7, 1),
    w('squeegee', 'One Pull', 'Acrylic, dragged once', 'Painted the way a windscreen is cleaned.', .9, 0.9),
    w('sponges', 'Two Hundred Sponges', 'Cellulose sponge, dye', 'Soft, slightly damp and surprisingly heavy.', 1.1, 1),
    w('brushes', 'Full Cycle', 'Nylon bristle, steel, motors', 'Three brushes from a drive-through car wash, retired to a quieter job.', 1.2, 1, { room: { ceiling: '#a85a6c', back: '#74303f', key: { from: [.7, 5.4], spread: 1.25, power: 2.3, color: '#ffffff', gobo: 'wash' }, top: { at: [.6, 1.4], half: 1.7, power: .8, color: '#eef8ff' }, fill: { power: .35, color: '#f4f8ff' } } })
  ],
  appearix: [
    w('mirrorball', 'Doors at Nine', 'Mirror ball, one spotlight', 'The only guest who arrives early and leaves last.', 1.8, 1, { hang: null, words: [.055, .12, .33], room: { ceiling: '#24523a', key: { from: [-1.9, 5.6], to: [.47, .56], spread: .86, power: 1.0, color: '#ffeccb' }, top: { at: [.2, 1.8], half: 2.4, power: .6, color: '#ffdfa8' }, fill: { power: .30, color: '#ffe9c9' } } }),
    w('balloons', 'RSVP', 'Foil balloons', 'The correct answer to every invitation.', 1.1, 1),
    w('posters', 'Every Weekend', 'Torn gig posters', 'What a lamp post near campus looks like before somebody builds an app.', .9, 0.78),
    w('sparkler', 'Plus One', 'Long exposure', 'Two people, two sparklers, twelve seconds.', .9, 0.9)
  ],
  presearch: [
    w('nodes', 'No Centre', 'Brass, blown glass', 'Take any one away and the rest still hold.', 1.1, 1),
    w('compass', 'Bearings', 'Steel compass needles', 'They all point at whatever you are looking for.', 1.1, 0.88),
    w('ocean', 'Query', 'Oil on round panel, brass porthole', 'A very large ocean with a very small message in it.', .8, 0.68),
    w('tokens', 'Payout', 'Enamel discs on steel pins', 'A wall of tokens that moves in the draught. One of them is gold.', 1.1, 1),
    w('lens', 'Point of View', 'Three hundred glass nodes, steel thread, one gold token', 'None of these small machines is a search engine, and no two of them hang at the same distance. From where you are standing, they are one. Step closer and it comes apart.', 2.5, 1, { hang: null, words: [.6, .12, .34], dress() {}, room: { back: '#101f5c', side: '#1b38a4', ceiling: '#14287a', bare: true, floor: { kind: 'resin', color: '#0c1a50', gloss: 2.9 }, key: { from: [2.6, 5.2], to: [-.40, .56], spread: .60, power: .75, color: '#dfe8ff' }, top: { from: [-.4, 3.0], at: [-.4, 1.2], half: 2.4, power: .3, color: '#cfdcff' }, left: { color: '#4f76ff', power: .20 }, right: { color: '#4f76ff', power: .34 } } }),
    w('stakes', 'Highest Stake Wins', 'Enamel signs, brass tokens', 'Every word is for sale, and the tallest pile gets the advert.', 1.0, 1, { light: 1.5, hang: [.05, .06, .51, .80] }),
    w('coin', 'One Query, One Token', 'Struck brass', 'Paid to whoever answered, not to whoever owns the building.', .9, .86, { light: 1.4 }),
    w('fanout', 'Ask Around', 'Lightbox, cord, sixty small houses', 'One question goes out. Sixty front doors answer.', 1.2, 1, { light: 1.4, hang: [.045, .05, .52, .84] })
  ],
  magnifyprogress: [
    w('columns', 'Public Building', 'Silver gelatin print', 'Photographed from the height of a person walking in.', .9, 0.86),
    w('encaustic', 'Fifty-One Percent', 'Wax, ballots, newsprint', 'A flag built up from the paper it runs on.', .8, 0.64),
    w('megaphones', 'Public Comment', 'Painted steel horns', 'Everybody at once, which is the idea.', 1.2, 1),
    w('buttons', 'Local Issues', 'Campaign buttons on felt', 'Nobody ever won an argument about the bike lane, but everybody wore the button.', .7, 0.5),
    w('curtains', 'One Is Free', 'Curtains, birch ply, steel, a pencil on a string', 'Five voting booths, set up in the school gym like every other time. Closed, they are a flag. It only works because people keep walking in and out of it.', 1.25, 1, { hang: null, card: .30, words: [.055, .1, .335], dress() {}, room: { back: '#3d4c5c', side: '#5b6c7d', ceiling: '#4b5866', floor: { kind: 'strip', color: '#c08a4e', gloss: 1.9 }, trim: '#28323d', key: { from: [-1.6, 5.8], to: [.42, .36], spread: 1.0, power: 1.5, color: '#fff1da', gobo: 'pool' }, top: { from: [-.7, 3.6], at: [-.35, 1.2], half: 1.9, power: .45, color: '#ffe9c8' }, left: { color: '#cfe0f2', power: .26 }, right: { color: '#ffe6c2', power: .34 }, fill: { power: .30, color: '#fff0dc' } } })
  ],
  realid: [
    w('whorl', 'Whorl', 'Carved limewood', 'The one signature nobody has to practise.', .9, 0.56),
    w('booth', 'Do Not Smile', 'Photo-booth strips', 'Four poses, one expression, no resemblance.', .8, 0.76),
    w('keys', 'Two-Factor', 'Brass and steel keys', 'Hundreds of keys. The tagged one is yours.', .9, 1),
    w('iris', 'Verify', 'Pigment and light', 'It narrows when you come close. It is checking you too.', .8, 0.62),
    w('ids', 'Everybody You Said You Were', 'Seven hundred identity cards, foil, polycarbonate', 'One face, thirty names, and something wrong with every card. Except one. It is at eye level, if you look closely.', .74, 1, { hang: null, words: [.6, .115, .34], room: { back: '#23292f', side: '#2b3238', bare: true, ceiling: '#59636c', key: { from: [-1.4, 5.2], to: [-.14, .52], spread: 1.12, power: 1.15, color: '#fbfdff', gobo: 'wash' }, top: { at: [0, 1.6], half: 2.6, power: .3, color: '#dff4ff' }, left: { color: '#dbe8f2', power: .34 }, right: { color: '#e6eff6', power: .40 } } })
  ],
  harvix: [
    w('drawers', 'See Also', 'Oak card catalogue', 'The search engine that Harvix replaced, with the right drawer already open.', 1, 0.8),
    w('chalk', 'Show Your Work', 'Chalk on slate', 'Every good answer started as a worse question.', .9, 1),
    w('pencils', 'Number Two', 'Several thousand pencils', 'From the back of the class it is a question mark.', 1, 1),
    w('midnight', 'Open until Midnight', 'Oil on canvas', 'The night before it was due.', .9, 0.6)
  ]
};
// The neon lights its own room. The others need a lamp, and more of the wall.
for (const one of MORE.greenline) Object.assign(one, { neon: null, hang: [.42, .07, .53, .8], words: [.055, .13, .32], room: { key: { from: [-1, 3.6], spread: .9, power: 1.0, color: '#fff2dc' }, top: { at: [.4, 1.4], half: 2, power: .25, color: '#fff2dc' } } });
for (const one of MORE.harvix) one.hang = [.42, .05, .54, .86];
export const WORKS = Object.fromEntries(Object.entries(MORE).map(([id, list]) => { const { art, title, medium, note, look, size } = EXHIBITS[id]; return [id, [{ art, title, medium, note, look, size }, ...list]]; }));
