// The railgun beside every colony, so nobody has to fly back up. On a world with ground it is the moon's ramp with a shorter start, on the most level side of the town. On a gas giant it runs down the middle of the platform.
// main.js asks rampAt() where a space plane may stand for it, and calls drawRamp() once per picture. railgun.js does the firing
import * as THREE from 'three'
import { scene, camera } from './render.js'
import { Build } from './jet.js'
import { MOON, aloft, tide, onDeck } from './lunar.js'
import { world, DECK, terrain, wet } from './worlds.js'
import { planet, stuff, forget } from './planet.js'
import { beam, block, light, WHITE, PALE, GREY, BLACK } from './station.js'
import { RAIL, rail, railLong } from './moonbase.js'
import { place, lived } from './colony.js'
import { sky } from './stars.js'
import { strips } from './railgun.js'

const SKIP = RAIL.flat - 240, LONG = railLong - SKIP, BIT = 25, NEAR = 130 // SKIP: how much of the moon's level start is left out. NEAR: how close to the start of it a plane may stand
const line = (s, out) => { rail(s + SKIP, out); out.x -= RAIL.x; out.z -= RAIL.z - SKIP; return out } // from its start, above the track
const home = { key: '', p: new THREE.Vector3() }, a = new THREE.Vector3(), b = new THREE.Vector3(), group = new THREE.Group(), deck = strips(45, (s, o) => o.set(0, 0, 600 - s)); group.visible = deck.visible = false; scene.add(group, deck)
let laid = '', clear = [], boxes = []
const here = () => !!world.i && lived()
function spot() { // where it starts. The level part may not run into a hill, and the ramp has to stay above what is under it
  const t = place(); if (!t) return null; const key = [t.x, t.z, world.i, sky.at].join(); if (home.key === key) return home
  let best = 1e9; for (const dx of [270, -310, 350, -390, 450, -490, 600, -640]) for (const dz of [0, 160, 320, 480, 640]) {
    const x = t.x + dx, z = t.z + dz, h = []; for (let v = 60; v >= -240; v -= 50) for (const u of [-25, 25]) h.push(terrain(x + u, z + v)); const top = Math.max(...h), low = Math.min(...h); let bad = top - low + Math.hypot(dx, dz) * .02 + (wet(low) ? 300 : 0)
    for (let s = 260; s < LONG; s += 60) { line(s, a); bad += Math.max(0, terrain(x + a.x, z + a.z) + 12 - top - a.y) * 3 } if (bad < best) { best = bad; home.key = key; home.p.set(x, MOON + top + 3, z) }
  }
  return home
}
const dock = { p: home.p, long: LONG, rail: (s, out) => line(s, out).add(home.p) }, flat = { p: new THREE.Vector3(), long: 1130, rail: (s, out) => out.set(DECK.x, MOON + tide.y, DECK.z + 600 - s) }
export function rampAt(p) { // the railgun a plane at this place stands ready for, or null
  if (!here() || !aloft(p.y)) return null; if (world.card.gas) return onDeck(p.x, p.z) && Math.abs(p.y - MOON - tide.y) < 9 ? flat : null
  return spot() && Math.hypot(p.x - home.p.x, p.z - home.p.z) < NEAR && Math.abs(p.y - home.p.y) < 60 ? dock : null
}
function lay() {
  if (laid === home.key) return; laid = home.key; group.children.slice().forEach(m => { m.removeFromParent(); m.geometry.dispose() }); boxes = []
  const B = new Build(), L = new Build(), { x, y, z } = home.p, low = (u, v) => terrain(x + u, z + v) + MOON - y
  for (let s = 0, n = 0; s < LONG - 1; s += BIT, n++) { line(s, a); line(Math.min(s + BIT, LONG), b); const l = b.distanceTo(a), u = (a.z - b.z) / l, w = (b.y - a.y) / l, P = (o, X, h) => [o.x + X, o.y + h * u, o.z + h * w]
    B.poly([P(a, -8, 0), P(a, 8, 0), P(b, 8, 0), P(b, -8, 0)], BLACK).poly([P(a, -8, -5), P(a, 8, -5), P(b, 8, -5), P(b, -8, -5)], PALE); for (const e of [-1, 1]) { B.poly([P(a, e * 8, 0), P(b, e * 8, 0), P(b, e * 8, -5), P(a, e * 8, -5)], WHITE); if (n % 2 === 0) beam(B, P(a, e * 9, -4), P(a, e * 12, 9), 1.5, n % 4 ? WHITE : BLACK) }
    if (n % 4 === 0) { const g = low(0, a.z), W = 7 + Math.max(0, a.y - g) * .12; for (const e of [-1, 1]) beam(B, [e * 7, a.y - 4, a.z], [e * W, low(e * W, a.z) - 6, a.z], 2.4, WHITE); if (a.y - g > 20) { beam(B, [-8, (a.y + g) / 2, a.z], [8, (a.y + g) / 2, a.z], 1.4, GREY); boxes.push([-12, 12, b.z - 60, a.z, a.y + 8]) } } }
  for (let i = 0; i < 12; i++) { const k = i / 6 * Math.PI, u = Math.sin(k) * NEAR, v = Math.cos(k) * NEAR, h = low(u, v); block(B, u - 1, u + 1, h - 4, h + 3, v - 1, v + 1, GREY); block(L, u - 1.4, u + 1.4, h + 3, h + 5, v - 1.4, v + 1.4, i % 2 ? 0x7fe8ff : 0xffd070) } // lamps round the place to stand
  const m = B.mesh(stuff); m.castShadow = m.receiveShadow = true; group.add(m, L.mesh(light), strips(Math.floor(LONG / BIT), line, true))
}
export function hit(o) { if (!here() || world.card.gas || laid !== home.key) return false; const x = o.x - home.p.x, y = o.y - home.p.y, z = o.z - home.p.z; return Math.abs(x) < 12 && z < 0 && boxes.some(([x0, x1, z0, z1, top]) => x > x0 && x < x1 && z > z0 && z < z1 && y < top && y > top - 60 - (top < 120) * 200) }
export const hideRamp = () => { group.visible = deck.visible = false }
export function drawRamp() {
  hideRamp(); const c = camera.position; if (!aloft(c.y) || !here()) return
  if (world.card.gas) { deck.visible = Math.hypot(c.x - DECK.x, c.z - DECK.z) < 3600; deck.position.set(DECK.x, MOON + tide.y, DECK.z); return }
  if (!spot() || Math.hypot(c.x - home.p.x, c.z - home.p.z) > 2900 || c.y - MOON > 2900) return
  lay(); group.visible = true; group.position.copy(home.p); if (!planet.clear.includes(clear[0])) { clear = [0, -350, -720].map(v => [home.p.x, home.p.z + v, 210]); planet.clear.push(...clear); forget() } // no stones and no houses under it
}
