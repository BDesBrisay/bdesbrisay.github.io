// Plus One. The photograph is made in darkroom/.
import { photograph, printed, hang } from '../media.js';
export async function build(tools) { const { map, ratio } = await photograph(tools, 'sparkler'), w = 2.9, h = w / ratio; return { ...hang(tools, printed(tools, map, { punch: 1.35, size: [w, h], rough: .72, tooth: .25, ink: 0 }), w, h, { frame: 'box', wood: 'gilt', pane: true }), animated: false }; }
