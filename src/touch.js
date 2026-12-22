// Phone controls: stick, buttons, throttle, menu and tilt steering. The game reads `pad` each step.
const $ = id => document.getElementById(id), clamp = (x, a, b) => Math.min(b, Math.max(a, x))
const load = () => { try { return JSON.parse(localStorage.getItem('pixel-jet')) ?? {} } catch { return {} } }
const saved = load(), save = () => { try { localStorage.setItem('pixel-jet', JSON.stringify(saved)) } catch {} }
export const pad = { on: false, flip: !!saved.flip, tilting: false, x: 0, y: 0 }
export const opts = { ride: saved.ride ?? 0, action: saved.action ?? !matchMedia('(prefers-reduced-motion: reduce)').matches }
export const menu = $('menu')
export let openMenu = () => {}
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
export function steer() {
  if (!pad.tilting) return { x: pad.x, y: pad.y }
  return { x: clamp(dead(tx / .6, .08), -1, 1), y: clamp(dead(wrap(level - lean) / .45, .14), -1, 1) } // top edge towards you = nose up
}

const perms = Promise.race([Promise.resolve(window.claude?.use?.('permissions')).catch(() => null), new Promise(r => setTimeout(r, 6000, null))])
function useStick() { pad.tilting = false; saved.tilt = false; save(); removeEventListener('deviceorientation', onTilt); $('s-stick').checked = true; document.body.classList.remove('tilt') }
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
let room = { on: false }
export function roomUi() { // the pause menu's room line and buttons
  document.body.classList.toggle('room', room.on); $('m-main').textContent = room.on ? 'Leave room' : 'Main menu'
  const n = room.on ? room.players.size + 1 : 0; $('m-room').textContent = room.on ? `Room ${room.code}, ${n} player${n > 1 ? 's' : ''}. ${rules()}. The game does not pause.` : ''
  $('t-legend').textContent = room.on ? `Room ${room.code}: ${rules().toLowerCase().replace('pvp', 'PvP')}` : 'Choose your ride'
}
const rules = () => `Enemies ${room.enemies ? 'on' : 'off'}, PvP ${room.pvp ? 'on' : 'off'}`
const link = () => location.href.split('#')[0] + '#' + room.code
export function setupTitle({ play, preview, name, icons, net, join, leave }) {
  room = net
  const page = $('title'), home = $('t-home'), pick = $('t-pick'), friends = $('t-friends'), code = $('t-code'), say = s => { $('t-status').textContent = s }, rides = [...pick.querySelectorAll('[name=pick]')]
  const step = (picking, quiet) => { friends.hidden = true; home.hidden = picking; pick.hidden = !picking; page.classList.toggle('picking', picking); (picking ? rides.find(r => r.checked) : $('t-start')).focus(quiet ? { focusVisible: false } : {}) }
  name($('t-name')); icons([...pick.querySelectorAll('canvas')])
  rides.forEach((r, i) => { r.onchange = () => { opts.ride = saved.ride = i; save(); preview(i) } })
  $('t-start').onclick = () => step(true)
  const back = () => { if (net.on) leave(); step(false) }
  $('t-back').onclick = $('t-home-again').onclick = back
  // Rooms: make one or type a friend's code, then pick a vehicle
  const meet = () => { home.hidden = pick.hidden = true; friends.hidden = false; say(''); $('t-name-in').value = saved.name ?? ''; $('t-enemies').checked = !!saved.enemies; $('t-pvp').checked = saved.pvp ?? true; (code.value ? $('t-join') : $('t-create')).focus() }
  const enter = async c => {
    saved.name = $('t-name-in').value.trim(); saved.enemies = $('t-enemies').checked; saved.pvp = $('t-pvp').checked; save(); say(c ? 'Joining...' : 'Making a room...'); $('t-create').disabled = $('t-join').disabled = true
    try { await join(saved.name, c, saved); if (friends.hidden) return leave(); step(true); $('t-share').hidden = false } catch (e) { say(e.message) } finally { $('t-create').disabled = $('t-join').disabled = false }
  }
  $('t-together').hidden = !net.available; $('t-together').onclick = meet
  $('t-create').onclick = () => enter()
  code.oninput = () => { code.value = code.value.toUpperCase().replace(/[^A-Z0-9]/g, '') }
  friends.onsubmit = e => { e.preventDefault(); if (code.value.length === 5) enter(code.value); else say('A room code has 5 letters and numbers.') }
  const copy = async b => { const was = b.textContent; try { if (navigator.share && pad.on) await navigator.share({ url: link() }); else { await navigator.clipboard.writeText(link()); b.textContent = 'Link copied' } } catch (e) { if (e.name !== 'AbortError') b.textContent = 'Code: ' + net.code } setTimeout(() => { b.textContent = was }, 2500) }
  for (const id of ['t-share', 'm-share']) $(id).onclick = e => copy(e.currentTarget)
  $('t-settings').onclick = () => openMenu()
  addEventListener('keydown', e => { if (e.code === 'Escape' && !page.hidden && !menu.open && home.hidden) back() })
  pick.onsubmit = e => { e.preventDefault(); play() }
  return {
    picking: () => !pick.hidden,
    show() { page.hidden = false; document.body.classList.add('title'); rides.forEach((r, i) => { r.checked = i === opts.ride }); step(false, true); $('t-share').hidden = true; const c = location.hash.slice(1).toUpperCase(); if (net.available && /^[A-Z2-9]{5}$/.test(c)) { code.value = c; history.replaceState(null, '', location.pathname + location.search); meet() } },
    hide() { page.hidden = true; document.body.classList.remove('title'); document.activeElement?.blur(); document.querySelectorAll('[name=ride]').forEach((r, i) => { r.checked = i === opts.ride }) },
  }
}

// Double tap the stick for a barrel roll, towards the side that was tapped
let tapAt = -1e9, tapEnd = -1e9
export function setupTouch({ act, setWar, setRide, swap, keys, ride, startSound, isMuted }) {
  const show = () => { if (pad.on) return; pad.on = true; document.body.classList.add('touch') }
  if (matchMedia('(pointer: coarse)').matches) show()
  addEventListener('pointerdown', e => { if (e.pointerType === 'touch') show() }, true)
  // iPhones unlock sound and motion when a tap ends
  let pending = saved.tilt
  addEventListener('click', e => { startSound(); if (pending && !e.target.closest('#menu')) { pending = false; startTilt() } }, true)
  addEventListener('contextmenu', e => { if (pad.on) e.preventDefault() })

  const hold = (el, down, move, up) => {
    el.addEventListener('pointerdown', e => { if (el.pid !== undefined) return; e.preventDefault(); el.pid = e.pointerId; el.setPointerCapture(e.pointerId); el.classList.add('down'); down?.(e); move?.(e) })
    el.addEventListener('pointermove', e => { if (e.pointerId === el.pid) move?.(e) })
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, e => { if (e.pointerId !== el.pid) return; el.pid = undefined; el.classList.remove('down'); up?.() })
  }
  const knob = $('knob')
  hold($('stick'), e => {
    if (tapEnd - tapAt < 200 && e.timeStamp - tapEnd < 250) { const r = $('stick').getBoundingClientRect(); ride().startBarrel?.(e.clientX < r.left + r.width / 2 ? -1 : 1) }
    tapAt = e.timeStamp
  }, e => {
    const r = $('stick').getBoundingClientRect(), R = r.width / 2 - 14; let x = (e.clientX - r.left - r.width / 2) / R, y = (e.clientY - r.top - r.height / 2) / R
    const l = Math.max(1, Math.hypot(x, y)); x /= l; y /= l
    knob.style.transform = `translate(${x * R}px,${y * R}px)`; pad.x = dead(x, .1); pad.y = dead(y, .14) // pulling down lifts the nose
  }, () => { tapEnd = performance.now(); pad.x = pad.y = 0; knob.style.transform = '' })
  hold($('b-guns'), () => keys.add('Space'), null, () => keys.delete('Space'))
  hold($('b-missile'), () => act('KeyF'))
  hold($('throttle'), null, e => { const r = $('throttle').getBoundingClientRect(); ride().throttle = clamp((r.bottom - e.clientY) / r.height, 0, 1) })
  // Not click: browsers swallow the click of a tap that lands just after a quick drag
  hold($('b-view'), () => act('KeyC'))
  openMenu = () => { if (menu.open) return; keys.clear(); note(''); const playing = $('title').hidden; $('m-title').textContent = playing ? 'Paused' : 'Settings'; $('m-close').textContent = playing ? 'Keep playing' : 'Done'; $('m-sound').checked = !isMuted(); menu.showModal() }
  hold($('b-menu'), null, null, openMenu)
  $('m-close').onclick = () => menu.close()
  $('m-restart').onclick = () => { act('KeyR'); menu.close() }
  $('m-level').onclick = () => { level = lean; note('Level set.') }
  $('m-sound').onchange = () => act('KeyM')
  // Swap: flick up or down and it ratchets once per 24 px, or just tap for the next one
  let sy = 0, moved = false
  hold($('b-swap'), e => { sy = e.clientY; moved = false }, e => { while (Math.abs(e.clientY - sy) > 24) { const d = Math.sign(e.clientY - sy); sy += d * 24; moved = true; swap(-d) } }, () => { if (!moved) swap(1) })
  $('m-war').checked = !!saved.war; setWar(!!saved.war)
  $('m-war').onchange = e => { saved.war = e.target.checked; save(); setWar(saved.war); note(saved.war ? 'Enemy jets and tanks will turn up now and then.' : '') }
  document.querySelectorAll('[name=ride]').forEach((el, i) => { el.checked = i === opts.ride; el.onchange = () => { opts.ride = saved.ride = i; save(); setRide(i) } })
  // iPhones only give a web page the whole screen from the Home Screen icon
  const full = $('m-full'); if (document.fullscreenEnabled) full.parentElement.hidden = false; else if (!matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches && !navigator.standalone) $('m-home').hidden = false
  full.onchange = () => (full.checked ? document.documentElement.requestFullscreen({ navigationUI: 'hide' }) : document.exitFullscreen()).catch(() => { full.checked = !!document.fullscreenElement })
  document.addEventListener('fullscreenchange', () => { full.checked = !!document.fullscreenElement })
  $('m-action').checked = opts.action
  $('m-action').onchange = e => { opts.action = saved.action = e.target.checked; save() }
  $('m-flip').checked = pad.flip
  $('m-flip').onchange = e => { pad.flip = saved.flip = e.target.checked; save() }
  $('s-stick').onchange = () => { useStick(); note('') }
  $('s-tilt').onclick = () => { if (!pad.tilting) startTilt() }
}
let placed = ''
export function drawPad(f, box, scale) {
  if (!pad.on) return
  $('fill').style.height = f.throttle * 100 + '%'
  const at = [box.x, box.y, box.w, box.h].map(v => Math.round(v * scale) + 'px'), s = $('b-swap').style // the button lies over the drawn ammo reel
  if (at.join() !== placed) { placed = at.join(); [s.left, s.top, s.width, s.height] = at }
}
