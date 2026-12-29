// Sitter Unavailable: the profile photo, repainted with a wide brush.
import { canvas } from '../kit.js';
import { oil, hang } from '../media.js';

export async function build(tools) {
  const S = 1500, [c, x] = canvas(S, S), photo = new Image(); photo.src = tools.item.image; await photo.decode();
  const k = Math.max(S / photo.naturalWidth, S / photo.naturalHeight), w = photo.naturalWidth * k, h = photo.naturalHeight * k; x.imageSmoothingQuality = 'high'; x.filter = 'saturate(1.5) contrast(1.16) brightness(.80)'; x.drawImage(photo, (S - w) / 2, (S - h) / 2, w, h); x.filter = 'none';
  // Cool the shadows and warm the lights, as a painter would.
  x.globalCompositeOperation = 'soft-light'; const g = x.createLinearGradient(0, 0, S, S); g.addColorStop(0, '#ffcf94'); g.addColorStop(1, '#2b4a78'); x.globalAlpha = .55; x.fillStyle = g; x.fillRect(0, 0, S, S); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
  const paint = await oil(tools, c, { seed: 15, px: tools.small ? 1792 : 3072, ground: '#6b4a36', relief: 1.5, jitter: .085, follow: 1.3, flow: (u, v, n) => .7 + n(u * 1.9, v * 1.9) * 2.2, layers: [[1300, .165, .060], [4200, .095, .031], [11000, .056, .0165], [17000, .030, .0085]] });
  return { ...hang(tools, paint, 2.0, 2.0, { frame: 'tray', wood: 'oak' }), animated: false };
}
