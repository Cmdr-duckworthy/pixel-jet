// One cockpit per plane, each after the real one: the Su-27, the Gripen, the F-22, the F-35B, the SR-72 after the SR-71 and X-15, the Ag Cat, the P-51, the B-25, the A-10, the C-130J.
// An instrument draws its face once, into the frame, and returns what moves. Everything sits in the 640x360 art; an upright phone shows about x 140 to 500 of it.
import { units } from './units.js'
import { ROSTER } from './roster.js'
import { aloft, lunar } from './lunar.js'
import { world } from './worlds.js'
import { nameOf } from './scan.js'
import { Vector3, Mesh, PlaneGeometry, ShaderMaterial, CanvasTexture, NearestFilter, Vector2 } from 'three'
import { scene, H } from './render.js'
import { hudParts, OX, OY, runs, px, text, big, line, disc, polar, hand, GREEN, CREAM, AMBER, RED, INK, LABEL } from './hud.js'
import { surface, blockAt } from './world.js'
import { foes, mates, missileCount, AMMO, sel, kit } from './fx.js'

export const FX = 320, FY = 440 // room to spare round the art for wide and tall screens
const pad = (n, l) => String(Math.max(0, Math.round(n))).padStart(l, '0'), d = new Vector3()
let T // colours of the cockpit being drawn
const panel = (x, y, w) => { const h = 360 - y; px(x, y, w, h, T.panel); px(x, y, w, 1, T.edge); px(x, y, 1, h, T.edge); px(x + w - 1, y, 1, h, T.deep); for (const X of [x + 3, x + w - 5]) { px(X, y + 3, 2, 2, T.label); px(X + 1, y + 4, 1, 1, INK) } }
const screen = (x, y, w, h) => { px(x - 3, y - 3, w + 6, h + 6, T.edge); px(x - 2, y - 2, w + 4, h + 4, '#1d1a2c'); px(x, y, w, h, INK) }
function dial(x, y, r, ticks, from, to, red = 9) { disc(x, y, r + 1, T.edge); disc(x, y, r, INK); for (let i = 0; i <= ticks; i++) { const a = from + (to - from) * i / ticks; line(...polar(x, y, a, r - 2), ...polar(x, y, a, r - (i % 2 ? 4 : 6)), i / ticks > red ? RED : CREAM) } }
const switches = (x0, n) => { for (let i = 0; i < n; i++) for (const y of [320, 336]) { const up = (i * 7 + y) % 3 > 0, x = x0 + i * 11; px(x, y, 4, 8, INK); px(x, y + (up ? 0 : 4), 4, 4, T.label); px(x, y + (up ? 0 : 4), 4, 1, CREAM) } }
const keys = (x0, n) => { for (let i = 0; i < n; i++) for (const y of [321, 332, 343]) { px(x0 + i * 11, y, 8, 7, INK); px(x0 + i * 11, y, 8, 6, T.edge) } } // flat backlit buttons
function coaming(y, bend, rim) { for (let x = -FX; x < 640 + FX; x++) { const u = Math.abs(x - 319.5) / 320, Y = Math.round(y + bend * u * u); px(x, Y, 1, 1, rim); px(x, Y + 1, 1, 360, T.deep); px(x, Y + 2, 1, 1, '#1d1a2c') } }
function bows(w, rim, shape = i => i < 0 ? -4 + i * .33 : -4 + 38 * (i / 138) ** .85) { // both sides, from the coaming up; shape: how far in at each height
  for (let i = -100 - FY; i <= 195; i++) for (const s of [0, 1]) { const x = Math.round(shape(i)), X = s ? 640 - w - x : x; px(X, 100 + i, w, 1, T.deep); px(s ? X : X + w - 1, 100 + i, 1, 1, rim); if (Math.abs(i) % 23 === 11) px(X + (w >> 1) - 1, 100 + i, 1, 1, LABEL) }
}
const rim = ({ glass: [a, t, b], arch }) => { let was = 280; for (let x = a; x <= b; x++) { const y = top(x, a, t, b, arch); px(x, Math.min(y, was), 1, Math.abs(y - was) || 1, INK); was = y } px(b, was, 1, 280 - was, INK) }
const top = (x, a, t, b, arch) => t + Math.round(arch(Math.abs(x - (a + b) / 2) / ((b - a) / 2)))
export function tint({ glass: [a, t, b], arch = () => 0 }) { runs(b - a - 1, i => top(a + 1 + i, a, t, b, arch) + 1, (i, w, y) => px(a + 1 + i, y, w, 280 - y, 'rgba(36,33,70,.2)')) }
const consoles = f => { panel(3, 311, 68); f(12, 5); panel(76, 298, 36); panel(519, 311, 118) }

// Instruments
const metal = f => Object.assign(f, { metal: true }) // still there with the power out
function throttle() {
  text('THRUST', 94, 302, T.label, 1); px(84, 310, 20, 41, INK); text('A', 106, 312, RED); text('B', 106, 319, RED)
  return metal(s => { for (let i = 0; i < 9; i++) px(91, 348 - i * 4.4, 6, 1, i > 6 ? RED : T.edge); const y = 348 - (s.f.cut > 0 ? s.f.lever : s.f.throttle) * 36; px(87, y, 14, 3, CREAM); px(87, y + 2, 14, 1, LABEL) })
}
function speed(x, y, max = 800, names = [['1', .125], ['3', .375], ['5', .625], ['7', .875]], unit = 'KT', of = s => s.kt) {
  dial(x, y, 23, 16, -2.4, 2.4, .85); names.forEach(([n, u]) => { const [X, Y] = polar(x, y, -2.4 + u * 4.8, 12); text(n, X - 1, Y - 2, LABEL) }); text(unit, x + 1, y + 14, LABEL, 1)
  return s => { hand(x, y, -2.4 + Math.min(1, of(s) / max) * 4.8, 17, CREAM); disc(x, y, 2, LABEL) }
}
function altitude(x, y) {
  dial(x, y, 23, 20, 0, Math.PI * 2); text('0', x - 1, y - 16, LABEL); text('2', x + 13, y - 5, LABEL); text('8', x - 16, y - 5, LABEL)
  return s => { hand(x, y, s.ft % 1000 / 1000 * Math.PI * 2, 18, CREAM); hand(x, y, s.ft % 10000 / 10000 * Math.PI * 2, 10, AMBER); disc(x, y, 2, LABEL); px(x - 12, y + 5, 25, 9, '#55513f'); px(x - 11, y + 6, 23, 7, INK); text(pad(s.ft, 5), x - 9, y + 7, '#ffe9a0') }
}
function horizon(x, y, hw, hh, round = true, sky = ['#6f7fc0', '#93a5d8'], land = ['#906752', '#713a30']) { // attitude: a ball, or a flat screen
  if (round) { disc(x, y, hw + 4, T.edge); disc(x, y, hw + 3, INK) }
  return s => {
    const g = hudParts.g, pitch = Math.asin(d.set(0, 0, -1).applyQuaternion(s.f.q).y), sin = Math.sin(s.f.bank), cos = Math.cos(s.f.bank), k = hw * 1.3
    for (let j = -hh; j <= hh; j++) runs(hw * 2 + 1, i => {
      i -= hw; if (round && i * i + j * j >= hw * hw + hw) return
      const u = j * cos + i * sin - pitch * k, w = i * cos - j * sin, n = Math.round(u), bar = n % 6 === 0 && Math.abs(w) < (n % 12 ? 4 : 7)
      return Math.abs(u) < .6 || (bar && Math.abs(u) < 18) ? '#f9f4f3' : u < 0 ? sky[u < -12 ? 0 : 1] : land[u > 12 ? 1 : 0]
    }, (i, w, c) => { g.fillStyle = c; g.fillRect(x - hw + i, y + j, w, 1) })
    px(x - 9, y, 6, 1, AMBER); px(x + 4, y, 6, 1, AMBER); px(x, y, 1, 1, AMBER)
  }
}
const small = (x, y, at, c = CREAM, num) => { dial(x, y, 13, 8, -2.3, 2.3, .8); return s => { const v = at(s); hand(x, y, -2.3 + Math.max(0, Math.min(1, v)) * 4.6, 9, c); disc(x, y, 1, LABEL); if (num) text(pad(num(s), 2), x + 1, y + 6, '#ffe9a0', 1) } }
const rev = i => s => .3 + s.f.throttle * .65 + i * .02, revs = (x, y, i = 0) => small(x, y, rev(i), CREAM, s => rev(i)(s) * 100), heat = (x, y, i = 0) => small(x, y, s => .2 + s.f.throttle * .7 + i * .03, AMBER)
const lamp = (x, y, word, on, w = 24) => { px(x, y, w, 9, INK); px(x, y, w, 1, T.edge); const off = T.edge; return s => text(word, x + (w >> 1) + 1, y + 2, on(s) ? RED : off, 1) }
const warnings = (x, y, dx = 32, dy = 0) => { const a = lamp(x, y, 'STALL', s => s.f.stalled && s.blink), b = lamp(x + dx, y + dy, 'LOW', s => s.low && s.blink); return s => { a(s); b(s) } }
function stick(x, y, foot = 353) { // follows the hand
  return metal(s => {
    const X = Math.round(x + sx), Y = Math.round(y + sy)
    for (let i = 0; i < 18; i++) px(x + 3 + sx * (1 - i / 18), Y + 22 + i * (foot - Y - 22) / 18, 5, 4, i % 4 ? '#303048' : '#55597a')
    px(X - 1, Y - 1, 13, 26, INK); px(X, Y, 11, 24, '#4c495d'); px(X + 1, Y + 1, 3, 21, '#6f6e84'); px(X + 9, Y + 6, 2, 17, '#333045'); px(X + 3, Y + 3, 4, 4, RED); px(X + 3, Y + 3, 4, 1, '#f08a50'); px(X + 8, Y + 10, 2, 3, AMBER); for (let i = 0; i < 3; i++) px(X + 1, Y + 13 + i * 3, 8, 1, '#333045')
  })
}
const sideStick = () => { px(562, 316, 37, 44, '#242133'); px(562, 316, 37, 1, INK); return stick(575, 306) }
let sx = 0, sy = 0

// Ground radar: a fan of pixels ahead of the jet, repainted by a sweeping beam
const radar = document.createElement('canvas'); radar.width = 82; radar.height = 44
const rg = radar.getContext('2d'), fan = []
for (let y = 0; y < 44; y++) for (let x = 0; x < 82; x++) { const dx = x - 40.5, dy = 43 - y, r = Math.hypot(dx, dy), a = Math.atan2(dx, dy); if (r < 43 && r > 3 && Math.abs(a) < .85) fan.push({ x, y, r, a }) }
fan.sort((a, b) => a.a - b.a)
let beam = 0, inks, swept = 0
const AMBERS = ['#1a100c', '#3a2214', '#6b4018', '#a86a24', '#e8b050', '#ffe9a0'], GREENS = ['#0c1a12', '#143a24', '#1f6b3c', '#3fa862', '#86f0a8', '#d8ffe0'], GREYS = ['#242133', '#4c495d', '#686077', '#8b8396', '#c5cad6', '#fffdf5'], BLUES = ['#142850', '#24563f', '#3f8050', '#8fa860', '#d8c890', '#fffdf5']
export function sweep(f, heading, t) { // only while someone can see it; after a break the whole fan is painted at once
  const moon = aloft(f.pos.y), ramp = moon ? world.i ? AMBERS : GREYS : cockpitOf(f).ramp; if (inks !== ramp) { inks = ramp; rg.clearRect(0, 0, 82, 44) } // another jet, another screen
  const n = Math.abs(t - swept) > .1 ? fan.length : 26; swept = t; radar.rev = (radar.rev ?? 0) + 1
  for (let i = 0; i < n; i++) {
    const p = fan[beam = (beam + 1) % fan.length], a = heading + p.a, x = f.pos.x + Math.sin(a) * p.r * 42, z = f.pos.z - Math.cos(a) * p.r * 42, h = moon ? lunar(x, z) : surface(x, z)
    const slope = h - (moon ? lunar(x + 14, z) : surface(x + 14, z)), k = moon ? Math.max(1, Math.min(4, Math.round(2.4 + slope / 2))) : h <= 0 ? 0 : blockAt(x, h + 5, z) ? 4 + (p.x & 1) : Math.max(1, Math.min(5, Math.floor(1.5 + h / 130 + slope / 7)))
    rg.fillStyle = ramp[k]; rg.fillRect(p.x, p.y, 1, 1)
  }
}
function map(x, y, ramp, title = true) { // x, y: its top left corner, 82 wide, 57 high
  if (title) { px(x, y, 82, 57, INK); text('MAP', x + 3, y + 2, ramp[4]); text('1.0NM', x + 62, y + 2, ramp[4]) }
  const X = x + 40, Y = y + 50
  return s => {
    hudParts.g.drawImage(radar, x, y + 8)
    for (let i = -17; i <= 17; i++) for (const r of [23, 43]) { const [u, v] = polar(X, Y, i * .05, r); px(u, v, 1, 1, i % 2 ? ramp[4] : ramp[2]) }
    line(X, Y - 1, ...polar(X, Y, fan[beam].a, 42), ramp[3]); line(X, Y - 1, X, Y - 42, ramp[4], 2); px(X - 1, Y - 3, 3, 2, CREAM)
    for (const e of [...foes, ...mates]) { const dx = e.p.x - s.f.pos.x, dz = e.p.z - s.f.pos.z, r = Math.hypot(dx, dz) / 42, b = Math.atan2(dx, -dz) - s.az, k = Math.atan2(Math.sin(b), Math.cos(b)); if (r < 42 && Math.abs(k) < .85) { const [u, v] = polar(X, Y, k, r); px(u - 1, v - 1, 3, 3, !e.hot && (e.friend || e.wing) ? CREAM : RED) } }
  }
}
const bar = (x, y, w, v, c) => { px(x, y, w, 4, '#242133'); px(x, y, w * Math.max(0, Math.min(1, v)), 4, c) }
const engine = (x, y, c, two) => s => { // a page of bars
  for (let i = 0; i < (two ? 2 : 1); i++) { const Y = y + i * 14; text('RPM', x, Y, c); bar(x + 14, Y, 26, rev(i)(s), c); text(pad(rev(i)(s) * 100, 2), x + 43, Y, CREAM); text('EGT', x, Y + 7, c); bar(x + 14, Y + 7, 26, .2 + s.f.throttle * .7, s.f.throttle > .75 ? AMBER : c); text(pad(200 + s.f.throttle * 700, 3), x + 43, Y + 7, CREAM) }
}
const stores = (x, y, c, w) => () => { // what is left in the bays
  text(AMMO[sel].name, x + w / 2 + 1, y, CREAM, 1); const m = x + (w >> 1)
  for (const k of [-1, 1]) [[0, 8], [2, 14], [2, 19], [9, 28], [9, 31], [3, 31], [5, 36], [0, 36]].forEach(([u, v], i, a) => i && line(m + k * a[i - 1][0], y + a[i - 1][1], m + k * u, y + v, c))
  for (let i = 0; i < 6; i++) { const X = m + (i % 2 ? 1 : -1) * (14 + (i >> 1) * 5) - 1; px(X, y + 16, 3, 12, i < missileCount() ? AMBER : '#242133') }
}
const compass = (x, y, r, c) => s => { for (let i = 0; i < 36; i++) { const a = i * Math.PI / 18 - s.az; line(...polar(x, y, a, r), ...polar(x, y, a, r - (i % 3 ? 2 : 4)), c) } 'NESW'.split('').forEach((n, i) => { const [u, v] = polar(x, y, i * Math.PI / 2 - s.az, r - 8); text(n, u - 1, v - 2, CREAM) }); line(x, y - 4, x - 3, y + 3, c); line(x, y - 4, x + 3, y + 3, c); px(x, y - r - 2, 1, 3, AMBER) }

// glass: left, top, right and bottom of the head-up glass. No glass: the helmet shows the figures. figures false: only the dials do
export const COCKPITS = {
  // Painted turquoise, all round dials, a hooded radar, and the white line the stick is pushed to when spinning
  0: { T: { panel: '#3d7f7c', edge: '#62aaa2', deep: '#1f3b42', label: '#c4e0d4' }, ramp: GREENS, glass: [228, 72, 413], draw() {
    coaming(279, 21, '#5f9a90'); bows(9, '#5f9a90')
    const [a, t, b] = this.glass; for (const x of [a - 1, b - 2]) { px(x, t + 6, 4, 202, INK); px(x + 1, 230, 2, 50, T.edge) } px(a + 6, t, 175, 2, INK); for (let i = 0; i < 6; i++) for (const x of [a + i, b + 1 - i]) px(x, t + 6 - i, 1, 3, INK)
    consoles(switches); switches(527, 3); switches(604, 3); panel(116, 298, 192); panel(338, 298, 56); panel(398, 293, 116)
    px(309, 298, 28, 62, T.panel); px(319, 298, 7, 62, CREAM)
    text('RPM', 366, 300, T.label, 1); text('EGT', 366, 335, T.label, 1)
    px(400, 296, 86, 64, INK); px(398, 291, 90, 4, INK); px(399, 292, 88, 1, T.edge)
    return [throttle(), speed(168, 327), horizon(218, 327, 20, 20), altitude(268, 327), revs(352, 318), revs(380, 318, 1), heat(352, 352), heat(380, 352, 1), map(402, 300, GREENS), warnings(488, 304, 0, 13), stick(317, 326), sideless()]
  } },
  // Three tall green screens in a row over a short stick in the middle, and a wide glass
  1: { T: { panel: '#5b6478', edge: '#8089a0', deep: '#2b3142', label: '#c0c6d4' }, ramp: GREENS, glass: [217, 78, 424], arch: u => 26 * u ** 5, draw() {
    coaming(281, 17, '#8f9ab4'); bows(6, '#8f9ab4')
    rim(this)
    consoles(switches); switches(527, 3); switches(604, 3); panel(116, 298, 80); panel(200, 294, 240); panel(444, 298, 70)
    for (const x of [205, 287, 369]) { px(x - 1, 297, 68, 63, '#1d1a2c'); px(x, 298, 66, 62, INK); for (let i = 0; i < 5; i++) px(x + 4 + i * 13, 295, 7, 2, T.label) }
    text('RPM', 137, 301, T.label, 1); text('EGT', 175, 301, T.label, 1); text('MAP', 371, 300, GREEN); text('KT', 463, 303, T.label, 1); text(units.tall, 495, 303, T.label, 1)
    const g = GREENS, flat = horizon(238, 326, 30, 18, false, ['#1f6b3c', '#1f6b3c'], ['#143a24', '#143a24']), rose = compass(320, 330, 24, GREEN), m = map(361, 302, g, false)
    return [throttle(), revs(137, 325), heat(175, 325), s => { flat(s); text(pad(s.kt, 3), 208, 301); text(pad(s.ft, 5), 249, 301) }, s => { rose(s); text(pad(s.hd, 3), 290, 300) }, s => clip(369, 298, 66, 62, () => m(s)), small(462, 324, s => s.kt / 800), small(494, 324, s => s.ft % 10000 / 10000, AMBER), warnings(450, 341), stick(315, 340)]
  } },
  // One big square screen, two beside it, two little ones up by the keypad. A clear bubble with no frame at all, stick on the right
  4: { T: { panel: '#363843', edge: '#5c6070', deep: '#22232c', label: '#a5a8b4' }, ramp: BLUES, glass: [218, 84, 423], arch: u => 16 * u ** 8, draw() {
    coaming(282, 24, '#7d7f8c')
    rim(this)
    consoles(keys); keys(527, 3); keys(604, 3); panel(150, 302, 340)
    px(224, 279, 192, 26, T.panel); px(224, 279, 192, 1, T.edge); px(290, 281, 60, 23, INK) // keypad
    for (let i = 0; i < 5; i++) for (const y of [289, 297]) { px(292 + i * 11, y, 10, 6, T.edge); px(292 + i * 11, y, 10, 1, T.label) }
    screen(230, 283, 54, 17); screen(356, 283, 54, 17); screen(279, 309, 82, 51); screen(182, 309, 82, 51); screen(376, 309, 82, 51)
    const m = map(279, 302, BLUES, false), e = engine(384, 326, '#7cc7c4', true), flat = horizon(271, 291, 12, 8, false), low = lamp(357, 291, 'LOW', s => s.low && s.blink, 22), stall = lamp(381, 291, 'STALL', s => s.f.stalled && s.blink)
    return [throttle(), s => { flat(s); text('G ' + (s.f.space ? s.f.pulling ?? 1 : s.f.g).toFixed(1), 233, 285, CREAM); text('H ' + pad(s.hd, 3), 233, 293, CREAM) }, s => { text(s.clock, 384, 285, AMBER, 1); low(s); stall(s) }, s => clip(279, 309, 82, 51, () => m(s)), stores(182, 312, '#7cc7c4', 82), s => { text('ENGINES', 418, 313, CREAM, 1); e(s) }, sideStick()]
  } },
  // One screen right across, no glass: the helmet shows the figures wherever you look. A thick bow over the top, and a page for the lift fan
  5: { T: { panel: '#2b2c36', edge: '#4c4e5e', deep: '#1b1b24', label: '#9a9caa' }, ramp: BLUES, glass: null, draw() {
    coaming(284, 12, '#66687a')
    for (let x = -FX; x < 640 + FX; x++) { const u = Math.abs(x - 319.5) / 320, y = Math.round(6 + 100 * u ** 2.6); px(x, y, 1, 8 + u * 14, T.deep); px(x, y + 8 + u * 14, 1, 1, '#66687a') }
    consoles(keys); keys(527, 3); keys(604, 3); px(143, 294, 354, 66, T.edge); px(144, 295, 352, 65, '#1d1a2c'); px(148, 299, 344, 61, INK)
    px(148, 299, 344, 8, '#24304c'); for (const x of [233, 319, 405]) px(x, 307, 1, 53, T.edge)
    const m = map(235, 300, BLUES, false), e = engine(152, 311, '#7cc7c4'), ball = horizon(448, 333, 42, 26, false), st = lamp(415, 300, 'STALL', s => s.f.stalled && s.blink), lo = lamp(446, 300, 'LOW', s => s.low && s.blink)
    return [throttle(), s => { text(s.clock, 151, 301, CREAM); text('HDG ' + pad(s.hd, 3), 240, 301, CREAM); text('G ' + (s.f.space ? s.f.pulling ?? 1 : s.f.g).toFixed(1), 325, 301, CREAM); st(s); lo(s) }, s => { e(s); lift(s, 190, 336) }, s => clip(235, 307, 83, 53, () => m(s)), stores(321, 312, '#7cc7c4', 84), ball, sideStick()]
  } },
  // Black and full of dials, a windscreen split in two, three red read-outs instead of a glass, and a line of red light across it all that stays level
  6: { T: { panel: '#2c2833', edge: '#6a5560', deep: '#17141d', label: '#b8a598' }, ramp: AMBERS, glass: null, figures: false, draw() {
    px(316, -FY, 9, FY + 16, T.deep); px(316, -FY, 1, FY + 14, '#c8743c'); px(324, -FY, 1, FY + 14, '#6a5560')
    for (let x = -FX; x < 640 + FX; x++) { const u = Math.abs(x - 320) / 320, y = Math.round(14 + 78 * u ** 1.5 + (u > .8 ? (u - .8) ** 1.6 * 1700 : 0)), h = 9 + Math.max(0, u - .8) * 130; px(x, y, 1, h, T.deep); px(x, y + h, 1, 1, '#c8743c') }
    coaming(283, 26, '#c8743c'); consoles(switches); switches(527, 3); switches(604, 3); panel(116, 300, 96); panel(216, 296, 208); panel(428, 300, 86)
    px(262, 278, 116, 19, T.edge); px(263, 279, 114, 18, INK); ['KT', 'ALT', 'MACH'].forEach((n, i) => text(n, [282, 318, 358][i], 280, T.label, 1))
    text('RPM', 137, 303, T.label, 1); text('SKIN C', 183, 303, T.label, 1)
    return [throttle(), revs(137, 324), revs(137, 353, 1), small(183, 324, s => skin(s) / 1600, RED, skin), heat(183, 353),
      s => { big(pad(s.kt, 4), 271, 287, '#ff7a5c', 0, false); big(pad(s.ft, 5), 304, 287, '#ff7a5c', 0, false); big(mach(s).toFixed(2), 346, 287, '#ff7a5c', 0, false) },
      speed(243, 330, 12, [['3', .25], ['6', .5], ['9', .75]], 'MACH', mach), horizon(320, 330, 24, 24), altitude(397, 330), map(430, 303, AMBERS), warnings(386, 286, 27), sideStick(),
      s => { const k = Math.tan(Math.max(-1.3, Math.min(1.3, Math.abs(s.f.bank) > Math.PI / 2 ? s.f.bank - Math.sign(s.f.bank) * Math.PI : s.f.bank))), y = 330 + Math.max(-20, Math.min(20, s.pitch * 30)); for (let x = 116; x < 514; x++) { const Y = y - (x - 320) * k; if (Y > 300 && Y < 360) px(x, Y, 1, 1, 'rgba(255,80,60,.6)') } }]
  } },
  // Looking out between two wings over a fat round engine. A cream panel with a handful of dials, and nothing electric at all
  7: { T: { panel: '#cdbb92', edge: '#efe0bb', deep: '#6a4a34', label: '#5a3f38' }, ramp: AMBERS, glass: null, figures: false, draw() {
    px(-FX, -FY, 640 + FX * 2, FY + 17, '#d0922f'); px(-FX, 17, 640 + FX * 2, 2, '#9a6428'); px(-FX, 19, 640 + FX * 2, 1, INK); for (let x = 20 - FX; x < 640 + FX; x += 60) px(x, -FY, 1, FY + 17, '#b67d2a')
    for (const s of [-1, 1]) for (const [a, b, w] of [[196, 214, 5], [66, 104, 3]]) for (let y = 19; y < 290; y++) { const x = 320 + s * (a + (b - a) * (y - 19) / 260); px(x, y, w, 1, '#5a3f38'); px(x, y, 1, 1, '#8a6a58') }
    for (let x = -92; x <= 92; x++) { const y = Math.round(290 - 42 * Math.sqrt(1 - (x / 93) ** 2)); px(320 + x, y, 1, 60, Math.abs(x) % 31 === 15 ? '#a8382c' : '#d9482f'); px(320 + x, y, 1, 2, '#f08a60') } // the cowling
    coaming(284, 12, '#efe0bb'); consoles(switches); switches(527, 3); switches(604, 3); panel(116, 298, 398)
    text('RPM', 141, 301, T.label, 1); text('OIL', 175, 301, T.label, 1)
    return [throttle(), revs(141, 325), heat(175, 325), speed(218, 329, 300, [['1', .333], ['2', .667]]), horizon(274, 329, 20, 20), altitude(330, 329), magnetic(384, 329), warnings(418, 306), sideless(), stick(454, 330)]
  } },
  // A bush plane's cabin: cream door posts and a split windscreen under the wing, the long nose of the engine, one black panel of round dials, and the big throttle quadrant in the middle where both seats reach it
  16: { T: { panel: '#2b2a35', edge: '#6a6878', deep: '#cfc6b0', label: '#d8d2c4' }, ramp: BLUES, glass: null, figures: false, draw() {
    px(-FX, -FY, 640 + FX * 2, FY + 22, '#f4f1e4'); px(-FX, 22, 640 + FX * 2, 3, '#a8a49c'); px(-FX, 25, 640 + FX * 2, 1, INK) // the wing overhead
    for (const s of [-1, 1]) for (let y = 26; y < 288; y++) { const x = 320 + s * (208 + (y - 26) * .16); px(x - 5, y, 10, 1, y % 52 === 30 ? '#a8a49c' : T.deep); px(x - 5, y, 1, 1, '#fffdf5') }
    px(317, 26, 7, 236, T.deep); px(317, 26, 1, 236, '#fffdf5'); px(323, 26, 1, 236, '#a8a49c')
    for (let x = -76; x <= 76; x++) { const y = Math.round(287 - 30 * Math.sqrt(1 - (x / 77) ** 2)); px(320 + x, y, 1, 60, Math.abs(x) % 38 === 19 ? '#30567e' : '#3f6fa0'); px(320 + x, y, 1, 2, '#7aa6d0') } // the cowling
    coaming(284, 12, '#6a6878'); consoles(switches); switches(527, 3); switches(604, 3); panel(116, 297, 176); panel(348, 297, 166)
    px(294, 292, 52, 68, '#4a4a58'); px(294, 292, 52, 1, '#8a8894'); for (const x of [304, 318, 332]) px(x, 299, 4, 46, INK)
    text('RPM', 141, 301, T.label, 1); text('OIL', 497, 301, T.label, 1)
    const levers = s => { const v = s.f.cut > 0 ? s.f.lever : s.f.throttle; for (const [x, u, c] of [[304, v, INK], [318, .3 + v * .5, '#3f6fa0'], [332, .85, RED]]) { const y = 340 - u * 38; px(x + 1, y, 2, 344 - y, '#a5a3b8'); px(x - 2, y - 4, 8, 7, c); px(x - 2, y - 4, 8, 1, CREAM) } }
    return [throttle(), revs(141, 325), horizon(190, 329, 20, 20), speed(246, 329, 250, [['1', .4], ['2', .8]]), levers, altitude(376, 329), magnetic(432, 329), heat(497, 325), warnings(466, 344), stick(256, 336), sideless()]
  } },
  // Olive green and black, with the framed windscreen of an old fighter and a gunsight that is only a ring of light
  8: { T: { panel: '#3f4634', edge: '#68724a', deep: '#242a20', label: '#b9c090' }, ramp: GREENS, glass: null, figures: false, draw() {
    coaming(280, 20, '#8a9460'); bows(9, '#8a9460', i => 96 - 128 * ((i + 40) / 235))
    for (const s of [-1, 1]) for (let y = -FY; y < 283; y++) px(320 + s * (74 + y * .2), y, 4, 1, y % 40 === 20 ? '#68724a' : T.deep); px(236 + FY * .2, -FY, 168 - FY * .4, 5, T.deep)
    px(296, 262, 48, 20, INK); px(297, 263, 46, 1, T.edge); for (let i = 0; i < 40; i++) { const a = i / 20 * Math.PI; if (i % 10) px(...polar(320, 143, a, 26).map(Math.round), 1, 1, AMBER) }
    consoles(switches); switches(527, 3); switches(604, 3); panel(116, 298, 398)
    text('RPM', 141, 301, T.label, 1); text('OIL', 175, 301, T.label, 1)
    return [throttle(), revs(141, 325), heat(175, 325), speed(218, 329, 600, [['1', .167], ['2', .333], ['4', .667], ['5', .833]]), horizon(274, 329, 20, 20), altitude(330, 329), magnetic(384, 329), warnings(418, 306), sideless(), stick(454, 330)]
  } },
  // The front office of an old bomber: a wide greenhouse of flat panes, and two of every engine dial
  9: { T: { panel: '#6f6450', edge: '#978a6c', deep: '#3a3228', label: '#e0d0a8' }, ramp: AMBERS, glass: null, figures: false, draw() {
    coaming(281, 15, '#b8a680'); bows(8, '#b8a680')
    for (const s of [-1, 1]) for (let y = -FY; y < 284; y++) { px(320 + s * (104 + y * .12) - 2, y, 5, 1, y % 40 === 20 ? '#978a6c' : T.deep); px(320 + s * (104 + y * .12) - 2, y, 1, 1, '#b8a680') }
    px(-FX, 40, 640 + FX * 2, 5, T.deep); px(-FX, 45, 640 + FX * 2, 1, '#b8a680')
    consoles(switches); switches(527, 3); switches(604, 3); panel(116, 298, 398)
    text('RPM', 155, 301, T.label, 1); text('OIL', 207, 301, T.label, 1)
    return [throttle(), revs(141, 325), revs(169, 325, 1), heat(197, 325), heat(225, 325, 1), speed(268, 329, 400, [['1', .25], ['2', .5], ['3', .75]]), horizon(322, 329, 20, 20), altitude(376, 329), magnetic(430, 329), warnings(456, 306), sideless(), stick(484, 330)]
  } },
  // White shells round one wide sheet of dark glass with three pages on it: how fast against Mach 30, the way up from the ground to the station, and the map. Hardly a switch in sight
  14: { T: { panel: '#c9ccd6', edge: '#f4f2ee', deep: '#2b2d36', label: '#4a4c58' }, ramp: BLUES, glass: [208, 70, 433], arch: u => 34 * u ** 4, draw() {
    coaming(282, 16, '#f4f2ee'); bows(12, '#f4f2ee'); rim(this)
    panel(3, 311, 109); px(562, 316, 75, 44, '#8f95ab'); panel(116, 296, 398); screen(126, 300, 378, 60); px(255, 303, 1, 54, '#273663'); px(384, 303, 1, 54, '#273663'); for (let i = 0; i < 6; i++) px(14 + i * 9, 330, 5, 5, i % 3 ? '#8f95ab' : '#4f8cff')
    text('MACH', 131, 303, '#7197a5'); text('30', 239, 325, '#7197a5');
    const m = map(404, 302, BLUES, false), C = '#7fe8ff'
    return [throttle(), s => { big(mach(s).toFixed(1), 131, 312, CREAM, 0, false); bar(131, 325, 104, mach(s) / 30, C); text(s.f.retro > .05 ? 'REVERSE' : s.f.space ? 'THRUSTER' : 'ENGINES', 131, 335, s.f.retro > .05 ? AMBER : C); bar(131, 343, 104, s.f.throttle, s.f.throttle > .75 ? AMBER : C); text(AMMO[sel].name, 131, 351, CREAM); for (let i = 0; i < 6; i++) px(200 + i * 6, 350, 4, 7, i < missileCount() ? AMBER : '#242133') },
      s => { const moon = aloft(s.f.pos.y), far = s.f.pos.y > 130000; text(far ? 'FAR' : 'HALO', 264, 303, '#7197a5'); text(moon ? world.i ? nameOf(world.i).replace(/^(A NEW|THE) /, '').slice(0, 5) : 'MOON' : 'EARTH', 264, 351, '#7197a5'); for (let i = 0; i < 40; i++) px(286, 311 + i, 1, 1, i % 4 ? '#273663' : '#7197a5'); px(283, 309, 7, 2, CREAM); px(284, 350 - Math.min(41, s.ft / (moon ? 600000 : far ? 900000 : 333000) * 41), 5, 3, C); text('FT', 300, 311, '#7197a5'); text(pad(s.ft, 6), 315, 311, CREAM); text('KT', 300, 321, '#7197a5'); text(pad(s.kt, 5), 315, 321, CREAM); text('G', 300, 331, '#7197a5'); text(s.f.g.toFixed(1), 315, 331, CREAM) }, horizon(362, 330, 17, 20),
      s => clip(386, 302, 116, 57, () => m(s)), warnings(290, 344, 26), sideStick()]
  } },
  // Plain grey, two of every engine dial, a wide glass and a list of what hangs under the wings
  10: { T: { panel: '#565d64', edge: '#838b92', deep: '#262a31', label: '#c3c9c6' }, ramp: GREENS, glass: [222, 76, 419], arch: u => 12 * u ** 6, draw() {
    coaming(281, 19, '#8a9299'); bows(8, '#8a9299'); rim(this)
    consoles(switches); switches(527, 3); switches(604, 3); panel(116, 296, 80); panel(200, 299, 196); panel(400, 294, 114)
    px(118, 298, 76, 60, '#1d1a2c'); px(120, 300, 72, 56, INK)
    text('RPM', 418, 299, T.label, 1); text('ITT', 418, 334, T.label, 1)
    return [throttle(), stores(120, 303, GREEN, 72), speed(226, 329, 600, [['1', .167], ['2', .333], ['4', .667], ['5', .833]]), horizon(277, 329, 20, 20), altitude(328, 329), revs(417, 317), revs(446, 317, 1), heat(417, 351), heat(446, 351, 1), warnings(482, 306, 0, 13), stick(372, 334), sideless()]
  } },
  // The flight deck of a CL-415: yellow frames round big flat panes, engine levers that hang from the roof, and in the middle the one instrument that matters: how full the tanks are
  17: { T: { panel: '#3c3f4c', edge: '#6a6e80', deep: '#232530', label: '#c9c4b0' }, ramp: BLUES, glass: null, figures: false, draw() {
    coaming(283, 13, '#f0b850'); bows(9, '#d0922f')
    for (const s of [-1, 1]) for (let y = -FY; y < 286; y++) { const x = 320 + s * (112 + y * .1) - 4; px(x, y, 8, 1, y % 44 === 22 ? '#d0922f' : '#f0b850'); px(x, y, 1, 1, '#ffe0a0') }
    px(-FX, -FY, 640 + FX * 2, FY + 26, T.panel); px(-FX, 26, 640 + FX * 2, 4, '#d0922f'); for (const x of [298, 334]) { px(x, 6, 8, 40, INK); px(x + 1, 6, 6, 38, '#a5a3b8') }
    consoles(switches); switches(527, 3); switches(604, 3); panel(116, 296, 150); panel(272, 296, 96); panel(374, 296, 140); screen(280, 301, 80, 57)
    const levers = s => { const v = s.f.throttle; for (const x of [298, 334]) { px(x - 2, 44 - v * 22, 12, 9, RED); px(x - 2, 44 - v * 22, 12, 1, CREAM) } }
    return [throttle(), levers, speed(146, 329, 250, [['1', .4], ['2', .8]]), horizon(200, 329, 20, 20), altitude(246, 329), () => { text('WATER', 306, 303, CREAM, 1); const n = missileCount(); for (let i = 0; i < 6; i++) { px(286, 349 - i * 7, 68, 5, i < n ? '#7fe8ff' : '#242133'); if (i < n) px(286, 349 - i * 7, 68, 1, '#fffdf5') } }, revs(402, 325), revs(432, 325, 1), magnetic(476, 329), warnings(296, 285, 48), stick(204, 340), sideless()]
  } },
  // The flight deck of a C-130J: a wall of flat panes that reaches down past the panel, four square screens in a row, and one page that shows what is left in the hold
  13: { T: { panel: '#4a5046', edge: '#747c6a', deep: '#262a28', label: '#bcc4a8' }, ramp: GREENS, glass: null, figures: false, draw() {
    coaming(283, 13, '#98a088'); bows(9, '#98a088')
    for (const [a, k, w] of [[62, .05, 6], [160, .13, 8]]) for (const s of [-1, 1]) for (let y = -FY; y < 286; y++) { const x = 320 + s * (a + y * k) - w / 2; px(x, y, w, 1, y % 44 === 22 ? T.edge : T.deep); px(x, y, 1, 1, '#98a088') }
    px(-FX, -FY, 640 + FX * 2, FY + 30, T.panel); px(-FX, 30, 640 + FX * 2, 4, T.deep); px(-FX, 34, 640 + FX * 2, 1, '#98a088'); for (let x = 232; x < 410; x += 14) for (const y of [8, 19]) { px(x, y, 8, 7, INK); px(x + 2, y, 4, 4, (x + y) % 5 ? T.label : AMBER) }
    consoles(switches); switches(527, 3); switches(604, 3); panel(116, 294, 398); for (const x of [124, 220, 316, 412]) screen(x, 299, 88, 61)
    const flat = horizon(168, 332, 40, 26, false), m = map(319, 302, GREENS, false), four = [0, 1, 2, 3]
    return [throttle(), s => { flat(s); text(pad(s.kt, 3), 127, 300, CREAM); text(pad(s.ft, 5), 192, 300, CREAM) }, s => { text('ENGINES', 264, 301, CREAM, 1); for (const i of four) { const v = rev(i)(s), x = 227 + i * 21; px(x, 313, 9, 34, '#242133'); px(x, 347 - v * 33, 9, v * 33, v > .85 ? AMBER : GREEN); text(pad(v * 100, 2), x + 1, 351, CREAM) } },
      s => clip(316, 299, 88, 61, () => m(s)), () => { text(AMMO[sel].name, 457, 301, CREAM, 1); for (let i = 0; i < 6; i++) { const x = 419 + i % 3 * 26, y = 312 + (i / 3 | 0) * 23; px(x, y, 22, 19, T.edge); px(x + 1, y + 1, 20, 17, INK); if (i < missileCount()) { px(x + 4, y + 5, 14, 10, AMBER); px(x + 4, y + 9, 14, 1, '#8a5a28') } } }, warnings(240, 285, 134), stick(312, 340), sideless()]
  } },
  // The right-hand seat behind a tall windscreen, with the post between the two halves off to the left, a switch panel overhead, three screens and the cable's length in feet
  12: { T: { panel: '#3a3c48', edge: '#646779', deep: '#20212b', label: '#b4b7c4' }, ramp: BLUES, glass: null, figures: false, draw() {
    coaming(284, 11, '#8a8ea0'); for (const [a, k] of [[136, -.05], [540, .16]]) for (let y = -FY; y < 286; y++) { const x = a + y * k; px(x, y, 9, 1, T.deep); px(x, y, 1, 1, '#8a8ea0') }
    px(-FX, -FY, 640 + FX * 2, FY + 12, T.panel); px(-FX, 12, 640 + FX * 2, 2, T.edge); px(-FX, 14, 640 + FX * 2, 2, INK); for (let x = 250; x < 392; x += 12) { px(x, 3, 7, 6, INK); px(x + 2, 3, 3, 3, x % 36 ? T.label : '#e0592f') }
    consoles(switches); switches(527, 3); switches(604, 3); panel(116, 296, 398); for (const x of [150, 279, 408]) screen(x, 300, 82, 60)
    text('ROTOR', 392, 303, T.label, 1); text('CABLE', 255, 332, T.label, 1)
    const m = map(281, 302, BLUES, false), e = engine(156, 312, '#7cc7c4', true)
    return [throttle(), s => { text('ENGINES', 191, 303, CREAM, 1); e(s) }, s => clip(279, 300, 82, 60, () => m(s)), horizon(449, 330, 40, 28, false), s => { big(pad(s.kt, 3), 255, 306, '#7cc7c4', 1, false); text('KT', 255, 317, T.label, 1); big(pad(units.height((s.f.right ?? 0) * 45), 3), 255, 341, AMBER, 1, false) }, revs(384, 326), warnings(494, 306, 0, 13), stick(330, 340), sideless()]
  } },
}
const magnetic = (x, y) => { disc(x, y, 24, T.edge); disc(x, y, 23, INK); return compass(x, y, 21, CREAM) }
const mach = s => s.f.speed / 222
const skin = s => 20 + (mach(s) / 10) ** 2 * 1400 // air rubbing on the hull
const sideless = () => { px(562, 316, 37, 44, T.panel); switches(565, 3); return () => {} } // stick in the middle: more switches where the side one would be
const clip = (x, y, w, h, f) => { const g = hudParts.g; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); f(); g.restore() }
function lift(s, x, y) { // side view: the nozzle swings down and the fan spins up
  const c = '#7cc7c4', a = s.f.fan * 1.5; line(x - 32, y + 2, x - 20, y - 4, c); line(x - 20, y - 4, x + 16, y - 4, c); line(x - 32, y + 2, x - 20, y + 5, c); line(x - 20, y + 5, x + 16, y + 5, c); line(x + 16, y - 4, x + 16, y + 5, c)
  line(x + 16, y, x + 16 + Math.cos(a) * 11, y + Math.sin(a) * 11, AMBER); px(x - 12, y - 2, 9, 5, s.f.fan > .05 ? AMBER : '#242133'); if (s.f.fan > .05) for (let i = 0; i < 3; i++) px(x - 11 + i * 3, y + 7 + (s.t * 30 + i * 2) % 6, 1, 3, AMBER)
  if (s.f.hovering) text('HOVER', x - 38, y - 11, AMBER)
}

COCKPITS[18] = { ...COCKPITS[14], T: { panel: '#b8682c', edge: '#e8963c', deep: '#2b2d36', label: '#f3e4cf' } } // the Mule has the Starling's three pages in a truck's cabin
COCKPITS[20] = { ...COCKPITS[14], T: { panel: '#39395a', edge: '#6f6e84', deep: '#1c1a2b', label: '#f08a70' } } // and so does the Wren, in the dark
COCKPITS[21] = { ...COCKPITS[14], T: { panel: '#8a7460', edge: '#cdb79c', deep: '#2b2438', label: '#9fe0dc' } } // the Heron too, in cream and teal
COCKPITS[22] = { ...COCKPITS[14], T: { panel: '#4a5560', edge: '#8fa0a4', deep: '#1c1a2b', label: '#f0c860' } } // and the Peregrine
COCKPITS[29] = { ...COCKPITS[14], T: { panel: '#5f6a62', edge: '#a3ab9a', deep: '#232a26', label: '#bfe89a' } } // and the three made for one world
COCKPITS[30] = { ...COCKPITS[14], T: { panel: '#6a5638', edge: '#d9a43c', deep: '#20242c', label: '#fff3c0' } }
COCKPITS[31] = { ...COCKPITS[14], T: { panel: '#3a3038', edge: '#d9733c', deep: '#1c1a24', label: '#f0b850' } }
COCKPITS[34] = { ...COCKPITS[14], T: { panel: '#343846', edge: '#757e8a', deep: '#15141c', label: '#e08af0' } }
COCKPITS[32] = { ...COCKPITS[14], T: { panel: '#cfc6d8', edge: '#f4f1e4', deep: '#4a4460', label: '#4a4460' } }
COCKPITS[33] = { ...COCKPITS[14], T: { panel: '#5f5346', edge: '#b8905a', deep: '#2a2430', label: '#f0d8a0' } }
COCKPITS[35] = { ...COCKPITS[9], T: { ...COCKPITS[9].T, panel: '#2f7f7c', edge: '#6fb8ae', deep: '#1a3a40', label: '#e6f0e0' } } // Tupolev's blue-green
const made = {}
export const cockpitOf = f => COCKPITS[f.ride] ?? COCKPITS[0]
export function drawCockpit(s, input) { // s: the flight and its figures
  const C = cockpitOf(s.f); T = C.T
  const key = s.f.ride + units.tall; if (!made[key]) { const c = document.createElement('canvas'); c.width = 640 + FX * 2; c.height = 360 + FY; const live = hudParts.swap(c.getContext('2d')); hudParts.g.translate(FX, FY); made[key] = { c, parts: C.draw() }; hudParts.swap(live) }
  sx += ((s.f.barrel > 0 ? s.f.barrelDir : input.roll) * 9 - sx) * .25; sy += (input.pitch * 5 - sy) * .25
  s.pitch = Math.asin(d.set(0, 0, -1).applyQuaternion(s.f.q).y); const n = new Date(); s.clock = pad(n.getHours(), 2) + ':' + pad(n.getMinutes(), 2)
  hudParts.g.drawImage(made[key].c, -FX, -FY); made[key].parts.forEach((p, i) => { if ((!s.dark || p.metal) && !(s.f.sick && i % 3 === 0)) p(s) }) // sick: an old plane that has not been mended, see barns.js
  return C
}
// What the dashboard and the frame hide is never painted: their outline goes into the picture first, right in front of the eye, and everything behind it fails the depth test. Not with the sun in the picture: its rays are made from what is round it, hidden or not
export const behind = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({ colorWrite: false, uniforms: { t: { value: null }, off: { value: new Vector2() } },
  vertexShader: 'void main(){gl_Position=vec4(position.xy,-1.,1.);}',
  fragmentShader: `uniform sampler2D t;uniform vec2 off;void main(){ivec2 p=ivec2(floor(vec2(gl_FragCoord.x,-gl_FragCoord.y)+off));if(p.y<${360 + FY}&&texelFetch(t,p,0).a<1.)discard;gl_FragColor=vec4(0.);}` }))
behind.frustumCulled = behind.visible = false; behind.renderOrder = -9; scene.add(behind)
export function cover(f) { // false until the cockpit has been drawn once
  const m = made[f.ride + units.tall]; if (!m) return false
  if (!m.t) { m.t = new CanvasTexture(m.c); m.t.flipY = m.t.generateMipmaps = false; m.t.minFilter = m.t.magFilter = NearestFilter }
  const u = behind.material.uniforms; u.t.value = m.t; u.off.value.set(FX - OX, H - OY + FY); return true
}
// The planes out of the barns. A Camel is wood and brass, and the others are painted the way they were
COCKPITS[23] = { ...COCKPITS[7], T: { panel: '#7d5840', edge: '#b98f63', deep: '#4a3428', label: '#f0d594' } }
COCKPITS[24] = { ...COCKPITS[7], T: { panel: '#a8382c', edge: '#d9482f', deep: '#2b2438', label: '#f4f1e4' } }
COCKPITS[25] = { ...COCKPITS[8], T: { panel: '#242a2c', edge: '#7f9a78', deep: '#1b201e', label: '#d8e4d0' } }
COCKPITS[26] = { ...COCKPITS[9], T: { panel: '#39403c', edge: '#7d8878', deep: '#20261f', label: '#d8d2a0' } }
COCKPITS[27] = { ...COCKPITS[8], T: { panel: '#2b2c36', edge: '#6f8290', deep: '#1b1b24', label: '#e8d8a0' } }
for (const { ride, like, panel } of ROSTER) COCKPITS[ride] = { ...COCKPITS[like], T: { ...COCKPITS[like].T, panel } } // each at the dials of the plane it is most like
// The DeLorean's: a black binnacle, a three-spoke wheel and a radio in the middle. time: the Xtreme's, after a photo of the time machine's, with lit time circuits, coloured lamps overhead, loose wires and boxes
const wheel = (x, y, r) => metal(() => { // turns with the stick
  const k = sx * .07
  for (let a = -3.2; a <= 3.2; a += .03) { const [u, v] = polar(x, y, a, r); px(u - 4, v - 4, 9, 9, INK) }
  for (let a = -3.2; a <= 3.2; a += .03) { const [u, v] = polar(x, y, a, r); px(u - 3, v - 3, 7, 7, '#2b2a35'); px(u - 2, v - 3, 4, 1, '#686077') }
  for (const a of [-1.75, 1.75, 3.14]) for (let i = -3; i <= 3; i++) line(x + i, y, ...polar(x + i, y, a + k, r - 4), Math.abs(i) > 2 ? INK : '#3a3b45')
  disc(x, y, 13, INK); disc(x, y, 11, '#33323e'); for (const [u, c] of [[-7, '#3fa862'], [0, '#d9482f'], [4, '#d9482f']]) px(x + u, y - 2, 3, 5, c)
})
const wire = (c, ...p) => { for (let i = 2; i < p.length; i += 2) line(p[i - 2], p[i - 1], p[i], p[i + 1], c) }
const row = (y, word, colour, of, time) => { px(276, y, 92, 14, time ? '#8b929b' : '#1d1a2c'); px(277, y + 1, 90, 12, INK); if (time) px(279, y + 3, 20, 8, '#d9482f'); text(word, 281, y + 5, time ? CREAM : T.label); return s => big(of(s), 303, y + 3, colour, 0, false) }
const car = time => ({ T: { panel: '#2f3038', edge: '#6a6e80', deep: '#1c1c22', label: '#c9c4b0' }, ramp: AMBERS, glass: null, figures: false, draw() {
  coaming(281, 9, '#8b929b')
  px(-FX, -FY, 640 + FX * 2, FY + 12, T.deep); px(-FX, 12, 640 + FX * 2, 1, '#8b929b'); bows(13, '#686077', i => Math.round(Math.max(-20, 44 - i * .24))) // pillars wide apart and nearly upright, as in a car
  if (time) px(236, 12, 168, 19, INK) // the lamps overhead
  px(150, 272, 340, 88, T.panel); px(150, 272, 340, 2, '#8b929b'); px(160, 277, 112, 56, INK); px(162, 279, 108, 52, '#17141d') // binnacle
  panel(6, 306, 140); panel(494, 306, 140); switches(24, 6)
  px(276, 262, 92, 18, '#55597a'); px(278, 264, 88, 14, INK); for (const x of [288, 356]) { disc(x, 271, 5, '#c5cad6'); disc(x, 271, 2, INK) } px(300, 268, 44, 5, '#24563f') // the radio
  if (time) {
  px(374, 262, 24, 22, '#8b929b'); px(377, 265, 18, 16, '#e8b050'); px(379, 267, 14, 3, '#ffe9a0')
  px(404, 298, 44, 40, '#c5cad6'); px(408, 302, 36, 26, INK); for (let i = 0; i < 4; i++) { px(412 + i * 8, 305, 4, 20, '#c8743c'); px(412 + i * 8, 309, 4, 2, '#ffe9a0') } px(404, 332, 44, 6, '#d9482f') // relay under glass
  px(454, 308, 34, 34, '#a88a3c'); px(457, 311, 28, 10, INK); for (let x = 459; x < 484; x += 4) px(x, 313, 2, 6, '#55597a')
  for (const [c, o] of [['#d9482f', 0], ['#f0bc42', 3], ['#4f8cb8', 6]]) { wire(c, 372 + o, 285, 384 + o, 300, 380 + o, 322, 396, 344 + o, 450, 346 + o, 498, 330 + o); wire(c, 274 - o, 262, 262 - o, 274, 272 - o, 296) }
  for (let x = 300; x < 520; x += 4) { const y = 346 + Math.round(Math.sin((x - 300) / 70) * 6); px(x, y, 3, 8, '#8b8396'); px(x + 3, y + 1, 1, 6, INK) } // the hose
  }
  const fast = speed(190, 305, 95, [['20', .21], ['55', .58], ['85', .89]], 'MPH', s => s.kt / 7), rpm = speed(242, 305, 8, [['2', .25], ['4', .5], ['6', .75]], 'RPM', s => rev(0)(s) * 8)
  const lamps = metal(s => { for (let i = 0; i < 12; i++) px(241 + i * 13, 16 + (i % 2) * 2, 9, 9, kit.near !== null ? i < Math.floor(kit.near * 12) || i < kit.near * 12 && s.t % .5 < .25 ? '#86f0a8' : '#22352c' : i < (s.f.spec.won ?? 0) * 2 && (Math.floor(s.t * 3) + i * 5) % 7 > 1 ? ['#86f0a8', '#ffe9a0', '#ff6a4a'][i * 3 / 12 | 0] : '#3a2a30') })
  return [throttle(), fast, rpm,
    row(283, 'HDG', time ? '#ff6a4a' : CREAM, s => pad(s.hd, 3), time), row(298, time ? 'NOW' : 'TIME', time ? '#86f0a8' : CREAM, s => s.clock, time), row(313, units.tall, time ? '#ffd070' : CREAM, s => pad(s.ft, 5), time),
    s => { text(AMMO[sel].name, 323, 332, CREAM, 1) }, horizon(430, 278, 15, 15), heat(470, 292), warnings(162, 262, 28, 0), ...time ? [lamps] : [], wheel(214, 372, 50)]
} })
COCKPITS[66] = car(false); COCKPITS[67] = car(true)
COCKPITS[28] = { ...COCKPITS[10], T: { panel: '#4a4f45', edge: '#7a8270', deep: '#23261f', label: '#e0d8a8' } }
COCKPITS[19] = { ...COCKPITS[13], T: { panel: '#c9c4b0', edge: '#f3e4cf', deep: '#2f6a6e', label: '#110f1c' } } // the Albatross borrows the cargo plane's dials, in white
