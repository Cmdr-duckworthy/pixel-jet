// The stars past our own, and the worlds round them. Everything comes from a number, so nothing about them needs saving but what the player did there. Pure sums, so node can run them.
// A star's number says where it stands on the map: x and y are cells of a grid that goes on for ever. 0 is home
import { hash } from './height.js'
import { WORLDS, HOMES, world, site, calm, gap } from './worlds.js'

export const TANK = 1.75, SIDE = 1000 // TANK: how far one tank reaches, in cells
const roll = (x, y, n) => hash(x + 517, y + 1311, n) // near nought two places can come out alike
export const idOf = (x, y) => x * SIDE + y, cellOf = id => { const x = Math.round(id / SIDE); return [x, id - x * SIDE] }
export const at = id => { const [x, y] = cellOf(id); return id ? [x + (roll(x, y, 901) - .5) * .7, y + (roll(x, y, 902) - .5) * .7] : [0, 0] }
export const isStar = id => { const [x, y] = cellOf(id); return !id || Math.abs(x) < 499 && Math.abs(y) < 499 && roll(x, y, 903) < .8 }
export const apart = (a, b) => { const [x, y] = at(a), [u, v] = at(b); return Math.hypot(x - u, y - v) }
export function near(id, reach = TANK) { const [x, y] = cellOf(id), n = Math.ceil(reach + 1), l = []; for (let i = -n; i <= n; i++) for (let k = -n; k <= n; k++) { const s = idOf(x + i, y + k); if (s !== id && isStar(s) && apart(id, s) <= reach) l.push(s) } return l }

// What a sun may be. c: its light on the ground, map: its colour on the map, dim: a small red one, and everything lives in its dusk
const SUNS = [{ name: 'Yellow sun', c: [1, 1, 1], map: '#f0b850' }, { name: 'White sun', c: [1.08, 1.1, 1.18], map: '#fffdf5' }, { name: 'Red dwarf', c: [1.05, .58, .42], map: '#e07060', dim: true }, { name: 'Blue sun', c: [.8, 1, 1.35], map: '#8fc4ff' }, { name: 'Orange sun', c: [1.1, .78, .52], map: '#e8964a' }]
const HEAD = 'PA TES EM HU OR VE LU SA MI KAR NO BEL TA RI DO FEN AL SO WI JA'.split(' '), TAIL = 'LE SALY BER SH ION GA NA RO THIS DEN VA MOR LIS QUEN RA DOR MA TIL KA SEN'.split(' ')
const CALLS = 'AMBER THISTLE PEBBLE HOLLOW MARBLE COPPER WILLOW DRUM CANDLE ANCHOR BUTTON SPARROW THIMBLE GINGER MAGNET PLUM KESTREL HARBOUR FEATHER SALT LAST LIGHT CRUMPET BRAMBLE OTTER VELVET TIN NEW GOAT POCKET LADLE'.split(' ')
const pick = (l, u) => l[Math.min(l.length - 1, Math.floor(u * l.length))], share = (l, u) => { let s = l.reduce((a, [n]) => a + n, 0) * u; for (const [n, v] of l) if ((s -= n) < 0) return v; return l[l.length - 1][1] }
const suns = new Map()
export function star(id) { // what can be said about one without going there
  if (!id) return { id, name: 'HOME', sun: SUNS[0], twin: false }
  if (!suns.has(id)) { const [x, y] = cellOf(id), r = n => roll(x, y, 910 + n), h = pick(HEAD, r(0)), t = pick(TAIL, r(1)); suns.set(id, { id, name: h + (r(3) < .3 ? pick(TAIL, r(4)).slice(0, 2) : '') + t, sun: share([[4, SUNS[0]], [2, SUNS[1]], [3, SUNS[2]], [1, SUNS[3]], [2, SUNS[4]]], r(2)), twin: r(5) < .17 }) }
  return suns.get(id)
}

// The six layers of one world, each knowing the ones before it. low, high, halo, rim, mist: the colours of its air
const AIRS = [[0xd9a07a, 0x906752, 0xe8b48c, 0xd18f67, 0xcf9478], [0xaec6d8, 0x4a6a94, 0xc5e4f0, 0x7fa6c0, 0x8fb0c4], [0xc8b0d8, 0x5a4a84, 0xe0c0f0, 0x9a7ac0, 0xa890bc], [0xa8d0b0, 0x3f7a78, 0xc8f0d0, 0x6fb098, 0x88b49c], [0xe8d0a0, 0x9a7a4a, 0xf8e8c0, 0xc8a060, 0xd4b888], [0xe0a8b0, 0x7a4668, 0xf8c8c8, 0xc07888, 0xcc929c], [0x9ad0d8, 0x2f5a84, 0xb0f0f0, 0x5fa0b8, 0x74a8b4]]
const DYES = [[1, 1, 1], [1.12, .95, .86], [.86, .98, 1.14], [1.05, .88, 1.1], [.88, 1.08, .92], [1.15, 1.04, .8]], BASE = { 1: [150, 84, 64], 2: [204, 140, 100], 3: [226, 208, 196], 4: [160, 160, 172], 5: [200, 210, 222], 6: [120, 156, 188], 7: [66, 54, 66], 8: [118, 106, 114], 12: [44, 92, 112], 13: [86, 78, 132], 14: [98, 128, 78], 15: [190, 130, 96] }
const LANDS = { 1: 'TABLE ROCKS', 2: 'DUNES', 3: 'SALT FLATS', 4: 'FROST', 5: 'ICE SHEETS', 6: 'BLUE TERRACES', 7: 'BASALT', 8: 'ASH', 12: 'GLASS PLAINS', 13: 'CRYSTALS', 14: 'MUSHROOMS', 15: 'STONE ARCHES' }
const HOT = [7, 8, 2, 15, 12], MILD = [1, 2, 3, 13, 14, 15, 12, 14], COLD = [4, 5, 6, 3, 13, 12]
// The one strange thing about it. what: how it is written on the card, on: which rule the game follows
export const ODD = [['light', 'YOU WEIGH NOTHING'], ['heavy', 'IT PULLS HARDER'], ['rain', 'THE DUST RAINS UP'], ['float', 'THE STONES FLOAT'], ['wind', 'THE WIND NEVER STOPS'], ['hum', 'IT HUMS A LOW NOTE'], ['blink', 'THE SUN BLINKS'], ['storm', 'ONE STORM STAYS PUT']]
function draft(seed, i, sun, many) {
  const r = n => hash(seed, i, 920 + n), hot = (many - i) / Math.max(1, many - 1) + (sun.sun.dim ? -.35 : 0) + (r(0) - .5) * .3, home = hot > .72 ? HOT : hot < .3 ? COLD : MILD
  const shape = share([[46, 'solid'], [13, 'hollow'], [12, 'isles'], [12, 'ring'], [11, 'rift'], [8, 'twin']], r(1)), hollow = shape === 'hollow', isles = shape === 'isles'
  const ground = [0, 1, 2, 3].map(n => r(2 + n) < .8 ? pick(home, r(6 + n)) : pick(MILD, r(6 + n))), melted = home === HOT && !isles && r(10) < .55, wet = !melted && !isles && (hollow || r(10) < (home === MILD ? .45 : .25))
  const airy = share([[2, 'none'], [4, 'thin'], [4, 'good'], [2, 'thick'], [2, 'storm'], [2, 'fog']], r(11)), odd = r(12) < .75 ? pick(ODD, r(13)) : null, rule = odd?.[0]
  const [low, high, halo, rim, mist] = pick(AIRS, r(14)), dark = sun.sun.dim, dye = pick(DYES, r(15)), thick = { none: .3, thin: 3, good: 4.6, thick: 8, storm: 7, fog: 4 }[airy], wind = rule === 'wind' ? 1 : { none: 0, storm: .9 }[airy] ?? .1 + r(16) * .3
  const life = airy === 'none' ? null : share([[4, null], [2, 'herd'], [2, 'bloom'], [2, 'ruins'], [wet ? 2 : 0, 'sea']], r(17)), glow = !melted && r(18) < (dark ? .5 : .2) ? .7 + r(19) * .5 : 0
  const g = rule === 'light' ? .12 : rule === 'heavy' ? 1.5 : Math.round((.3 + r(20) * .75) * 100) / 100, air = { none: .03, thin: .35, good: .8, thick: 1.5, storm: 1.1, fog: .9 }[airy], aurora = airy !== 'none' && r(21) < (sun.sun.name === 'Blue sun' ? .5 : .2) ? 1 : 0
  const rgb = ground.map(k => BASE[k].map((v, n) => Math.round(Math.min(255, v * dye[n])))), all = [...new Set(ground)].slice(0, 2).map(k => LANDS[k]).join(', ')
  return {
    id: i, star: sun.id, far: i, seed: seed % 1e6, ground, air, g, low, high, halo, rim, hollow: hollow || isles, isles, rift: shape === 'rift', ring: shape === 'ring' ? 1 : 0, twin: shape === 'twin' ? [...pick(DYES, r(22)).map((v, n) => v * [.5, .42, .5][n]), .42 + r(23) * .16] : null,
    sea: melted ? [0xf0702a, 14, 1.5] : wet ? [life === 'sea' ? 0x2fb0b0 : pick([0x2f6f9f, 0x3a5a8a, 0x3f8f84, 0x7a4a8a], r(24)), 20 + Math.round(r(25) * 16), life === 'sea' || hollow ? .95 : .2] : undefined, cap: home === COLD ? .8 : home === HOT ? 0 : .3,
    mist: ground.map((k, n) => [mist, thick * (.8 + r(26 + n) * .4), wind]), sun: sun.sun.c, second: sun.twin ? 1 : 0, glow, aurora, low_: airy === 'fog' ? 1 : 0, dye, life, rule, stormy: airy === 'storm',
    odd: odd ? odd[1] : pick(['NOTHING AT ALL. ODD', 'IT SMELLS OF TOAST', 'NO ECHO', 'EVERY STONE IS WARM', 'YOUR SHADOW IS LATE'], r(30)), finds: [], map: [rgb[1], rgb[0], rgb[2], rgb[3]],
    rows: [['SHAPE', { solid: 'SOLID', hollow: 'ROUND. SOUNDS EMPTY', isles: 'IN PIECES. THEY FLOAT', ring: 'SOLID, WITH A RING', rift: 'SPLIT BY A CANYON', twin: 'ONE OF TWO. CLOSE' }[shape]], ['GROUND', melted ? 'LAVA, ' + LANDS[ground[0]] : all], ['AIR', { none: 'NONE', thin: 'THIN', good: 'GOOD ENOUGH', thick: 'THICK. GLIDES WELL', storm: 'STORMY', fog: 'FOG IN THE LOW PLACES' }[airy]],
      ['GRAVITY', g < .25 ? 'HARDLY ANY' : g < .55 ? 'UNDER HALF OF HOME' : g < .9 ? 'A LITTLE LESS' : g < 1.2 ? 'ABOUT HOME' : 'MORE THAN HOME'], ['LIGHT', sun.twin ? 'TWO SUNS' : dark ? 'RED DUSK, ALL DAY' : glow ? 'THE GROUND HELPS' : aurora ? 'LIGHTS IN THE SKY' : sun.sun.name.toUpperCase()], ['LIFE', { herd: 'SOMETHING DRIFTS', bloom: 'PLANTS. THEY ARE SHY', ruins: 'NOBODY. NOT ANY MORE', sea: 'THE SEA IS LIT' }[life] ?? 'NOTHING SEEN']],
    risk: melted ? 'Lava' : hollow ? 'A low roof' : isles ? 'Islands overhead' : airy === 'storm' ? 'Storms, and meteors' : 'Meteor showers', names: [0, 1, 2, 3, 4, 5].map(n => pick(CALLS, hash(seed, i, 960 + n))).filter((n, k, l) => l.indexOf(n) === k),
  }
}
// Somewhere level to land, and for a hollow one a hole wide enough to fly through
export const good = c => { const [x, z] = site(0, c); if (!calm(x, z, c)) return false; if (!c.hollow || c.isles) return true; const G = 14000; let m = 1e9; for (let i = 0; i < 40; i++) for (let k = 0; k < 40; k++) m = Math.min(m, gap(i * G / 40, k * G / 40, c)); return m < -900 }
export function make(seed, i = 1, sun = star(0), many = 3) { for (let n = 0; ; n++) { const c = draft(seed + n * 7919, i, sun, many); if (good(c) || n > 60) return c } }
const made = new Map()
export function system(id) { // its worlds, from 1 on like home's
  if (!id) return HOMES; if (made.has(id)) return made.get(id)
  const [x, y] = cellOf(id), n = 1 + Math.floor(roll(x, y, 905) * 4), seed = Math.floor(roll(x, y, 906) * 1e9), l = [null]; for (let i = 1; i <= n; i++) l.push(make(seed + i * 104729, i, star(id), n))
  if (made.size > 40) made.clear(); made.set(id, l); return l
}
// Where a station hangs or a colony stands, as one number: 1 to 4 are our own worlds (0 is above home, 5 above the moon), and every world of another star has one past those
const FAR = 5e5; export const placeOf = (id, i) => id ? (id + FAR) * 8 + i : i, starOf = p => p > 5 ? Math.floor(p / 8) - FAR : 0, worldOf = p => p > 5 ? p % 8 : p
export const isPlace = p => { const id = starOf(p); return Number.isInteger(p) && !!id && isStar(id) && !!system(id)[worldOf(p)] }
export const habitable = (id, i) => { const c = system(id)[i]; return !!c && !c.gas && c.air >= .3 && c.sea?.[0] !== 0xf0702a } // air to breathe, and ground that is not lava
export const landing = (id, i) => site(0, system(id)[i]).map(Math.round) // where a light goes if nobody has picked a spot
export const sky = { at: 0 } // which star the player is at
export function enter(id) { if (sky.at === id) return; sky.at = id; world.i = 0; WORLDS.splice(0, WORLDS.length, ...system(id)) } // its worlds take the place of the last one's. The moon stands in until one of them is picked
