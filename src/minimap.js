// The little round map: the land from above with the way you are going at the top, and a mark for whatever matters in this kind of game.
// It is painted ten times a second onto a canvas of its own and only stamped in between. The land is worked out a few cells at a time and kept, so it costs a phone next to nothing.
import { Vector3 } from 'three'
import { W, H } from './render.js'
import { height, fbm, baseDist, strip, deck, cityDist, CITY, CARRIER } from './height.js'
import { chunks, SIZE, detail } from './world.js'
import { pointsNear, clear, nearestDock } from './roads.js'
import { railNear } from './rail.js'
import { HIGH } from './flight.js'
import { hudParts, safe, px, disc, line, text } from './hud.js'
import { foes, mates, player, LOW } from './fx.js'
import { quest } from './quests.js'
import { race, track } from './races.js'
import { era } from './eras.js'
import { front } from './frontline.js'
import { career, marksAt } from './career.js'
import { goalAt } from './landmap.js'
import { barns } from './barns.js'
import { base } from './front.js'
import { threat } from './threat.js'
import { heat } from './heat.js'
import { station } from './station.js'
import { orbiters } from './orbiters.js'
import { world, DEEP } from './worlds.js'
import { known } from './scan.js'
import { placeOf, sky } from './stars.js'
import { MOON, aloft, lunar } from './lunar.js'

const R = 33, D = R * 2 + 1, O = R + 3, M = 128, BUDGET = 260, INK = '#110f1c', EDGE = '#55597a', CREAM = '#fffdf5', RED = '#ff6a4a', BLUE = '#8fb4ff', AMBER = '#ffd070', TEAL = '#7ce0cc', GREEN = '#86f0a8'
const c = document.createElement('canvas'), g = c.getContext('2d')
const img = g.createImageData(D, D), cells = new Uint32Array(M * M), kept = new Int32Array(M * M * 2).fill(1e9), rough = new Uint8Array(M * M)
const STEPS = [16, 32, 60, 180, 300, 900], rgb = (r, g, b) => (255 << 24 | b << 16 | g << 8 | r) >>> 0, out = new Uint32Array(img.data.buffer), BLANK = rgb(52, 50, 78)
export const minimap = { x: 0, y: 0, r: O, unit: 60, marks: 0 } // unit: how far one pixel is; the tests look here
let there = 0, moon = false, soon = false, next = 0, turn = 0, list = null, at = ''

const wanted = f => aloft(f.pos.y) ? f.pos.y - MOON > 9000 ? 5 : f.pos.y - MOON > 2500 ? 3 : 2 : f.pos.y > 40000 ? 5 : f.pos.y > HIGH * 2 ? 4 : f.pos.y > HIGH || f.speed > 700 ? 3 : f.tank && !f.spec.ship ? 0 : f.spec.heli || f.speed < 110 ? 1 : 2
export const shade = (x, z, u, high) => { moon = high; return cell(x, z, u, true) } // for the planet map. Without the roads, which are only known close by
function cell(x, z, u, bare) { // the colour of one cell; true in `soon` when its roads are not known yet
  if (moon && world.i) { soon = false; const h = lunar(x, z) - (world.card.hollow ? DEEP : 0), l = Math.max(-1, Math.min(1, (lunar(x + u, z + u) - (world.card.hollow ? DEEP : 0) - h) / u * 4)), k = 1 - l * .4, c = world.card.map[h < -90 ? 0 : h < 40 ? 1 : h < 130 ? 2 : 3]; return rgb(...c.map(v => Math.max(20, Math.min(255, v * k)))) }
  if (moon) { soon = false; if (Math.abs(x) < Math.max(45, u * .6) && Math.abs(z) < 700) return rgb(48, 44, 66); const l = Math.max(-1, Math.min(1, (lunar(x + u, z + u) - lunar(x, z)) / u * 4)); return rgb(146 - l * 60, 144 - l * 60, 154 - l * 56) } // lit from the side
  if (deck(x, z)) return rgb(74, 74, 98)
  const h = u < 200 ? height(x, z) : (fbm(x / 2600, z / 2600, 1, u < 500 ? 3 : 2) - .42) * 220; soon = false // from space only the broad lie of the land, or it would be nothing but specks
  if (u < 100) {
    if (baseDist(x, z) === 0 && Math.abs(x - strip(x, z).x) < Math.max(20, u * .6)) return rgb(48, 44, 66)
    if (railNear(x, z)?.d < Math.max(7, u * .5)) return rgb(214, 200, 190)
    if (h > -6 && !bare) { const i = Math.floor(x / SIZE), k = Math.floor(z / SIZE), key = i + ',' + k; soon = !chunks.has(key); if (!soon) { if (at !== key) { at = key; list = pointsNear(i, k) } if (clear(list, x, z) < Math.max(9, u * .45)) return rgb(92, 80, 104) } }
  }
  if (h < -14) return rgb(52, 84, 124); if (h < 0) return rgb(84, 130, 158); if (cityDist(x, z) < CITY.r) return (Math.floor(x / 66) + Math.floor(z / 66)) % 2 ? rgb(168, 156, 166) : rgb(142, 132, 150)
  return h < 5 ? rgb(226, 196, 144) : h < 34 ? rgb(118, 148, 78) : h < 80 ? rgb(92, 124, 72) : h < 170 ? rgb(116, 110, 92) : h < 330 ? rgb(124, 108, 128) : rgb(214, 206, 216)
}
function land(f, u) {
  const s = Math.sin(turn), k = Math.cos(turn); let left = BUDGET
  for (let y = -R, i = 0; y <= R; y++) for (let x = -R; x <= R; x++, i++) {
    if (x * x + y * y > R * R + R) { out[i] = 0; continue }
    const cx = Math.floor((f.pos.x + (x * k - y * s) * u) / u), cz = Math.floor((f.pos.z + (x * s + y * k) * u) / u), n = (cz & M - 1) * M + (cx & M - 1), here = kept[n * 2] === cx && kept[n * 2 + 1] === cz
    if ((!here || rough[n] && Math.random() < .02) && left > 0) { left--; cells[n] = cell((cx + .5) * u, (cz + .5) * u, u); rough[n] = soon; kept[n * 2] = cx; kept[n * 2 + 1] = cz; out[i] = cells[n] } else out[i] = here ? cells[n] : BLANK
  }
  g.putImageData(img, full - R, full - R)
}
const rim = document.createElement('canvas'), full = O + 1, size = full * 2 + 1; c.width = c.height = size
function metal() { // the ring round it, drawn once
  rim.width = rim.height = size; const live = hudParts.swap(rim.getContext('2d')); disc(full, full, full, INK); disc(full, full, O, EDGE); disc(full, full, O - 1, INK); hudParts.g.globalCompositeOperation = 'destination-out'; disc(full, full, R, INK); hudParts.swap(live)
}
const v = new Vector3(), MARK = { x: 0, z: 0 }, HERE = { x: 0, z: 0 } // the moon base, or the light on a far world
function paint(f, t, m, dock) {
  const step = wanted(f), u = STEPS[step]; if (u !== minimap.unit || moon !== aloft(f.pos.y) || there !== world.i) { moon = aloft(f.pos.y); there = world.i; minimap.unit = u; kept.fill(1e9); at = '' }
  v.set(0, 0, -1).applyQuaternion(f.q); if (f.tank) turn = f.tYaw; else if (Math.hypot(v.x, v.z) > .25) turn = Math.atan2(v.x, -v.z) // a tank's map turns with its turret, like the picture. Straight up or down says nothing about the way ahead
  g.clearRect(0, 0, size, size); land(f, u); if (rim.width !== size) metal(); g.drawImage(rim, 0, 0); const live = hudParts.swap(g), s = Math.sin(turn), k = Math.cos(turn), beat = t % .5 < .25; minimap.marks = 0
  const put = (p, draw, keep, far = 1) => { // keep: stays on the rim when it is further off
    let a = (p.x - f.pos.x) / u, b = (p.z - f.pos.z) / u, x = a * k + b * s, y = b * k - a * s; const r = Math.hypot(x, y), rim = R - m
    if (r > rim) { if (!keep || r > rim * far) return; x *= rim / r; y *= rim / r } minimap.marks++; draw(Math.round(full + x), Math.round(full + y), r > rim)
  }
  const dot = (col, n = m) => (x, y) => { px(x - n - 1, y - n - 1, n * 2 + 3, n * 2 + 3, INK); px(x - n, y - n, n * 2 + 1, n * 2 + 1, col) }
  const gem = (col, n = m + 1) => (x, y) => { for (let i = -n - 1; i <= n + 1; i++) px(x - (n + 1 - Math.abs(i)), y + i, (n + 1 - Math.abs(i)) * 2 + 1, 1, INK); for (let i = -n; i <= n; i++) px(x - (n - Math.abs(i)), y + i, (n - Math.abs(i)) * 2 + 1, 1, col) }
  const ring = col => (x, y) => { const n = m + 2; disc(x, y, n + 1, INK); disc(x, y, n, col); disc(x, y, n - 2, INK); if (beat) px(x, y, 1, 1, col) }
  const roof = col => (x, y) => { px(x - 3, y - 4, 7, 9, INK); px(x - 2, y - 3, 5, 7, col); for (const i of [-2, 0, 2]) px(x, y + i, 1, 1, INK) } // a runway
  if (front.on) for (const n of front.nodes) put(n, dot(n.own > 0 ? TEAL : RED, n.cap ? m + 1 : m))
  if (moon) { const b = world.i ? known().beacon : [0, 0]; if (b) { HERE.x = b[0]; HERE.z = b[1]; put(HERE, roof(TEAL), true, 1e9) } } else if (f.spec.ship) put(nearestDock(Math.floor(f.pos.x / SIZE), Math.floor(f.pos.z / SIZE)).pier, roof(player.hp < LOW ? GREEN : CREAM), true, 1e9); else { const h = front.on ? base(f.pos) : strip(f.pos.x, f.pos.z); put(h, roof(player.hp < LOW ? GREEN : CREAM), true, 1e9) }
  if (!f.tank && !moon) put(CARRIER, roof(BLUE), false)
  if (career.on && !moon && !front.on) barns.places().forEach((p, i) => career.data.barn.p[i] < 2 && barns.out !== i && put(p, (x, y) => { px(x - 3, y - 4, 7, 9, INK); text('?', x - 1, y - 2, AMBER) }, true, 4)) // a rumour of something in a barn, from a few map widths away
  if (!front.on && !era.on && !race.active) for (const [x, z] of marksAt(moon ? world.i ? placeOf(sky.at, world.i) : 5 : 0)) { MARK.x = x; MARK.z = z; put(MARK, gem('#ff8fc8'), true, 1e9) } // the player's own, from the planet map
  if (!front.on && !era.on && !race.active && goalAt(f)) put(goalAt(f), ring('#ff8fc8'), true, 1e9)
  if (f.falling) put(f.home, ring(AMBER), true, 1e9)
  if (f.spec.orbit && !moon && f.pos.y > HIGH) for (const s of orbiters.up) put(s.p, dot(TEAL), true, 1e9)
  if (f.spec.orbit && !moon && station.built) put(station.p, roof(TEAL), true, 1e9)
  if (race.home >= 0 && !race.active && !race.last) put(race.mark.p, ring(AMBER), true, 1e9) // the start
  if (race.active) for (let c = track(race.on).p, i = Math.min(c.length - 1, race.i + 3); i >= race.i; i--) put(c[i], i > race.i ? dot(AMBER, 0) : ring(AMBER), i === race.i, 1e9)
  if (front.on && front.goal) put(front.goal, ring(AMBER), true, 1e9)
  if (era.on) for (const k of era.marks) put(k.p, ring(AMBER), true, 1e9)
  if (quest.stage && quest.stage !== 'bye' && quest.kind !== 'today') put(quest.mark.p, ring(CREAM), true, 1e9)
  for (const e of mates) put(e.p, dot(GREEN), true, 3)
  for (const e of foes) if (!e.small) put(e.p, e.friend || e.wing ? dot(GREEN) : gem(e.cop && beat ? BLUE : RED, e.boss || e.ace ? m + 2 : m + 1), true, e.friend ? 1e9 : 3)
  if (dock?.boss) put(dock.p, ring('#7ce0cc'), true, 1e9) // the next step of a boss
  if (threat.missile && beat) put(threat.missile.o.position, dot('#ffe9a0', m), true, 9)
  const a = f.tank ? f.yaw - turn : 0, S = Math.sin(a), C = Math.cos(a), arrow = (n, col) => { for (let i = -n; i <= n; i++) { const w = (i + n) * .5; line(full - S * i - C * w, full + C * i - S * w, full - S * i + C * w, full + C * i + S * w, col) } }; arrow(m + 4, INK); arrow(m + 2, CREAM)
  const X = Math.round(full - s * (R - 1)), Y = Math.round(full - k * (R - 1)); px(X - 2, Y - 3, 5, 7, INK); text('N', X - 1, Y - 2, CREAM); hudParts.swap(live)
}
export function drawMinimap(f, inside, touch, t, dock) {
  const m = touch ? 2 : 1
  if (t >= next || t < next - 1) { next = t + (detail.saver ? .2 : .1); c.rev = (c.rev ?? 0) + 1; paint(f, t, m, dock) }
  const x = minimap.x = Math.round(touch ? safe.l + 14 + O : W - 13 - O), y = minimap.y = Math.round(touch ? safe.t + 76 + O + (f.tank && !inside ? 34 : 0) + Math.round(inside ? heat.plate * 28 : 0) : inside ? 13 + O : H - 20 - O)
  hudParts.g.drawImage(c, x - full, y - full)
}
