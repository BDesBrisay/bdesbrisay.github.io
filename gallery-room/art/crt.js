// Bedtime, Fifth Grade. The photograph is made in darkroom/.
import { photograph, printed, hang } from '../media.js';
export async function build(tools) { const { map, ratio } = await photograph(tools, 'crt'), w = 2.55, h = w / ratio; return { ...hang(tools, printed(tools, map, { punch: 1.35, size: [w, h], rough: .78, tooth: .4, ink: 0 }), w, h, { frame: 'box', wood: 'walnut', mat: .11, pane: true }), animated: false }; }
