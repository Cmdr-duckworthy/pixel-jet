// Xbox and PlayStation controllers, read once per frame through the browser's standard button layout.
import { menu, end } from './touch.js'
const title = document.getElementById('title'), page = () => end.open ? end : menu.open ? menu : title.hidden ? null : title // whichever menu is showing
export const gp = { name: '', x: 0, y: 0, yaw: 0, throttle: 0, lookX: 0, lookY: 0, fire: false }
const AXES = ['x', 'y', 'yaw', 'throttle', 'lookX', 'lookY']
const dead = v => Math.abs(v) < .14 ? 0 : (v - Math.sign(v) * .14) / .86
const brand = id => /dualsense|playstation|054c/i.test(id) ? /0ce6|0df2|dualsense/i.test(id) ? 'PS5' : 'PLAYSTATION' : /xbox|xinput|045e/i.test(id) ? 'XBOX' : 'GAME'
let was = [], device = null, tilted = 0

const still = () => { for (const k of AXES) gp[k] = 0; gp.fire = false }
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
    const y = Math.abs(g.axes[1]) > .6 ? Math.sign(g.axes[1]) : 0; if (y && y !== tilted) { pressed.push(y < 0 ? 12 : 13); wake() } tilted = y
    still(); for (const i of pressed) if (page()) inMenu(i); return
  }
  gp.x = dead(g.axes[0]); gp.y = dead(g.axes[1]); gp.lookX = dead(g.axes[2]); gp.lookY = dead(g.axes[3])
  gp.throttle = g.buttons[7].value - g.buttons[6].value
  gp.yaw = (b[15] ? 1 : 0) - (b[14] ? 1 : 0); gp.fire = b[0]
  for (const i of pressed) press(i)
}
function inMenu(i) { // d-pad moves, A or Cross picks, B or Circle or the menu button closes
  const at0 = page()
  if (end.open && (i === 1 || i === 9)) return document.getElementById('e-main').click()
  if (menu.open ? i === 1 || i === 9 : i === 1) return menu.open ? menu.close() : !document.getElementById('t-shop').hidden ? document.getElementById('t-shop').requestSubmit() : document.getElementById('t-home').hidden && document.getElementById('t-back').click()
  const on = document.activeElement, tab = at0 === menu && i < 14 // in the pause menu up and down go like Tab: a group of choices is one stop, left and right move inside it
  const items = [...at0.querySelectorAll('input,button,a')].filter(e => e.offsetParent && (!tab || e.type !== 'radio' || (e.name === on.name ? e === on : e.checked))), at = items.indexOf(on)
  if (i > 13 && document.activeElement.type === 'range') { const e = document.activeElement; i > 14 ? e.stepUp() : e.stepDown(); e.oninput(); return e.onchange() }
  if (i === 12 || i === 14) items[(at - 1 + items.length) % items.length].focus({ focusVisible: true })
  if (i === 13 || i === 15) items[(at + 1) % items.length].focus({ focusVisible: true })
  const now = document.activeElement
  if (i > 11 && now.type === 'radio' && at0.id === 'title') now.click() // in the picker, moving is choosing
  if (i === 0) now.name === 'pick' ? now.form.requestSubmit() : now.click()
}
export function rumble(ms, strength) { device?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: strength, weakMagnitude: strength }).catch(() => {}) }
