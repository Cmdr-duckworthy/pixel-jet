import { Vector3 } from 'three'
import { W, H, camera } from './render.js'
import { surface, blockAt } from './world.js'
import { strip, CARRIER } from './height.js'
import { threat } from './threat.js'
import { quest } from './quests.js'
import { chaff, loaded, missileCount, AMMO, reel, sel, swapping, salvoTargets, foes, player, news, helped, LOW } from './fx.js'

const hud = document.getElementById('hud')
let g = hud.getContext('2d')
// OX, OY: where the 640x360 cockpit art sits. safe: the area clear of the notch and home bar. box: the ammo reel, which touch.js makes tappable
export let OX = 0, OY = 0, scale = 1
export const hudParts = { get g() { return g }, swap(c) { const was = g; g = c; return was } } // lets rushhud.js draw with the same pens
export const safe = { l: 0, t: 0, r: 640, b: 360 }
export const box = { x: 0, y: 0, w: 0, h: 0 }
export function fitHud(width) {
  hud.width = W; hud.height = H; scale = width / W
  OX = Math.round((W - 640) / 2); OY = (W < H ? Math.round(H * .7) : H) - 360
  const p = getComputedStyle(document.getElementById('pad')), n = k => Math.round(parseFloat(p[k]) / scale) || 0
  safe.l = n('paddingLeft'); safe.t = n('paddingTop'); safe.r = W - n('paddingRight'); safe.b = H - n('paddingBottom')
}
const TINY = { // 3x5, one octal digit per row
  0: 75557, 1: 26227, 2: 71747, 3: 71717, 4: 55711, 5: 74717, 6: 74757, 7: 71111, 8: 75757, 9: 75717,
  A: 25755, B: 65656, C: 34443, D: 65556, E: 74647, F: 74644, G: 34553, H: 55755, I: 72227, J: 11152, K: 55655, L: 44447, M: 57755, N: 65555,
  O: 25552, P: 65644, Q: 25573, R: 65655, S: 34216, T: 72222, U: 55557, V: 55552, W: 55775, X: 55255, Y: 55222, Z: 71247, '-': '00700', '.': '00002', '/': 11244, ':': '02020', '+': '02720',
}
const BIG = { // 5x7, one hex byte per column, low bit on top
  0: '3E5149453E', 1: '00427F4000', 2: '4261514946', 3: '2141454B31', 4: '1814127F10', 5: '2745454539', 6: '3C4A494930', 7: '0171090503', 8: '3649494936', 9: '064949291E',
  A: '7E1111117E', B: '7F49494936', C: '3E41414122', D: '7F4141221C', E: '7F49494941', F: '7F09090901', G: '3E4149497A', H: '7F0808087F', I: '00417F4100', J: '2040413F01', K: '7F08142241', L: '7F40404040', M: '7F020C027F',
  N: '7F0408107F', O: '3E4141413E', P: '7F09090906', R: '7F09192946', S: '4649494931', T: '01017F0101', U: '3F4040403F', V: '1F2040201F', W: '3F4038403F', X: '6314081463', Y: '0708700807', '.': '0060600000', ':': '0036360000', '-': '0808080808', '+': '08083E0808', ',': '0050300000',
}
const GREEN = '#86f0a8', CREAM = '#f3e4cf', AMBER = '#e8b050', RED = '#d9542f', INK = '#110f1c', PANEL = '#39395a', EDGE = '#55597a', DEEP = '#242133', LABEL = '#a5a3b8'
export const px = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h) }
export function text(s, x, y, c = GREEN, align = 0, shadow = false) {
  s = String(s); x = Math.round(x - s.length * 4 * align / 2); y = Math.round(y)
  if (shadow) text(s, x + 1, y + 1, INK)
  g.fillStyle = c
  for (const ch of s) { const d = TINY[ch]; if (d) [...String(d)].forEach((r, j) => { for (let i = 0; i < 3; i++) if (r >> (2 - i) & 1) g.fillRect(x + i, y + j, 1, 1) }); x += 4 }
}
export function big(s, x, y, c = GREEN, align = 0, shadow = true) {
  s = String(s); x = Math.round(x - s.length * 6 * align / 2); y = Math.round(y)
  if (shadow) big(s, x + 1, y + 1, 'rgba(17,15,28,.6)', 0, false)
  g.fillStyle = c
  for (const ch of s) { const d = BIG[ch]; if (d) for (let i = 0; i < 5; i++) { const b = parseInt(d.substr(i * 2, 2), 16); for (let j = 0; j < 7; j++) if (b >> j & 1) g.fillRect(x + i, y + j, 1, 1) } x += 6 }
}
export function drawName(canvas, name) { // the game's name in the same pixel letters
  const live = g; canvas.width = name.length * 6; canvas.height = 8; g = canvas.getContext('2d')
  big(name, 1, 1, INK, 0, false); big(name, 0, 0, CREAM, 0, false); g = live
}
function line(x0, y0, x1, y1, c, dash = 0) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1)
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); if (n > 1200) return
  g.fillStyle = c
  for (let i = 0; i <= n; i++) if (!dash || i % (dash * 2) < dash) g.fillRect(Math.round(x0 + (x1 - x0) * i / (n || 1)), Math.round(y0 + (y1 - y0) * i / (n || 1)), 1, 1)
}
function disc(cx, cy, r, c) { g.fillStyle = c; for (let y = -r; y <= r; y++) { const w = Math.floor(Math.sqrt(r * r + r * .6 - y * y)); g.fillRect(cx - w, cy + y, w * 2 + 1, 1) } }
const polar = (x, y, a, r) => [x + Math.sin(a) * r, y - Math.cos(a) * r]
const hand = (x, y, a, r, c, from = 0) => line(...polar(x, y, a, from), ...polar(x, y, a, r), c)

const v = new Vector3(), d = new Vector3()
function toScreen(p) { v.copy(p).project(camera); return { x: (v.x + 1) * W / 2, y: (1 - v.y) * H / 2, ok: v.z < 1 } }
const project = toScreen, ray = (az, el) => d.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).multiplyScalar(500).add(camera.position)

// Static cockpit, drawn once: canopy bows, coaming, combiner glass, panels and dial faces
const GLASS = [228, 72, 413], SPEED = [143, 327], BALL = [193, 327], ALT = [243, 327], RPM = [[390, 318], [424, 318]], EGT = [[390, 352], [424, 352]], CLOCK = [471, 321], MAP = [319, 353]
const FX = 320, FY = 440, frame = document.createElement('canvas'); frame.width = 640 + FX * 2; frame.height = 360 + FY // room to spare for wide and tall screens
{
  const H = 360, live = g; g = frame.getContext('2d'); g.translate(FX, FY)
  for (let x = -FX; x < 640 + FX; x++) { const u = Math.abs(x - 319.5) / 320, y = Math.round(279 + 21 * u * u); px(x, y, 1, 1, '#b07a5c'); px(x, y + 1, 1, H, DEEP); px(x, y + 2, 1, 1, '#1d1a2c'); if (y + 13 < 300 && x % 3) px(x, y + 13, 1, 1, '#1d1a2c') }
  for (let i = -100 - FY; i <= 193; i++) for (const s of [0, 1]) { // canopy bows
    const x = Math.round(i < 0 ? -4 + i * .33 : -4 + 38 * (i / 138) ** .85), X = s ? 634 - x : x; px(X, 100 + i, 6, 1, DEEP); px(s ? X : X + 5, 100 + i, 1, 1, '#a8735c'); if (Math.abs(i) % 23 === 11) px(X + 2, 100 + i, 1, 1, LABEL)
  }
  for (const x of [GLASS[0], GLASS[2]]) { px(x, GLASS[1] + 6, 2, 202, INK); px(x === GLASS[0] ? x + 2 : x - 1, 252, 1, 28, EDGE) }
  px(GLASS[0] + 6, GLASS[1], 175, 1, INK); for (let i = 0; i < 6; i++) { px(GLASS[0] + i, GLASS[1] + 6 - i, 1, 2, INK); px(GLASS[2] + 1 - i, GLASS[1] + 6 - i, 1, 2, INK) }
  const panel = (x, y, w) => { px(x, y, w, H - y, PANEL); px(x, y, w, 1, EDGE); px(x, y, 1, H - y, EDGE); px(x + w - 1, y, 1, H - y, DEEP); for (const X of [x + 3, x + w - 5]) { px(X, y + 3, 2, 2, LABEL); px(X + 1, y + 4, 1, 1, INK) } }
  panel(3, 311, 68); panel(76, 298, 36); panel(116, 298, 154); panel(274, 298, 92); panel(371, 298, 71); panel(448, 298, 66); panel(519, 311, 118)
  const sw = (x0, n) => { for (let i = 0; i < n; i++) for (const y of [320, 336]) { const up = (i * 7 + y) % 3 > 0, x = x0 + i * 11; px(x, y, 4, 8, INK); px(x, y + (up ? 0 : 4), 4, 4, LABEL); px(x, y + (up ? 0 : 4), 4, 1, CREAM) } }
  sw(12, 5); sw(527, 3); sw(604, 3)
  text('THRUST', 94, 302, LABEL, 1); px(84, 310, 20, 41, INK); text('A', 106, 312, RED); text('B', 106, 319, RED)
  const dial = (x, y, r, ticks, from, to, red = 9) => { disc(x, y, r + 1, EDGE); disc(x, y, r, INK); for (let i = 0; i <= ticks; i++) { const a = from + (to - from) * i / ticks; line(...polar(x, y, a, r - 2), ...polar(x, y, a, r - (i % 2 ? 4 : 6)), i / ticks > red ? RED : CREAM) } }
  dial(...SPEED, 23, 16, -2.4, 2.4, .85); ['1', '3', '5', '7'].forEach((n, i) => { const [x, y] = polar(...SPEED, -1.8 + i * 1.2, 12); text(n, x - 1, y - 2, LABEL) }); text('KT', SPEED[0] + 1, 341, LABEL, 1)
  disc(...BALL, 24, EDGE); disc(...BALL, 23, INK)
  dial(...ALT, 23, 20, 0, Math.PI * 2); text('0', 242, 311, LABEL); text('2', 256, 322, LABEL); text('8', 227, 322, LABEL)
  px(279, 303, 82, 57, INK); text('MAP', 282, 305, AMBER); text('1.0NM', 341, 305, AMBER)
  text('RPM', 407, 300, LABEL, 1); text('EGT', 407, 335, LABEL, 1)
  for (const c of [...RPM, ...EGT]) dial(...c, 13, 8, -2.3, 2.3, .8)
  dial(...CLOCK, 18, 12, 0, Math.PI * 2); text('LOCAL', 493, 306, LABEL); px(492, 313, 21, 9, INK); text('TIME', 495, 325, EDGE)
  for (const x of [452, 484]) { px(x, 342, 27, 9, INK); px(x, 342, 27, 1, EDGE) }
  px(562, 316, 37, 44, '#242133'); px(562, 316, 37, 1, INK)
  g = live
}

// Ground radar: a fan of pixels ahead of the jet, repainted by a sweeping beam
const radar = document.createElement('canvas'); radar.width = 82; radar.height = 44
const rg = radar.getContext('2d'), fan = []
for (let y = 0; y < 44; y++) for (let x = 0; x < 82; x++) { const dx = x - 40.5, dy = 43 - y, r = Math.hypot(dx, dy), a = Math.atan2(dx, dy); if (r < 43 && r > 3 && Math.abs(a) < .85) fan.push({ x, y, r, a }) }
fan.sort((a, b) => a.a - b.a)
let beam = 0
const AMBERS = ['#1a100c', '#3a2214', '#6b4018', '#a86a24', '#e8b050', '#ffe9a0']
function sweep(f, heading) {
  for (let i = 0; i < 26; i++) {
    const p = fan[beam = (beam + 1) % fan.length], a = heading + p.a, x = f.pos.x + Math.sin(a) * p.r * 42, z = f.pos.z - Math.cos(a) * p.r * 42, h = surface(x, z)
    const slope = h - surface(x + 14, z), k = h <= 0 ? 0 : blockAt(x, h + 5, z) ? 4 + (p.x & 1) : Math.max(1, Math.min(5, Math.floor(1.5 + h / 130 + slope / 7)))
    rg.fillStyle = AMBERS[k]; rg.fillRect(p.x, p.y, 1, 1)
  }
}

// Pixel missiles for the reel, one per ammo type
const ICON = [
  ['      ##        ', ' ##   ####      ', '##############+ ', '################', '##############+ ', ' ##   ####      ', '      ##        '],
  ['##     ##       ', '####  ####      ', '############+++ ', '############++++', '############+++ ', '####  ####      ', '##     ##       '],
  [' ######+  ####+ ', '                ', '  #####+ ######+', '                ', ' ######+ #####+ ', '                ', '   ####+  ####+ '],
  ['##  ###  ##  ###', '  ####+    ####+', '##  ###  ##  ###', '                ', '  ##  ###  ##   ', '    ####+    +  ', '  ##  ###  ##   '], // stick of bombs
  ['                ', '########==####  ', '########==##### ', '########==######', '########==##### ', '########==####  ', '                '],
  ['##  ########    ', '############+   ', '==##########+++ ', '==##########++++', '==##########+++ ', '############+   ', '##  ########    '], // mortar bomb
  ['                ', '##    ===       ', '####  ===       ', '###########+++++', '####  ===       ', '##    ===       ', '                '], // rail dart
  ['   ####+    ####', '                ', ' ####+          ', '######+++ ===== ', ' ####+          ', '                ', '   ####+    ####'], // salvo
  [' ###+ ###+ ###+ ', '                ', '###+ ###+ ###+  ', '                ', ' ###+ ###+ ###+ ', '                ', '###+ ###+ ###+  '], // rockets
]
const TIP = [AMBER, RED, '#9eb6bc', '#a8c078']
// Little plan of the hull with the turret on it, so you can tell which way you are facing
function plan(f, x, y) {
  const a = Math.atan2(Math.sin(f.yaw - f.tYaw), Math.cos(f.yaw - f.tYaw)), c = Math.cos(a), s = Math.sin(a), at = (u, v) => [x + u * c - v * s, y + u * s + v * c]
  for (let pass = 1; pass >= 0; pass--) {
    const k = pass ? INK : LABEL, q = [[-6, -9], [6, -9], [6, 9], [-6, 9]].map(p => at(...p).map(v => v + pass))
    q.forEach((p, i) => line(...p, ...q[(i + 1) % 4], k)); line(...at(-3, -9).map(v => v + pass), ...at(3, -9).map(v => v + pass), pass ? INK : AMBER)
    disc(x + pass, y + pass, 3, pass ? INK : CREAM); line(x + pass, y + pass, x + pass, y - 14 + pass, pass ? INK : CREAM)
  }
}
const kmh = f => String(Math.round(f.speed * 1.1)).padStart(2, '0') + ' KPH'
function drawTank(f, hd, touch) {
  g.save(); g.translate(safe.l, safe.t); if (touch) g.scale(2, 2)
  if (touch) { big(kmh(f), 7, 7, CREAM); plan(f, 17, 34) } else { big(kmh(f), 10, 10, CREAM); text('HDG ' + String(hd).padStart(3, '0'), 10, 21, CREAM, 0, true); plan(f, 22, 44) }
  g.restore()
}
function drawSight(f, aim, hd) { // gunner's periscope
  const x0 = Math.max(96, 14 - OX), x1 = 639 - x0, y0 = 34, y1 = 318, L = -OX
  g.save(); g.translate(OX, OY)
  for (let y = -OY; y < H - OY; y++) { const d = Math.max(0, y0 - y, y - y1), k = Math.min(y - y0, y1 - y), c = d ? W : k < 40 ? Math.round(40 - Math.sqrt(1600 - (40 - k) ** 2)) : 0; if (d) px(L, y, W, 1, DEEP); else { px(L, y, x0 + c - L, 1, DEEP); px(x1 - c, y, W, 1, DEEP); px(x0 + c, y, 2, 1, INK); px(x1 - c - 2, y, 2, 1, INK) } }
  px(x0 + 40, y0, x1 - x0 - 80, 2, INK); px(x0 + 40, y1 - 1, x1 - x0 - 80, 2, INK)
  for (const x of [30, 600]) for (const y of [60, 180, 300]) { disc(x, y, 4, EDGE); disc(x, y, 2, INK) }
  const X = 320, Y = 180
  for (const s of [-1, 1]) { px(s < 0 ? X - 70 : X + 22, Y, 48, 1, INK); for (let i = 1; i < 5; i++) px(X + s * (22 + i * 11), Y - 3, 1, 7, INK) }
  for (let i = 1; i < 6; i++) px(X - 8 + i, Y + 12 + i * 11, 17 - i * 2, 1, INK); px(X, Y + 14, 1, 62, INK); px(X, Y, 1, 1, RED)
  const m = String(Math.round(aim.distanceTo(f.pos))); big('RANGE ' + (aim.distanceTo(f.pos) > 1700 ? '----' : m.padStart(4, '0')), x0 + 54, 300, AMBER); big(kmh(f), x1 - 103, 300, AMBER); big(String(hd).padStart(3, '0'), 321, 42, AMBER, 1)
  plan(f, 56, 182); g.restore()
}
function drawReel(inside, touch) { // beside the glass in the cockpit, top right outside. On phones it is twice the size, one row deep, top left in the cockpit, and is itself the swap control
  const s = touch ? 2 : 1, up = W < H, x = 0, y = 0, w = 96, h = touch ? 22 : 46, lit = swapping > 0
  if (inside && !touch) { box.x = OX + 432; box.y = OY + 196 }
  else if (inside) { box.x = safe.l + 14; box.y = safe.t + 12 / scale }
  else { box.x = safe.r - (w + (touch ? 5 : 10)) * s - (touch && !up ? 116 / scale : 0); box.y = safe.t + (!touch ? 10 : (up ? 66 : 12) / scale) }
  box.w = w * s; box.h = h * s
  const j = lit ? Math.round(Math.sin(swapping * 90) * 1.5) : 0
  g.save(); g.translate(Math.round(box.x), Math.round(box.y)); g.scale(s, s); g.translate(0, j)
  px(x - 3, y - 3, w + 6, h + 6, INK); px(x - 2, y - 2, w + 4, h + 4, lit ? AMBER : EDGE); px(x - 1, y - 1, w + 2, h + 2, INK)
  g.beginPath(); g.rect(x, y, w, h); g.clip()
  for (let k = Math.floor(reel.pos) - 1; k <= reel.pos + 2; k++) { // slots curve away like a drum
    const a = (k - reel.pos) * .95; if (Math.abs(a) > 1.5) continue
    const L = AMMO.length, n = ((k % L) + L) % L, Y = y + h / 2 + Math.sin(a) * 25, s = Math.cos(a), hh = 11 * s
    px(x, Y - hh, w, hh * 2, s > .9 ? '#4e4e6a' : s > .6 ? PANEL : DEEP); px(x, Y - hh, w, 1, s > .6 ? '#8b8396' : EDGE); px(x, Y + hh - 1, w, 1, INK)
    if (s < .45) continue
    ICON[AMMO[n].icon].forEach((row, r) => { for (let i = 0; i < 16; i++) if (row[i] !== ' ' && row[i]) px(x + 6 + i, Y + (r - 3) * s, 1, 1, row[i] === '+' ? TIP[AMMO[n].tip] : row[i] === '=' ? AMBER : s > .9 ? CREAM : LABEL) })
    if (s > .75) big(AMMO[n].name, x + 28, Y - 3, s > .9 ? CREAM : EDGE, 0, false)
    if (s > .9) for (let i = 0; i < 6; i++) px(x + 68 + i % 6 * 4 + 1, Y - 3, 2, 7, i < missileCount() ? TIP[AMMO[n].tip] : INK)
  }
  for (const X of [x, x + w - 3]) for (let i = 0; i < 6; i++) { const Y = y + ((i * 9 - reel.pos * 26) % 54 + 54) % 54 - 4; px(X, Y, 3, 4, '#a5a3b8') } // sprocket teeth
  g.restore()
}
const cs = new Vector3(), home = { p: new Vector3(), tag: 'REPAIR' }
const name = (e, km, x, y, c) => e.name ? text(e.name + ' ' + km, x, y, c, 1, true) : e.tag ? big(e.tag + ' ' + km, x, y, c, 1) : text(km, x, y, c, 1, true)
function bracket(q, r, a, k, c) { // four corners round a target
  const C = [0, 1, 2, 3].map(i => [q.x + Math.cos(a + i * Math.PI / 2 + Math.PI / 4) * r * 1.4, q.y + Math.sin(a + i * Math.PI / 2 + Math.PI / 4) * r * 1.4])
  C.forEach(([x, y], i) => { for (const [u, v] of [C[(i + 1) % 4], C[(i + 3) % 4]]) { line(x + 1, y + 1, x + (u - x) * k + 1, y + (v - y) * k + 1, INK); line(x, y, x + (u - x) * k, y + (v - y) * k, c) } })
}
function drawTargets(f, seeker, inside, t) {
  const T = seeker.target, S = salvoTargets(f.mount), marks = foes.map(e => [e, e.friend ? CREAM : RED])
  if (player.hp < LOW) { const s = strip(f.pos.x, f.pos.z); home.p.set(s.x, surface(s.x, s.z) + 6, s.z); if (!f.tank && cs.set(CARRIER.x, CARRIER.y + 6, CARRIER.z).distanceTo(f.pos) < home.p.distanceTo(f.pos)) home.p.copy(cs); marks.push([home, GREEN]) }
  if (quest.stage && quest.stage !== 'bye') marks.push([quest.mark, '#fffdf5'])
  for (const [e, RED] of marks) {
    cs.copy(e.p).applyMatrix4(camera.matrixWorldInverse); const q = project(e.p), km = (e.p.distanceTo(f.pos) / 1000).toFixed(1)
    if (cs.z < 0 && q.x > 12 && q.x < W - 12 && q.y > 12 && q.y < (inside ? OY + 268 : H - 20)) {
      if (S.includes(e)) bracket(q, 9, Math.PI / 4, .5, RED)
      else if (e !== T) for (let i = 0; i < 4; i++) px(q.x - 3 + i, q.y - 16 + i, 7 - i * 2, 1, RED)
      name(e, km, q.x + 1, q.y + 13, RED)
    } else { // arrow at the edge of the screen
      const a = Math.atan2(-cs.y, cs.x), x = W / 2 + Math.cos(a) * (W / 2 - 85), y = (inside ? OY + 145 : H / 2 - 10) + Math.sin(a) * (inside ? 110 : H / 2 - 70)
      for (let i = 0; i < 9; i++) { const s = (8 - i) * .5; line(x + Math.cos(a) * i - Math.sin(a) * s, y + Math.sin(a) * i + Math.cos(a) * s, x + Math.cos(a) * i + Math.sin(a) * s, y + Math.sin(a) * i - Math.cos(a) * s, RED) }
      if (S.includes(e)) bracket({ x: x + Math.cos(a) * 3, y: y + Math.sin(a) * 3 }, 9, Math.PI / 4, .5, RED)
      name(e, km, x - Math.cos(a) * (e.tag ? e.tag.length * 3 + 16 : 12), y - Math.sin(a) * 9 - 2, RED)
    }
  }
  if (!T) return
  cs.copy(T.p).applyMatrix4(camera.matrixWorldInverse); const q = project(T.p); if (cs.z > 0 || (inside && q.y > OY + 268)) return
  const done = seeker.lock === 1, r = done ? 9 : 26 - 17 * seeker.lock, a = done ? Math.PI / 4 : seeker.lock * Math.PI * 1.25, c = done ? RED : GREEN
  bracket(q, r, a, done ? .5 : .3, c)
  if (done && t % .3 < .2) big('LOCK', q.x + 1, q.y - r - 18, RED, 1)
}

// Being locked on to is amber and slow; a missile is red, pulses faster the closer it is, and an arrow by the middle shows where it comes from
function drawThreat(f, inside, touch, controller) {
  const T = threat, from = T.missile?.o.position ?? (T.lock > 0 ? T.by : null), word = f.tank ? 'SMOKE' : 'CHAFF'
  if (!touch && (from || chaff.ready < 1)) { const x = W / 2 - 34, y = inside ? OY + 256 : H - 24; px(x - 3, y - 3, 75, 11, INK); text(word, x, y, CREAM); px(x + 24, y, 42, 5, PANEL); px(x + 25, y + 1, 40 * chaff.ready, 3, chaff.ready < 1 ? AMBER : GREEN) }
  if (!from) return
  const hot = !!T.missile, c = hot ? RED : AMBER, on = T.beat > .35, cy = Math.round(inside ? OY + 145 : H * .5), wide = hot ? 3 + Math.round(T.beat * 4) : 1
  if (on || !hot) for (const [x, y, w, h] of [[0, 0, W, wide], [0, H - wide, W, wide], [0, 0, wide, H], [W - wide, 0, wide, H]]) px(x, y, w, h, c)
  cs.copy(from).applyMatrix4(camera.matrixWorldInverse); const a = Math.atan2(-cs.y, cs.x), R = Math.min(W, H) * .27, X = W / 2 + Math.cos(a) * R, Y = cy + Math.sin(a) * R, size = hot ? 17 : 10
  for (const [k, col] of [[1, INK], [0, on ? '#ffe9a0' : c]]) for (let i = 0; i < size; i++) { const s = (size - i) * .7; line(X + Math.cos(a) * i - Math.sin(a) * s + k, Y + Math.sin(a) * i + Math.cos(a) * s + k, X + Math.cos(a) * i + Math.sin(a) * s + k, Y + Math.sin(a) * i - Math.cos(a) * s + k, col) }
  const q = project(from); if (hot && cs.z < 0 && q.ok) for (const [u, w] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { px(q.x + u * 9 - (u < 0 ? 0 : 4), q.y + w * 9, 5, 2, c); px(q.x + u * 9, q.y + w * 9 - (w < 0 ? 0 : 4), 2, 5, c) }
  const s = hot ? 'MISSILE ' + Math.round(T.dist) : 'LOCKED ON', y = cy - R - 24, w = s.length * 6 + 9
  px(W / 2 - w / 2, y - 4, w, 15, INK); big(s, W / 2 + 1, y, on || !hot ? (hot ? '#ffe9a0' : AMBER) : RED, 1, false)
  if (hot && chaff.ready >= 1 && !touch) { const h = `${controller ? 'D-PAD UP' : 'V'} FOR ${word}`; px(W / 2 - h.length * 2 - 4, y + 13, h.length * 4 + 7, 9, INK); text(h, W / 2 + 1, y + 15, CREAM, 1) }
}
const TANK_KEYS = 'W/S DRIVE   A/D STEER   DRAG OR ARROWS AIM   SPACE GUNS   F FIRE   X SWAP AMMO   V SMOKE   C SIGHT   P MENU   R RESET'
const tankPad = ps => `L STICK DRIVE   R STICK AIM   ${ps ? 'R2/L2' : 'RT/LT'} FORWARD/BACK   ${ps ? 'L1/R1' : 'LB/RB'} SWAP AMMO   ${ps ? 'CROSS' : 'A'} GUNS   ${ps ? 'SQUARE' : 'X'} FIRE   D-PAD UP SMOKE   ${ps ? 'TRIANGLE' : 'Y'} SIGHT   ${ps ? 'OPTIONS' : 'MENU'} MENU`
const padKeys = ps => `L STICK FLY   ${ps ? 'R2/L2' : 'RT/LT'} THROTTLE   ${ps ? 'L1/R1' : 'LB/RB'} SWAP AMMO   ${ps ? 'CROSS' : 'A'} GUNS   ${ps ? 'SQUARE' : 'X'} FIRE   ${ps ? 'CIRCLE' : 'B'} BARREL ROLL   D-PAD UP CHAFF   ${ps ? 'TRIANGLE' : 'Y'} VIEW   ${ps ? 'OPTIONS' : 'MENU'} MENU`
const KEYS = 'W/S PITCH   A/D ROLL   E/Q THROTTLE   ARROWS YAW   2X A/D BARREL ROLL   SPACE GUNS   F FIRE   X SWAP AMMO   V CHAFF   C VIEW   P MENU   R RESET'
let sx = 0, sy = 0
export function drawHud({ f, input, view, seeker, aim, alive, t, muted, focused, touch, controller, floor, mark, going, room }) {
  g.clearRect(0, 0, W, H)
  const deg = 180 / Math.PI, az = Math.atan2(f.vel.x, -f.vel.z), hd = (Math.round(az * deg) + 360) % 360, blink = t % .4 < .24
  const pad = (n, l) => String(Math.max(0, Math.round(n))).padStart(l, '0'), kt = f.speed * 3, ft = f.pos.y * 3, agl = (f.pos.y - floor) * 3
  const inside = view > .55 && alive, slide = Math.round(Math.max(0, 1 - (view - .55) / .45) ** 2 * 150) // cockpit rises into place
  sweep(f, az)
  if (f.tank) { if (inside) drawSight(f, aim, hd); else if (alive) drawTank(f, hd, touch) }
  else if (inside) {
    g.save(); g.translate(OX, OY); const project = p => { const q = toScreen(p); q.x -= OX; q.y -= OY; return q }, dirAt = (az, el) => project(ray(az, el))
    // Heading tape
    for (let i = -34; i <= 34; i++) { const k = (hd + i + 360) % 360; if (k % 5 === 0) { px(320 + i * 2, 31, 1, k % 10 ? 2 : 4, GREEN); if (k % 10 === 0) text(pad(k / 10, 2), 321 + i * 2, 23, GREEN, 1, true) } }
    big(pad(hd, 3), 321, 40, GREEN, 1)
    // Horizon-locked chevrons, visible only through the combiner glass
    g.save(); g.translate(0, slide)
    px(GLASS[0] + 2, GLASS[1] + 1, 183, 208, 'rgba(36,33,70,.2)')
    g.save(); g.beginPath(); g.rect(GLASS[0] + 3, GLASS[1] + 2, 182, 206); g.clip()
    for (let p = -80; p <= 80; p += 10) {
      const e = p / deg, a = dirAt(az - .11, e), b = dirAt(az - .035, e), c = dirAt(az + .035, e), h = dirAt(az + .11, e), m = dirAt(az, e - .02)
      if (![a, b, c, h, m].every(q => q.ok)) continue
      line(a.x, a.y, b.x, b.y, GREEN, p < 0 ? 3 : 0); line(c.x, c.y, h.x, h.y, GREEN, p < 0 ? 3 : 0)
      if (p) { text(Math.abs(p), h.x + 4, h.y - 2) } else { line(b.x, b.y, m.x, m.y, GREEN); line(m.x, m.y, c.x, c.y, GREEN) }
    }
    const q = project(d.copy(f.vel).multiplyScalar(5).add(camera.position)) // flight path diamond
    if (q.ok) { line(q.x - 4, q.y, q.x, q.y - 4, GREEN); line(q.x, q.y - 4, q.x + 4, q.y, GREEN); line(q.x + 4, q.y, q.x, q.y + 4, GREEN); line(q.x, q.y + 4, q.x - 4, q.y, GREEN) }
    g.restore()
    for (let i = -5; i <= 5; i++) { px(256 - (i % 5 ? 0 : 3), 143 + i * 7 + kt % 10 * .7, i % 5 ? 3 : 6, 1, GREEN); px(383, 143 + i * 7 + ft % 50 * .14, i % 5 ? 3 : 6, 1, GREEN) }
    const box = (x, w, s) => { px(x, 137, w, 13, 'rgba(17,15,28,.45)'); px(x, 137, w, 1, GREEN); px(x, 149, w, 1, GREEN); px(x, 137, 1, 13, GREEN); px(x + w - 1, 137, 1, 13, GREEN); big(s, x + 3, 140, GREEN, 0, false) }
    box(234, 23, pad(kt, 3)); box(382, 28, pad(ft, 4)); big('KT', 235, 94); big('FT', 397, 94)
    big('G ' + f.g.toFixed(1), 235, 190); big('T ' + pad(f.throttle * 100, 2), 235, 200, f.throttle > .75 ? AMBER : GREEN); big('R ' + pad(agl, 1), 410 - (2 + pad(agl, 1).length) * 6, 190)
    for (let i = 0; i < 6; i++) px(235 + i * 5, 211, 3, 7, i < missileCount() ? GREEN : 'rgba(134,240,168,.25)')

    g.drawImage(frame, -FX, -FY); if (H - OY > 360) px(-OX, 360, W, H, DEEP)
    for (let i = 0; i < 9; i++) px(91, 348 - i * 4.4, 6, 1, i > 6 ? RED : EDGE); px(87, 348 - f.throttle * 36, 14, 3, CREAM); px(87, 350 - f.throttle * 36, 14, 1, LABEL)
    hand(...SPEED, -2.4 + Math.min(1, kt / 800) * 4.8, 17, CREAM); disc(...SPEED, 2, LABEL)
    // Attitude ball
    const pitch = Math.asin(d.set(0, 0, -1).applyQuaternion(f.q).y), sin = Math.sin(f.bank), cos = Math.cos(f.bank)
    for (let y = -20; y <= 20; y++) for (let x = -20; x <= 20; x++) if (x * x + y * y < 420) {
      const u = y * cos + x * sin - pitch * 26, w = x * cos - y * sin, bar = Math.round(u) % 6 === 0 && Math.abs(w) < (Math.round(u) % 12 ? 4 : 7)
      g.fillStyle = Math.abs(u) < .6 || (bar && Math.abs(u) < 18) ? '#f9f4f3' : u < 0 ? (u < -12 ? '#6f7fc0' : '#93a5d8') : u > 12 ? '#713a30' : '#906752'; g.fillRect(BALL[0] + x, BALL[1] + y, 1, 1)
    }
    px(BALL[0] - 9, BALL[1], 6, 1, AMBER); px(BALL[0] + 4, BALL[1], 6, 1, AMBER); px(BALL[0], BALL[1], 1, 1, AMBER)
    hand(...ALT, ft % 1000 / 1000 * Math.PI * 2, 18, CREAM); hand(...ALT, ft % 10000 / 10000 * Math.PI * 2, 10, AMBER); disc(...ALT, 2, LABEL)
    px(231, 332, 25, 9, '#55513f'); px(232, 333, 23, 7, INK); text(pad(ft, 5), 234, 334, '#ffe9a0')
    g.drawImage(radar, 279, 311)
    for (let i = -17; i <= 17; i++) for (const r of [23, 43]) { const [x, y] = polar(...MAP, i * .05, r); px(x, y, 1, 1, i % 2 ? AMBER : '#6b4018') }
    line(319, 352, ...polar(...MAP, fan[beam].a, 42), '#a86a24'); line(319, 352, 319, 311, AMBER, 2); px(318, 350, 3, 2, CREAM)
    for (const e of foes) { const dx = e.p.x - f.pos.x, dz = e.p.z - f.pos.z, r = Math.hypot(dx, dz) / 42, b = Math.atan2(dx, -dz) - az, k = Math.atan2(Math.sin(b), Math.cos(b)); if (r < 42 && Math.abs(k) < .85) { const [x, y] = polar(...MAP, k, r); px(x - 1, y - 1, 3, 3, e.friend ? CREAM : RED) } }
    const rev = .3 + f.throttle * .65
    RPM.forEach((c, i) => { hand(...c, -2.3 + (rev + i * .02) * 4.6, 9, CREAM); disc(...c, 1, LABEL); text(pad(rev * 100 + i * 2, 2), c[0] + 1, c[1] + 6, '#ffe9a0', 1) })
    EGT.forEach((c, i) => { hand(...c, -2.3 + (.2 + f.throttle * .7 + i * .03) * 4.6, 9, AMBER) })
    const now = new Date(), mm = now.getMinutes(), hh = now.getHours()
    hand(...CLOCK, (hh % 12 + mm / 60) / 6 * Math.PI, 9, AMBER); hand(...CLOCK, mm / 30 * Math.PI, 14, CREAM); hand(...CLOCK, now.getSeconds() / 30 * Math.PI, 13, RED); text(pad(hh, 2) + ':' + pad(mm, 2), 493, 315, '#ffe9a0')
    const low = f.vel.y < (f.gear ? -26 : -10) && agl / 3 / -f.vel.y < 2.5
    text('STALL', 466, 344, f.stalled && blink ? RED : EDGE, 1); text('LOW', 498, 344, low && blink ? RED : EDGE, 1)
    // Side stick
    sx += ((f.barrel > 0 ? f.barrelDir : input.roll) * 9 - sx) * .25; sy += (input.pitch * 5 - sy) * .25
    const X = Math.round(575 + sx), Y = Math.round(306 + sy)
    for (let i = 0; i < 18; i++) px(578 + sx * (1 - i / 18), Y + 22 + i * (353 - Y - 22) / 18, 5, 4, i % 4 ? '#303048' : EDGE)
    px(X - 1, Y - 1, 13, 26, INK); px(X, Y, 11, 24, '#4c495d'); px(X + 1, Y + 1, 3, 21, '#6f6e84'); px(X + 9, Y + 6, 2, 17, '#333045'); px(X + 3, Y + 3, 4, 4, RED); px(X + 3, Y + 3, 4, 1, '#f08a50'); px(X + 8, Y + 10, 2, 3, AMBER); for (let i = 0; i < 3; i++) px(X + 1, Y + 13 + i * 3, 8, 1, '#333045')
    g.restore(); g.restore()
  } else if (alive && touch) { // just the two numbers: the slider already shows the throttle
    g.save(); g.translate(safe.l, safe.t); g.scale(2, 2); big(pad(kt, 3) + ' KT', 7, 7, CREAM); big(pad(ft, 4) + ' FT', 7, 17, CREAM); g.restore()
  } else if (alive) {
    big(pad(kt, 3) + ' KT', 10, 10, CREAM); big(pad(ft, 4) + ' FT', 10, 21, CREAM); text('G ' + f.g.toFixed(1), 10, 32, CREAM, 0, true); text('HDG ' + pad(hd, 3), 34, 32, CREAM, 0, true)
    px(10, 41, 42, 4, INK); px(11, 42, f.throttle * 40, 2, f.throttle > .75 ? AMBER : CREAM)
  }
  const mid = W / 2 + 1, top = touch && W < H ? safe.t + 130 : inside ? OY + 58 : 58
  if (alive) {
    const p = project(aim), near = helped(f.mount, aim), c = near ? RED : inside ? '#f9f4f3' : '#f5c890' // corner brackets sit on the exact point weapons will hit
    if (p.ok && !(inside && p.y > OY + 270)) for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) for (let i = 0; i < 3; i++) { px(p.x + a * (6 - i), p.y + b * 6, 1, 1, c); px(p.x + a * 6, p.y + b * (6 - i), 1, 1, c) }
    if (f.tank) {} else if (f.stalled && blink) big('STALL', mid, top, RED, 1)
    else if (f.vel.y < (f.gear ? -26 : -10) && agl / 3 / -f.vel.y < 2.5 && blink) big('PULL UP', mid, top, RED, 1)
  }
  if (alive) { drawReel(inside, touch); drawTargets(f, seeker, inside, t); drawThreat(f, inside, touch, controller) }
  if (player.hp < 100 && alive) { const y = inside ? OY + (f.tank ? 288 : 226) : touch ? safe.t + (f.tank ? 100 : 56) : f.tank ? 66 : 50, x = inside ? OX + (f.tank ? Math.max(150, 68 - OX) : 235) : touch ? safe.l + 14 : 10; text('HULL', x, y, player.hp < 35 && blink ? RED : CREAM, 0, true); px(x + 18, y, 42, 5, INK); px(x + 19, y + 1, player.hp * .4, 3, player.hp < 35 ? RED : GREEN) }
  if (player.flash > 0) for (let i = 0; i < 14 * player.flash; i++) { g.fillStyle = `rgba(217,84,47,${.5 * player.flash * (1 - i / 14)})`; g.fillRect(i, i, W - 2 * i, 1); g.fillRect(i, H - 1 - i, W - 2 * i, 1); g.fillRect(i, i, 1, H - 2 * i); g.fillRect(W - 1 - i, i, 1, H - 2 * i) }
  if (going) { big('EJECT', mid, top, blink ? RED : '#ffe9a0', 1); if (!touch) text(controller ? controller[0] === 'P' ? 'CROSS' : 'A' : 'SPACE', mid, top + 11, CREAM, 1, true) }
  if (news.t > 0 && (news.t < 1.6 || blink)) big(news.text, mid, top + 16, AMBER, 1)
  if (f.wheels && !f.landed && !f.tank && alive) for (let i = 0; i < 3; i++) { px(mid - 13 + i * 9, top + 28, 7, 7, INK); px(mid - 12 + i * 9, top + 29, 5, 5, f.gear > .3 + i * .33 ? GREEN : EDGE) } // one lamp per wheel
  if (alive && mark) { const p = project(mark), n = project(d.set(0, 0, -300).applyQuaternion(f.q).add(f.pos)); if (p.ok && n.ok) { for (const k of [.3, .55, .8]) px(n.x + (p.x - n.x) * k - 1, n.y + (p.y - n.y) * k - 1, 2, 2, CREAM); disc(Math.round(p.x), Math.round(p.y), 4, INK); disc(Math.round(p.x), Math.round(p.y), 3, CREAM) } } // where the thumb is sending the jet
  if (!touch) {
  px(0, H - 7, W, 7, 'rgba(17,15,28,.88)'); text(controller ? (f.tank ? tankPad : padKeys)(controller[0] === 'P') + (f.spec.stovl ? '   D-PAD DOWN HOVER' : '') : f.tank ? TANK_KEYS : (f.spec.stovl ? KEYS.replace('2X A/D BARREL ROLL', 'H HOVER') : KEYS).replace('R RESET', room ? '4-6 SIGNAL' : 'R RESET'), 4, H - 6, LABEL)
  text(muted ? 'M MUTED' : 'M SOUND', W - 34, H - 6, muted ? RED : LABEL)
  }
  if (!focused) { const x = W / 2 - 50, y = H / 2 - 12; px(x, y, 100, 21, INK); px(x, y, 100, 1, AMBER); px(x, y + 20, 100, 1, AMBER); big(touch ? 'TAP TO PLAY' : 'CLICK TO PLAY', mid, y + 7, AMBER, 1) }
}
