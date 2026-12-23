// The loud part of endless mode: score, multiplier, kill feed, announcements. Letters are drawn once each, two-toned with an ink outline, then stamped at any size.
import { Vector3 } from 'three'
import { W, H, camera } from './render.js'
import { hudParts, big, px, safe, OX, OY, scale } from './hud.js'
import { rush, TOP } from './rush.js'
import { quest } from './quests.js'

const INK = '#110f1c', TONES = { gold: ['#fff3b0', '#e8b050'], fire: ['#ffd070', '#d9542f'], cyan: ['#eafff6', '#7cc7c4'], cream: ['#fffdf5', '#dbd2d0'], hot: ['#ffe9a0', '#e0803c'], ink: ['#a5a3b8', '#6f6e84'] }
const stamps = new Map()
function stamp(ch, tone) {
  const k = ch + tone; let c = stamps.get(k); if (c) return c
  c = document.createElement('canvas'); c.width = 8; c.height = 10; const g = c.getContext('2d'), live = hudParts.swap(g), [top, low] = TONES[tone]
  for (const [x, y] of [[0, 1], [2, 1], [1, 0], [1, 2], [2, 2], [0, 0], [2, 0], [0, 2]]) big(ch, x, y, INK, 0, false)
  px(0, 9, 0, 0, INK); big(ch, 1, 1, low, 0, false); g.save(); g.beginPath(); g.rect(0, 0, 8, 5); g.clip(); big(ch, 1, 1, top, 0, false); g.restore()
  hudParts.swap(live); stamps.set(k, c); return c
}
// align: 0 left, .5 middle, 1 right. wave: how much the letters ride up and down
export function shout(s, x, y, k, tone, align = 0, wave = 0, t = 0) {
  const g = hudParts.g; s = String(s); x = Math.round(x - s.length * 6 * k * align); g.imageSmoothingEnabled = false
  for (let i = 0; i < s.length; i++) if (s[i] !== ' ') g.drawImage(stamp(s[i], tone), x + i * 6 * k - k, Math.round(y + (wave ? Math.sin(t * 9 - i * .7) * wave : 0)) - k, 8 * k, 10 * k)
}
const v = new Vector3(), sparks = Array.from({ length: 26 }, (_, i) => ({ a: i * 1.7, b: i * .37 % 1 }))
export const money = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ',')

export function drawRush(view, touch, alive, watching) {
  if (!rush.on && !rush.free || rush.over) return
  const g = hudParts.g, t = rush.t, up = W < H, inside = view > .5, small = touch && !up
  // Score and multiplier, wherever this screen has room for them. In free flight the police plate takes the middle of an upright phone
  const x = Math.round(up ? W * (rush.on ? .5 : inside ? .8 : .2) : small ? W * (inside ? .72 : .385) : inside ? 92 : W / 2), y = Math.round(up ? safe.t + (rush.on ? inside ? 72 : 128 : 64) / scale : safe.t + (small ? 7 : 8)), m = rush.mult
  if (rush.on || rush.heat > 0) {
    const tone = m >= 15 ? 'fire' : m >= 5 ? 'hot' : m > 1 ? 'gold' : 'ink', k = m > 9 ? 3 : 2
    shout(money(rush.shown), x, y, 2, 'cream', .5)
    if (m >= 5) for (const s of sparks.slice(0, m)) { const u = (t * (.7 + s.b * .6) + s.b * 7) % 1; px(x + Math.sin(s.a) * 34 + Math.sin(t * 3 + s.a) * 3, y + 48 - u * 34, u < .5 ? 2 : 1, u < .5 ? 2 : 1, u < .35 ? '#ffe9a0' : u < .7 ? '#e08a35' : '#d9542f') }
    shout('X' + m, x, y + 19 - Math.round(rush.bump * 3), k + (rush.bump > .55 ? 1 : 0), tone, .5, m >= 10 ? 1.2 : 0, t)
    const by = y + 22 + k * 8; px(x - 31, by, 62, 6, INK); px(x - 30, by + 1, 60, 4, '#39395a'); px(x - 30, by + 1, 60 * Math.max(0, rush.heat), 4, rush.heat < .25 && m > 1 ? (t * 3 % 1 < .5 ? '#d9542f' : '#e8b050') : '#e8b050'); px(x - 30, by + 1, 60 * Math.max(0, rush.heat), 1, '#ffe9a0')
    if (rush.boss) { const e = rush.boss, w = 110, b = by + 12; big(e.name, x + 1, b, '#f3e4cf', 1); px(x - w / 2 - 1, b + 10, w + 2, 7, INK); px(x - w / 2, b + 11, w, 5, '#4a2430'); px(x - w / 2, b + 11, w * Math.max(0, e.hp / e.full), 5, '#d9542f'); px(x - w / 2, b + 11, w * Math.max(0, e.hp / e.full), 1, '#f08a50') }
  }
  // Points where they were earned
  for (const p of rush.pops) { v.copy(p.p).project(camera); if (v.z < 1) { const age = 1.4 - p.t; if (p.t > .35 || t * 12 % 2 < 1) shout(p.text.replace(/\B(?=(\d{3})+$)/g, ','), (v.x + 1) * W / 2, (1 - v.y) * H / 2 - 18 - age * 26, age < .1 ? 2 : 1, p.tone, .5) } }
  if (watching) { shout('WATCHING ' + watching, W / 2, H * .72, 1, 'cream', .5); shout('BACK NEXT WAVE', W / 2, H * .72 + 12, 1, 'gold', .5) }
  // The latest kill, beside the action: it slams in, the bonuses follow one by one
  const f = rush.feed
  if (f && alive) {
    const age = f.max - f.t, X = Math.round(safe.l + (up ? 8 : small ? 16 : 14)), Y = Math.round(up ? H * (quest.stage ? .42 : inside ? .32 : .3) : H * (inside ? small ? .32 : .3 : .27)), out = f.t < .2 ? (1 - f.t / .2) * -160 : 0, grow = age < .05 ? 4 : age < .1 ? 3 : 2
    shout(f.head, X + out, Y, Math.min(grow, Math.max(2, Math.floor(W * .62 / f.head.length / 6))), f.tone, 0, 0)
    let row = 0; for (const [s, n] of f.lines) { const a = age - .14 - row * .11; if (a > 0) { shout(s, X + out + Math.max(0, .08 - a) * 500, Y + 21 + row * 11, 1, 'cyan'); shout('+' + n, X + out + s.length * 6 + 6 + Math.max(0, .08 - a) * 500, Y + 21 + row * 11, 1, 'cream') } row++ }
    if (age > .14 + row * .11) shout('+' + money(f.sum), X + out, Y + 23 + row * 11, age < .24 + row * .11 ? 3 : 2, 'gold')
  }
  // Announcements across the middle, clear of the sight below and the missile warning above
  const c = rush.calls[0]
  if (c) {
    const age = c.max - c.t, fit = Math.max(1, Math.min(inside ? 2 : c.big, Math.floor(W * .9 / c.text.length / 6))), kk = fit + (age < .06 ? 2 : age < .12 ? 1 : 0), Y = Math.round(inside ? H * (up ? .285 : .15) : up ? H * .4 : H * .5 - Math.min(W, H) * .27 + 8)
    const off = c.t < .18 ? (1 - c.t / .18) * W * .8 : 0, w = Math.min(W, c.text.length * 6 * fit + 40) * Math.min(1, age / .12) / 2
    if (!off) { px(W / 2 - w, Y + fit * 4 - 1, w * 2, 1, '#110f1c80'); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) px(W / 2 + s * (w + 4 + i * 6) - 2, Y + fit * 4 - 2, 4 - i, 3, TONES[c.tone][1]) }
    shout(c.text, W / 2 + off, Y, kk, c.tone, .5, fit > 2 ? 1.6 : 0, t)
  }
}
