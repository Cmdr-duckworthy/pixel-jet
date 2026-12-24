// The card beside a railgun: where it can throw you, one world at a time. It opens by itself when a space plane stands ready.
// main.js calls stepCard() once per step and drawCard() once per picture, and hands it the buttons while card.on
import { W, H } from './render.js'
import { aloft } from './lunar.js'
import { MOONCARD, HOMECARD, WORLDS, world } from './worlds.js'
import { sky, star } from './stars.js'
import { career, LOADS } from './career.js'
import { gun, canRail, fireRail, mach } from './railgun.js'
import { known } from './scan.js'
import { hudParts, text, px, disc, line, safe, scale, CREAM, AMBER, GREEN, INK, LABEL, EDGE, PANEL, DEEP } from './hud.js'
import { buzz } from './fx.js'
import { quest } from './quests.js'
import * as sfx from './audio.js'

export const card = { course: 0, on: false, shut: false, i: 0, list: [], boxes: [] } // course: the world picked on the system map, 0 for none. shut: put away until the plane has left. list: the world numbers, -1 for the moon. boxes: where each one is drawn, the tests look here
const here = () => sky.at ? world.i : card.up ? -1 : 0 // the world this railgun stands on
export const cardOf = i => i > 0 ? WORLDS[i] : i ? MOONCARD : HOMECARD
const reach = () => [...sky.at ? [] : [0, -1], ...gun.far && (!career.on || career.data.moon === LOADS.length) ? WORLDS.map((_, i) => i).slice(1) : []]
export function stepCard(f, alive, want) { // want: the world a job is about
  const ready = alive && canRail(f); if (!ready) { card.on = card.shut = false; return }
  if (card.on && card.up !== aloft(f.pos.y)) card.on = false // a job has put them on the other strip
  if (card.shut || card.on) return
  card.on = true; card.up = aloft(f.pos.y); card.list = reach(); card.i = Math.max(0, card.list.indexOf((want || card.course) && gun.far ? want || card.course : card.up ? 0 : -1)); sfx.clunk()
}
export function turnCard(n) { card.i = (card.i + n + card.list.length) % card.list.length; sfx.beep(520 + card.i * 60, .05, .04); buzz(12) }
export function shutCard() { card.on = false; card.shut = true; sfx.clunk() }
export function fireCard(f) { const i = card.list[card.i]; if (i === here()) return sfx.dry(); card.on = false; fireRail(f, Math.max(0, i)) }

const button = document.getElementById('b-rail'), WIDE = 130, TALL = 84; let was = '', from = null
const at = e => { const x = e.clientX / scale, y = e.clientY / scale; return card.boxes.find(b => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) }
export function setupCard(go) { // a finger or a mouse: swipe to turn, the sides of the card do too, and the plate at its foot fires
  button.onpointerdown = e => { e.preventDefault(); button.setPointerCapture(e.pointerId); from = e.clientX }
  button.onpointerup = e => {
    if (from === null || !card.on) return; const d = e.clientX - from; from = null; if (Math.abs(d) > 24) return turnCard(d < 0 ? 1 : -1)
    const b = at(e); if (!b) return; if (b.n !== card.i) return turnCard(b.n - card.i)
    if (e.clientY / scale > b.y + b.h * .78) go(); else if (card.boxes.length < 2) turnCard(e.clientX / scale < b.x + b.w / 2 ? -1 : 1)
  }
  button.onpointercancel = () => { from = null }
}
export function ball(x, y, i, seen, c = cardOf(i)) { // a small picture of the world
  if (!seen) { for (let k = 0; k < 24; k += 2) { const a = k / 12 * Math.PI; px(x + Math.sin(a) * 9, y + Math.cos(a) * 9, 2, 1, LABEL) } return text('?', x - 1, y - 2, CREAM) }
  const [dark, mid, light] = i > 0 ? c.map.map(m => `rgb(${m})`) : c.map; disc(x, y, 9, dark); disc(x + 1, y - 1, 8, mid)
  if (i < 0) for (const [a, b, r] of [[-3, -2, 2], [4, 2, 1], [1, 5, 1], [4, -4, 1]]) disc(x + a, y + b, r, dark); else for (const [a, b, w] of [[-5, -4, 7], [-1, -3, 6], [-7, 1, 6], [0, 3, 7], [-3, 6, 5]]) px(x + a, y + b, w, 2, light)
}
function one(i, chosen) { // drawn from its own corner
  const k = i > 0 ? known(i) : null, c = cardOf(i), seen = !k || k.scan > 0, t = (z, a, b, col) => text(z, a, b, col, 0, true), rim = chosen ? AMBER : EDGE
  px(0, 0, WIDE, TALL, '#110f1cd9'); px(0, 0, WIDE, 1, rim); px(0, TALL - 1, WIDE, 1, rim); px(0, 0, 1, TALL, rim); px(WIDE - 1, 0, 1, TALL, rim)
  ball(24, 13, i, seen); t(!k ? c.name : k.name || (seen ? 'UNNAMED WORLD' : '???'), 40, 11, AMBER)
  const rows = c.rows.map(([a, b], n) => [a, !k || k.scan > n ? b : '???']).filter(([a]) => ['GROUND', 'AIR', 'GRAVITY', 'LIFE'].includes(a))
  if (k?.beacon) rows[3] = ['LIFE', k.col > (i > 1 ? 3 : 7) ? 'YOUR TOWN' : 'YOUR LIGHT, BLINKING']
  rows.push(['TRIP', i === here() ? 'YOU ARE HERE' : 'MACH ' + mach(i)]); rows.forEach(([a, b], n) => { t(a, 5, 27 + n * 8, LABEL); t(b, 39, 27 + n * 8, b === '???' ? LABEL : CREAM) })
  const no = i === here(); px(4, 68, WIDE - 8, 13, INK); px(5, 69, WIDE - 10, 11, no ? DEEP : chosen ? '#3f8a62' : PANEL); if (!no) px(5, 69, WIDE - 10, 1, chosen ? GREEN : EDGE); text(no ? 'HERE' : seen ? 'FIRE' : 'FIRE BLIND', WIDE / 2, 72, no ? LABEL : CREAM, 1, true)
}
const arrow = (x, y, s) => { for (let i = 0; i < 4; i++) px(x + (s < 0 ? i : -i), y - i, 1, i * 2 + 1, AMBER) }
export function drawCard(touch, shown) {
  card.boxes = []; const on = shown && card.on
  if (on) {
    const up = W < H, k = touch ? 2 : 1, n = touch ? 1 : Math.min(3, card.list.length), w = WIDE * k, step = w + 6, g = hudParts.g, first = touch ? card.i : Math.max(0, Math.min(card.list.length - n, card.i - 1))
    const X = Math.round(up || !touch ? (W - step * n + 6) / 2 : safe.l + 150), Y = up ? safe.t + 205 : touch ? safe.t + 34 : 62
    for (let j = 0; j < n; j++) { const b = { x: X + j * step, y: Y, w, h: TALL * k, n: first + j }; card.boxes.push(b); g.save(); g.translate(b.x, b.y); g.scale(k, k); one(card.list[b.n], b.n === card.i); if (touch) { arrow(5, 13, -1); arrow(WIDE - 6, 13, 1) } g.restore() }
  }
  quest.under = on && W < H ? card.boxes[0].y + card.boxes[0].h : 0 // the phone makes room
  const b = card.boxes[0], z = card.boxes.at(-1), box = b ? [b.x, b.y, z.x + z.w - b.x, b.h].map(v => Math.round(v * scale) + 'px').join() : ''
  if (box !== was) { was = box; button.hidden = !box; if (box) [button.style.left, button.style.top, button.style.width, button.style.height] = box.split(',') }
  if (shown && gun.on && gun.stage > 1) { // how far along it is
    const k = touch ? 2 : 1, up = W < H, w = (touch ? 64 : 90) * k, x = Math.round((W - w) / 2), y = safe.t + (touch ? up ? 112 : 46 : 30), g = hudParts.g, name = (s, X) => { g.save(); g.translate(X, y + 6 * k); g.scale(k, k); text(s, 0, 0, CREAM, 1, true); g.restore() }, names = sky.at ? [star(sky.at).name, known(gun.to).name || '???'] : [gun.moon ? -1 : 0, gun.to || (gun.moon ? 0 : -1)].map(i => i > 0 ? known(i).name || '???' : cardOf(i).name)
    line(x, y, x + w, y, EDGE, 3); line(x, y, x + w * gun.u, y, AMBER); disc(x, y, 2 * k, CREAM); disc(x + w, y, 2 * k, gun.to && !known(gun.to).scan ? LABEL : CREAM); disc(Math.round(x + w * gun.u), y, k + 1, GREEN)
    name(names[0], x); name(names[1], x + w)
  }
}
