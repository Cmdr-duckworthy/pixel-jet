// What is on the glass in front of the pilot: rain that streaks back with speed, frost high up, and cracks that stay until the plane is mended. Painted over the view and under the cockpit
import { W, H, camera, clock, skyUniform } from './render.js'
import { Vector3 } from 'three'
import { detail, ground } from './world.js'
import { season } from './season.js'
import { player } from './fx.js'
import { aloft } from './lunar.js'

const rnd = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s) }, ease = (x, a, b) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x) }
const sheet = paint => { let c = null, key = ''; return k => { const now = W + ',' + H + ',' + k; if (now !== key) { key = now; c ??= document.createElement('canvas'); c.width = W; c.height = H; c.rev = (c.rev ?? 0) + 1; paint(c.getContext('2d'), k) } return c } } // drawn once, and again only when it changes
const frost = sheet((g, k) => { // k: 1 to 6, how far it has crept in from the edges
  for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) {
    const edge = Math.min(x, W - x, y * 1.2) / (k * 13), fern = .5 + .5 * Math.sin(x * .11 + Math.sin(y * .09) * 2.4) * Math.sin(y * .13 + Math.sin(x * .07) * 2.1); if (edge > 1) continue
    if (rnd(x * 7.3 + y * 131.9) < (1 - edge) * (.25 + fern * .75)) { g.fillStyle = rnd(x + y * 57) < .4 ? 'rgba(249,244,243,.75)' : 'rgba(203,219,229,.5)'; g.fillRect(x, y, 2, 2) }
  }
})
const cracks = sheet((g, n) => { // stars in the glass, never in the middle where the pilot looks
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + 3.6, X = W / 2 + Math.cos(a) * W * .31, Y = H * .36 + Math.sin(a) * H * .22
    const ray = (a, l, s) => { let x = X, y = Y; for (let d = 0; d < l; d++) { a += (rnd(s + d * .7) - .5) * .5; x += Math.cos(a); y += Math.sin(a); g.fillStyle = 'rgba(17,15,28,.4)'; g.fillRect(Math.round(x) + 1, Math.round(y) + 1, 1, 1); g.fillStyle = 'rgba(249,244,243,.95)'; g.fillRect(Math.round(x), Math.round(y), 1, 1) } }
    for (let k = 0; k < 9; k++) ray(k / 9 * 6.283 + rnd(i * 9 + k), 14 + rnd(i * 31 + k * 3) * 52, i * 97 + k * 13)
    for (const r of [5, 11]) for (let k = 0; k < r * 5; k++) if (rnd(k + r + i * 7) > .45) { g.fillStyle = 'rgba(203,219,229,.7)'; g.fillRect(Math.round(X + Math.cos(k / r / 5 * 6.283) * r), Math.round(Y + Math.sin(k / r / 5 * 6.283) * r), 1, 1) }
  }
})
// Fine scratches from years of wiping. You only see those that lie across the way to the sun, so they make rings round it that shift as you turn
const FINE = Array.from({ length: 1400 }, (_, i) => [rnd(i), rnd(i + 1500) * .82, rnd(i + 3000) * Math.PI, 4 + rnd(i + 4500) * 12]), sun = new Vector3(); let glare = 0
function scratches(g, dt) {
  const s = skyUniform.value, c = camera.position; sun.set(s[30], s[31], s[32]); let free = s[31] > -.02 && clock.storm < .4 && !detail.saver && !detail.calm; for (let d = 60; free && d < 1500; d *= 1.7) free = c.y + s[31] * d > ground(c.x + s[30] * d, c.z + s[32] * d)
  sun.transformDirection(camera.matrixWorldInverse); free &&= sun.z < -.2; sun.applyMatrix4(camera.projectionMatrix); glare += ((free && Math.abs(sun.x) < 1.2 && Math.abs(sun.y) < 1.2 ? 1 : 0) - glare) * Math.min(1, dt * 6); if (glare < .03) return
  const X = (sun.x * .5 + .5) * W, Y = (.5 - sun.y * .5) * H, R = H * .5
  for (const [u, v, a, l] of FINE) {
    const x = u * W, y = v * H, dx = x - X, dy = y - Y, r = Math.hypot(dx, dy); if (r > R || r < 9) continue
    const ax = Math.cos(a), ay = Math.sin(a), k = (1 - Math.abs(ax * dx + ay * dy) / r * 3.2) * (1 - r / R) * glare; if (k < .08) continue
    g.fillStyle = `rgba(255,253,245,${Math.min(.95, k * 3).toFixed(2)})`; for (let n = 0; n < l; n++) g.fillRect(Math.round(x + ax * n), Math.round(y + ay * n), 1, 1)
  }
}
let hot = 0, was = 0 // how warm the glass is from the air rushing past, 0 to 1. It takes most of a minute to cool
export function drawCanopy(g, f, t) {
  if (f.spec.foot) return
  const y = f.pos.y, home = !aloft(y); if (home) scratches(g, Math.min(.1, Math.max(0, t - was))); hot = Math.max(y > 15000 ? 1 : ease(f.speed, 300, 520), hot - Math.min(1, Math.max(0, t - was)) / 50); was = t // from about Mach 1.4 to 2.4, and always on the way in from space
  const cold = home ? ease(y, 1700, 4300) * (1 - ease(y, 9000, 15000)) * (1 - ease(hot, 0, .7)) : 0
  if (cold > .05) g.drawImage(frost(Math.ceil(cold * 6)), 0, 0)
  const rain = home && !season.snow && y < 900 ? ease(clock.storm, .25, .8) : 0
  if (rain) for (let i = 0, n = Math.ceil(rain * (detail.saver ? 22 : 46)); i < n; i++) { // standing still a drop runs down, in flight it is blown back from the middle
    const v = Math.min(1, f.speed / 130), at = t * (.25 + v * 1.5) * (.6 + rnd(i) * .8) + rnd(i + 50), life = at % 1, s = i + Math.floor(at) * 61 % 997, a = rnd(s) * 6.283, r = .12 + rnd(s + 9) * .5, c = Math.cos(a), z = Math.sin(a), out = life * life
    const x = W / 2 + c * W * (r + out * .6 * v), q = H * .42 + z * H * (r + out * .7 * v) + out * 60 * (1 - v), l = 1 + Math.round(out * 15 * v)
    g.fillStyle = i % 3 ? 'rgba(203,219,229,.6)' : 'rgba(249,244,243,.75)'
    for (let k = 0; k <= l; k++) g.fillRect(Math.round(x + c * k * v), Math.round(q + z * k * v + k * (1 - v)), k ? 1 : 2, k ? 1 : 2)
  }
  if (player.hp < 70 && player.hp > 0) g.drawImage(cracks(Math.min(5, Math.ceil((70 - player.hp) / 13))), 0, 0)
}
