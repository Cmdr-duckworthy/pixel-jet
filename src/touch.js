// Phone controls: stick, buttons, throttle, menu and tilt steering. The game reads `pad` each step.
import { real } from './harm.js'
import { levelling } from './flight.js'
import { career, next, planeOf, CHAPTERS } from './career.js'
import { chaff } from './fx.js'
import { PAINTS, TRAILS, got, progress, nearest, kindOf, worn, seat } from './looks.js'
import { seasonCode } from './season.js'
import { turnSeason, detail, setDetail } from './world.js'
import { front } from './frontline.js'
import { units } from './units.js'
import { ROSTER } from './roster.js'
import { list, start, load as loadGame, drop, tidy, MOST } from './saves.js'
const $ = id => document.getElementById(id), clamp = (x, a, b) => Math.min(b, Math.max(a, x))
const load = () => { try { return JSON.parse(localStorage.getItem('pixel-jet')) ?? {} } catch { return {} } }
export const saved = load(), save = () => { try { localStorage.setItem('pixel-jet', JSON.stringify(saved)) } catch {} }
// flip turns up and down round for everything. The stick has its own default: pushing up climbs until the menu switch says otherwise.
// point: the jet flies where the stick points. hands: a keyboard was used since the last touch
export const pad = { on: false, flip: !!saved.flip, tilting: false, x: 0, y: 0, hands: false, sliding: false, get up() { return saved.flip !== false }, get point() { return pad.on && !pad.tilting && !saved.direct && !pad.hands } }
export const opts = { ride: saved.ride ?? 0, action: saved.action ?? !matchMedia('(prefers-reduced-motion: reduce)').matches }
export const menu = $('menu')
export const volume = k => saved[k] ?? 1 // k: engine or effects
export let openMenu = () => {}
let today = () => ''
const note = s => { $('note').textContent = s }

// Tilt: gravity in screen axes, so it works whichever way round the phone is held
let tx = 0, lean = 0, level = null, seen = false
const dead = (v, d) => Math.abs(v) < d ? 0 : (v - Math.sign(v) * d) / (1 - d)
function onTilt(e) {
  if (e.beta === null || e.gamma === null) return
  seen = true
  const b = e.beta * Math.PI / 180, g = e.gamma * Math.PI / 180, a = (window.screen.orientation?.angle ?? window.orientation ?? 0) * Math.PI / 180
  const ux = -Math.cos(b) * Math.sin(g), uy = Math.sin(b), uz = Math.cos(b) * Math.cos(g)
  const sx = ux * Math.cos(a) - uy * Math.sin(a), sy = ux * Math.sin(a) + uy * Math.cos(a)
  tx = Math.asin(clamp(-sx, -1, 1)); lean = Math.atan2(uz, sy)
  level ??= lean
}
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a))
export function steer() { // y: + is down on the stick. lift: + is nose up, before the menu switch turns everything round
  if (!pad.tilting) return { x: pad.x, y: pad.y, lift: saved.flip === undefined ? -pad.y : pad.y }
  const y = clamp(dead(wrap(level - lean) / .45, .14), -1, 1); return { x: clamp(dead(tx / .6, .08), -1, 1), y, lift: y } // top edge towards you = nose up
}

const perms = Promise.race([Promise.resolve(window.claude?.use?.('permissions')).catch(() => null), new Promise(r => setTimeout(r, 6000, null))])
function useStick() { pad.tilting = false; saved.tilt = false; save(); removeEventListener('deviceorientation', onTilt); $(saved.direct ? 's-direct' : 's-stick').checked = true; document.body.classList.remove('tilt') }
async function startTilt() { // must be called straight from a tap: iPhones only show their prompt then
  const M = window.DeviceMotionEvent, asked = M?.requestPermission ? M.requestPermission().catch(() => 'denied') : Promise.resolve('granted')
  note('Checking the motion sensor...')
  if (await asked === 'granted') {
    seen = false; level = null; addEventListener('deviceorientation', onTilt)
    for (let i = 0; i < 12 && !seen; i++) await new Promise(r => setTimeout(r, 100))
    if (seen) { pad.tilting = true; saved.tilt = true; save(); $('s-tilt').checked = true; document.body.classList.add('tilt'); note('Tilt is on. Hold the phone comfortably and press Set level.'); return }
  }
  return askPage()
}
async function askPage() { // the artifact page has its own permission; allowing it reloads the game
  const p = saved.asked ? null : await perms
  if (p) {
    try {
      if (await p.state('motion') !== 'unavailable') { saved.tilt = saved.asked = true; save(); note('Allow motion when asked. The game reloads, then tap to fly.'); await p.request(['motion']) }
    } catch {}
  }
  useStick(); saved.asked = false; save()
  note('Tilt is not available here, so the stick is on. If you opened this inside another app, open the link in Safari or Chrome instead, and allow motion.')
}

// Main menu: Start leads to the vehicle picker. The page does the work: radios move with the arrow keys and Enter submits.
export const slot = () => opts.ride > 3 ? opts.ride + 1 : opts.ride // where a ride keeps its best score: 4 is the one with friends
let room = { on: false }
export function roomUi() { // the pause menu's room line and buttons
  document.body.classList.toggle('room', room.on); $('m-season').disabled = room.on; $('m-main').textContent = room.on ? 'Leave room' : 'Main menu'
  const n = room.on ? room.players.size + 1 : 0; $('m-room').textContent = room.on ? `Room ${room.code}, ${n} player${n > 1 ? 's' : ''}. ${rules()}. The game does not pause.` : ''
  $('m-games').hidden = !room.on || room.endless; $('m-games').disabled = n < 2; for (const id of ['m-tag', 'm-race', 'm-outlaw', 'm-sea']) $(id).hidden = room.party?.on; $('m-stop').hidden = !room.party?.on; $('m-alone').hidden = n > 1
  const best = saved.best?.[slot()]
  $('t-legend').textContent = room.on ? `Room ${room.code}: ${rules().toLowerCase().replace('pvp', 'PvP')}${room.endless && saved.best?.[4] ? `. Best: ${saved.best[4].toLocaleString('en')}` : ''}` : endless ? best ? `Endless. Best: ${best.toLocaleString('en')}` : 'Endless: one life' : fight ? 'Territory war: choose your ride' : course < 0 ? 'Choose your ride' : 'Choose your jet'
}
const rules = () => room.endless ? 'Endless waves, one team' : `Police ${room.enemies ? 'on' : 'off'}, PvP ${room.pvp ? 'on' : 'off'}`
const link = () => location.href.split('#')[0] + '#' + room.code
let endless = false, course = -1, fight = false, pixelName // what Play starts
export const end = $('end')
// The results of an endless run. Returns through again() or home()
export function showEnd(r, stunt, { again, home }) {
  const k = r.coop ? 4 : slot(), best = (saved.best ??= [0, 0, 0, 0])[k] ?? 0, up = !r.uncounted && r.score > best, which = r.coop ? 'together' : 'with this ride'; if (up) { saved.best[k] = r.score; save() } // 4: with friends
  const n = v => v.toLocaleString('en'); pixelName($('e-title'), 'RUN OVER'); pixelName($('e-score'), n(r.score)); $('e-score').ariaLabel = n(r.score) + ' points'
  $('e-best').textContent = r.uncounted ? 'Not counted. Nothing can hurt that car' : up ? best ? 'New best! It was ' + n(best) : 'Your first score ' + which : `Best ${which}: ` + n(best)
  $('e-wave').textContent = r.wave; $('e-kills').textContent = r.kills; $('e-mult').textContent = 'x' + r.best
  $('e-fact').textContent = [r.coop && `You got ${r.mine} of them.`, r.biggest && `Biggest single score: ${n(r.biggest)}.`, stunt && `Favourite move: ${stunt[0].toLowerCase()}, ${stunt[1]} time${stunt[1] > 1 ? 's' : ''}.`].filter(Boolean).join(' ')
  const near = nearest(), names = r.got.map(l => `${l.name} ${kindOf(l)}`); $('e-got').textContent = names.length ? `Earned: ${names.join(', ')}` : ''
  $('e-near').hidden = !near; if (near) { $('e-goal').textContent = `Next: ${near.l.name} ${kindOf(near.l)}. ${near.l.how}${progress(near.l)}`; $('e-bar').value = near.u }
  $('e-again').onclick = () => { end.close(); again() }; $('e-main').onclick = () => { end.close(); home() }; end.oncancel = e => { e.preventDefault(); $('e-main').click() }
  $('e-next').hidden = true; end.showModal(); $('e-again').focus({ focusVisible: false })
}
// The end of a mission. m: { name, won, t, was, best, next }
const clockOf = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`
export function showDone(m, { again, next, home }) {
  end.classList.add('era'); pixelName($('e-title'), m.won ? 'MISSION DONE' : 'MISSION LOST'); pixelName($('e-score'), clockOf(m.t)); $('e-score').ariaLabel = clockOf(m.t); $('e-best').textContent = !m.won ? '' : m.best ? m.was ? 'New best! It was ' + clockOf(m.was) : 'Your first time' : 'Best: ' + clockOf(m.was); $('e-fact').textContent = m.name
  const go = fn => () => { end.close(); end.classList.remove('era'); fn() }; $('e-next').hidden = !m.next; $('e-next').onclick = go(next); $('e-again').onclick = go(again); $('e-main').onclick = go(home); end.oncancel = e => { e.preventDefault(); $('e-main').click() }
  end.showModal(); $(m.next ? 'e-next' : 'e-again').focus({ focusVisible: false })
}
export const garage = $('garage'), rematch = { go() {} } // rematch: handed over by main.js
// The pause page. Vehicle goes straight to the vehicle page where a change is allowed, and the tabs go along
export const desk = { on: false, open() {}, move() {}, zoom() {}, may: () => true } // the station yard, handed over the same way. may: is there one to show
export const chart = { on: false, open() {}, move() {}, zoom() {} } // chart.js, handed over by main.js: importing it here would go round in a circle
const nav = $('m-tabs'), tabOf = k => nav.querySelector(`[data-tab=${k}]`); let before = 'map'
let press = () => {}
export function tab(k, own) { // own: they pressed it themselves, so the war map may take over
  if (k === 'map' && front.on) { if (own) { menu.close(); return press('KeyB') }; k = 'ride' }
  const swap = k === 'ride' && getComputedStyle($('m-ride')).display !== 'none' && $('title').hidden && own; if (!swap) { before = k; menu.dataset.at = k }
  for (const s of menu.querySelectorAll('[data-page]')) s.hidden = s.dataset.page !== menu.dataset.at
  for (const b of nav.children) { b.classList.toggle('on', b.dataset.tab === k); b.ariaPressed = b.dataset.tab === k }
  tabOf('yard').hidden = !desk.may(); chart.on = desk.on = false; note(''); if (swap) { $('m-ride').click(); garage.prepend(nav); return }
  if (k === 'map') { chart.open(); $('s-sky').focus({ focusVisible: false }) } else if (k === 'yard') { desk.open(); $('y-sky').focus({ focusVisible: false }) } else (own ? tabOf(k) : $('m-close')).focus({ focusVisible: false })
  if (k === 'ride') { const r = $('t-pick').querySelector(`[value="${career.on ? career.data.at : opts.ride}"]`).parentElement; const [n, ...about] = r.querySelectorAll('b,small'); $('r-name').textContent = n.textContent; $('r-about').textContent = about.map(s => s.textContent).join('\n') }
  if (k === 'career') { const c = career.data, p = c && next(c); $('k-name').textContent = c ? `${c.ch}. ${CHAPTERS[c.ch - 1]}` : 'Harrow Field'; $('k-about').textContent = !c ? 'An airfield that needs a pilot. Start with a crop duster, end up at another star.' : `Day ${c.day}, ${c.flights} job${c.flights === 1 ? '' : 's'} flown\n${c.cash.toLocaleString('en')} credits${p ? `\nNext: ${p.name}, ${c.cash >= p.cost ? 'you can buy it' : (p.cost - c.cash).toLocaleString('en') + ' to go'}` : ''}${career.on ? `\nJob: ${career.job?.title ?? 'none, pick one at the field'}` : ''}`; $('k-go').textContent = career.on ? career.job ? 'Job board, drop the job' : 'Job board' : c ? 'Go to Harrow Field' : 'Start a career' }
}
export function setupTitle({ today: day, flyToday, newest, opened, onward, mission, missions, icon, courses, play, preview, dress, name, icons, net, join, leave, swap }) {
  room = net; pixelName = name
  for (const p of ROSTER) { // each at the end of its own part of the list
    const l = [...$('g-tabs').children].find(b => b.textContent === (p.barn ? 'Found' : p.tab)).dataset; $('t-pick').querySelector(`[value="${l.rides.split(' ').pop()}"]`).parentElement.insertAdjacentHTML('afterend', `<label${p.barn ? ' class="old"' : p.secret ? ' class="secret"' : ''}><input type="radio" name="pick" value="${p.ride}"><canvas aria-hidden="true"></canvas><span><b>${p.name}</b>${p.about.map(s => `<small>${s}</small>`).join('')}</span></label>`); l.rides += ' ' + p.ride
  }
  const page = $('title'), home = $('t-home'), saves = $('t-saves'), make = $('t-new'), first = () => $($('t-go').hidden ? 't-make' : 't-go'), races = $('t-races'), eras = $('t-eras'), pick = $('t-pick'), friends = $('t-friends'), code = $('t-code'), say = s => { $('t-status').textContent = s }, rides = [...pick.querySelectorAll('[name=pick]')]
  // The vehicle page. From the main menu the choice also parks outside; from the pause menu nothing changes until Fly it
  let swapping = false
  const tabs = [...$('g-tabs').children].map(b => [b, b.dataset.rides.split(' ').map(Number)]), at = () => rides.find(r => r.checked) ?? rides[0], there = r => getComputedStyle(r.parentElement).display !== 'none'
  const found = () => { for (const r of rides) r.parentElement.classList.toggle('got', !!saved.tally?.[r.parentElement.matches('.secret') ? 'xtreme' : 'old' + ({ 32: 'G', 33: 'H' }[r.value] ?? 'ABCDEFIJKL'[planeOf(+r.value)?.old])]); if (there(at()) || !at().parentElement.matches('.old, .secret')) return; rides[0].checked = true; opts.ride = saved.ride = 0 } // the planes from the barns, once they have been flown home
  const mark = () => { found(); const [n, ...about] = at().parentElement.querySelectorAll('b,small'); $('g-name').textContent = n.textContent; $('g-about').textContent = +at().value === 67 && saved.tally?.xpart > 5 ? 'The time machine, whole again\nNothing gets through' : about.map(s => s.textContent).join('\n'); $('g-boss').hidden = +at().value !== 67 || !(saved.tally?.xpart > 5) || career.on || room.on; for (const [b, l] of tabs) { const on = l.includes(+at().value); b.classList.toggle('on', on); b.ariaPressed = on; b.hidden = !rides.some(r => l.includes(+r.value) && there(r)) } }
  for (const [b, l] of tabs) b.onclick = () => { const r = rides.find(r => l.includes(+r.value) && there(r)); r.checked = true; r.onchange(); if (!shop.hidden) return; r.focus({ preventScroll: true }); r.parentElement.scrollIntoView({ block: 'start' }) }
  const show = on => { if (on) { garage.classList.toggle('still', swapping) // on top of the pause page it is only another tab
    icons?.(document.querySelectorAll('#t-pick canvas')); icons = null; if (!garage.open) garage.showModal(); mark(); at().parentElement.scrollIntoView({ block: 'nearest' }) } else { swapping = false; if (garage.open) garage.close() } }
  $('m-ride').onclick = () => { swapping = true; garage.classList.remove('racing', 'earthly'); for (const r of rides) r.checked = +r.value === opts.ride; $('t-legend').textContent = 'Change vehicle'; $('t-share').hidden = true; pick.hidden = false; shop.hidden = true; show(true); at().focus({ focusVisible: false }) }
  garage.oncancel = e => { e.preventDefault(); shop.hidden ? $('t-back').onclick() : visit(false) }
  name($('g-title'), 'VEHICLES'); $('g-again').onchange = e => { const n = e.target.value; e.target.value = ''; if (n) { show(false); menu.close(); rematch.go(+n) } }
  const step = (picking, quiet) => { friends.hidden = races.hidden = eras.hidden = saves.hidden = make.hidden = true; home.hidden = picking; if (!picking) offer(); if (picking) { pick.hidden = false; shop.hidden = true } page.classList.toggle('picking', picking); show(picking); (picking ? rides.find(r => r.checked) : first()).focus(quiet ? { focusVisible: false } : {}) }
  name($('t-name'))
  for (const r of rides) r.onchange = () => { if (!swapping) { opts.ride = saved.ride = +r.value; save(); preview(opts.ride); roomUi() } mark() }
  // Paint shop: every look can be tried on the vehicle outside; only the earned ones stay on
  const shop = $('t-shop'), chosen = () => [PAINTS, TRAILS].map((_, k) => +shop.querySelector(`[name=${['paint', 'trail'][k]}]:checked`).value)
  const tell = (list, i) => { const l = list[i]; $('t-look').textContent = `${l.name}. ${l.how ? got(l) ? 'Earned: ' + l.how.replace(/^.*: /, '').toLowerCase() : l.how + progress(l) : 'Yours from the start'}` }
  for (const [k, list] of [PAINTS, TRAILS].entries()) for (const [i, l] of list.entries()) {
    const b = document.createElement('label'), r = document.createElement('input'), c = document.createElement('canvas'), g = c.getContext('2d'), n = l.c.length; r.type = 'radio'; r.name = ['paint', 'trail'][k]; r.value = i; c.width = c.height = 12
    for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) { g.fillStyle = '#' + l.c[k ? Math.floor(x / 12 * n) : x + y < 11 ? 0 : x + y < 17 ? 1 : 2].toString(16).padStart(6, '0'); g.fillRect(x, y, 1, 1) }
    r.onchange = () => { dress(...chosen()); tell(list, i); if (got(l)) { saved[seat.car && !k ? 'coat' : r.name] = i; save() } }; b.append(r, c); $('t-' + r.name + 's').append(b)
  }
  const visit = (on, k = 0) => { shop.hidden = !on; pick.hidden = on; for (const [k, list] of [PAINTS, TRAILS].entries()) shop.querySelectorAll(`[name=${['paint', 'trail'][k]}]`).forEach((r, i) => { r.checked = i === worn()[k]; r.ariaLabel = list[i].name + (got(list[i]) ? '' : ', locked'); r.parentElement.classList.toggle('locked', !got(list[i])); r.parentElement.hidden = !!list[i].car && !seat.car }); dress(...worn()); tell(k ? TRAILS : PAINTS, worn()[k]); (on ? shop.querySelectorAll(':checked')[k] : $('t-paint')).focus() }
  $('t-paint').onclick = () => visit(true); $('t-trail').onclick = () => visit(true, 1); shop.onsubmit = e => { e.preventDefault(); visit(false) }
  const choose = (run, c = -1, w = false, make = false) => { making = make; endless = run; course = c; fight = w; roomUi(); garage.classList.toggle('racing', c >= 0); garage.classList.toggle('earthly', run || w || c >= 0); if ((run || w || c >= 0) && opts.ride === 15) { rides[0].checked = true; rides[0].onchange() } if (c >= 0 && [2, 3, 11, 12].includes(opts.ride)) { rides[0].checked = true; rides[0].onchange() }; step(true) }
  $('t-today').onclick = flyToday; $('t-start').onclick = () => choose(false, -1, false, true); $('t-endless').onclick = () => choose(true); $('t-war').onclick = () => choose(false, -1, true)
  // Air races: a course, then a jet
  $('t-race').onclick = () => { home.hidden = true; races.hidden = false; courses().forEach((b, i) => { $('t-best' + i).textContent = b ? 'Best ' + b : 'No time yet' }); races.querySelector(':checked').focus({ focusVisible: false }) }
  races.onsubmit = e => { e.preventDefault(); choose(false, +races.querySelector(':checked').value) }; $('t-races-back').onclick = () => step(false)
  // Missions: each with its own plane, so there is nothing else to choose
  $('t-era').onclick = () => {
    const list = eras.querySelector('fieldset'), l = missions(), first = !list.querySelector('label'), at = Math.max(0, l.findIndex(m => !m.best))
    if (first) for (const [i, m] of l.entries()) { list.insertAdjacentHTML('beforeend', `<label><input type="radio" name="era" value="${i}"><canvas aria-hidden="true"></canvas><span><b>${m.name}</b><small>${m.year}. ${m.about}</small><small id="t-era${i}"></small></span></label>`); icon(list.lastElementChild.querySelector('canvas'), m.o) }
    l.forEach((m, i) => { $('t-era' + i).textContent = m.best ? 'Best ' + clockOf(m.best) : '' }); home.hidden = true; eras.hidden = false; const r = list.querySelectorAll('input')[at]; r.checked = true; r.focus({ focusVisible: false }); r.parentElement.scrollIntoView({ block: 'nearest' })
  }
  eras.onsubmit = e => { e.preventDefault(); mission(+eras.querySelector(':checked').value) }; $('t-eras-back').onclick = () => step(false)
  // Every career and free flight there is, see saves.js. The one loaded last is a press away, whichever device that was on
  let making = false, all = [], sure = false
  const offer = () => { const [n, how] = day(); $('t-today').querySelector('b').textContent = n; $('t-today').querySelector('small').textContent = how; $('t-today').classList.toggle('did', how !== 'Not done yet'); all = list(saved); $('t-go').hidden = $('t-load').hidden = !all.length }, count = (n, s) => `${n} ${s}${n === 1 ? '' : 's'}`
  const about = g => { const d = g.data ?? {}, n = Object.values(d.towns ?? {}).filter(w => w.col > 3).length, y = Object.keys(d.yards ?? {}).length + (d.parts ?? 0); return g.kind === 'career' ? [`Career, day ${d.day ?? 1}`, `${(d.cash ?? 0).toLocaleString('en')} credits, ${count(d.own?.length ?? 1, 'plane')}`] : ['Free flight', [n && count(n, 'colony').replace('colonys', 'colonies'), y && count(y, 'station'), g.ride !== undefined && rides.find(r => +r.value === g.ride)?.parentElement.querySelector('b').textContent].filter(Boolean).join(', ') || 'Nothing built yet'] }
  const turn = g => { loadGame(saved, g.id); if (g.ride !== undefined) opts.ride = saved.ride = g.ride; save(); opened(); if (g.kind === 'career') return onward(); making = endless = fight = false; course = -1; play(opts.ride) }
  $('t-go').onclick = async () => { const b = $('t-go'); if (b.ariaBusy === 'true') return; b.ariaBusy = 'true'; b.textContent = 'Loading...'; const go = await newest(); b.ariaBusy = 'false'; b.textContent = 'Continue'; offer(); if (go && !home.hidden && !page.hidden && !document.querySelector('dialog[open]') && all[0]) turn(all[0]) }
  $('t-make').onclick = () => { const no = all.length >= MOST; home.hidden = true; make.hidden = false; $('t-career').disabled = $('t-start').disabled = no; $('t-full').textContent = no ? `You have ${MOST} saves. Delete one under Load game first.` : ''; $(no ? 't-new-back' : 't-career').focus({ focusVisible: false }) }
  const shelf = () => { sure = false; $('t-drop').textContent = 'Delete' }
  const lay = () => { offer(); shelf(); if (!all.length) return step(false); const l = saves.querySelector('fieldset'); l.querySelectorAll('label').forEach(e => e.remove())
    for (const g of all) { const [name, what] = about(g); l.insertAdjacentHTML('beforeend', `<label><input type="radio" name="save" value="${g.id}"><span><b>${name}</b><small>${what}</small><small>${g.at > 9 ? 'Loaded ' + new Date(g.at).toLocaleString('en-AU', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : ''}</small></span></label>`) }
    for (const r of l.querySelectorAll('input')) r.onchange = shelf; home.hidden = true; saves.hidden = false; const r = l.querySelector('input'); r.checked = true; r.focus({ focusVisible: false }) }
  const picked = () => all.find(g => g.id === saves.querySelector(':checked')?.value)
  $('t-load').onclick = lay; saves.onsubmit = e => { e.preventDefault(); const g = picked(); if (g) turn(g) }; $('t-saves-back').onclick = $('t-new-back').onclick = () => step(false)
  $('t-drop').onclick = () => { if (!sure) { sure = true; $('t-drop').textContent = 'Really?'; return } const g = picked(); if (g) { drop(saved, g.id); save(); opened() } lay() }
  const back = () => { if (swapping) return show(false); if (net.on) leave(); step(false) }
  $('t-back').onclick = $('t-home-again').onclick = back
  // Rooms: make one or type a friend's code, then pick a vehicle
  const keepRide = () => { const g = tidy(saved).games[saved.cur.free]; if (g && !career.on && !net.on) g.ride = opts.ride }
  const meet = () => { making = endless = fight = false; course = -1; garage.classList.remove('racing', 'earthly'); home.hidden = true; friends.hidden = false; say(''); $('t-name-in').value = saved.name ?? ''; $('t-police').checked = saved.police ?? true; $('t-pvp').checked = saved.pvp ?? true; $('t-waves').checked = !!saved.waves; $('t-waves').onchange(); (code.value ? $('t-join') : $('t-create')).focus() }
  const enter = async c => {
    saved.name = $('t-name-in').value.trim(); saved.police = $('t-police').checked; saved.pvp = $('t-pvp').checked; saved.waves = $('t-waves').checked; save(); say(c ? 'Joining...' : 'Making a room...'); $('t-create').disabled = $('t-join').disabled = true
    try { await join(saved.name, c, saved); if (friends.hidden) return leave(); step(true); $('t-share').hidden = false } catch (e) { say(e.message) } finally { $('t-create').disabled = $('t-join').disabled = false }
  }
  $('t-waves').onchange = () => { for (const id of ['t-police', 't-pvp']) $(id).disabled = $('t-waves').checked }
  $('t-together').hidden = !net.available; $('t-together').onclick = meet
  $('t-create').onclick = () => enter()
  code.oninput = () => { code.value = code.value.toUpperCase().replace(/[^A-Z0-9]/g, '') }
  friends.onsubmit = e => { e.preventDefault(); if (code.value.length === 5) enter(code.value); else say('A room code has 5 letters and numbers.') }
  const copy = async b => { const was = b.textContent; try { if (navigator.share && pad.on) await navigator.share({ url: link() }); else { await navigator.clipboard.writeText(link()); b.textContent = 'Link copied' } } catch (e) { if (e.name !== 'AbortError') b.textContent = 'Code: ' + net.code } setTimeout(() => { b.textContent = was }, 2500) }
  for (const id of ['t-share', 'm-share']) $(id).onclick = e => copy(e.currentTarget)
  $('t-settings').onclick = () => openMenu()
  addEventListener('keydown', e => { if (e.code === 'Escape' && !page.hidden && !menu.open && !garage.open && !$('album').open && !$('account').open && home.hidden) back() })
  pick.onsubmit = e => { e.preventDefault(); if (swapping) { opts.ride = saved.ride = +at().value; keepRide(); save(); garage.classList.remove('still'); menu.classList.add('still'); show(false); menu.close(); return swap(opts.ride) } if (!net.on && !endless && !fight && course < 0) { if (making) { start(saved, 'free'); opened() } keepRide(); save() } making = false; play(opts.ride, net.on ? net.endless : endless, net.on ? -1 : course, fight && !net.on) }
  return {
    offer, chosen: () => +at().value,
    show() { page.hidden = false; dress(...worn()); document.body.classList.add('title'); for (const r of rides) r.checked = +r.value === opts.ride; step(false, true); $('t-share').hidden = true; const c = location.hash.slice(1).toUpperCase(); if (net.available && /^[A-Z2-9]{5}$/.test(c)) { code.value = c; history.replaceState(null, '', location.pathname + location.search); meet() } },
    hide() { show(false); page.hidden = true; dress(...worn()); document.body.classList.remove('title'); document.activeElement?.blur() },
  }
}

// Double tap the stick for a barrel roll, towards the side that was tapped, if that is switched on in the settings
let tapAt = -1e9, tapEnd = -1e9
export function setupTouch({ daily, act, tick, name, swap, keys, ride, startSound, isMuted, setLevel }) {
  press = act; today = daily
  const show = () => { if (pad.on) return; pad.on = true; document.body.classList.add('touch') }
  if (matchMedia('(pointer: coarse)').matches) show()
  addEventListener('pointerdown', e => { if (e.pointerType === 'touch') show() }, true)
  // iPhones unlock sound and motion when a tap ends
  let pending = saved.tilt
  addEventListener('click', e => { startSound(); if (pending && !e.target.closest('#menu')) { pending = false; startTilt() } }, true)
  addEventListener('contextmenu', e => { if (pad.on || !e.target.closest?.('a, #t-name-in, #t-code, #o-code')) e.preventDefault() }) // a mouse keeps it for links and for pasting a room code

  // iPhones can take a finger over for themselves (the Dynamic Island) and never say that it lifted. So the newest finger on a control
  // always gets it, and a control lets go as soon as the list of fingers has none that began on it
  const held = new Map()
  const letGo = e => { for (const [el, drop] of held) if (![...e.touches ?? []].some(q => el.contains(q.target))) drop() }
  for (const n of ['touchstart', 'touchend', 'touchcancel']) addEventListener(n, letGo, { capture: true, passive: true })
  document.addEventListener('visibilitychange', e => { if (document.hidden) letGo(e) })
  // iPhones zoom in on a double tap even where touch-action says not to (WebKit bug 218015). Only the second tap is stopped: the click of the first starts the sound
  let lifted = -1e9
  addEventListener('touchend', e => { if (e.timeStamp - lifted < 400 && e.cancelable && (e.target.closest('#pad,#screen,#b-comms') || !e.target.closest('button,input,label,a,textarea'))) e.preventDefault(); lifted = e.timeStamp }, { capture: true, passive: false })
  const hold = (el, down, move, up) => {
    const drop = () => { el.pid = undefined; held.delete(el); el.classList.remove('down'); up?.() }
    el.addEventListener('pointerdown', e => { e.preventDefault(); el.pid = e.pointerId; held.set(el, drop); el.setPointerCapture(e.pointerId); el.classList.add('down'); down?.(e); move?.(e) })
    el.addEventListener('pointermove', e => { if (e.pointerId === el.pid) move?.(e) })
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, e => { if (e.pointerId === el.pid) drop() })
  }
  // The stick starts wherever the thumb lands, and its centre follows a thumb that slides further than it reaches
  const stick = $('stick'), REACH = 54, put = (k, v) => stick.style.setProperty(k, v)
  let ox = 0, oy = 0
  hold(stick, e => {
    pad.hands = false; ox = e.clientX; oy = e.clientY
    if (saved.roll && tapEnd - tapAt < 200 && e.timeStamp - tapEnd < 250) { const r = stick.getBoundingClientRect(); ride().startBarrel?.(e.clientX < r.left + 80 ? -1 : 1) }
    tapAt = e.timeStamp
  }, e => {
    const far = Math.hypot(e.clientX - ox, e.clientY - oy) / REACH, k = Math.max(0, 1 - 1 / (far || 1)); ox += (e.clientX - ox) * k; oy += (e.clientY - oy) * k
    const r = stick.getBoundingClientRect(), x = (e.clientX - ox) / REACH, y = (e.clientY - oy) / REACH; pad.x = dead(x, .1); pad.y = dead(y, .14)
    put('--x', ox - r.left + 'px'); put('--y', oy - r.top + 'px'); put('--dx', x * REACH + 'px'); put('--dy', y * REACH + 'px')
  }, () => { tapEnd = performance.now(); pad.x = pad.y = 0; stick.removeAttribute('style') })
  hold($('b-guns'), () => { keys.add('Space'); act('Space') }, null, () => keys.delete('Space'))
  hold($('b-missile'), () => act('KeyF')); hold($('b-chaff'), () => act('KeyV')); hold($('b-focus'), () => act('ShiftLeft')); hold($('b-hover'), () => { keys.add('KeyH'); act('KeyH') }, null, () => keys.delete('KeyH'))
  hold($('throttle'), () => { pad.sliding = true }, e => { const r = $('throttle').getBoundingClientRect(); const f = ride(); f.throttle = clamp((r.bottom - e.clientY) / r.height, 0, 1); if (f.spec.wild) { const d = (r.top - e.clientY) / 22, up = Math.floor(d), down = Math.floor(d + .45); f.od = clamp(f.od < up ? up : f.od > down ? down : f.od | 0, 0, f.spec.over ?? 4) } }, () => { pad.sliding = false })
  // Not click: browsers swallow the click of a tap that lands just after a quick drag
  hold($('b-view'), () => act('KeyC')); hold($('b-map'), null, null, () => act('KeyB')); hold($('b-comms'), e => { const r = $('b-comms').getBoundingClientRect(); act(document.body.classList.contains('career') && e.clientX > r.left + r.width * .5 ? 'Hang' : 'KeyT') }); $('b-comms').onclick = e => { if (!e.detail) act('KeyT') } // no detail: a screen reader, not a tap
  openMenu = want => { if (menu.open) return want && tab(want); $('m-daily').textContent = today(); menu.classList.remove('still'); $('m-hangar').textContent = career.job ? 'Go to hangar, drop the job' : 'Go to hangar'; keys.clear(); note(''); const playing = $('title').hidden; const head = playing ? 'Paused' : 'Settings'; name($('m-title'), head.toUpperCase()); $('m-title').ariaLabel = head; $('m-close').textContent = playing ? 'Keep playing' : 'Done'; $('m-sound').checked = !isMuted(); $('m-flip').checked = saved.flip ?? (pad.on && !pad.tilting); menu.showModal(); menu.style.pointerEvents = 'none'; setTimeout(() => { menu.style.pointerEvents = '' }, 350); /* the tap that opened it must not press what now lies under the thumb */ tab(want ?? (!playing ? 'settings' : room?.on ? 'room' : front.on ? 'ride' : 'map')) }
  for (const b of nav.children) b.onclick = () => { if (garage.open) $('t-back').click(); tab(b.dataset.tab, true) }
  menu.addEventListener('close', () => { chart.on = false })
  const home = () => { if (garage.open || nav.parentElement !== garage) return; menu.querySelector('h1').after(nav); if (menu.open) tab(before) }
  garage.addEventListener('close', () => { menu.open ? home() : setTimeout(home, 220) }) // the tabs stay for the way out
  hold($('b-out'), () => act('KeyJ')); hold($('b-menu'), null, null, openMenu); hold($('b-signal'), null, null, () => act('Signal')); hold($('b-wing'), () => act('KeyG'))
  for (const n of ['change', 'click']) addEventListener(n, e => { if (n === 'change' ? e.target.matches('[type=checkbox],[type=radio]') : e.target.matches('#menu button,#title button,:is(#end,#album,#map,#garage,#account) button')) tick(12) }, true) // every lever and button clicks
  $('m-close').onclick = () => menu.close()
  $('m-restart').onclick = () => { act('Again'); menu.close() }
  $('m-level').onclick = () => { level = lean; note('Level set.') }
  $('m-sound').onchange = () => act('KeyM')
  for (const k of ['engine', 'effects']) { const e = $('m-' + k); e.value = volume(k) * 100; setLevel(k, volume(k)); e.oninput = () => { saved[k] = e.value / 100; save(); setLevel(k, saved[k]) }; e.onchange = () => tick() }
  // Swap: flick up or down and it ratchets once per 24 px, or just tap for the next one
  let sy = 0, moved = false
  hold($('b-swap'), e => { sy = e.clientY; moved = false }, e => { while (Math.abs(e.clientY - sy) > 24) { const d = Math.sign(e.clientY - sy); sy += d * 24; moved = true; swap(-d) } }, () => { if (!moved) swap(1) })
  // iPhones only give a web page the whole screen from the Home Screen icon
  const full = $('m-full'); if (document.fullscreenEnabled) full.parentElement.hidden = false; else if (!matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches && !navigator.standalone) $('m-home').hidden = false
  full.onchange = () => (full.checked ? document.documentElement.requestFullscreen({ navigationUI: 'hide' }) : document.exitFullscreen()).catch(() => { full.checked = !!document.fullscreenElement })
  document.addEventListener('fullscreenchange', () => { full.checked = !!document.fullscreenElement })
  $('m-action').checked = opts.action
  $('m-action').onchange = e => { opts.action = saved.action = e.target.checked; save() }
  detail.calm = $('m-calm').checked = !!saved.calm; $('m-calm').onchange = e => { detail.calm = saved.calm = e.target.checked; save() }
  detail.saver = $('m-saver').checked = !!saved.saver; $('m-saver').onchange = e => { detail.saver = saved.saver = e.target.checked; save(); setDetail(pad.on ? 1 : 0) }
  real.on = $('m-real').checked = saved.real !== false; $('m-real').onchange = e => { real.on = saved.real = e.target.checked; save() }
  $('m-roll').checked = !!saved.roll; $('m-roll').onchange = e => { saved.roll = e.target.checked; save() }
  levelling.on = $('m-auto').checked = !!saved.auto; $('m-auto').onchange = e => { levelling.on = saved.auto = e.target.checked; save() }
  units.metric = $('m-metric').checked = !!saved.metric; $('m-metric').onchange = e => { units.metric = saved.metric = e.target.checked; save() }
  $('m-flip').onchange = e => { pad.flip = saved.flip = e.target.checked; save() }
  for (const el of document.querySelectorAll('[name=season]')) { el.checked = el.value === (saved.season ?? 'date'); el.onchange = () => { saved.season = el.value; save(); turnSeason(seasonCode(saved.season)) } }
  if (saved.direct) $('s-direct').checked = true
  for (const id of ['s-stick', 's-direct']) $(id).onchange = () => { saved.direct = id === 's-direct'; useStick(); note('') }
  $('s-tilt').onclick = () => { if (!pad.tilting) startTilt() }
}
// Hints for someone's first flight and first drive, one at a time, gone once they have done it
let done = 0, shown = 0
function coach(f) {
  if (f.spec.foot) return
  const el = $('hint'), k = f.tank ? 'drove' : 'flew', busy = pad.x || pad.y; let s = ''
  if (!saved[k] && (f.tank || pad.point && !f.landed && !f.hovering && !f.spec.heli && !f.spec.rocket)) {
    if (busy) done++
    if (f.tank) { s = 'Push the dot to drive. Drag the other side to aim.'; if (done > 150) { saved[k] = true; save(); done = 0 } }
    else if (done < 100) s = 'Pull the dot where you want to fly. Let go to fly level.'
    else { s = `Hold ${pad.up ? 'up' : 'down'} for a loop.${saved.roll ? ' Double tap for a barrel roll.' : ''}`; if (++shown > 420 || f.barrel > 0) { saved[k] = true; save(); done = shown = 0 } }
  }
  if (el.textContent !== s) el.textContent = s
}
// An iPhone Home Screen app can open one status bar shorter than the screen, and only lets go of the strip once the page is as tall as the screen really is.
// So go by the screen itself, on opening and whenever anything changes, never by the height the page is told it has
if (navigator.standalone) {
  const real = () => { const { width: a, height: b } = window.screen; return innerWidth > innerHeight ? Math.min(a, b) : Math.max(a, b) }
  const stretch = () => { document.documentElement.style.minHeight = real() + 'px'; scrollTo(0, 0) }
  const soon = () => { stretch(); for (const t of [100, 400, 1200, 2500]) setTimeout(stretch, t); setTimeout(() => { const gap = real() - innerHeight; $('m-gap').hidden = gap < 20; $('m-gap').textContent = `The iPhone is keeping a strip ${gap} high for its status bar. Delete the Pixel jet icon from the Home Screen, open the game in Safari and add it again. (${innerWidth}x${innerHeight} of ${window.screen.width}x${window.screen.height})` }, 3000) }
  soon(); for (const n of ['resize', 'orientationchange', 'pageshow']) addEventListener(n, n === 'resize' ? stretch : soon); document.addEventListener('visibilitychange', soon)
}
let placed = ''
let filled = ''
export function drawPad(f, box, scale, trigger, ammo, danger, wing, board, winch, phone, out) { // out: may they climb out here? // phone: whether one lies on the screen. board: what the button by a dock says, if it is there. winch: whether the helicopter's is down
  // wing: the wingmen, or false where there are none
  if ($('m-wing').hidden === !!wing) $('m-wing').hidden = !wing; if (wing) { const s = wing.up < 2 ? 'Call a wingman' : 'Send wingmen home'; if ($('m-wing').textContent !== s) $('m-wing').textContent = s }
  if ($('b-map').hidden === front.on) { $('b-map').hidden = !front.on; tabOf('map').textContent = front.on ? 'War map' : 'Star map' }
  if (!pad.on) return
  if ($('b-out').hidden === !!out) $('b-out').hidden = !out
  if ($('b-focus').hidden !== !!f.spec.foot) $('b-focus').hidden = !!f.spec.foot
  const lone = !wing || phone && innerWidth > innerHeight; if ($('b-wing').hidden !== !!lone) $('b-wing').hidden = !!lone // the phone lies there. It is in the menu too
  const c = $('b-chaff'); if (c.hidden === !!danger) c.hidden = !danger; if (danger) { c.textContent = f.tank ? 'Smoke' : 'Chaff'; c.style.setProperty('--ready', chaff.ready); c.classList.toggle('ready', chaff.ready >= 1) }
  const h = $('b-hover'); const there = !!(f.spec.stovl || f.spec.heli || f.spec.fold || board); if (h.hidden === there) h.hidden = !there; if (there) { const s = board ? board : f.spec.heli ? winch ? 'Reel in' : 'Winch' : f.spec.fold ? f.spec.fold.does[Math.round(f.fold ?? f.wings)] : f.landed ? 'Lift off' : f.spec.car ? f.sit ? 'Hover' : 'Land' : f.hover ? 'Fly' : 'Hover'; if (h.textContent !== s) h.textContent = s }
  coach(f); const bar = $('throttle'); bar.classList.toggle('od', f.od > 0); bar.classList.toggle('wild', !!f.spec.wild); bar.style.setProperty('--od', f.od | 0); const k = `scaleY(${f.throttle.toFixed(3)})`; if (k !== filled) $('fill').style.transform = filled = k
  if ($('b-guns').textContent !== trigger) { $('b-guns').textContent = trigger; $('b-guns').classList.toggle('hot', trigger === 'Eject') }
  if ($('b-missile').textContent !== ammo) $('b-missile').textContent = ammo
  const at = [box.x, box.y, box.w, box.h].map(v => Math.round(v * scale) + 'px'), s = $('b-swap').style // the button lies over the drawn ammo reel
  if (at.join() !== placed) { placed = at.join(); [s.left, s.top, s.width, s.height] = at }
}
