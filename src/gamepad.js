// Xbox and PlayStation controllers, read once per frame through the browser's standard button layout.
import { menu, end, garage, chart, desk } from './touch.js'
const title = document.getElementById('title'), album = document.getElementById('album'), war = document.getElementById('map'), office = document.getElementById('office'), scene = document.getElementById('scene'), account = document.getElementById('account'), page = () => account.open ? account : scene.open ? scene : office.open ? office : album.open ? album : war.open ? war : end.open ? end : garage.open ? garage : menu.open ? menu : title.hidden ? null : title // whichever menu is showing
export const gp = { name: '', x: 0, y: 0, yaw: 0, throttle: 0, lookX: 0, lookY: 0, fire: false }
const AXES = ['x', 'y', 'yaw', 'throttle', 'lookX', 'lookY']
const dead = v => Math.abs(v) < .14 ? 0 : (v - Math.sign(v) * .14) / .86
const brand = id => /dualsense|playstation|054c/i.test(id) ? /0ce6|0df2|dualsense/i.test(id) ? 'PS5' : 'PLAYSTATION' : /xbox|xinput|045e/i.test(id) ? 'XBOX' : 'GAME'
let was = [], device = null, tilted = 0

const still = () => { for (const k of AXES) gp[k] = 0; gp.fire = gp.job = false }
export function pollGamepad({ press, wake, found }) {
  let g; try { g = [...navigator.getGamepads()].find(g => g?.connected && g.mapping === 'standard') } catch {} // some embedded pages forbid it
  if (!g || !document.hasFocus()) { still(); was = []; if (!g && gp.name) { gp.name = ''; device = null; document.body.classList.remove('gamepad') } return }
  device = g
  const b = g.buttons.map(b => b.pressed), hit = i => b[i] && !was[i], first = !was.length // a button already held when we start looking is not a press
  if (!gp.name) { gp.name = brand(g.id); document.body.classList.add('gamepad'); found(gp.name + ' CONTROLLER') }
  const pressed = first ? [] : b.map((_, i) => i).filter(hit)
  was = b
  if (pressed.length) wake()
  if (page()) { // the left stick moves through a menu like the d-pad
    const [x, z] = g.axes, y = Math.abs(z) > .6 ? z < 0 ? 12 : 13 : Math.abs(x) > .6 ? x < 0 ? 14 : 15 : 0; if (y && y !== tilted) { pressed.push(y); wake() } tilted = y
    still(); for (const i of pressed) if (page()) inMenu(i); if (page() && desk.on) { gp.lookX = dead(g.axes[2]); gp.lookY = dead(g.axes[3]) } return // the right stick turns the station
  }
  gp.x = dead(g.axes[0]); gp.y = dead(g.axes[1]); gp.lookX = dead(g.axes[2]); gp.lookY = dead(g.axes[3])
  gp.throttle = g.buttons[7].value - g.buttons[6].value
  gp.yaw = (b[15] ? 1 : 0) - (b[14] ? 1 : 0); gp.fire = b[0]; gp.job = b[13]
  for (const i of pressed) press(i)
}
function inMenu(i) { // d-pad moves, A or Cross picks, B or Circle or the menu button closes
  const at0 = page(); if (account.open && (i === 1 || i === 9)) return account.close()
  if ((scene.open || office.open) && (i === 1 || i === 9)) return at0.dispatchEvent(new Event('cancel', { cancelable: true })) // they know themselves what Back is
  if (album.open && (i === 1 || i === 9)) return album.close()
  if (war.open && (i === 1 || i === 8 || i === 9)) return war.close()
  if (end.open && (i === 1 || i === 9)) return document.getElementById('e-main').click()
  if (garage.open && (i === 1 || i === 9)) return garage.dispatchEvent(new Event('cancel', { cancelable: true }))
  const nav = document.getElementById('m-tabs'), turn = n => { const l = [...nav.children].filter(b => b.offsetParent); l[(l.findIndex(b => b.matches('.on')) + n + l.length) % l.length].click() }
  if (garage.open && at0.contains(nav) && (i === 6 || i === 7)) return turn(i > 6 ? 1 : -1) // the triggers leave it, for the other tabs of the pause page
  if (at0 === menu && (i === 4 || i === 5) && nav.offsetParent) return turn(i > 4 ? 1 : -1)
  if (at0 === menu && (chart.on || desk.on) && (i === 6 || i === 7)) return (desk.on ? desk : chart).zoom(i > 6 ? 1.25 : .8)
  if (at0 === menu && desk.on && i === 2) return document.getElementById('y-turn').click() // X or Square turns the module
  if (garage.open && (i === 4 || i === 5)) { const l = [...document.getElementById('g-tabs').children].filter(b => !b.hidden); return l[(l.findIndex(b => b.matches('.on')) + (i > 4 ? 1 : -1) + l.length) % l.length].click() } // the shoulder buttons turn the tabs
  if (menu.open ? i === 1 || i === 9 : i === 1) return menu.open ? menu.close() : document.getElementById('t-home').hidden && document.getElementById('t-back').click()
  const on = document.activeElement, items = [...at0.querySelectorAll('input,button,a')].filter(e => e.offsetParent), at = items.indexOf(on)
  if (on.id === 's-sky' && i > 11 && i < 16 && chart.move(i) || on.id === 'y-sky' && i > 11 && i < 16 && desk.move(i)) return
  if (i > 13 && on.type === 'range') { i > 14 ? on.stepUp() : on.stepDown(); on.oninput(); return on.onchange() }
  let to
  if (i > 13) to = items[(at + (i > 14 ? 1 : -1) + items.length) % items.length]
  else if (i > 11) { // up and down go a row at a time, to whatever is nearest. A row starts where the next item is not further right: unlike heights, that still holds when the list scrolls
    const box = e => (e.closest('label') ?? e).getBoundingClientRect(), mid = e => box(e).left + box(e).width / 2, rows = []
    items.forEach((e, k) => { k && box(e).left > box(items[k - 1]).left + 4 ? rows.at(-1).push(e) : rows.push([e]) })
    const r = rows.findIndex(r => r.includes(on)), next = rows[r < 0 ? 0 : (r + (i > 12 ? 1 : -1) + rows.length) % rows.length], x = r < 0 ? 0 : mid(on)
    to = next.reduce((a, e) => Math.abs(mid(e) - x) < Math.abs(mid(a) - x) ? e : a)
  }
  to?.focus({ focusVisible: true })
  const now = document.activeElement
  if (i > 11 && now.type === 'radio' && (at0 === title || at0 === garage)) now.click() // in the picker, moving is choosing
  if (i === 0) now.name === 'pick' ? now.form.requestSubmit() : now.click()
}
// The arrow keys do the same between buttons. Lists, sliders and text have their own use for them
addEventListener('keydown', e => { const i = { ArrowUp: 12, ArrowDown: 13, ArrowLeft: 14, ArrowRight: 15 }[e.code]; if (i && page() && page() !== war && !/^(radio|range|text|textarea|select-one)$/.test(document.activeElement.type)) { e.preventDefault(); inMenu(i) } })
export function rumble(ms, strength) { device?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: strength, weakMagnitude: strength }).catch(() => {}) }
