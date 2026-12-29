// The curation. Every word about Bryce's work comes from PROJECTS.js and PROFILE.js;
// this file holds the artwork each project got and the set it is staged on.
//
// hang    where the art goes, in shares of the wall: [left, top, width, height]. Leave it out and the art takes the whole wall.
// words   where the words go: [left, top, width]. A negative top counts up from the floor.
// egg     something hidden: where it is, and which of the room's artworks it changes to.
// tagline one line under the name, taken from the project's description.
// frame   how much of the screen the side walls, ceiling and floor take, as fractions.
// key     the light on the art: from [metres beside it, metres out from the wall], power, shape.
// top     the light on the furniture: at [across the room -1 to 1, metres from the wall].
// left, right   lamps washing the side walls.
// dress   puts furniture in: add(thing, { x: -1 to 1, z: metres from the wall, turn, y }).
export const EXHIBITS = {
  profile: {
    art: 'portrait', title: 'Self-Portrait in ASCII', medium: 'Typed characters on panel', look: .7,
    note: 'The ninety-five characters on any keyboard, and nothing underneath them.',
    hang: [.60, .07, .33, .75], words: [.055, .1, .46], card: .30, egg: { at: [.965, .60], to: 4, name: 'Light switch' }, frame: { side: .125, ceil: .11, floor: .19 },
    room: {
      back: '#6e665b', backKind: 'lime', side: '#7a6650', sideKind: 'lime', ceiling: '#6b5a48', floor: { kind: 'planks', color: '#b8936a' }, trim: '#5a5147',
      key: { from: [3.1, 6.2, 3.9], spread: 1.5, power: 2.6, color: '#ffd49a', gobo: 'window' }, top: { at: [.5, 1.5], half: 2.0, power: .12, color: '#ffdcae' },
      left: { color: '#ffd9a8', power: .16 }, right: { color: '#ffc27e', power: .5 }
    },
    dress(add, P, d) {
      add(P.bench({ w: d.narrow ? 1.5 : 1.9, color: '#8a6238' }), { x: d.narrow ? -.1 : .22, z: 1.15 });
      add(P.stack({ list: ['#cdb68d', '#b98f5d', '#d9c9a6', '#c9ab7c'], h: 1.35, seed: 3 }), { x: 1, z: 1.75, turn: -Math.PI / 2 });
      // The light switch works. main.js puts a button over it.
      if (!d.narrow) add(P.lightswitch({ on: d.art !== 'crt' }), { x: .93, y: d.H * .40, z: 0 });
    }
  },
  fulcrum: {
    tagline: 'AI-powered workflows for insurance agencies',
    art: 'mobile', title: 'Counterweight', medium: 'Policy pages, painted steel, brass wire', look: 1.35,
    note: 'Every arm balances. Amber marks what gets pulled out of the page.',
    hang: [.36, .04, .62, .86], words: [.055, .13, .30], frame: { side: .12, ceil: .1, floor: .19 },
    room: {
      back: '#5b3a11', side: '#c07a1c', ceiling: '#7a4d12', floor: { kind: 'resin', color: '#6b430f', gloss: 2.4 }, trim: '#3c260b',
      key: { from: [-2.2, 4.4, 1.6], spread: 1.05, power: 1.5, color: '#ffe9c8' }, top: { at: [-.5, 1.3], half: 1.4, power: .5, color: '#ffd999' },
      left: { color: '#ffb547', power: .42 }, right: { color: '#ffa630', power: .5 }
    },
    dress(add, P, d) { add(P.lever({ w: d.narrow ? 1.5 : 1.7 }), { x: d.narrow ? 0 : .02, z: 2.8, turn: .1 }); }
  },
  greenline: {
    tagline: 'An automated stock investing platform that watches the market for you',
    art: 'neon', title: 'After Hours', medium: 'Neon tube on plaster', look: 1.5,
    note: 'The green tube is a price. The pale one is a rule: nothing happens until the price crosses it. Both run round the room, so you are standing inside the chart.',
    words: [.055, .085, .42], clear: .92, card: .62, neon: '#22ff78', frame: { side: .125, ceil: .1, floor: .19 },
    room: {
      back: '#3a4540', backKind: 'lime', side: '#38433d', sideKind: 'lime', ceiling: '#5a6c62', floor: { kind: 'resin', color: '#161b19', gloss: 2.6 }, bare: true, haze: .006,
      key: { power: .02 }, top: { power: .0 }, left: { color: '#20ff74', power: .10, off: 1.6 }, right: { color: '#20ff74', power: .16, off: 1.6 }
    },
    dress() {}
  },
  inspectmind: {
    tagline: 'Turns photos and notes taken on-site into finished reports',
    art: 'joiner', title: 'Eighty-Four Photographs of One Bridge', medium: 'Instant prints, grease pencil', look: .95,
    note: 'One walk under one bridge, from noon to nightfall. Somewhere along the way the inspector circled a crack.',
    hang: [.05, .1, .5, .74], words: [.6, .12, .35], frame: { side: .125, ceil: .1, floor: .175 },
    room: {
      back: '#3b3937', backKind: 'concrete', side: '#6a6661', sideKind: 'concrete', ceiling: '#4b4845', ceilingKind: 'concrete', floor: { kind: 'slab', color: '#5b5854', gloss: 2 }, bare: true,
      key: { from: [1.9, 2.9, .9], spread: 1.2, power: 1.0, color: '#fff0da' }, top: { from: [.1, .75, 1.75], at: [.0, 0], y: 2.6, half: 2.6, power: 1.0, color: '#ffd79a' },
      left: { color: '#a9bcff', power: .42 }, right: { color: '#ffb36b', power: .75 }
    },
    dress(add, P, d) {
      add(P.worklamp({ h: .62 }), { x: d.narrow ? .5 : -.06, z: 1.7, turn: .25 });
      add(P.cone(), { x: d.narrow ? -.7 : .8, z: 1.2 }); if (!d.narrow) add(P.cone(), { x: .93, z: .75 });
    }
  },
  ready: {
    tagline: 'Internet services for internet service providers',
    art: 'thread', title: 'Last Mile', medium: 'Cotton thread, brass pins, stained board', look: .95,
    note: 'One thread runs from the tower to every house in the valley.',
    hang: [.44, .04, .52, .86], words: [.055, .12, .35], frame: { side: .125, ceil: .1, floor: .175 },
    room: {
      back: '#14343f', side: '#1f6f86', ceiling: '#123f4c', floor: { kind: 'resin', color: '#0f3540', gloss: 2.5 }, trim: '#0c2229',
      key: { from: [-1, 3.6], spread: .85, power: 1.7, color: '#fff0dc' }, top: { at: [0, 1.4], half: 4, power: .35, color: '#cfeeff' },
      left: { color: '#a4e0f2', power: .3 }, right: { color: '#a4e0f2', power: .36 }
    },
    dress(add, P, d) {
      const n = d.narrow ? 5 : 8;
      for (let i = 0; i < n; i++) { const u = d.narrow ? i / 2 - 1 : -.04 + i / 7 * 1.04, k = Math.sin(i * 12.9898) * 43758.5, f = k - Math.floor(k); add(P.house({ seed: i + 2, w: .26 + f * .12, h: .2 + f * .16, d: .24 }), { x: u * .88, z: .75 + f * .9, turn: (f - .5) * .5 }); }
    }
  },
  blazebuddies: {
    tagline: 'Peer-to-peer, fully encrypted live streams and group video chats',
    art: 'papercut', title: 'Private Channel', medium: 'Nine sheets of cut paper, backlight', look: 1.15, size: 0.95,
    note: 'Two wolves, one moon and nobody in between.',
    hang: [.24, .12, .52, .72], words: [.055, .12, .3], frame: { side: .135, ceil: .105, floor: .18 },
    room: {
      back: '#2a1f50', side: '#54398f', battens: '#5d409c', ceiling: '#2a1d4e', floor: { kind: 'resin', color: '#251a45', gloss: 2.5 }, trim: '#191230',
      key: { power: .5, from: [0, 3.2], color: '#ffd3e4', spread: .95 }, top: { at: [0, 1.7], half: 1.9, power: .5, color: '#ffb3cf' },
      left: { color: '#f79bc0', power: .55, off: 1.6 }, right: { color: '#f79bc0', power: .55, off: 1.6 }
    },
    dress(add, P, d) { for (const s of [-1, 1]) add(P.stool({ color: '#d9b7c9', h: .5, r: .19 }), { x: s * (d.narrow ? .34 : .13), z: 2.6 }); }
  },
  donedingo: {
    tagline: 'Your private personal project planner',
    art: 'marquetry', title: 'Four of Five', medium: 'Wood marquetry, brass inlay', look: 1.05, size: 1,
    note: 'A dingo on the fourth step of five, looking at the last one.',
    hang: [.44, .05, .53, .87], words: [.055, .13, .33], frame: { side: .125, ceil: .1, floor: .175 },
    room: {
      back: '#4a1d0e', backKind: 'lime', side: '#9a4a22', battens: '#a65428', ceiling: '#5e2912', floor: { kind: 'resin', color: '#582510', gloss: 2.2 }, trim: '#35150a',
      key: { from: [.3, 4.4], spread: 1.05, power: 1.9, color: '#ffe6c8', gobo: 'wash' }, top: { at: [.3, 1.6], half: 2.8, power: .35, color: '#ffd8a8' },
      left: { color: '#ff8a4a', power: .42 }, right: { color: '#ff7a38', power: .5 }
    },
    dress() {}      // The picture is enough.
  },
  soapely: {
    tagline: 'Car washes and detailing in your driveway, in 30 minutes or less',
    art: 'bubbles', title: 'Thirty Minutes or Less', medium: 'Soap on lacquer', look: 1.05, size: 0.92,
    note: 'A clean car, drawn entirely in the thing that cleaned it.',
    hang: [.04, .06, .54, .82], words: [.62, .13, .33], frame: { side: .125, ceil: .1, floor: .175 },
    room: {
      back: '#6d3947', backKind: 'glaze', side: '#c06478', sideKind: 'glaze', ceiling: '#6d3a47', floor: { kind: 'mosaic', color: '#6f8a92', wet: 1 }, bare: true,
      key: { from: [-1.4, 3.8], spread: .85, power: 1.4, color: '#ffffff' }, top: { at: [.6, 1.3], half: 1.3, power: .55, color: '#e9f6ff' },
      left: { color: '#ffc2cd', power: .42 }, right: { color: '#ffc2cd', power: .5 }
    },
    dress(add, P, d) {
      add(P.bucket(), { x: d.narrow ? .1 : .5, z: 1.35 }); add(P.sponge(), { x: d.narrow ? .42 : .6, z: 1.7, turn: .5 });
      add(P.wetsign(), { x: d.narrow ? .72 : .82, z: 1.15, turn: -.35 });
      if (d.art === 'brushes') for (const z of [1.2, 2.9]) { add(P.strip({ w: d.W * .74 }), { z, y: d.H }); d.glow({ at: [0, d.H - .16, z], aim: [0, 0, z], size: [d.W * .72, .10], color: '#eaf5ff', power: 9 }); d.glow({ at: [0, d.H - .60, z], aim: [0, d.H, z], size: [d.W * .72, .3], color: '#eaf5ff', power: 1.1 }); }
    }
  },
  appearix: {
    tagline: 'A single place to discover, create and share events',
    art: 'crowd', title: 'Saturday, Everyone', medium: 'Oil on canvas', look: .85, size: 0.84,
    note: 'The Flatirons above Boulder, and everybody who saw the invite.',
    hang: [.48, .05, .48, .86], words: [.055, .12, .36], frame: { side: .135, ceil: .105, floor: .18 },
    room: {
      back: '#173c29', side: '#2b6b47', sideKind: 'satin', panels: true, ceiling: '#4c4a3c', floor: { kind: 'parquet', color: '#b58a5c' }, trim: '#0d2318',
      key: { from: [-.9, 3.4], spread: .85, power: 1.6, color: '#ffeccb' }, top: { at: [0, 1.6], half: 1.9, power: .4, color: '#ffdfa8' },
      left: { color: '#ffc773', power: .5, y: .55, z: 2.0, off: .55 }, right: { color: '#ffc773', power: .5, y: .55, z: 2.0, off: .55 }
    },
    dress(add, P, d) {
      const c = d.art === 'mirrorball' ? .47 : d.at.x / d.W * 2; add(P.sofa({ w: d.narrow ? 1.5 : 1.9 }), { x: d.narrow ? 0 : c, z: 2.0 });
      if (!d.narrow && d.art !== 'mirrorball') for (const s of [-1, 1]) add(P.rope({ w: 1.8 }), { x: c + s * 1.8 / d.W, z: .8 });
      for (const s of [-1, 1]) add(P.sconce(), { x: s, z: 2.0, y: d.H * .55, turn: -s * Math.PI / 2 });
    }
  },
  presearch: {
    tagline: 'An open, decentralized search engine that pays its community',
    art: 'haystack', title: 'Haystack', medium: 'Ultramarine on canvas, one gold needle', look: .72, size: 0.9,
    note: 'There is a needle in here. It moves every visit.',
    hang: [.05, .08, .5, .78], words: [.6, .12, .35], frame: { side: .125, ceil: .1, floor: .175 },
    room: {
      back: '#13225a', side: '#1f3fae', ceiling: '#12245f', floor: { kind: 'resin', color: '#0f1e55', gloss: 2.5 }, trim: '#0b1434',
      key: { from: [-1.4, 3.4], spread: .85, power: 1.6, color: '#ffffff' }, top: { at: [.6, 1.25], half: 1.3, power: .7, color: '#ffe9bd' },
      left: { color: '#4f76ff', power: .42 }, right: { color: '#4f76ff', power: .5 }
    },
    dress(add, P, d) {
      if (d.art !== 'haystack') { add(P.bench({ w: d.narrow ? 1.4 : 1.8, color: '#d8d5cd', legs: '#14161c' }), { x: d.narrow ? .1 : d.at.x / d.W * 2, z: 2.0 }); return; }
      const x = d.narrow ? .42 : .56;
      add(P.hay({ w: d.narrow ? .8 : 1.05, seed: 4 }), { x, z: 2.5, turn: -.12 }); if (!d.narrow) add(P.hay({ w: .8, h: .34, seed: 9 }), { x: .8, z: 2.1, turn: .5 });
      add(P.litter({ w: 1.7, d: 1 }), { x: x - .04, z: 2.9 });
    }
  },
  magnifyprogress: {
    tagline: 'A political social network for taking action in local politics',
    art: 'linocut', title: 'Town Meeting', medium: 'Linocut in three colours, reading glass', look: .95,
    note: 'From across the room, a megaphone. Up close, more than eight thousand people who each want something different.',
    hang: [.47, .08, .48, .7], words: [.055, .1, .36], frame: { side: .125, ceil: .1, floor: .175 },
    room: {
      back: '#343a2e', side: '#5f6b50', ceiling: '#4b4c40', floor: { kind: 'strip', color: '#9a7a55' }, trim: '#1d211a',
      key: { from: [-1.2, 3.6], spread: .85, power: 1.3, color: '#fff0d8' }, top: { at: [0, 2.6], half: 4, power: .4, color: '#ffe2b4' },
      left: { color: '#fff0d0', power: .32 }, right: { color: '#ffe0a4', power: .36 }
    },
    dress(add, P, d) { const n = d.narrow ? 4 : 9; for (let i = 0; i < n; i++) { const chair = P.folding({ color: i === (d.narrow ? 2 : 6) ? '#8a3d2a' : '#96663c' }); chair.scale.setScalar(.84); add(chair, { x: (i / (n - 1) * 2 - 1) * .7, z: 3.1, turn: Math.sin(i * 7.3) * .07 }); } }
  },
  realid: {
    tagline: 'Helps vendors check and verify the integrity of an ID card',
    art: 'specimen', title: 'Specimen', medium: 'Intaglio, guilloché, foil', look: .62, size: 0.72,
    note: 'One letter in the border is wrong.',
    hang: [.05, .1, .5, .74], words: [.6, .12, .35], frame: { side: .135, ceil: .105, floor: .18 },
    room: {
      back: '#2c353c', side: '#66727c', ceiling: '#3a4046', floor: { kind: 'resin', color: '#23272b', gloss: 2.4 }, trim: '#15181b',
      key: { from: [-1, 3.6], spread: .85, power: 1.4, color: '#fbfdff' }, top: { from: [.5, 2.6, 3.4], at: [-1, 1.25], y: 1.35, half: 1.05, power: 5.5, color: '#dff4ff', gobo: 'ports' },
      left: { color: '#a8c4d8', power: .5 }, right: { color: '#dcebf5', power: .9 }
    },
    dress(add, P, d) { if (d.art === 'ids') { if (!d.narrow) add(P.camera(), { x: .90, z: 1.5, turn: .8 }); return; } add(P.camera(), { x: d.narrow ? .62 : .84, z: 1.9, turn: .75 }); if (!d.narrow) add(P.bench({ w: 1.6, color: '#dfe3e4', legs: '#22262a' }), { x: d.at.x / d.W * 2, z: 2.0 }); }
  },
  harvix: {
    tagline: 'A research engine that gives students relevant data upfront',
    art: 'library', title: 'Upfront', medium: 'Cloth, leather and gold leaf on walnut shelves', look: 1.35,
    note: 'A whole wall of results, and the one you needed.',
    words: [.055, .13, .31], frame: { side: .135, ceil: .105, floor: .18 },
    room: {
      back: '#51150e', side: '#5a3320', sideKind: 'satin', ceiling: '#6b4a34', floor: { kind: 'parquet', color: '#9a6a42', gloss: 1.5 }, trim: '#2c1a10',
      key: { from: [.8, 5.0], spread: .95, power: 1.5, color: '#ffeedd', gobo: 'wash' }, top: { from: [.1, 4.2], at: [.5, 1.9], half: 1.7, power: .8, color: '#ffd9ae' },
      left: { color: '#ffc58a', power: .52 }, right: { color: '#ffc58a', power: .56 }, fill: { power: .22, color: '#ffe2c0' }
    },
    dress(add, P, d) {
      if (!d.narrow && d.art === 'library') { add(P.library({ h: d.H * .84, color: '#9a5a2c' }), { x: .165, z: d.at.front }); add(P.rug(), { x: .30, z: 2.55 }); add(P.club(), { x: .60, z: 1.75, turn: -.42 }); add(P.reading(), { x: .425, z: 1.42, turn: -.2 }); d.glow({ at: [.425 * d.W / 2 - .06, .98, 1.40], aim: [.425 * d.W / 2 + .4, 0, 1.9], size: [.30, .30], color: '#ffb765', power: 8 }); return; }
      if (!d.narrow && d.art === 'drawers') add(P.library({ h: d.at.y + d.at.h * .42 }), { x: (d.at.x + d.at.w * .38) / d.W * 2, z: d.at.front });
      add(P.books({ n: 7, seed: 5, color: '#cfc3ab', red: 6 }), { x: d.narrow ? .3 : -.5, z: 2.1, turn: .2 }); add(P.books({ n: 4, seed: 8, color: '#cfc3ab' }), { x: d.narrow ? .68 : -.36, z: 1.8, turn: -.3 });
    }
  },
  all: {
    frame: { side: .11, ceil: .1, floor: .18 },
    room: {
      back: '#412416', backKind: 'lime', side: '#8a4d2c', sideKind: 'lime', ceiling: '#4a2a19', floor: { kind: 'slab', color: '#6e5442', gloss: 2.2 }, trim: '#24140c',
      key: { from: [0, 5], spread: 1.0, power: 1.4, color: '#fff0de' }, top: { at: [0, 1.4], half: 3.6, power: .3, color: '#ffdcb4' },
      left: { color: '#ffa869', power: .42 }, right: { color: '#ffa869', power: .42 }
    },
    dress(add, P, d) {
      const a = ['#d8c7a6', '#2d4a9c', '#c7a06a', '#c8432a', '#e2d3b4'], b = ['#c79a5e', '#e8b32e', '#d5c4a0', '#8a2f22', '#ddceb0'];
      if (d.narrow) { add(P.bench({ w: 1.7, color: '#d9d2c6', legs: '#2a2522' }), { x: 0, z: .8 }); return; }
      add(P.stack({ list: a, h: .92, seed: 7 }), { x: -.93, z: .55, turn: .5 }); add(P.stack({ list: b, h: .98, seed: 12 }), { x: .93, z: .55, turn: -.5 });
      add(P.bench({ w: 1.9, color: '#d9d2c6', legs: '#2a2522' }), { x: 0, z: 1.6 });
    }
  }
};
