// Public Building. The photograph is made in darkroom/ and printed the old way: fibre paper, wide mat, black frame.
import { photograph, printed, hang } from '../media.js';
export async function build(tools) { const { map, ratio } = await photograph(tools, 'columns'), w = 2.2, h = w / ratio; return { ...hang(tools, printed(tools, map, { punch: 1.35, size: [w, h], rough: .85, tooth: .5, ink: 0 }), w, h, { frame: 'box', wood: 'black', mat: .17, pane: true }), animated: false }; }
