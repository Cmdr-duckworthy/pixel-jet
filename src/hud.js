import { MOON, aloft, under as buried } from './lunar.js'
import { DEEP as CAVE } from './worlds.js'
import { era } from './eras.js'
import { front } from './frontline.js'
import { base } from './front.js'
import { Vector3 } from 'three'
import { W, H, camera } from './render.js'
import { surface } from './world.js'
import { strip, CARRIER } from './height.js'
import { units } from './units.js'
import { veil } from './harm.js'
import { nearestDock } from './roads.js'
import { threat } from './threat.js'
import { heat } from './heat.js'
import { focus, FULL } from './focus.js'
import { quest } from './quests.js'
import { race } from './races.js'
import { drawMinimap } from './minimap.js'
import { drawCanopy } from './canopy.js'
import { cockpitOf, drawCockpit, sweep, tint } from './cockpit.js'
import { chaff, loaded, missileCount, AMMO, reel, sel, swapping, salvoTargets, foes, player, news, helped, lead, LOW, glare, muzzle } from './fx.js'
import { saved } from './touch.js'

const hud = document.getElementById('hud')
// What goes on the glass is written down first. If it is word for word what is there already, the canvas is left alone, which saves a phone from sending it all again. A canvas that is painted anew and drawn from here has to count up its `rev`
const glass = hud.getContext('2d'), pen = {}; let said = [], there = []
for (const [k, { value }] of Object.entries(Object.getOwnPropertyDescriptors(CanvasRenderingContext2D.prototype))) if (!value) Object.defineProperty(pen, k, { set(v) { said.push(k, -1, v) } }); else if (typeof value === 'function') pen[k] = (...a) => { said.push(k, a.length, ...a, k === 'drawImage' ? a[0].rev : 0) }
pen.fillRect = (x, y, w, h) => { said.push('fillRect', 4, x, y, w, h, 0) } // nearly all of it
export const glassy = { n: 0 } // how often the canvas was painted
export function show() {
  if (g === glass) { there.length = 0; glassy.n++; return }
  if (said.length !== there.length || said.some((v, i) => v !== there[i])) {
    glassy.n++; for (let i = 0; i < said.length;) { const k = said[i], n = said[i + 1]; if (n < 0) { glass[k] = said[i + 2]; i += 3 } else { if (k === 'fillRect') glass.fillRect(said[i + 2], said[i + 3], said[i + 4], said[i + 5]); else glass[k](...said.slice(i + 2, i + 2 + n)); i += n + 3 } }
  }
  [said, there] = [there, said]; said.length = 0
}
let g = pen
// OX, OY: where the 640x360 cockpit art sits. safe: the area clear of the notch and home bar. box: the ammo reel, which touch.js makes tappable
export let OX = 0, OY = 0, scale = 1
export const hudParts = { get g() { return g }, swap(c) { const was = g; g = c; return was } } // lets rushhud.js draw with the same pens
export const safe = { l: 0, t: 0, r: 640, b: 360 }
export const box = { x: 0, y: 0, w: 0, h: 0 }
export function fitHud(width) {
  hud.width = W; hud.height = H; there.length = 0; scale = width / W
  OX = Math.round((W - 640) / 2); OY = (W < H ? Math.round(H * .7) : H) - 360
  const p = getComputedStyle(document.getElementById('pad')), n = k => Math.round(parseFloat(p[k]) / scale) || 0
  safe.l = n('paddingLeft'); safe.t = n('paddingTop'); safe.r = W - n('paddingRight'); safe.b = H - n('paddingBottom')
}
const TINY = { // 3x5, one octal digit per row
  0: 75557, 1: 26227, 2: 71747, 3: 71717, 4: 55711, 5: 74717, 6: 74757, 7: 71111, 8: 75757, 9: 75717,
  A: 25755, B: 65656, C: 34443, D: 65556, E: 74647, F: 74644, G: 34553, H: 55755, I: 72227, J: 11152, K: 55655, L: 44447, M: 57755, N: 65555,
  O: 25552, P: 65644, Q: 25573, R: 65655, S: 34216, T: 72222, U: 55557, V: 55552, W: 55775, X: 55255, Y: 55222, Z: 71247, '-': '00700', '.': '00002', ',': '00024', '/': 11244, ':': '02020', '+': '02720', '?': 71202, "'": 22000, '!': 22202,
}
const BIG = { // 5x7, one hex byte per column, low bit on top
  0: '3E5149453E', 1: '00427F4000', 2: '4261514946', 3: '2141454B31', 4: '1814127F10', 5: '2745454539', 6: '3C4A494930', 7: '0171090503', 8: '3649494936', 9: '064949291E',
  A: '7E1111117E', B: '7F49494936', C: '3E41414122', D: '7F4141221C', E: '7F49494941', F: '7F09090901', G: '3E4149497A', H: '7F0808087F', I: '00417F4100', J: '2040413F01', K: '7F08142241', L: '7F40404040', M: '7F020C027F',
  N: '7F0408107F', O: '3E4141413E', P: '7F09090906', R: '7F09192946', S: '4649494931', T: '01017F0101', U: '3F4040403F', V: '1F2040201F', W: '3F4038403F', X: '6314081463', Y: '0708700807', '.': '0060600000', ':': '0036360000', '-': '0808080808', '+': '08083E0808', ',': '0050300000', "'": '0000070000', '!': '00005F0000', '?': '0201510906',
}
// Every fillRect is a message to the graphics process on a phone, so neighbours of one colour go in one: f(from, how many, what) for each run of equal, non-empty steps
export function runs(n, at, f) { for (let i = 0, from = 0, was; i <= n; i++) { const v = i < n ? at(i) : undefined; if (i && v !== was) { if (was) f(from, i - from, was); from = i } was = v } }
const letters = (font, w, h, on) => Object.fromEntries(Object.entries(font).map(([ch, d]) => { // as few upright and level bars as either way gives
  const up = [], flat = []; for (let i = 0; i < w; i++) runs(h, j => on(d, i, j), (j, n) => up.push([i, j, 1, n])); for (let j = 0; j < h; j++) runs(w, i => on(d, i, j), (i, n) => flat.push([i, j, n, 1]))
  return [ch, up.length < flat.length ? up : flat]
}))
const SMALL = letters(TINY, 3, 5, (d, i, j) => String(d)[j] >> (2 - i) & 1), LARGE = letters(BIG, 5, 7, (d, i, j) => parseInt(d.substr(i * 2, 2), 16) >> j & 1)
export const GREEN = '#86f0a8', CREAM = '#f3e4cf', AMBER = '#e8b050', RED = '#d9542f', INK = '#110f1c', PANEL = '#39395a', EDGE = '#55597a', DEEP = '#242133', LABEL = '#a5a3b8'
export const px = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h) }
export function text(s, x, y, c = GREEN, align = 0, shadow = false) {
  s = String(s); x = Math.round(x - s.length * 4 * align / 2); y = Math.round(y)
  if (shadow) text(s, x + 1, y + 1, INK)
  g.fillStyle = c
  for (const ch of s) { for (const r of SMALL[ch] ?? []) g.fillRect(x + r[0], y + r[1], r[2], r[3]); x += 4 }
}
export function big(s, x, y, c = GREEN, align = 0, shadow = true) {
  s = String(s); x = Math.round(x - s.length * 6 * align / 2); y = Math.round(y)
  if (shadow) big(s, x + 1, y + 1, 'rgba(17,15,28,.6)', 0, false)
  g.fillStyle = c
  for (const ch of s) { for (const r of LARGE[ch] ?? []) g.fillRect(x + r[0], y + r[1], r[2], r[3]); x += 6 }
}
export function drawName(canvas, name) { // the game's name in the same pixel letters
  const live = g; canvas.width = name.length * 6; canvas.height = 8; g = canvas.getContext('2d')
  big(name, 1, 1, INK, 0, false); big(name, 0, 0, CREAM, 0, false); g = live
}
export function line(x0, y0, x1, y1, c, dash = 0) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1)
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); if (n > 1200) return
  g.fillStyle = c; const flat = Math.abs(x1 - x0) === n, x = i => Math.round(x0 + (x1 - x0) * i / (n || 1)), y = i => Math.round(y0 + (y1 - y0) * i / (n || 1))
  for (let i = 0, from = -1; i <= n + 1; i++) { // steps along the longer way that stay level in the other make one bar
    const on = i <= n && (!dash || i % (dash * 2) < dash)
    if (from >= 0 && (!on || (flat ? y(i) !== y(from) : x(i) !== x(from)))) { g.fillRect(Math.min(x(from), x(i - 1)), Math.min(y(from), y(i - 1)), flat ? i - from : 1, flat ? 1 : i - from); from = -1 }
    if (on && from < 0) from = i
  }
}
export function disc(cx, cy, r, c) { g.fillStyle = c; for (let y = -r; y <= r; y++) { const w = Math.floor(Math.sqrt(r * r + r * .6 - y * y)); g.fillRect(cx - w, cy + y, w * 2 + 1, 1) } }
export const polar = (x, y, a, r) => [x + Math.sin(a) * r, y - Math.cos(a) * r]
export const hand = (x, y, a, r, c, from = 0) => line(...polar(x, y, a, from), ...polar(x, y, a, r), c)

const v = new Vector3(), d = new Vector3()
export function toScreen(p) { v.copy(p).project(camera); return { x: (v.x + 1) * W / 2, y: (1 - v.y) * H / 2, ok: v.z < 1 } }
const project = toScreen, ray = (az, el) => d.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).multiplyScalar(500).add(camera.position)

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
  ['   ##   + + +   ', '######+ + + + + ', '######=+ + + + +', '######=+ + + + +', '######=+ + + + +', '######+ + + + + ', '   ##   + + +   '], // spray
  ['     #####      ', '    ############', '    ######      ', ' ############## ', '++++++++++++++++', '+=+=+=+=+=+=+=+ ', ' +++++++++++++  '], // tank
  ['  ############  ', '  #==#==#==#=#  ', '  ############  ', '  ##++++++++##  ', '  ##++++++++##  ', '  ############  ', '  #==#==#==#=#  '], // crate
  ['    +++##+++    ', '  +++######+++  ', ' ++##########++ ', '  #    ##    #  ', '    #  ##  #    ', '      ####      ', '       ##       '], // parachute
  ['+  ###          ', ' ++  ######==   ', '+  ###          ', '        ###     ', '+     ++  ######', ' ++     ###     ', '+  ++           '], // darts of light
  ['                ', '##              ', '####  +  +  +   ', '####============', '####  +  +  +   ', '##              ', '                '], // beam
  ['##  #######     ', '#############   ', '##==##########+ ', '##==##########++', '##==##########+ ', '#############   ', '##  #######     '], // one very big bomb
  ['       ##       ', '      ####      ', '     ######     ', '    ########    ', '    ##=#####    ', '     ##=###     ', '      ####      '], // a drop of water
  ['++     ++    ++ ', '  ##  +  ##  +  ', ' + #####  ##### ', '#######=+#####=+', ' + #####  ##### ', '  ##  +  ##  +  ', '++     ++    ++ '], // a dozen darts
  ['##   ===== =====', ' ##             ', '  ##++++++++++++', '####============', '  ##++++++++++++', ' ##             ', '##   ===== ====='], // lances of light
  ['     ======     ', '  ===      ===  ', ' ==  ++++++  == ', '==  ++    ++  ==', ' ==  ++++++  == ', '  ===      ===  ', '     ======     '], // a hole
  ['     ######     ', '   ##++++++##   ', '  ##++++++++##  ', '    ########    ', '      ####      ', '      ####      ', '   ==########== '], // a mushroom cloud
  ['         ++     ', '##      ++++    ', '####  ++####++  ', '======+++##+++  ', '####  ++####++  ', '##      ++++    ', '         ++     '], // a hole in the rock
]
const TIP = [AMBER, RED, '#9eb6bc', '#a8c078', '#7fe8ff']
// Little plan of the hull with the turret on it, so you can tell which way you are facing
function plan(f, x, y) {
  const a = Math.atan2(Math.sin(f.yaw - f.tYaw), Math.cos(f.yaw - f.tYaw)), c = Math.cos(a), s = Math.sin(a), at = (u, v) => [x + u * c - v * s, y + u * s + v * c]
  const ship = f.spec.ship, hull = ship ? [[-4, -9], [0, -17], [4, -9], [4, 13], [-4, 13]] : [[-6, -9], [6, -9], [6, 9], [-6, 9]]
  for (let pass = 1; pass >= 0; pass--) {
    const k = pass ? INK : LABEL, q = hull.map(p => at(...p).map(v => v + pass))
    q.forEach((p, i) => line(...p, ...q[(i + 1) % q.length], k)); if (!ship) line(...at(-3, -9).map(v => v + pass), ...at(3, -9).map(v => v + pass), pass ? INK : AMBER)
    disc(x + pass, y + pass, 3, pass ? INK : CREAM); line(x + pass, y + pass, x + pass, y - 14 + pass, pass ? INK : CREAM)
  }
}
const knots = f => String(Math.round(f.speed * (f.spec.ship ? .75 : .6))).padStart(2, '0') + ' KT'
function drawTank(f, hd, touch) {
  g.save(); g.translate(safe.l, safe.t); if (touch) g.scale(2, 2)
  if (touch) { big(knots(f), 7, 7, CREAM); plan(f, 17, 34) } else { big(knots(f), 10, 10, CREAM); text('HDG ' + String(hd).padStart(3, '0'), 10, 21, CREAM, 0, true); plan(f, 22, 44) }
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
  const m = String(Math.round(aim.distanceTo(f.pos))); big('RANGE ' + (aim.distanceTo(f.pos) > 1700 ? '----' : m.padStart(4, '0')), x0 + 54, 300, AMBER); big(knots(f), x1 - 103, 300, AMBER); big(String(hd).padStart(3, '0'), 321, 42, AMBER, 1)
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
    ICON[AMMO[n].icon].forEach((row, r) => runs(16, i => row[i] !== ' ' && row[i], (i, w, c) => px(x + 6 + i, Y + (r - 3) * s, w, 1, c === '+' ? TIP[AMMO[n].tip] : c === '=' ? AMBER : s > .9 ? CREAM : LABEL)))
    if (s > .75) big(AMMO[n].name, x + 28, Y - 3, s > .9 ? CREAM : EDGE, 0, false)
    if (s > .9) for (let i = 0; i < (AMMO[n].one ? 1 : 6); i++) px(x + 68 + i % 6 * 4 + 1, Y - 3, 2, 7, i < missileCount() ? TIP[AMMO[n].tip] : INK)
  }
  for (const X of [x, x + w - 3]) for (let i = 0; i < 6; i++) { const Y = y + ((i * 9 - reel.pos * 26) % 54 + 54) % 54 - 4; px(X, Y, 3, 4, '#a5a3b8') } // sprocket teeth
  g.restore()
}
// Wanted: a tin plate that slides out from under the reel, with a hole for each star. They are punched on, work loose while nobody can see you, and drop off
const STAR = ['     #     ', '    +##    ', '    +##    ', '+++++######', ' +++++###- ', '  ++####-  ', '   +###-   ', '  +####--  ', '  ##- ##-  ', ' #-     #- ']
function drawHeat(touch, t) {
  if (heat.plate < .01) return
  const s = touch ? 2 : 1, w = 96, h = 18, y = Math.round((h + 5) * (heat.plate - 1)), beat = Math.floor(t * 5) % 2
  const aside = touch && W > H && box.x > W / 2 ? Math.max(0, box.x + (w + 3) * s - (safe.r - 178)) * Math.max(0, quest.rise) : 0 // makes room for the phone
  g.save(); g.translate(Math.round(box.x - aside), Math.round(box.y + box.h)); g.scale(s, s)
  g.save(); g.beginPath(); g.rect(-20, 3, w + 40, 60); g.clip(); g.translate(0, y + 5)
  for (const x of [10, w - 13]) px(x, -4, 3, 5, INK) // two straps up to the reel
  px(-3, 0, w + 6, h, INK); px(-2, 1, w + 4, h - 2, EDGE); px(-1, 2, w + 2, h - 3, PANEL); px(-1, h - 2, w + 2, 1, DEEP)
  for (const [x, on, c, hi] of [[1, beat, RED, '#ffb09a'], [w - 7, !beat, '#4f8cff', '#cfe0ff']]) { const lit = heat.seen && on; px(x, 4, 6, 10, INK); px(x + 1, 5, 4, 8, lit ? c : DEEP); if (lit) px(x + 1, 5, 2, 3, hi) }
  heat.pegs.forEach((_, i) => star(11 + i * 15, 4, () => INK))
  g.restore(); g.translate(0, y + 5)
  heat.pegs.forEach((p, i) => {
    if (!p.on && !p.fall) return
    const loose = p.on && i === heat.stars - 1 ? heat.slip : 0, x = 11 + i * 15 + Math.round(Math.sin(t * 31) * loose * 1.4)
    star(x, 3 + Math.round(p.y + loose * 3), c => c === '+' ? '#ffe9a0' : c === '-' ? '#a8702c' : AMBER)
  })
  g.restore()
}
const star = (x, y, c) => STAR.forEach((r, j) => runs(11, i => r[i] !== ' ' && r[i], (i, w, k) => px(x + i, y + j, w, 1, c(k))))
const cs = new Vector3(), home = { p: new Vector3(), tag: 'REPAIR' }
const name = (e, km, x, y, c) => { if (e.plate) { const w = (e.tag ? e.tag + ' ' + km : km).length * (e.tag ? 6 : 4); px(x - w / 2 - 3, y - 3, w + 4, 13, INK) } return e.name ? text(e.name + ' ' + km, x, y, c, 1, true) : e.tag ? big(e.tag + ' ' + km, x, y, c, 1) : text(km, x, y, c, 1, true) } // plate: readable against any sky
function bracket(q, r, a, k, c) { // four corners round a target
  const C = [0, 1, 2, 3].map(i => [q.x + Math.cos(a + i * Math.PI / 2 + Math.PI / 4) * r * 1.4, q.y + Math.sin(a + i * Math.PI / 2 + Math.PI / 4) * r * 1.4])
  C.forEach(([x, y], i) => { for (const [u, v] of [C[(i + 1) % 4], C[(i + 3) % 4]]) { line(x + 1, y + 1, x + (u - x) * k + 1, y + (v - y) * k + 1, INK); line(x, y, x + (u - x) * k, y + (v - y) * k, c) } })
}
const under = (x, y, m) => { const b = quest.box; return b && x > b[0] - m && x < b[2] + m && y > b[1] - m && y < b[3] + m } // the phone lies on top of whatever is there
// Where the next step of a boss is: a fat arrow with its tip at x, y, and a word on a dark plate, both twice as big on a phone
function step(x, y, a, touch) { const n = touch ? 20 : 12, c = Math.cos(a), s = Math.sin(a); for (const [o, col] of [[2, INK], [0, '#7ce0cc']]) for (let i = -o; i < n + o; i++) { const w = i * .62 + o; line(x - c * i - s * w, y - s * i + c * w, x - c * i + s * w, y - s * i - c * w, col) } }
function label(s, x, y, touch) { const k = touch ? 2 : 1, w = s.length * 6 + 5; g.save(); g.translate(Math.round(x - w * k / 2), Math.round(y)); g.scale(k, k); px(0, 0, w, 11, INK); big(s, 3, 2, '#7ce0cc', 0, false); g.restore() }
function drawTargets(f, seeker, inside, t, dock, signs, touch) { // signs: from the planet map. shy: no arrow when it is out of sight. pin: its number, or -1 for a place without one
  const T = seeker.target, S = salvoTargets(f.mount), marks = foes.map(e => [e, e.hot ? RED : e.friend || e.wing ? CREAM : e.cop && t % .5 < .25 ? '#6f9bff' : RED])
  if (player.hp < LOW && !era.on && !aloft(f.pos.y)) { const s = f.spec.ship ? nearestDock(Math.floor(f.pos.x / 480), Math.floor(f.pos.z / 480)).pier : front.on ? base(f.pos) : strip(f.pos.x, f.pos.z); home.p.set(s.x, surface(s.x, s.z) + 6, s.z); if (!f.tank && cs.set(CARRIER.x, CARRIER.y + 6, CARRIER.z).distanceTo(f.pos) < home.p.distanceTo(f.pos)) home.p.copy(cs); marks.push([home, GREEN]) }
  if (quest.stage && quest.stage !== 'bye' && quest.kind !== 'today') marks.push([quest.mark, '#fffdf5'])
  if (dock && !(!dock.boss && quest.stage && quest.mark.p.distanceTo(dock.p) < 3000)) marks.push([dock, '#7ce0cc'])
  if (race.active) marks.push([race.mark, AMBER])
  if (front.on && front.goal && Math.hypot(front.goal.x - f.pos.x, front.goal.z - f.pos.z) > 260) marks.push([front.mark, front.goal.own > 0 ? '#7ce0cc' : AMBER])
  if (era.on) for (const k of era.marks) marks.push([k, AMBER])
  for (const s of signs) marks.push([s, '#ff8fc8'])
  for (const [e, RED] of marks) {
    const twin = dock?.boss && e !== dock && e.p === dock.p // the step's own marker says where, this one only that it is locked on to
    if (e.p === quest.mark.p && e !== quest.mark || e.small) continue // one marker is enough, and a ship's small guns are too many to point at
    cs.copy(e.p).applyMatrix4(camera.matrixWorldInverse); const q = project(e.p), km = units.far(e.p.distanceTo(f.pos))
    if (cs.z < 0 && e.quiet && q.x > 0 && q.x < W && q.y > 0 && q.y < H) continue // a ring shows itself
    if (cs.z < 0 && q.x > 12 && q.x < W - 12 && q.y > 12 && q.y < (inside ? OY + 268 : H - 20) && !under(q.x, q.y + 13, e.tag ? e.tag.length * 3 : 8)) {
      if (S.includes(e)) bracket(q, 9, Math.PI / 4, .5, RED)
      else if (e.boss && e === dock) step(q.x, q.y - 12 - Math.abs(Math.sin(t * 4)) * 4, Math.PI / 2, touch)
      else if (e.pin) { const y = Math.round(q.y) - 9, x = Math.round(q.x); disc(x, y - 8, 7, INK); disc(x, y - 8, 6, RED); px(x - 1, y - 1, 3, 7, INK); px(x, y - 1, 1, 6, RED); if (e.pin > 0) text(String(e.pin), x + 1, y - 10, INK, 1); else disc(x, y - 8, 2, INK) } // the same as on the map
      else if (e !== T && !twin) for (let i = 0; i < 4; i++) px(q.x - 3 + i, q.y - 16 + i, 7 - i * 2, 1, RED)
      if (e.boss && e === dock) label(e.tag + ' ' + km, q.x, q.y + 13, touch); else if (!twin) name(e, km, q.x + 1, q.y + 13, RED)
    } else if (!e.shy && !twin) { // arrow at the edge of the screen
      const a = Math.atan2(-cs.y, cs.x); let x = W / 2 + Math.cos(a) * (W / 2 - 85), y = (inside ? OY + 145 : H / 2 - 10) + Math.sin(a) * (inside ? 110 : H / 2 - (W < H ? 150 : 70))
      if (y < low && Math.abs(x - W / 2) < 170) y = low
      if (under(x, y, 12)) { const b = quest.box; if (W < H) y = b[3] + 16; else x = b[0] > W / 2 ? b[0] - 16 : b[2] + 20 + (e.tag ? e.tag.length * 6 + 24 : 20) }
      if (e.boss && e === dock) { const k = touch ? 2 : 1, w = (e.tag.length + km.length + 1) * 3 * k + 8; step(x, y, a, touch); label(e.tag + ' ' + km, Math.max(w, Math.min(W - w, x - Math.cos(a) * (w + 14))), y - Math.sin(a) * 12 * k - 4 * k, touch); continue }
      for (let i = 0; i < 9; i++) { const s = (8 - i) * .5; line(x + Math.cos(a) * i - Math.sin(a) * s, y + Math.sin(a) * i + Math.cos(a) * s, x + Math.cos(a) * i + Math.sin(a) * s, y + Math.sin(a) * i - Math.cos(a) * s, RED) }
      if (S.includes(e)) bracket({ x, y }, 9, Math.PI / 4, .5, RED) // locked on to, without being in sight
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

// Seven pegs and nothing else, only while they drain or come back. A spent one drops out of its slot, a new one clicks in from above
function drawFocus(inside, touch) {
  if (focus.on) { const c = 'rgba(124,224,204,.22)'; px(0, 0, W, 3, c); px(0, H - 3, W, 3, c); px(0, 3, 3, H - 6, c); px(W - 3, 3, 3, H - 6, c) }
  if (focus.show <= 0) return
  const c = focus.on ? '#7ce0cc' : AMBER, x0 = Math.round(W / 2 - 20), y = inside ? OY + 250 : touch ? H - 26 : H - 58, P = focus.peg
  const peg = (x, y) => { px(x - 1, y - 1, 6, 9, INK); px(x, y, 4, 7, c); px(x, y, 4, 1, CREAM); px(x, y + 6, 4, 1, PANEL) }
  for (let i = 0; i < FULL; i++) {
    const x = x0 + i * 6, k = P?.i === i ? P.t / .3 : 1
    px(x, y + 5, 4, 2, INK)
    if (P?.i === i && P.out) peg(x, y + Math.round(k * k * 16)); else if (i < focus.seen) peg(x, y - Math.round((1 - Math.min(1, k * 3)) * 4))
  }
}

// A boss, step by step: its name, a pip for every step, what to do now, and a bar for how long or how much. It keeps clear of the reel and of the arrows
let low = 0 // the arrows at the edge stay under this
function drawTask(s, inside, touch, t) {
  low = 0; if (!s) return
  const k = touch ? 2 : 1, tall = touch && W < H, w = Math.max(s.goal.length * 6, s.name.length * 4 + s.of * 6 + 8) + 12, h = s.bar === undefined ? 23 : 28, c = s.hot ? AMBER : '#7ce0cc'
  const x = Math.round(tall || !touch ? W / 2 - w * k / 2 : Math.min(W / 2, (safe.l + 98 + box.x) / 2) - w * k / 2), y = tall ? safe.t + 164 : touch ? safe.t + 4 : inside ? OY + 33 : 4 // in the cockpit under the green lamps
  g.save(); g.translate(x, y); g.scale(k, k); px(0, 0, w, h, INK); px(0, 0, w, 1, c); text(s.name, 6, 4, LABEL)
  for (let i = 0; i < s.of; i++) px(w - 6 - (s.of - i) * 6, 4, 5, 5, i < s.n ? GREEN : i === s.n && t % .8 < .5 ? CREAM : PANEL)
  big(s.goal, w / 2 + 1, 12, s.hot && t % .4 > .28 ? CREAM : c, 1, false); if (h > 23) { px(6, 22, w - 12, 3, PANEL); px(6, 22, (w - 12) * Math.max(0, Math.min(1, s.bar)), 3, c) }
  g.restore(); low = y + h * k + 12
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
  const s = hot ? 'MISSILE ' + Math.round(T.dist) : 'LOCKED ON', y = Math.max(cy - R - 24, touch && !inside && W > H && heat.plate > .5 ? box.y + box.h + 54 : 0), w = s.length * 6 + 9
  px(W / 2 - w / 2, y - 4, w, 15, INK); big(s, W / 2 + 1, y, on || !hot ? (hot ? '#ffe9a0' : AMBER) : RED, 1, false)
  if (hot && chaff.ready >= 1 && !touch) { const h = `${controller ? 'D-PAD UP' : 'V'} FOR ${word}`; px(W / 2 - h.length * 2 - 4, y + 13, h.length * 4 + 7, 9, INK); text(h, W / 2 + 1, y + 15, CREAM, 1) }
}
const SHIP_KEYS = 'W/S ENGINES   A/D RUDDER   DRAG OR ARROWS AIM   SPACE GUNS   F BROADSIDE   X SWAP AMMO   V SMOKE   C SIGHT   H ASHORE   P MENU   R RESET'
const ROCKET_KEYS = 'E ENGINE   W/A/S/D LEAN   H DROP STAGE   ARROWS TURN   C BOOSTER CAMERA   P MENU   R NEW ROCKET'
const HELI_KEYS = 'W/S FORWARD/BACK   A/D TURN   E/Q UP/DOWN   ARROWS SIDEWAYS   H WINCH   SPACE GUNS   F FIRE   X SWAP AMMO   V CHAFF   C VIEW   P MENU   R RESET'
const CAR_KEYS = 'W/S DRIVE   A/D STEER   H LIFT OFF   SPACE GUNS   F FIRE   X SWAP AMMO   V CHAFF   C VIEW   P MENU   R RESET'
const TANK_KEYS = 'W/S DRIVE   A/D STEER   DRAG OR ARROWS AIM   SPACE GUNS   F FIRE   X SWAP AMMO   V SMOKE   C SIGHT   P MENU   R RESET'
const tankPad = ps => `L STICK DRIVE   R STICK AIM   ${ps ? 'R2/L2' : 'RT/LT'} FORWARD/BACK   ${ps ? 'L1/R1' : 'LB/RB'} SWAP AMMO   ${ps ? 'CROSS' : 'A'} GUNS   ${ps ? 'SQUARE' : 'X'} FIRE   D-PAD UP SMOKE   ${ps ? 'TRIANGLE' : 'Y'} SIGHT   ${ps ? 'OPTIONS' : 'MENU'} MENU`
const padKeys = ps => `L STICK FLY   ${ps ? 'R2/L2' : 'RT/LT'} THROTTLE   ${ps ? 'L1/R1' : 'LB/RB'} SWAP AMMO   ${ps ? 'CROSS' : 'A'} GUNS   ${ps ? 'SQUARE' : 'X'} FIRE   ${ps ? 'CIRCLE' : 'B'} BARREL ROLL   D-PAD UP CHAFF   ${ps ? 'L3' : 'LS'} FOCUS   ${ps ? 'TRIANGLE' : 'Y'} VIEW   ${ps ? 'OPTIONS' : 'MENU'} MENU`
const FOOT_KEYS = 'W/A/S/D WALK   MOUSE LOOK   SPACE JUMP   H OPEN, TALK, GET IN   P MENU', footPad = ps => `L STICK WALK   R STICK LOOK   ${ps ? 'CROSS' : 'A'} JUMP   D-PAD DOWN OPEN, TALK, GET IN   ${ps ? 'OPTIONS' : 'MENU'} MENU`
const WALK_KEYS = 'W/A/S/D TURN   SPACE MORE GAS   Q STOP   H REEL IN   P MENU', walkPad = ps => `L STICK TURN   ${ps ? 'R2' : 'RT'} MORE GAS   D-PAD DOWN REEL IN   ${ps ? 'OPTIONS' : 'MENU'} MENU`
const KEYS = 'W/S PITCH   A/D ROLL   E/Q THROTTLE   ARROWS YAW   2X A/D ROLL   SPACE GUNS   F FIRE   X AMMO   V CHAFF   SHIFT FOCUS   C VIEW   P MENU   R RESET'
let odSeen = 0, odAt = -9 // the overdrive step last drawn, and when it changed
export function drawHud({ f, input, view, seeker, aim, alive, t, muted, focused, touch, controller, floor, mark, going, room, out, dock, task, signs = [] }) { // out: on a spacewalk
  g = view > .55 && alive ? glass : pen; g.clearRect(0, 0, W, H) // in the cockpit some needle always moves, so there it goes straight on the glass
  const deg = 180 / Math.PI, az = Math.atan2(f.vel.x, -f.vel.z), hd = (Math.round(az * deg) + 360) % 360, blink = t % .4 < .24, dark = f.cut > .5 || f.cut > 0 && f.cut < .25 // the screens die with the power and catch once before they are back
  const pad = (n, l) => String(Math.max(0, Math.round(n))).padStart(l, '0'), kt = f.speed * 3, ft = units.height(f.pos.y - (aloft(f.pos.y) ? MOON + (buried(f.pos.y) ? CAVE : 0) : 0)), quick = f.speed > 222 ? '  M' + (f.speed / 222).toFixed(1) : '', agl = f.pos.y - floor
  const pull = (f.space ? f.pulling ?? 1 : f.g).toFixed(1), inside = view > .55 && alive, slide = Math.round(Math.max(0, 1 - (view - .55) / .45) ** 2 * 150) // cockpit rises into place
  if (inside && !f.tank) sweep(f, az, t)
  if (f.tank) { if (inside) drawSight(f, aim, hd); else if (alive && !f.spec.foot) drawTank(f, hd, touch) }
  else if (inside) {
    drawCanopy(g, f, t)
    const cab = cockpitOf(f), glass = cab.glass, low = f.vel.y < (f.gear ? -26 : -10) && agl / -f.vel.y < 2.5
    g.save(); g.translate(OX, OY); const project = p => { const q = toScreen(p); q.x -= OX; q.y -= OY; return q }, dirAt = (az, el) => project(ray(az, el))
    if (cab.figures !== false && !dark) { // heading tape
      for (let i = -34; i <= 34; i++) { const k = (hd + i + 360) % 360; if (k % 5 === 0) { px(320 + i * 2, 31, 1, k % 10 ? 2 : 4, GREEN); if (k % 10 === 0) text(pad(k / 10, 2), 321 + i * 2, 23, GREEN, 1, true) } }
      big(pad(hd, 3), 321, 40, GREEN, 1)
    }
    g.save(); g.translate(0, slide)
    if (cab.figures !== false && !dark) {
      // Horizon-locked chevrons, visible only through the glass, or anywhere ahead through a helmet
      const [x0, y0, x1] = glass ?? [200, 56, 440]
      if (glass) tint(cab)
      g.save(); g.beginPath(); g.rect(x0 + 3, y0 + 2, x1 - x0 - 3, 278 - y0); g.clip()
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
      box(234, 23, pad(kt, 3)); box(382, 28, pad(ft, 4)); big('KT', 235, 94); big(units.tall, 397, 94)
      big('G ' + pull, 235, 190); big('T ' + pad(f.throttle * 100, 2), 235, 200, f.throttle > .75 ? AMBER : GREEN); big('R ' + pad(units.height(agl), 1), 410 - (2 + pad(units.height(agl), 1).length) * 6, 190)
      for (let i = 0; i < (AMMO[sel].one ? 1 : 6); i++) px(235 + i * 5, 211, 3, 7, i < missileCount() ? GREEN : 'rgba(134,240,168,.25)')
    }
    drawCockpit({ f, t, az, hd, kt, ft, blink, low, dark }, input); if (H - OY > 360) px(-OX, 360, W, H, cab.T.deep)
    if (muzzle.k > .05) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(255,176,84,${muzzle.k * .32})`; g.fillRect(-OX, -OY, W, H); g.globalCompositeOperation = 'source-over' } // the guns light up what is in here, not the glass
    g.restore(); g.restore()
  } else if (dark) {
  } else if (alive && touch) { // just the two numbers: the slider already shows the throttle
    g.save(); g.translate(safe.l, safe.t); g.scale(2, 2); big(pad(kt, 3) + ' KT' + quick, 7, 7, CREAM); big(pad(ft, 4) + ' ' + units.tall, 7, 17, CREAM); g.restore()
  } else if (alive) {
    big(pad(kt, 3) + ' KT' + quick, 10, 10, CREAM); big(pad(ft, 4) + ' ' + units.tall, 10, 21, CREAM); text('G ' + pull, 10, 32, CREAM, 0, true); text('HDG ' + pad(hd, 3), 34, 32, CREAM, 0, true)
    px(10, 41, 42, 4, INK); px(11, 42, f.throttle * 40, 2, f.throttle > .75 ? AMBER : CREAM)
  }
  if ((f.od | 0) !== odSeen) { odSeen = f.od | 0; odAt = t }
  if (alive && odSeen && !dark && t - odAt < 1.8) { g.save(); g.translate(W / 2, touch ? Math.round(H * .34) : H - 60); g.scale(2, 2); const s = 'OVERDRIVE M' + odSeen * 2; big(s, -s.length * 2, 0, odSeen === (f.spec.over ?? 4) && blink ? CREAM : '#9fdcff'); for (let i = 0; i < (f.spec.over ?? 4); i++) px(i * 9 - 17, 10, 7, 3, i < odSeen ? '#9fdcff' : INK); g.restore() }
  const mid = W / 2 + 1, top = touch && W < H ? safe.t + 130 + Math.round(34 * heat.plate) : inside ? OY + 58 : touch ? 58 + Math.round(44 * heat.plate) : 58
  if (alive) {
    const p = project(aim), near = helped(f.mount, aim), c = near ? RED : inside ? '#f9f4f3' : '#f5c890' // corner brackets sit on the exact point weapons will hit
    if (p.ok && !f.spec.rocket && !f.spec.foot && !(inside && p.y > OY + 270)) for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) for (let i = 0; i < 3; i++) { px(p.x + a * (6 - i), p.y + b * 6, 1, 1, c); px(p.x + a * 6, p.y + b * (6 - i), 1, 1, c) }
    const way = !dark && !f.tank && !f.spec.rocket && !f.spec.foot && lead(f) // the dot: put the sight on it and fire
    if (way) { const q = project(d.copy(way).multiplyScalar(aim.distanceTo(f.mount.pos)).add(f.mount.pos)); if (q.ok && !(inside && q.y > OY + 270)) { disc(q.x, q.y, 3, INK); disc(q.x, q.y, 2, RED) } }
    if (f.spec.rocket) { const y = touch ? safe.t + 56 : 66, x = touch ? safe.l + 84 : 10; if (!f.landed) { text('FUEL', x, y, f.fuel < .25 && blink ? RED : CREAM, 0, true); px(x + 18, y, 42, 5, INK); px(x + 19, y + 1, f.fuel * 40, 3, f.fuel < .25 ? RED : AMBER) } }
    else if (f.gauge) { const [name, v] = f.gauge, y = touch ? safe.t + 74 : 66, x = touch ? safe.l + 14 : 10; text(name, x, y, CREAM, 0, true); px(x + 20, y, 42, 5, INK); px(x + 21, y + 1, v * 40, 3, v > .95 && blink ? CREAM : AMBER) }
    if (f.spec.rocket || f.tank) {} else if (f.stalled && blink) big('STALL', mid, top, RED, 1)
    else if (f.vel.y < (f.gear ? -26 : -10) && agl / -f.vel.y < 2.5 && blink) big('PULL UP', mid, top, RED, 1)
  }
  if (alive) { if (!dark) drawMinimap(f, inside, touch, t, dock); if (!f.spec.rocket && !f.spec.foot) drawReel(inside, touch) }
  drawHeat(touch, t); drawTask(task, inside, touch, t)
  if (alive) drawFocus(inside, touch)
  if (out) drawTargets(f, seeker, false, t); if (alive) { if (!dark && !f.spec.rocket && !f.spec.foot) drawTargets(f, seeker, inside, t, dock, signs, touch); drawThreat(f, inside, touch, controller) }
  if (player.hp < 100 && alive) { const y = inside ? OY + (f.tank ? 288 : 226) : touch ? safe.t + (f.tank ? 100 : 56) : f.tank ? 66 : 50, x = inside ? OX + (f.tank ? Math.max(150, 68 - OX) : 235) : touch ? safe.l + 14 : 10; text(f.spec.foot ? 'YOU' : 'HULL', x, y, player.hp < 35 && blink ? RED : CREAM, 0, true); px(x + 18, y, 42, 5, INK); px(x + 19, y + 1, player.hp * .4, 3, player.hp < 35 ? RED : GREEN) }
  if (alive) veil(g, W, H)
  if (glare.k > .01) { g.fillStyle = `rgba(255,253,245,${glare.k})`; g.fillRect(0, 0, W, H) }
  if (player.flash > 0) for (let i = 0; i < 14 * player.flash; i++) { g.fillStyle = `rgba(217,84,47,${.5 * player.flash * (1 - i / 14)})`; g.fillRect(i, i, W - 2 * i, 1); g.fillRect(i, H - 1 - i, W - 2 * i, 1); g.fillRect(i, i, 1, H - 2 * i); g.fillRect(W - 1 - i, i, 1, H - 2 * i) }
  if (going) { big('EJECT', mid, top, blink ? RED : '#ffe9a0', 1); if (!touch) text(controller ? controller[0] === 'P' ? 'CROSS' : 'A' : 'SPACE', mid, top + 11, CREAM, 1, true) }
  if (news.t > 0 && (news.t < 1.6 || blink)) big(news.text, mid + (touch && W < H && quest.stage ? 40 : 0), top + 16, AMBER, 1)
  if (f.wheels && !f.landed && !f.tank && alive) for (let i = 0; i < 3; i++) { px(mid - 13 + i * 9, top + 28, 7, 7, INK); px(mid - 12 + i * 9, top + 29, 5, 5, f.gear > .3 + i * .33 ? GREEN : EDGE) } // one lamp per wheel
  if (alive && mark) { const p = project(mark), n = project(d.set(0, 0, -300).applyQuaternion(f.q).add(f.pos)); if (p.ok && n.ok) { for (const k of [.3, .55, .8]) px(n.x + (p.x - n.x) * k - 1, n.y + (p.y - n.y) * k - 1, 2, 2, CREAM); disc(Math.round(p.x), Math.round(p.y), 4, INK); disc(Math.round(p.x), Math.round(p.y), 3, CREAM) } } // where the thumb is sending the jet
  if (!touch) {
  px(0, H - 7, W, 7, 'rgba(17,15,28,.88)'); text(f.spec.foot ? controller ? footPad(controller[0] === 'P') : FOOT_KEYS : out ? controller ? walkPad(controller[0] === 'P') : WALK_KEYS : controller ? f.spec.rocket ? `L STICK LEAN   ${controller[0] === 'P' ? 'R2' : 'RT'} ENGINE   ${controller[0] === 'P' ? 'R3' : 'RS'} DROP STAGE   ${controller[0] === 'P' ? 'TRIANGLE' : 'Y'} BOOSTER CAMERA   ${controller[0] === 'P' ? 'OPTIONS' : 'MENU'} MENU` : (f.tank ? tankPad : padKeys)(controller[0] === 'P').replace(f.spec.steady || f.spec.heli ? / \S+ BARREL ROLL  / : '', '') + (f.spec.stovl || f.spec.fold || f.spec.heli ? `   ${controller[0] === 'P' ? 'R3' : 'RS'} ${f.spec.fold?.key ?? (f.spec.heli ? 'WINCH' : f.spec.car ? f.landed ? 'LIFT OFF' : 'LAND' : 'HOVER')}` : '') : f.spec.rocket ? ROCKET_KEYS : f.spec.ship ? SHIP_KEYS : f.tank ? TANK_KEYS : (f.spec.steady ? KEYS.replace('2X A/D BARREL ROLL   ', '') : f.spec.heli ? HELI_KEYS : f.driving ? CAR_KEYS : f.spec.stovl ? KEYS.replace('2X A/D BARREL ROLL', f.spec.car ? 'H LAND' : 'H HOVER') : f.spec.fold ? KEYS.replace('2X A/D BARREL ROLL', `H ${f.spec.fold.key}`) : KEYS).replace('2X A/D BARREL ROLL   ', saved.roll ? '$&' : '').replace('R RESET', room ? '4-6 SIGNAL' : front.on ? 'B MAP' : 'R RESET'), 4, H - 6, LABEL)
  text(muted ? 'M MUTED' : 'M SOUND', W - 34, H - 6, muted ? RED : LABEL)
  }
  if (!focused) { const x = W / 2 - 50, y = H / 2 - 12; px(x, y, 100, 21, INK); px(x, y, 100, 1, AMBER); px(x, y + 20, 100, 1, AMBER); big(touch ? 'TAP TO PLAY' : 'CLICK TO PLAY', mid, y + 7, AMBER, 1) }
}
