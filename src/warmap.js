// The map of the territory war: the land from above, who holds what, and the borders on the move. Drawn only while it is open; the war goes on, the player's own flight waits.
import { height } from './height.js'
import { hudParts, text, px, line, drawName } from './hud.js'
import { front, count, open, stepWar, LAST } from './frontline.js'
import { pick, targets, again } from './front.js'
import { menu } from './touch.js'

const $ = id => document.getElementById(id), S = 50, X0 = -7900, Z0 = -7200, MW = 232, MH = 264, CELL = 2, CW = MW / CELL, CH = MH / CELL // S: units to a pixel. The border is worked out for every other pixel
export const map = $('map')
const ctx = $('w-map').getContext('2d'), at = n => [(n.x - X0) / S, (n.z - Z0) / S], land = document.createElement('canvas'), tint = document.createElement('canvas'); $('w-map').width = land.width = MW; $('w-map').height = land.height = MH; tint.width = CW; tint.height = CH
let ready = false, shade, pull, t = 0, wait = 0, me = null, sure = 0
export const field = new Float32Array(CW * CH) // above 0 is yours

function survey() { // the land once, and how strongly each place pulls at each cell
  ready = true; const g = land.getContext('2d'), img = g.createImageData(MW, MH), h = new Float32Array((MW + 1) * MH); shade = new Uint8Array(CW * CH)
  for (let y = 0; y < MH; y++) for (let x = 0; x <= MW; x++) h[y * (MW + 1) + x] = height(X0 + x * S, Z0 + y * S)
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const v = h[y * (MW + 1) + x], rise = h[y * (MW + 1) + x + 1] - v, dots = (x + y) % 2
    const c = v < -14 ? [52, 74, 104] : v < 0 ? dots ? [52, 74, 104] : [84, 112, 132] : v < 5 ? [222, 184, 134] : v < 60 ? [150, 126, 92] : v < 150 ? [128, 104, 96] : v < 330 ? [110, 92, 108] : [190, 178, 186], k = v < 0 ? 1 : 1 + Math.max(-.34, Math.min(.34, rise / 46))
    img.data.set([c[0] * k, c[1] * k, c[2] * k, 255], (y * MW + x) * 4); if (v >= 0) shade[(y >> 1) * CW + (x >> 1)] = 1
  }
  g.putImageData(img, 0, 0)
  pull = front.nodes.map(n => { const [a, b] = at(n), w = new Float32Array(CW * CH); for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) w[y * CW + x] = 1 / (((x * CELL - a) ** 2 + (y * CELL - b) ** 2) / 400 + .12) ** 2; return w })
}
const headOf = r => { const u = Math.min(1, r.u); return [r.from.x + (r.to.x - r.from.x) * u, r.from.z + (r.to.z - r.from.z) * u] }
export function borders() {
  if (!ready) survey(); field.fill(0)
  front.nodes.forEach((n, i) => { const w = pull[i], c = n.own * (.3 + n.hold / 140); for (let k = 0; k < field.length; k++) field[k] += w[k] * c })
  for (const r of front.raids) { // an attack pushes the border ahead of itself
    const [x, z] = headOf(r), a = (x - X0) / S / CELL, b = (z - Z0) / S / CELL, R = 13, c = r.side * r.force / 100
    for (let y = Math.max(0, Math.ceil(b - R)); y < Math.min(CH, b + R); y++) for (let q = Math.max(0, Math.ceil(a - R)); q < Math.min(CW, a + R); q++) { const d = ((q - a) ** 2 + (y - b) ** 2) / (R * R); if (d < 1) field[y * CW + q] += c * 9 * (1 - d) ** 2 }
  }
}
const COL = { 1: '#7ce0cc', '-1': '#f0573c' }
function paintMap() {
  borders(); ctx.imageSmoothingEnabled = false; ctx.drawImage(land, 0, 0)
  const g = tint.getContext('2d'), img = g.createImageData(CW, CH), march = Math.floor(t * 8)
  for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) {
    const k = y * CW + x, v = field[k], mine = v > 0, edge = x + 1 < CW && field[k + 1] > 0 !== mine || y + 1 < CH && field[k + CW] > 0 !== mine, rim = !edge && [-3, 3, -3 * CW, 3 * CW].some(o => field[k + o] !== undefined && field[k + o] > 0 !== mine)
    img.data.set(edge ? (x + y + march) % 6 < 4 ? [255, 243, 206, 255] : [36, 33, 51, 255] : [...(mine ? [64, 190, 172] : [214, 52, 38]), (rim ? 165 : 84) * (shade[k] ? 1 : .6)], k * 4)
  }
  g.putImageData(img, 0, 0); ctx.drawImage(tint, 0, 0, MW, MH)
  const was = hudParts.swap(ctx)
  for (const r of front.raids) { // dashes on their way, and a head
    const [a, b] = at(r.from), [c, d] = [(headOf(r)[0] - X0) / S, (headOf(r)[1] - Z0) / S], l = Math.hypot(c - a, d - b), u = l && (c - a) / l, w = l && (d - b) / l
    for (let q = (t * 9) % 6; q < l - 4; q += 6) { px(a + u * q - 1, b + w * q - 1, 3, 3, '#110f1c'); px(a + u * q, b + w * q, 2, 2, COL[r.side]) }
    if (r.u < 1 && l > 3) for (let i = 0; i < 6; i++) line(c - u * i - w * i * .8, d - w * i + u * i * .8, c - u * i + w * i * .8, d - w * i - u * i * .8, i > 4 ? '#110f1c' : COL[r.side])
  }
  for (const n of front.nodes) {
    const [x, y] = at(n).map(Math.round), c = COL[n.own], s = n.cap ? 5 : n.kind === 'city' ? 4 : 3
    if (n.raid) { const R = 7 + Math.floor(t * 6) % 4; for (let i = 0; i < 16; i++) px(x + Math.sin(i * .3927) * R, y - Math.cos(i * .3927) * R, 1, 1, COL[n.raid.side]) }
    px(x - s - 1, y - s - 1, s * 2 + 3, s * 2 + 3, '#110f1c'); px(x - s, y - s, s * 2 + 1, s * 2 + 1, c)
    if (n.cap) { px(x - 2, y - 3, 1, 7, '#110f1c'); px(x - 1, y - 3, 4, 3, '#110f1c') } else if (n.kind === 'city') { px(x - 2, y - 1, 2, 4, '#110f1c'); px(x + 1, y - 3, 2, 6, '#110f1c') } else if (n.kind === 'strip') px(x, y - 2, 1, 5, '#110f1c'); else if (n.kind === 'dock') px(x - 2, y, 5, 1, '#110f1c')
    px(x - 5, y + s + 2, 11, 3, '#110f1c'); px(x - 4, y + s + 3, Math.round(9 * n.hold / 100), 1, '#fff3ce')
    if (n.cap || n.kind === 'city' && n !== front.goal) text(n.name, Math.max(n.name.length * 2 + 2, x), y - s - 8, '#fff3ce', 1, true)
  }
  if (front.goal) { const [x, y] = at(front.goal).map(Math.round), R = 8 + (t % 1 < .5 ? 0 : 1); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { px(x + a * R - (a < 0 ? 0 : 3), y + b * R, 4, 1, '#ffd070'); px(x + a * R, y + b * R - (b < 0 ? 0 : 3), 1, 4, '#ffd070') } if (!front.goal.cap) text(front.goal.name, Math.max(26, Math.min(MW - 26, x)), y - R - 8, '#ffd070', 1, true) }
  if (me && t % .8 < .6) { const [x, y] = at(me), a = me.a; for (let i = -4; i <= 4; i++) { const w = (i + 4) * .5; line(x - Math.sin(a) * i - Math.cos(a) * w, y + Math.cos(a) * i - Math.sin(a) * w, x - Math.sin(a) * i + Math.cos(a) * w, y + Math.cos(a) * i + Math.sin(a) * w, '#ffffff') } }
  hudParts.swap(was)
}
const put = (id, s) => { if ($(id).textContent !== s) $(id).textContent = s }
const KIND = { strip: 'airstrip', city: 'city', dock: 'docks', town: 'town' }, title = s => s[0] + s.slice(1).toLowerCase().replace(/ ./g, c => c.toUpperCase())
function words() {
  const n = front.goal, over = front.over; put('w-count', `War ${front.lv}. You hold ${count(1)} places, the enemy ${count(-1)}.`)
  put('w-town', over ? over === 'won' ? 'Red Base has fallen. The next enemy will be tougher.' : 'Home Base has fallen.' : !n ? '' : `${title(n.name)}: ${n.own > 0 ? 'your' : 'enemy'} ${KIND[n.kind]}, garrison ${Math.ceil(n.hold)}%. ` + (n.raid ? n.own > 0 ? 'Under attack.' : 'Your troops are attacking.' : n.own > 0 ? '' : open(n, 1) ? 'Your troops are next door, ready to move in.' : n.cap && count(-1) > LAST ? `It stands until the enemy is down to ${LAST} places.` : 'Take a place next to it first.'))
  put('w-again', over ? over === 'won' ? 'Next war' : 'Try again' : sure > 0 ? 'Lose this war?' : 'New war'); $('w-next').disabled = !!over
}
export function openMap(f) {
  if (map.open) return; me = { x: f.pos.x, z: f.pos.z, a: f.tank ? f.yaw : f.heading ?? 0 }; sure = 0; drawName($('w-title'), front.over ? front.over === 'won' ? 'WAR WON' : 'WAR LOST' : 'TERRITORY WAR'); $('w-title').ariaLabel = 'Territory war'
  words(); if (menu.open) menu.close(); map.showModal(); $(front.over ? 'w-again' : 'w-fly').focus({ focusVisible: false }); wait = 0; stepMap(0)
}
export function stepMap(dt) { stepWar(dt); t += dt; sure -= dt; if ((wait -= dt) > 0) return; wait = .1; if (!front.over && (!front.goal || front.goal.own > 0 && !front.goal.raid && !front.goal.kept)) pick(targets(me)[0] ?? null); paintMap(); words() } // ten pictures a second are plenty
$('w-fly').onclick = () => map.close()
$('w-next').onclick = () => { const l = targets(me); if (l.length) pick(l[(l.indexOf(front.goal) + 1) % l.length]); wait = 0 }
$('w-again').onclick = () => { if (!front.over && sure <= 0) { sure = 4; wait = 0; return } again(front.over === 'won' ? front.lv + 1 : front.over ? front.lv : 1); map.close() }
$('w-map').onclick = e => { const r = $('w-map').getBoundingClientRect(), x = X0 + (e.clientX - r.left) / r.width * MW * S, z = Z0 + (e.clientY - r.top) / r.height * MH * S, n = front.nodes.reduce((a, b) => Math.hypot(a.x - x, a.z - z) < Math.hypot(b.x - x, b.z - z) ? a : b); if (Math.hypot(n.x - x, n.z - z) < 1100) pick(n); wait = 0 }
