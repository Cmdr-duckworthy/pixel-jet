// People on the pavements, in the towns and on the station platforms. They wave at whoever flies past and run from whatever comes too close.
// Where they walk depends only on the time, like everything in life.js; what they make of it is worked out by each game for itself.
import * as THREE from 'three'
import { clock, skyTime } from './render.js'
import { Build, makeMat } from './jet.js'
import { box, many, put, life } from './life.js'
import { SIZE, surface } from './world.js'
import { CITY, cityAt, cityDist, hash, clamp } from './height.js'
import { hamlet } from './roads.js'
import { STOPS, STATION, at, slope } from './rail.js'
import { fairs } from './fairs.js'

const MOST = 320, RANGE = 380, BLOCK = 60, INK = 0x4a4a68, SKIN = 0xf3e4cf
export const mat = makeMat(0xffffff); const outline = mat.onBeforeCompile
// mood: how much they wave, how wide they step, where in the step they are, and the tone of their skin
mat.onBeforeCompile = s => {
  outline(s); s.uniforms.now = skyTime
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 mood;uniform float now;')
    .replace('#include <color_vertex>', '#include <color_vertex>\nif(position.y>2.2)vColor.rgb=mix(vec3(.79,.55,.38),vec3(.16,.07,.04),mood.w);else if(position.y<1.15)vColor.rgb=color.rgb;')
    .replace('#include <begin_vertex>', `#include <begin_vertex>
    float side=sign(position.x),step1=sin(mood.z)*mood.y;
    if(abs(position.x)>.56){ // arms turn about the shoulder: up to wave, to and fro to walk
      float a=mood.x*(2.55+sin(now*9.+mood.w*40.)*.4)*(side>0.||mood.w>.5?1.:.1);vec2 d=vec2(position.x-side*.72,position.y-2.05);
      transformed.xy=vec2(side*.72+d.x*cos(a)-side*d.y*sin(a),2.05+d.y*cos(a)+side*d.x*sin(a));transformed.z+=side*step1*(2.05-position.y)*.7*(1.-mood.x);
    }else if(position.y<1.15)transformed.z-=side*step1*(1.15-position.y);
    transformed.z+=mood.x*max(0.,position.y-1.1)*.22;`)
}
export const body = new Build(); for (const s of [-1, 1]) { box(body, s * .27, 0, 0, .44, 1.1, .5, INK); box(body, s * .75, .95, 0, .3, 1.1, .4, 0xffffff) }
box(body, 0, 1.16, 0, 1.1, 1.02, .6, 0xffffff); box(body, 0, 2.25, 0, .62, .62, .62, SKIN)
const crowd = many(body, MOST, mat), moods = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4); crowd.geometry.setAttribute('mood', moods)
const WEAR = [0xd9482f, 0xf0b850, 0x4d7792, 0xf4f1e4, 0x7d9a5a, 0xcf8f78, 0x7cc7c4, 0x9a2c34].map(c => new THREE.Color(c)); crowd.setColorAt(0, WEAR[0])

// Everyone has a line to walk along: from (x, z) in direction (u, w), long units of it, at speed v. room: how far off it they may run
const groups = new Map()
const person = (x, z, u, w, long, v, id, more) => ({ x, z, u, w, long, v, id, room: 50, e: 0, dir: 1, fear: 0, glad: 0, gone: 0, foot: id * 9, px: x, py: 0, pz: z, ...more })
function city(i, k) { // one block of a city: along all four sides of it, more people towards the middle
  const out = [], x = i * BLOCK, z = k * BLOCK, n = 1 + hash(i, k, 120) * 2.4 + (1 - cityDist(x + 30, z + 30) / CITY.r) * 2 | 0
  for (let j = 0; j < n; j++) { const h = hash(i * 5 + j, k, 121), far = h * 4 % 1 < .5 ? 14.2 : 58.8, id = hash(i * 5 + j, k, 122); out.push(h < .5 ? person(x + far, z + 15, 0, 1, 43, 1.6 + id * 1.6, id) : person(x + 15, z + far, 1, 0, 43, 1.6 + id * 1.6, id)) }
  return out
}
const village = h => h.houses.flatMap((b, i) => [0, 1].map(j => { const id = hash(b.x | 0, i * 2 + j, 123), s = id < .5 ? -2.4 : 16.4; return j ? person(b.x + s, b.z, 0, 1, 14, 1.2 + id, id, { room: 18 }) : person(b.x, b.z + s, 1, 0, 14, 1.2 + id, id, { room: 18 }) }))
const visitors = h => Array.from({ length: 44 }, (_, i) => { const id = hash(h.x | 0, i, 199), a = i / 44 * 6.2832 + id, r = 25 + hash(i, h.z | 0, 200) * 17; return person(h.x + 45 + Math.cos(a) * r, h.z + 45 + Math.sin(a) * r, -Math.sin(a), Math.cos(a), id < .4 ? 9 : 0, 1.1, id, { room: 18, turn: 1, late: true }) }) // at a fair, facing the middle
const platform = n => { // they wait for the train, most of them on the spot
  const [x, y, z] = at(STOPS[n]), [u, w, up] = slope(STOPS[n]), long = STATION * 48 - 14
  return Array.from({ length: 36 }, (_, i) => { const id = hash(i, n, 124), s = i % 2 ? 1 : -1, o = s * (10.6 + hash(i, n, 125) * 2.6), a = (hash(i, n, 126) - .5) * long; return person(x - w * o + u * a, z + u * o + w * a, u, w, id < .3 ? 14 : 0, 1.4, id, { room: 30, y: y + 1.6, up, x0: a, half: long / 2, turn: s }) })
}
const load = (k, make) => { let g = groups.get(k); if (!g) groups.set(k, g = { list: make() }); g.seen = beat; return g.list }
let beat = 0
export const folk = { groups, crowd, moods }

// An explosion: whoever is close runs, and nobody stays to be seen in the middle of it
life.alarm = (p, r) => { for (const g of groups.values()) for (const o of g.list) { const d = Math.hypot(o.px - p.x, o.py - p.y, o.pz - p.z); if (d < r * .6) o.gone = 60; else if (d < r * 3 + 40) scare(o, p, 4 + o.id * 5) } }
function scare(o, p, t) { if (o.fear <= 0) o.dir = (o.px - p.x) * o.u + (o.pz - p.z) * o.w < 0 ? -1 : 1; o.fear = Math.max(o.fear, t) }

const tiles = []; for (let i = -7; i <= 7; i++) for (let k = -7; k <= 7; k++) tiles.push([i, k]); tiles.sort((a, b) => Math.hypot(...a) - Math.hypot(...b)) // nearest first
let half = false
export function stepFolk(t, dt, p, riders, level) { // riders: every jet and tank about: { pos, vel, tank }
  if (!riders.some(r => r.tank)) { if (half = !half) return; dt *= 2 } // seen from the air, 30 times a second is plenty
  const near = level > 1 ? 240 : RANGE, c = cityAt(p.x, p.z), i0 = Math.floor(p.x / BLOCK), k0 = Math.floor(p.z / BLOCK), here = []; beat++
  if (p.y - surface(p.x, p.z) < near) {
    if (Math.hypot(p.x - c.x, p.z - c.z) < CITY.r + near) for (const [i, k] of tiles) { const x = i0 + i, z = k0 + k; if (Math.hypot(i, k) * BLOCK < near && cityDist(x * BLOCK + 36, z * BLOCK + 36) < CITY.r - 20) here.push(load(x + ',' + z, () => city(x, z))) }
    for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) { const h = hamlet(Math.floor(p.x / SIZE) + i, Math.floor(p.z / SIZE) + k); if (h && Math.hypot(h.x - p.x, h.z - p.z) < near + 90) { here.push(load('v' + h.k, () => village(h))); if (fairs.on(h)) here.push(load('f' + h.k, () => visitors(h))) } }
    for (let n = 0; n < STOPS.length; n++) { const s = at(STOPS[n]); if (Math.hypot(s[0] - p.x, s[2] - p.z) < near + 90) here.unshift(load('s' + n, () => platform(n))) }
  }
  for (const [k, g] of groups) if (g.seen !== beat) groups.delete(k)
  const about = clock.dark > .5 ? .4 : clock.storm > .4 ? .35 : 1 // most stay in at night and in the rain
  let n = 0; const m = crowd.instanceMatrix.array, mo = moods.array, cols = crowd.instanceColor.array
  for (const list of here) for (const o of list) {
    if (o.gone > 0) { o.gone -= dt; continue }
    if (life.pit(o.px, o.pz)) continue
    if (n >= MOST || !o.late && o.id * 7 % 1 > about) continue
    // Who is the closest, and is that too close?
    let best = 1e9, who = null; for (const r of riders) { const d = Math.hypot(r.pos.x - o.px, r.pos.y - o.py, r.pos.z - o.pz); if (d < best) { best = d; who = r } }
    if (who) { const v = who.vel.length(); if (best < (who.tank ? v > 4 && !who.spec?.foot ? 26 : 0 : v > 222 ? 170 : v > 40 ? 70 + o.id * 35 : 25)) scare(o, who.pos, 2 + o.id * 3) }
    const calm = o.fear <= 0, wave = calm && who && Math.abs(o.e) < 6 && best < (who.tank ? 80 : 300) && o.id * 13 % 1 < .7
    o.glad += ((wave ? 1 : 0) - o.glad) * Math.min(1, dt * 4)
    const down = !calm && o.id * 17 % 1 < .22 // some just duck
    let go = 0
    if (!calm) { o.fear -= dt; if (!down && Math.abs(o.e) < o.room) o.e += (go = o.dir * (9 + o.id * 5)) * dt } else if (o.e) { const b = Math.min(Math.abs(o.e), 3 * dt); go = -Math.sign(o.e) * 3; o.e -= Math.sign(o.e) * b }
    const lap = o.long && (t * o.v + o.id * 900) % (o.long * 2); let s = (o.long ? o.long - Math.abs(lap - o.long) : 0) + o.e; if (o.half) s = clamp(s, -o.half - o.x0, o.half - o.x0)
    go ||= o.long ? lap < o.long ? o.v : -o.v : 0; o.foot += Math.abs(go) * dt * 2.4
    o.px = o.x + o.u * s; o.pz = o.z + o.w * s; o.py = o.y !== undefined ? o.y + o.up * (o.x0 + s) : surface(o.px, o.pz)
    if (o.py <= 0) continue
    const a = o.glad > .3 && who ? Math.atan2(who.pos.x - o.px, -(who.pos.z - o.pz)) : go ? Math.atan2(o.u * go, -o.w * go) : Math.atan2(o.w * o.turn, o.u * o.turn)
    put(crowd, n, o.px, o.py, o.pz, a, 1.1); if (down) m[n * 16 + 5] *= .6
    mo[n * 4] = Math.max(o.glad, down ? .8 : 0); mo[n * 4 + 1] = go && !down ? Math.abs(go) > 5 ? .9 : .5 * (1 - o.glad) : 0; mo[n * 4 + 2] = o.foot % 6.2832; mo[n * 4 + 3] = o.id * 11 % 1
    WEAR[o.id * 97 % 1 * WEAR.length | 0].toArray(cols, n++ * 3)
  }
  crowd.count = n; crowd.visible = n > 0; crowd.castShadow = level < 1
  if (n) for (const [q, k] of [[crowd.instanceMatrix, 16], [moods, 4], [crowd.instanceColor, 3]]) { q.clearUpdateRanges(); q.addUpdateRange(0, n * k); q.needsUpdate = true }
}
