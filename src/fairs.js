// Town events: fireworks over a city on some nights, and now and then a town with a fair, all lamps and balloons. Both follow the shared time alone, so a room needs no messages.
import * as THREE from 'three'
import { scene, clock, DAY } from './render.js'
import { Build } from './jet.js'
import { box, many, put } from './life.js'
import { SIZE, surface, edits } from './world.js'
import { CITIES, cityAt, hash } from './height.js'
import { hamlet, pointsNear, clear } from './roads.js'
import * as sfx from './audio.js'

const TAU = Math.PI * 2, DYE = [0xf0603c, 0xffe9a0, 0x7cc7c4, 0xf4f1e4, 0xf0b850, 0xb48ad0].map(c => new THREE.Color(c))
let day = 0, was = -1e9, tod = 0 // day: which one it is, the same in every game of a room

// A shell every second and a half: up for one second, then two of falling sparks
const SHELLS = 4, SPARKS = 90, GAP = 1.4, FROM = 285, UNTIL = 400, seeds = new Float32Array(SHELLS * SPARKS * 3), own = new Float32Array(SHELLS * SPARKS)
for (let i = 0; i < own.length; i++) { const u = 1 - 2 * ((i % SPARKS) + .5) / SPARKS, a = i * 2.39996, r = Math.sqrt(1 - u * u); seeds.set([Math.cos(a) * r, u, Math.sin(a) * r], i * 3); own[i] = i / SPARKS | 0 }
const shells = Array.from({ length: SHELLS }, () => new THREE.Vector4(0, 0, 0, 99)), tints = Array.from({ length: SHELLS }, () => new THREE.Vector4()) // where it bursts and how long ago; its colour and size
const works = new THREE.Points(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ uniforms: { shells: { value: shells }, tints: { value: tints } },
  vertexShader: `attribute float own;uniform vec4 shells[${SHELLS}],tints[${SHELLS}];varying vec3 tint;void main(){
    vec4 s=shells[int(own)],c=tints[int(own)];float t=s.w,k=fract(dot(position,vec3(17.3,31.7,11.9)));vec3 p=s.xyz;
    if(t<0.)p+=vec3(position.x*1.5,t*170.+t*t*50.-k*22.,position.z*1.5);else p+=position*c.w*(1.-exp(-t*2.6))*(.86+k*.14)-vec3(0.,t*t*9.,0.);
    tint=mix(c.rgb,vec3(1.,.96,.84),t<0.?.7:max(0.,.8-t*2.));vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;
    gl_PointSize=clamp(1500./-m.z,1.,5.);if(t<-1.||t>1.3+k*.9||t<0.&&k>.25)gl_Position=vec4(9.);}`,
  fragmentShader: 'varying vec3 tint;void main(){gl_FragColor=vec4(tint,1.);}' }))
works.geometry.setAttribute('position', new THREE.BufferAttribute(seeds, 3)); works.geometry.setAttribute('own', new THREE.BufferAttribute(own, 1)); works.frustumCulled = works.visible = false; scene.add(works)
let rung = -1

// A mast on the roundabout, with strings of lamps down to posts around it and a bunch of balloons on each
const POSTS = 8, LAMPS = 9, REACH = 1500
const mast = many(box(box(new Build(), 0, 0, 0, .7, 21, .7, 0xf4f1e4), 0, 20.6, 0, 1.6, 1.6, 1.6, 0xf0b850), 1), posts = many(box(new Build(), 0, 0, 0, .5, 8.4, .5, 0x906752), POSTS)
const bulbs = many(box(new Build(), 0, -.5, 0, 1, 1, 1, 0xffffff), POSTS * LAMPS, new THREE.MeshBasicMaterial()), party = many(new Build().loft([[-1.5, .4, .4, -.4], [-.6, 1.4, 1.4, -1.4], [.7, 1.4, 1.4, -1.4], [1.5, .4, .4, -.4]], 0xffffff, 0xc5cad6), POSTS * 3 + 10)
bulbs.castShadow = false; for (const o of [bulbs, party]) for (let i = 0; i < o.count; i++) o.setColorAt(i, DYE[i * 5 % DYE.length])
const all = [mast, posts, bulbs, party]
export const fairs = { works, shells, all, at: null, show: null, on: h => !!h && hash(h.x | 0, h.z | 0, 190 + day % 9973) < .2 && !edits.get(h.k)?.blocks.size } // at: the fair near by, show: the city with fireworks. Nobody celebrates in ruins

let tick = 0
function look(p) { // the closest town with a fair
  const cx = Math.floor(p.x / SIZE), cz = Math.floor(p.z / SIZE); let best = REACH, h = null
  for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const o = hamlet(cx + i, cz + j); if (!fairs.on(o)) continue; const d = Math.hypot(o.x + 45 - p.x, o.z + 45 - p.z); if (d < best) { best = d; h = o } }
  if (h?.k === fairs.at?.k) return
  fairs.at = h && { k: h.k, x: h.x + 45, z: h.z + 45, y: 0, posts: [] }; if (!h) return
  const f = fairs.at, near = pointsNear(Math.floor(f.x / SIZE), Math.floor(f.z / SIZE)); f.y = surface(f.x, f.z)
  for (let i = 0; i < 24 && f.posts.length < POSTS; i++) { const a = (i * 3 % 8 + (i >> 3) / 3) / 8 * TAU, x = f.x + Math.cos(a) * 31, z = f.z + Math.sin(a) * 31; if (clear(near, x, z) > 4 && !f.posts.some(q => Math.hypot(q.x - x, q.z - z) < 7)) f.posts.push({ x, z, y: surface(x, z) }) }
  put(mast, 0, f.x, f.y, f.z, 0); mast.instanceMatrix.needsUpdate = true
  f.posts.forEach((q, i) => { put(posts, i, q.x, q.y, q.z, 0); for (let k = 0; k < LAMPS; k++) { const u = (k + .7) / LAMPS; put(bulbs, i * LAMPS + k, f.x + (q.x - f.x) * u, f.y + 20 + (q.y + 8.2 - f.y - 20) * u - Math.sin(u * Math.PI) * 2.4, f.z + (q.z - f.z) * u, 0) } })
  posts.count = f.posts.length; bulbs.count = posts.count * LAMPS; posts.instanceMatrix.needsUpdate = bulbs.instanceMatrix.needsUpdate = true
}
export function stepFairs(now, p) {
  if (Math.abs(now - was) > 2 || clock.t < tod - 60) { day = Math.floor(now / DAY); tick = 0 } was = now; tod = clock.t
  const c = cityAt(p.x, p.z), i = CITIES.indexOf(c); fairs.show = clock.t > FROM && clock.t < UNTIL && clock.storm < .3 && hash(day % 9973, i, 191) < .45 && Math.hypot(c.x - p.x, c.z - p.z) < 3300 ? c : null
  works.visible = !!fairs.show
  if (fairs.show) for (let s = 0; s < SHELLS; s++) {
    const n = Math.floor(now / GAP) - s, k = n % 99991, late = now - n * GAP - 1 - hash(k, i, 192) * .3 // seconds since it burst
    const o = shells[n % SHELLS], q = tints[n % SHELLS]; o.set(c.x + (hash(k, i, 193) - .5) * 620, c.h + 230 + hash(k, i, 194) * 130, c.z + (hash(k, i, 195) - .5) * 620, late)
    const d = DYE[hash(k, i, 196) * DYE.length | 0]; q.set(d.r, d.g, d.b, 48 + hash(k, i, 197) * 42)
    if (late >= 0 && late < .1 && rung !== n) { rung = n; sfx.boom(o, 11) }
  }
  if (tick++ % 60 === 0) look(p)
  const f = fairs.at; for (const o of all) o.visible = !!f && f.posts.length > 0; if (!mast.visible) return
  bulbs.material.color.setScalar(clock.dark > .15 ? 1.4 + Math.sin(now * 3) * .1 : .6)
  let n = 0; for (const [i, q] of f.posts.entries()) for (let j = 0; j < 3; j++) put(party, n++, q.x + Math.sin(now * .9 + i + j * 2.1) * .5 + (j - 1) * 1.7, q.y + 11 + (j % 2) * 1.8, q.z + Math.cos(now * .7 + i * 2 + j) * .6, 0)
  for (let j = 0; j < 10; j++) { const u = (now / 34 + j / 10) % 1, r = 4 + u * 40; put(party, n++, f.x + Math.sin(j * 2.4 + u * 2) * r, f.y + 9 + u * 190, f.z + Math.cos(j * 2.4 + u * 2) * r, 0, Math.min(1, u * 12, (1 - u) * 12)) } // and some that got away
  party.count = n; party.instanceMatrix.needsUpdate = true
}
