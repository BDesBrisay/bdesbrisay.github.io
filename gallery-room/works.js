// Five or more artworks for every project. The first of each list is described in exhibits.js.
// PICKS says which one visitors see: 0 is the first. gallery.html?choose flips through all of them.
import { EXHIBITS } from './exhibits.js';

export const LETTERS = 'ABCDEFGHI';
export const PICKS = { fulcrum: 1, inspectmind: 2, ready: 1, blazebuddies: 1, soapely: 4, appearix: 1, presearch: 5, magnifyprogress: 5, realid: 5 };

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
    w('birds', 'Renewal Season', 'Policy pages, folded', 'Paperwork at one end of the wall. Something lighter at the other.', 1.35, 1, { hang: null, words: [.655, -.10, .295], room: { key: { from: [-1.2, 5.2], spread: 1.0, power: 1.15, color: '#ffe3b8', gobo: 'wash' }, top: { at: [-.1, 1.8], half: 1.8, power: .45, color: '#ffd08a' } } }),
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
    w('crack', 'Repaired', 'Concrete, gold', 'The crack is the most valuable part of the wall.', 1.5, 1, { hang: null, words: [.585, .12, .36] }),
    w('hats', 'Site Meeting', 'Sixty hard hats', 'Fifty-nine people built it. The white hat is there to check.', 1.2, 1, { light: 1.3 }),
    w('xray', 'House, Lateral View', 'Radiograph, lightbox', 'Everything an inspector wishes they could see.', .9, 0.66)
  ],
  ready: [
    w('fibre', 'Bundle', 'Optical fibre, brass, painted wood', 'Every house has a line, and every line ends in a star.', 1.7, 1, { hang: null, words: [.055, .12, .34], dress() {}, room: { back: '#0c1c33', floor: { kind: 'resin', color: '#0b1c2c', gloss: 2.5 }, key: { from: [-.6, 4.6, 3.2], to: [.4, .1], spread: .55, power: .5, color: '#bcd8ff' }, top: { at: [.4, 1.2], half: 2.8, power: .35, color: '#cfe0ff' }, left: { color: '#4f8fd0', power: .16 }, right: { color: '#4f8fd0', power: .20 } } }),
    w('wires', 'Party Line', 'Screenprint on paper', 'The first broadband users in the county were birds.', .9, 0.72),
    w('contour', 'Coverage Map', 'Birch plywood, brass, small lights', 'A valley cut layer by layer, with the last house at the end of the road connected.', 1, 0.92),
    w('switchboard', 'Number, Please', 'Steel, brass jacks, cotton cord', 'The first internet service provider was a person with very quick hands.', 1, 0.7)
  ],
  blazebuddies: [
    w('cans', 'End to End', 'Two tin cans, red string, plaster moon', 'Peer to peer, with no server in between. Look closely, then click the string.', 1.6, 1, { hang: null, words: [.055, .11, .31], type: 10, ink: '#ffd9b0', dress() {}, room: { back: '#1d1838', side: '#38285f', battens: '#3f2d6b', ceiling: '#1a1433', floor: { kind: 'resin', color: '#1b1533', gloss: 2.6 }, key: { from: [-.9, 4.8, 3.0], to: [.30, .42], spread: .6, power: .75, color: '#ffe8d0' }, top: { from: [-.2, 3.6, 4.2], at: [-.74, .78], y: 1.0, half: 1.5, power: 1.3, color: '#ffd9c0' }, left: { color: '#e77aa6', power: .22, off: 1.6 }, right: { color: '#e77aa6', power: .30, off: 1.6 } } }),
    w('loom', 'Howl, Seven Seconds', 'Wool tapestry', 'The sound of one wolf, woven from low notes to high.', .9, 1),
    w('moons', 'Same Moon', 'Two photographs', 'Two people on a call, looking up at the same time.', .8, 0.88),
    w('ember', 'Ember', 'Cut acrylic, light', 'The Howlix flame, built from the inside out.', 1, 0.8)
  ],
  donedingo: [
    w('tracks', 'Nearly There', 'Oil on canvas', 'Somebody has been down this road already.', .9, 0.86),
    w('notes', 'Backlog', 'Sticky notes', 'Every task on the wall, and every one of them the dingo.', 1, 1),
    w('medal', 'Five out of Five', 'Cast bronze', 'Awarded for finishing.', .7, 0.46, { light: 2.3 }),
    w('dominoes', 'Dependencies', 'Photograph', 'The first one is the only hard one.', .8, 0.7)
  ],
  soapely: [
    w('beads', 'After the Rinse', 'Photograph', 'A fresh coat of wax, about ninety seconds later.', .7, 1),
    w('squeegee', 'One Pull', 'Acrylic, dragged once', 'Painted the way a windscreen is cleaned.', .9, 0.9),
    w('sponges', 'Two Hundred Sponges', 'Cellulose sponge, dye', 'Soft, slightly damp and surprisingly heavy.', 1.1, 1),
    w('brushes', 'Full Cycle', 'Nylon bristle, steel, motors', 'Three brushes from a drive-through car wash, retired to a quieter job.', 1.2, 1)
  ],
  appearix: [
    w('mirrorball', 'Doors at Nine', 'Mirror ball, spotlight', 'The only guest who arrives early and leaves last.', 1.2, 1, { light: 1.6 }),
    w('balloons', 'RSVP', 'Foil balloons', 'The correct answer to every invitation.', 1.1, 1),
    w('posters', 'Every Weekend', 'Torn gig posters', 'What a lamp post near campus looks like before somebody builds an app.', .9, 0.78),
    w('sparkler', 'Plus One', 'Long exposure', 'Two people, two sparklers, twelve seconds.', .9, 0.9)
  ],
  presearch: [
    w('nodes', 'No Centre', 'Brass, blown glass', 'Take any one away and the rest still hold.', 1.1, 1),
    w('compass', 'Bearings', 'Steel compass needles', 'They all point at whatever you are looking for.', 1.1, 0.88),
    w('ocean', 'Query', 'Oil on round panel, brass porthole', 'A very large ocean with a very small message in it.', .8, 0.68),
    w('tokens', 'Payout', 'Enamel discs on steel pins', 'A wall of tokens that moves in the draught. One of them is gold.', 1.1, 1),
    w('selfhost', 'Seventy Small Computers', 'Old PCs, routers, circuit boards, cable', 'No data centre. Somebody’s hallway, somebody’s attic, and together they find things.', 1.3, 1, { light: 1.9, hang: [.04, .04, .53, .88] }),
    w('stakes', 'Highest Stake Wins', 'Enamel signs, brass tokens', 'Every word is for sale, and the tallest pile gets the advert.', 1.0, 1, { light: 1.5, hang: [.05, .06, .51, .80] }),
    w('coin', 'One Query, One Token', 'Struck brass', 'Paid to whoever answered, not to whoever owns the building.', .9, .86, { light: 1.4 }),
    w('fanout', 'Ask Around', 'Lightbox, cord, sixty small houses', 'One question goes out. Sixty front doors answer.', 1.2, 1, { light: 1.4, hang: [.045, .05, .52, .84] })
  ],
  magnifyprogress: [
    w('columns', 'Public Building', 'Silver gelatin print', 'Photographed from the height of a person walking in.', .9, 0.86),
    w('encaustic', 'Fifty-One Percent', 'Wax, ballots, newsprint', 'A flag built up from the paper it runs on.', .8, 0.64),
    w('megaphones', 'Public Comment', 'Painted steel horns', 'Everybody at once, which is the idea.', 1.2, 1),
    w('buttons', 'Local Issues', 'Campaign buttons on felt', 'Nobody ever won an argument about the bike lane, but everybody wore the button.', .7, 0.5),
    w('ballots', 'Counted', 'Marked ballots, dyed and pinned, ballot box', 'About thirteen hundred votes. It only looks like a flag because all of them are there.', 1.25, 1, { hang: null, words: [.055, .1, .33], room: { key: { from: [1.0, 5.0], spread: .95, power: 1.35, color: '#fff0d8', gobo: 'wash' }, top: { at: [-.22, 1.5], half: 1.5, power: .6, color: '#ffe2b4' } } })
  ],
  realid: [
    w('whorl', 'Whorl', 'Carved limewood', 'The one signature nobody has to practise.', .9, 0.56),
    w('booth', 'Do Not Smile', 'Photo-booth strips', 'Four poses, one expression, no resemblance.', .8, 0.76),
    w('keys', 'Two-Factor', 'Brass and steel keys', 'Hundreds of keys. The tagged one is yours.', .9, 1),
    w('iris', 'Verify', 'Pigment and light', 'It narrows when you come close. It is checking you too.', .8, 0.62),
    w('ids', 'Everybody You Said You Were', 'Fake identity cards', 'About two thousand strangers. Stand back and they agree on one.', 1.15, 1, { hang: null, words: [.585, .235, .345], room: { key: { from: [-.8, 5.0], spread: .95, power: 1.25, color: '#fbfdff', gobo: 'wash' }, top: { at: [0, 1.6], half: 2.6, power: .3, color: '#dff4ff' } } })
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
