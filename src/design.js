// The Stations tab of the pause page: turn the station with a finger, pick a module, tap a glowing port, buy it. modules.js has the rules, yard.js the shapes
import { turntable } from './title.js'
import { desk } from './touch.js'
import { gp } from './gamepad.js'
import { mine as theirs } from './visitors.js'
import { career, yards, setYard, farYards, spend, pay, made, pays, PIECES, LOADS } from './career.js'
import { known, placeName } from './scan.js'
import { sky, star, system, placeOf, starOf, worldOf } from './stars.js'
import { model, drop, here, CELL } from './yard.js'
import { KINDS, PLACES, MOST, DIRS, build, save, fits, free, leaf, without, balance, cost, bill } from './modules.js'
import * as sfx from './audio.js'

const $ = id => document.getElementById(id), { abs, hypot, min, max } = Math, n = v => v.toLocaleString('en'), cap = s => s[0].toUpperCase() + s.slice(1).toLowerCase()
// i: which place. kind: what is being added, or -1. port: where, from the list of free ones. pick: the module looked at, or -1
const y = { i: 0, kind: -1, turn: 0, port: 0, pick: -1, all: [], ports: [], o: null, spin: .7, tilt: .45, zoom: 1, stale: true, view: { tilt: 0, zoom: 1 } }
let go = {}
export const design = Object.assign(y, { spots: () => spots() })
export const open = i => career.on ? i === 0 || (i === 5 ? career.data.moon === LOADS.length : !!known(worldOf(i), starOf(i)).beacon) : true // where may they build: in a career wherever they left a light
const where = i => cap(placeName(i)) + (starOf(i) && starOf(i) !== sky.at && known(worldOf(i), starOf(i)).name ? ', ' + cap(star(starOf(i)).name) : ''), say = s => { $('y-note').textContent = s }, price = k => career.on ? cost(k, made()) : 0, mend = k => Math.round(price(k) / 4), strange = all => !career.on || theirs().parts > 0 || all.some(m => m.kind === 11)
// The ones at home, the worlds of the star they are at, and whatever they have built elsewhere
const places = () => [...new Set([...PLACES, ...system(sky.at).map((_, i) => placeOf(sky.at, i)).slice(1), ...farYards(yards())])].filter(i => yards()[i] || open(i))
desk.may = () => !go.busy?.() && (!career.on || career.data.up === PIECES.length)
desk.open = () => { desk.on = true; const h = here(go.ship().pos.y); y.i = h >= 0 && open(h) ? h : 0; y.kind = y.pick = -1; y.zoom = 1; say(''); fresh() }
function fresh() { y.all = build(yards()[y.i] ?? []) ?? []; if (y.pick >= y.all.length) y.pick = -1; show() }
const trial = () => { const p = y.ports[y.port]; return p ? fits(y.all, y.kind, ...p, y.turn) : null }
function show() {
  const { all, kind } = y, on = balance(all), later = balance(all, true); y.stale = y.fresh = true
  y.ports = kind > 0 ? free(all, kind, y.turn) : []; y.port = min(y.port, max(0, y.ports.length - 1))
  $('y-places').innerHTML = places().map(i => `<button data-place="${i}" aria-pressed="${i === y.i}">${where(i)}</button>`).join('')
  $('y-kinds').hidden = !all.length; $('y-kinds').innerHTML = KINDS.map((k, i) => i && (i < 11 || strange(all)) ? `<button data-kind="${i}" class="${free(all, i, 0).length + free(all, i, 1).length ? '' : 'no'}" aria-pressed="${i === kind}">${k.name}</button>` : '').join('')
  const K = KINDS[!all.length ? 0 : kind > 0 ? kind : y.pick >= 0 ? all[y.pick].kind : -1], m = all[y.pick], row = (a, b) => `<dt>${a}</dt><dd>${b}</dd>`, sum = s => K ? [['power', K.power], ['crew', K.crew]].filter(([, v]) => v * s > 0).map(([a, v]) => `${v * s} ${a}`).join(', ') : ''
  $('y-facts').innerHTML = K ? `<dt class="big">${K.name}</dt><dd class="all">${K.what}</dd>` + (sum(1) ? row('Gives', sum(1)) : '') + (sum(-1) ? row('Needs', sum(-1)) : '') + (all.length && kind < 0 && m ? row('Now', !m.state ? career.on ? 'On the ground. Goes up with your next finished flight' : 'On the ground' : m.state > 1 ? 'Damaged' : on.on[y.pick] ? 'Working' : 'Dark, there is not enough ' + (on.used - KINDS[m.kind].power > on.power ? 'power' : 'crew')) : row('Goods', cap(bill(KINDS.indexOf(K)))))
    : `<dt class="big">${where(y.i)} station</dt>` + row('Modules', `${all.filter(m => m.state).length} up${all.some(m => !m.state) ? `, ${all.filter(m => !m.state).length} on the ground` : ''}, room for ${MOST - all.length}`) + row('Power', `${on.used} of ${on.power}${later.on.includes(false) ? ', not enough for all of it' : ''}`) + row('Crew', `${on.busy} of ${on.crew}`) + (career.on ? row('Pays', `${n(pays(all))} a flight`) : '')
  const b = $('y-go'), p = price(max(0, kind)), short = career.on && p > career.data.cash; const broken = kind < 0 && m?.state === 2; b.hidden = all.length > 0 && kind < 0 && !broken
  b.disabled = short || all.length >= MOST || kind > 0 && !y.ports.length; b.textContent = all.length >= MOST ? 'It is full' : kind > 0 && !y.ports.length ? kind === 10 ? 'Needs a strip' : KINDS[kind].one && all.some(m => m.kind === kind) ? 'One is enough' : 'No free port for it' : short ? `${n(p - career.data.cash)} short` : (all.length ? 'Add' : 'Start here') + (career.on ? ` for ${n(p)}` : '')
  $('y-turn').hidden = !(kind === 1 || kind === 2 || kind === 4 || kind === 6 || kind === 11); if (broken) { const k = mend(m.kind); b.disabled = career.on && k > career.data.cash; b.textContent = 'Repair' + (career.on ? ` for ${n(k)}` : '') } else if (kind === 11 && career.on && theirs().parts < 1) { b.disabled = true; b.textContent = 'Needs an alien part' }
  $('y-hand').hidden = !(career.on && kind < 0 && m && !m.state && career.data.own.includes(18) && !career.job && (y.pick === 0 || all[m.from].state))
  $('y-off').hidden = !(kind < 0 && m && leaf(all, y.pick)); $('y-off').textContent = m && !m.state && career.on ? `Give it back for ${n(price(m.kind))}` : 'Take it off'
  $('y-fly').hidden = !(kind < 0 && all.some((m, i) => m.kind === 3 && m.state)); $('y-fly').disabled = !go.ship().spec.orbit || !!career.job; $('y-fly').title = 'Needs a space plane, and no job on'
}
function add() {
  if (y.kind < 0 && y.all[y.pick]?.state === 2) { const m = y.all[y.pick]; if (career.on && !spend(mend(m.kind))) return; m.state = 1; setYard(y.i, save(y.all)); sfx.ratchet(); sfx.fanfare(); say(''); return fresh() }
  const first = !y.all.length, p = price(max(0, y.kind)), m = first ? build([0])[0] : trial(); if (!m || m.kind === 11 && career.on && theirs().parts < 1 || career.on && !spend(p)) return; if (m.kind === 11 && career.on) theirs().parts--
  m.state = career.on ? 0 : 1; if (!first && !y.all[m.from].state) m.state = 0; setYard(y.i, save([...y.all, m])); sfx.clunk(); sfx.fanfare(); say(career.on ? `${first ? 'The core' : KINDS[m.kind].name} is packed. It goes up with your next finished flight.` : ''); y.kind = -1; y.pick = -1; fresh()
}
function off() {
  const m = y.all[y.pick], l = without(y.all, y.pick) ?? (y.all.length === 1 ? [] : null); if (!l) return; if (m.state && go.aboard()) return say('Not while you are standing on it.')
  if (!m.state && career.on) pay(price(m.kind)); if (m.kind === 11 && career.on) theirs().parts++; setYard(y.i, save(l)); sfx.clunk(); y.pick = -1; say(''); fresh()
}
const mid = c => c.map(v => v * CELL), tip = ([i, p]) => mid(y.all[i].at).map((v, k) => v + DIRS[p][k] * 34), spots = () => y.kind > 0 ? y.ports.map((p, i) => [i, ...y.view.at(tip(p))]) : y.all.map((m, i) => [i, ...y.view.at(mid(m.cells[m.kind === 3 ? 22 : 0]))])
const choose = i => { if (y.kind > 0) y.port = i; else { y.pick = i } sfx.notch(); say(''); show() }
desk.move = b => { // the arrows and the d-pad: on to the nearest one that way
  if (!y.view.at || !y.all.length) return false; const l = spots(), now = l[y.kind > 0 ? y.port : y.pick]; if (!now) { if (!l.length) return false; choose(0); return true }
  const [dx, dy] = [[0, -1], [0, 1], [-1, 0], [1, 0]][b - 12]; let best = null, m = 1e9; for (const [i, x, q] of l) { const on = (x - now[1]) * dx + (q - now[2]) * dy, side = abs((x - now[1]) * dy) + abs((q - now[2]) * dx); if (on > 3 && on > side * .5 && on + side * 1.5 < m) { m = on + side * 1.5; best = i } }
  if (best === null) return false; choose(best); return true
}
desk.zoom = k => { y.zoom = min(6, max(.8, y.zoom * k)); y.stale = true }
function tap(x, q, reach = 40) { const l = spots().map(([i, a, b]) => [hypot(a - x, b - q), i]).sort((a, b) => a[0] - b[0])[0]; if (l && l[0] < reach) { choose(l[1]); return true } if (y.kind < 0 && y.pick >= 0) { y.pick = -1; show() } return false }
export function setupDesign(hooks) { // hooks: { ship(), busy(), aboard(), fly(place), hand(place, module) }
  go = hooks; const s = $('y-sky'), fingers = new Map(); let moved = 0, wide = 0; const place = e => { const r = s.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }
  s.onpointerdown = e => { s.setPointerCapture(e.pointerId); fingers.set(e.pointerId, place(e)); moved = fingers.size > 1 ? 99 : 0; wide = 0 }
  s.onpointermove = e => { const was = fingers.get(e.pointerId); if (!was) return; const now = place(e); fingers.set(e.pointerId, now); if (fingers.size > 1) { const [a, b] = [...fingers.values()], d = hypot(a[0] - b[0], a[1] - b[1]); if (wide) desk.zoom(d / wide); wide = d; return }
    moved += hypot(now[0] - was[0], now[1] - was[1]); if (moved > 6) { y.spin += (now[0] - was[0]) * .008; y.tilt = min(1.45, max(-1.2, y.tilt + (now[1] - was[1]) * .008)); y.stale = true } }
  s.onpointerup = e => { if (fingers.delete(e.pointerId) && moved <= 6 && y.view.at && y.all.length) tap(...place(e)) }; s.onpointercancel = e => fingers.delete(e.pointerId)
  s.onwheel = e => { e.preventDefault(); desk.zoom(e.deltaY < 0 ? 1.15 : 1 / 1.15) }; s.onclick = e => { if (!e.detail) [$('y-go'), $('y-hand'), ...$('y-kinds').children].find(b => b.offsetParent && !b.disabled)?.focus({ focusVisible: true }) }
  s.onkeydown = e => { if (e.key === '+' || e.key === '=') desk.zoom(1.2); else if (e.key === '-') desk.zoom(1 / 1.2); else if (e.code === 'KeyR') $('y-turn').click() }
  $('y-places').onclick = e => { const b = e.target.closest('button'); if (!b) return; y.i = +b.dataset.place; y.kind = y.pick = -1; y.zoom = 1; sfx.notch(); say(''); fresh(); $('y-places').querySelector('[aria-pressed=true]').focus({ focusVisible: false }) }
  // A tap picks a module, dragging it onto a port puts it there
  const list = $('y-kinds'); let held = null; const pick = (k, keep) => { y.kind = y.kind === k && !keep ? -1 : k; y.pick = -1; y.turn = 0; y.port = 0; if (y.kind > 0 && !free(y.all, k, 0).length && free(y.all, k, 1).length) y.turn = 1; say(''); show(); return list.querySelector(`[data-kind="${k}"]`) }
  list.onclick = e => { const b = e.target.closest('button'); if (!b) return; sfx.notch(); const wasOn = y.kind; pick(+b.dataset.kind).focus({ focusVisible: false }); if (!e.detail && y.kind > 0 && y.ports.length && wasOn !== y.kind) $('y-sky').focus({ focusVisible: true }) }
  list.onpointerdown = e => { const b = e.target.closest('button'); held = b && { k: +b.dataset.kind, x: e.clientX } }
  addEventListener('pointerup', e => { const h = held; held = null; if (!h || !desk.on) return; const r = s.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return; pick(h.k, true); draw(); if (y.view.at) tap(e.clientX - r.left, e.clientY - r.top, 120) })
  $('y-go').onclick = add; $('y-off').onclick = off; $('y-turn').onclick = () => { if (y.kind < 1) return; y.turn ^= 1; sfx.ratchet(); const was = y.ports[y.port]; show(); const i = y.ports.findIndex(p => p.join() === was?.join()); if (i >= 0) { y.port = i; show() } }
  $('y-fly').onclick = () => hooks.fly(y.i); $('y-hand').onclick = () => hooks.hand(y.i, y.pick)
}
const START = build([0])[0]
function draw() {
  y.stale = false; const c = $('y-view'); if (!c.clientWidth) return; if (y.fresh) { if (y.o) drop(y.o); y.fresh = false; y.o = model(y.all, balance(y.all).on, true, !y.all.length ? START : y.kind > 0 ? trial() : null) }
  y.view.tilt = y.tilt; y.view.zoom = y.zoom; turntable(y.o, c, y.spin, y.view)
  const g = c.getContext('2d'), k = c.width / c.clientWidth, put = (x, q, r, col) => { for (let i = -r; i <= r; i++) { g.fillStyle = col; g.fillRect(Math.round(x * k) + i, Math.round(q * k) - (r - abs(i)), 1, (r - abs(i)) * 2 + 1) } }
  if (y.kind > 0) y.ports.forEach((p, i) => { const [x, q] = y.view.at(tip(p)); put(x, q, i === y.port ? 6 : 4, '#110f1c'); put(x, q, i === y.port ? 5 : 3, i === y.port ? '#ffe9a0' : '#86f0a8') })
  else if (y.all[y.pick]) { const [x, q] = spots()[y.pick].slice(1), a = Math.round(x * k), b = Math.round(q * k); g.fillStyle = '#ffe9a0'; for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.fillRect(a + u * 12 - (u > 0 ? 4 : 0), b + v * 12, 5, 1); g.fillRect(a + u * 12, b + v * 12 - (v > 0 ? 4 : 0), 1, 5) } }
}
export function stepDesign(dt) { // drawn again only when something changed
  if (!desk.on) return; if (abs(gp.lookX) > .1 || abs(gp.lookY) > .1) { y.spin -= gp.lookX * dt * 2; y.tilt = min(1.45, max(-1.2, y.tilt + gp.lookY * dt * 1.6)); y.stale = true }
  const c = $('y-view'), size = c.clientWidth + ',' + c.clientHeight; if (y.stale || size !== y.size) { y.size = size; draw() }
}
