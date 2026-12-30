// The phone a town rings on. It folds: the lid opens while someone talks, and closed it still shows who it is and the time left.
import { W, H } from './render.js'
import { hudParts, text, px, safe, OX, OY, scale } from './hud.js'
import { quest } from './quests.js'

const INK = '#110f1c', PANEL = '#39395a', EDGE = '#6f6e84', DARK = '#242133', CREAM = '#f3e4cf', AMBER = '#e8b050', GREEN = '#86f0a8', RED = '#d9542f'
const button = document.getElementById('b-comms'), WIDE = 84, BASE = 25, LID = 36 // a long message makes the screen taller
let was = ''
function lines(s, n) { const out = ['']; for (const w of s.split(' ')) { if ((out.at(-1) + ' ' + w).trim().length > n) out.push(''); out[out.length - 1] = (out.at(-1) + ' ' + w).trim() } return out }
// key: what is printed on the answer key, 'PAD' for a d-pad with its left arm lit, or nothing for a picture of a handset
export function drawComms(inside, tank, touch, key, t, shown) {
  const q = quest, on = shown && q.rise > .02, k = touch ? 2 : 1, up = W < H, open = Math.max(0, Math.min(1, q.open)), lid = Math.round(Math.max(LID, 9 + 7 * lines(q.text, 18).length) * open), h = BASE + lid + 9
  let at = ''; q.box = null
  if (on) {
    // Slides in from the side: on a phone right above the fire buttons, on an upright one from the left. Otherwise up from the lower left, in a cockpit from behind the panel
    const bottom = up ? H * .4 : touch ? safe.b - 170 / scale : inside && !tank ? OY + 297 : H - 9, away = (1 - q.rise) * (WIDE * k + 80)
    const x = Math.round(up ? safe.l + 8 - away : touch ? safe.r - WIDE * k - 10 / scale + away : inside && !tank ? OX + 72 : 10), y = Math.round(bottom - h * k * (touch ? 1 : q.rise)), g = hudParts.g; q.box = [x, y, x + WIDE * k, y + h * k]
    const ring = q.stage === 'ring', buzz = ring && q.age % 2 < .45 ? Math.round(Math.sin(q.age * 95) * 1.4) : 0, lit = ring ? q.age % .5 < .25 : q.talk > 0
    g.save(); g.beginPath(); g.rect(0, 0, W, bottom); g.clip(); g.translate(x, y); g.scale(k, k); g.translate(buzz, 0)
    px(73, 1, 4, 12, INK); px(74, 2, 2, 11, EDGE); px(73, 0, 4, 4, INK); px(74, 1, 2, 2, lit ? '#ffe9a0' : RED) // aerial with a lamp
    if (lid > 2) {
      px(0, 9, WIDE, lid, INK); px(1, 10, WIDE - 2, lid - 1, PANEL); px(1, 10, WIDE - 2, 1, EDGE); px(4, 13, WIDE - 8, lid - 6, INK)
      g.save(); g.beginPath(); g.rect(4, 13, WIDE - 8, Math.max(0, lid - 6)); g.clip()
      let left = Math.floor(q.said); lines(q.text, 18).forEach((l, i) => { text(l.slice(0, Math.max(0, left)), 6, 15 + i * 7, GREEN); left -= l.length + 1 }); g.restore()
    }
    const b = 9 + lid, low = Math.round(q.push * 2) // the half with the key
    px(0, b, WIDE, BASE, INK); px(1, b + 1, WIDE - 2, BASE - 2, PANEL); px(1, b + 1, WIDE - 2, 1, EDGE); for (const X of [6, 70]) px(X, b - 1, 8, 3, EDGE)
    px(4, b + 5, 50, 16, INK); px(5, b + 6, 48, 14, DARK)
    text(q.mark.tag, 7, b + 7, CREAM); const s = Math.max(0, Math.ceil(q.left)), hurry = s < 30 && t % .5 < .25
    if (ring) { if (lit) text('CALLING', 7, b + 14, AMBER) } else if (q.stage === 'go') { if (s < 6000) text(`${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, 7, b + 14, hurry ? RED : AMBER); if (q.count) text('X' + q.count, 50 - String(q.count).length * 4, b + 14, RED) }
    px(57, b + 5, 24, 16, INK); px(58, b + 6 + low, 22, 14 - low, ring && lit ? '#5fc987' : '#3f8a62'); if (low < 2) px(58, b + 18, 22, 2, '#2a5c48'); px(58, b + 6 + low, 22, 1, GREEN)
    if (key === 'PAD') { const Y = b + 7 + low; px(67, Y, 3, 11, INK); px(63, Y + 4, 11, 3, INK); px(63, Y + 4, 4, 3, CREAM) }
    else if (key) text(key, 70, b + 10 + low, INK, 1); else { px(64, b + 9 + low, 10, 2, INK); px(63, b + 10 + low, 3, 4, INK); px(72, b + 10 + low, 3, 4, INK) }
    g.restore()
    if (q.stage) at = [x, y, WIDE * k, h * k].map(v => Math.round(v * scale) + 'px').join()
  }
  if (at === was) return
  was = at; button.hidden = !at; if (at) [button.style.left, button.style.top, button.style.width, button.style.height] = at.split(',')
}
