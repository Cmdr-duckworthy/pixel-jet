// The moon up close: the ground near the camera, and the base with its landing strip. Further off the sky draws the moon as a ball (lunar.js),
// from the same craters, so the one melts into the other. The base stays level at x 0, z 0; its strip runs along z like the station's
import * as THREE from 'three'
import { scene, camera, shade, NOISE } from './render.js'
import { EN } from './space.js'
import { MOON, LUNE, PITTED, REGOLITH, aloft, dents, spot } from './lunar.js'
import { world } from './worlds.js'
import { Build } from './jet.js'
import { LONG, WIDE, block, beam, hull, light, WHITE, PALE, GREY, BLACK, COAL, GLASS, WARM, COLD } from './station.js'

// Ground: a square of fine cells in the middle and wider ones further out, moved along in steps. The graphics chip works out the heights
const steps = [0]; for (const [n, w] of [[20, 32], [15, 64], [11, 128]]) for (let i = 0; i < n; i++) steps.push(steps.at(-1) + w)
export const grid = { get geometry() { return g }, SINK: d => SINK(d) } // planet.js lays its own ground on the same net
const line = [...steps.slice(1).reverse().map(x => -x), ...steps], N = line.length, g = new THREE.BufferGeometry(), pos = [], idx = []
for (const z of line) for (const x of line) pos.push(x, 0, z)
for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) { const a = j * N + i; idx.push(a, a + N, a + 1, a + 1, a + N, a + N + 1) }
g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => +(i % 3 === 1)), 3)); g.setIndex(idx)
const SINK = d => (1 - Math.cos(d / LUNE)) * LUNE * THREE.MathUtils.smoothstep(d, 1000, 3500) // how far the ground has curved away
const from = { value: new THREE.Vector2() }
const land = new THREE.Mesh(g, new THREE.ShaderMaterial({ lights: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 60, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.lights), from, spot: { value: spot }, dents: { value: dents } },
  vertexShader: `#include <common>
#include <shadowmap_pars_vertex>
uniform vec2 from;uniform vec4 dents[8];varying vec2 p;varying vec3 far;${EN}${PITTED}
void main(){
  p=from+position.xz;vec2 o=p-cameraPosition.xz;float l=length(o),w=wilds(p);
  vec2 u=p+spot.xy;float h=((en(u/3000.,351)-.5)*110.+(en(u/800.,352)-.5)*26.)*w+pits(p,0.).z;for(int i=0;i<8;i++)if(dents[i].w>0.)h+=bowl(p-dents[i].xy,dents[i].z,dents[i].w/dents[i].z).z;
  far=vec3(o.x,${MOON}.-cameraPosition.y+h-(1.-cos(l/${LUNE}.))*${LUNE}.*smoothstep(1000.,3500.,l),o.y);
  vec3 transformedNormal=mat3(viewMatrix)*normal;vec4 worldPosition=vec4(p.x,${MOON}.+h,p.y,1.);
  #include <shadowmap_vertex>
  gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*far,1.);}`,
  fragmentShader: `#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
uniform vec4 dents[8];varying vec2 p;varying vec3 far;${NOISE}${EN}${PITTED}${REGOLITH}
void main(){
  float d=length(far);if(bayer(gl_FragCoord.xy)<smoothstep(2300.,2900.,d))discard;
  float wide=d*.0024/max(-far.y/d,.12);vec3 s=pits(p,wide);for(int i=0;i<8;i++)if(dents[i].w>0.)s+=bowl(p-dents[i].xy,dents[i].z,dents[i].w/dents[i].z);
  gl_FragColor=vec4(regolith(p,vec3(far.x/${LUNE}.,1.,far.z/${LUNE}.),s,wide,getShadowMask()),1.);}` }))
land.frustumCulled = false; land.receiveShadow = true; land.visible = false; scene.add(land)

let b, lit, boxes // what is being drawn into. boxes: what a wing can hit: x0, x1, z0, z1, top
const solid = (x0, x1, y0, y1, z0, z1, col, top) => { block(b, x0, x1, y0, y1, z0, z1, col, top); boxes.push([x0, x1, z0, z1, y1]) }
const lamp = (x, y, z, w, h, l, col = WARM) => block(lit, x - w, x + w, y, y + h, z - l, z + l, col)
const shell = (to, x, y, z, r, tall, col, n = 12, gap = 0) => { // a dome of flat panes. gap: the lines between them
  const R = 4, at = (i, j) => { const a = i / n * Math.PI * 2, e = j / R * Math.PI / 2; return [x + Math.cos(a) * Math.cos(e) * r, y + Math.sin(e) * tall, z + Math.sin(a) * Math.cos(e) * r] }
  for (let i = 0; i < n; i++) for (let j = 0; j < R; j++) to.poly([at(i + gap, j + gap), at(i + 1 - gap, j + gap), at(i + 1 - gap, j + 1 - gap), at(i + gap, j + 1 - gap)], typeof col === 'function' ? col(i, j) : col)
}
const dome = (x, z, r, tall, col) => { shell(b, x, 4, z, r, tall, col); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, e = a + Math.PI / 6, P = (k, y) => [x + Math.cos(k) * (r + 1.5), y, z + Math.sin(k) * (r + 1.5)]; b.poly([P(a, -2), P(e, -2), P(e, 4.5), P(a, 4.5)], i % 3 ? PALE : COAL).tri([x, 4.4, z], P(a, 4.5), P(e, 4.5), GREY) } boxes.push([x - r * .8, x + r * .8, z - r * .8, z + r * .8, 4 + tall * .75]) }
const pipe = (x0, z0, x1, z1) => { beam(b, [x0, 5, z0], [x1, 5, z1], 5, WHITE); for (let i = 1; i < 4; i++) { const k = i / 4, x = x0 + (x1 - x0) * k, z = z0 + (z1 - z0) * k; block(b, x - 6, x + 6, -1, 11, z - 1.4, z + 1.4, BLACK) } }

// The base in the six loads it came in, each a list of pieces: at, where it hangs from while it is put up, and draw. raise.js moves them into place
export const PARTS = [[], [], [], [], [], []]
const add = (load, at, draw) => PARTS[load - 1].push({ at, draw })
// 1: a lander on its four legs
add(1, [-330, 12, 260], () => { solid(-341, -319, 9, 17, 249, 271, 0xd9a93c); solid(-338, -322, 17, 31, 252, 268, WHITE, PALE); block(b, -334, -326, 20, 26, 268, 268.6, GLASS); beam(b, [-330, 31, 260], [-330, 38, 260], .5, GREY); lamp(-330, 38, 260, 1, 2, 1) })
for (const [s, k] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) add(1, [-330 + s * 6, 12, 260 + k * 6], () => { beam(b, [-330 + s * 6, 12, 260 + k * 6], [-330 + s * 17, .6, 260 + k * 17], 1, GREY); block(b, -330 + s * 17 - 3, -330 + s * 17 + 3, 0, 1, 260 + k * 17 - 3, 260 + k * 17 + 3, PALE) })
// 2: two rovers with the tracks they left, white domes joined by tunnels and a glass one with a garden
for (const [x, z] of [[-74, 210], [-215, 190]]) {
  add(2, [x, 0, z], () => { block(b, x - 4, x + 4, 2, 4, z - 7, z + 7, WHITE); block(b, x - 3.4, x + 3.4, 4, 8, z - 6, z, GLASS, WHITE); for (const s of [-1, 1]) for (const k of [-5, 0, 5]) block(b, x + s * 5 - .9, x + s * 5 + .9, 0, 3.2, z + k - 1.7, z + k + 1.7, COAL); lamp(x, 3, z - 7.2, 3, 1, .3, COLD) })
  add(2, [x, 0, z + 110], () => { for (const s of [-1, 1]) b.poly([[x + s * 5 - .8, .25, z + 7], [x + s * 5 + .8, .25, z + 7], [x + s * 5 + .8, .25, z + 110], [x + s * 5 - .8, .25, z + 110]], 0x4c495d) })
}
const glow = (x, z, r, h) => { for (let i = 0; i < 12; i += 2) { const a = (i + .5) / 12 * Math.PI * 2; lamp(x + Math.cos(a) * r * .99, 7, z + Math.sin(a) * r * .99, 1.6, 2.4, 1.6, i % 4 ? WARM : COLD) } }
add(2, [-150, 0, 120], () => { dome(-150, 120, 44, 34, (i, j) => j === 1 && i % 3 === 0 ? GLASS : (i + j) % 7 ? WHITE : PALE); glow(-150, 120, 43.4) })
add(2, [-150, 0, -20], () => { dome(-150, -20, 34, 27, (i, j) => j === 1 && i % 2 ? GLASS : WHITE); glow(-150, -20, 33.4) })
add(2, [-262, 0, 60], () => { dome(-262, 60, 52, 40, (i, j) => j === 3 ? BLACK : i % 4 ? WHITE : PALE); glow(-262, 60, 51.4) })
add(2, [-250, 0, -90], () => { shell(b, -250, 4, -90, 40, 32, WHITE, 12, .46); shell(lit, -250, 4, -90, 38, 30, (i, j) => (i * 5 + j * 3) % 4 ? 0x3f9a80 : 0x5fd8a0, 12, .06); block(b, -292, -208, -2, 4, -132, -48, WHITE, 0x5a7a40); boxes.push([-282, -218, -122, -58, 28]) })
for (const [x0, z0, x1, z1] of [[-150, 78, -150, 12], [-186, 108, -216, 86], [-180, -8, -216, 34], [-256, 10, -252, -52]]) add(2, [x0, 0, z0], () => pipe(x0, z0, x1, z1))
// 3: the strip, painted and lit like the one on the station, footings for the rails, a hangar with its door open to it and the tower
for (let k = 0; k < 4; k++) add(3, [0, 0, 700 - k * 350], () => {
  const z1 = LONG - k * 350, z0 = z1 - 350, mark = (x0, x1, a, e) => { a = Math.max(a, z0); e = Math.min(e, z1); if (a < e) b.poly([[x0, .5, a], [x1, .5, a], [x1, .5, e], [x0, .5, e]], WHITE) }
  block(b, -WIDE, WIDE, -9, 0, z0, z1, PALE, 0x3b3d47); for (const s of [-1, 1]) block(b, s * WIDE, s * (WIDE + 3), -9, .5, z0, z1, WHITE); for (let z = -600; z < 600; z += 60) mark(-1, 1, z, z + 34)
  for (const s of [-1, 1]) { mark(s * 40, s * 41.5, -LONG, LONG); for (let i = 0; i < 6; i++) mark(s * (7 + i * 5.4), s * (10 + i * 5.4), 630, 685), mark(s * (7 + i * 5.4), s * (10 + i * 5.4), -685, -630); for (const z of [480, 380, -480]) mark(s * 12, s * 21, z, z + 45) }
  for (let z = -LONG + 10; z < LONG; z += 40) if (z >= z0 && z < z1) for (const s of [-1, 1]) lamp(s * WIDE, .5, z, .9, 1.7, 1, z > 620 ? 0x5fd8a0 : z < -620 ? 0xff6a4a : WARM)
})
add(3, [-140, 0, 320], () => { solid(-190, -90, -2, 3, 250, 390, COAL, 0x4a4c58); for (const z of [250, 384]) solid(-190, -90, 3, 34, z, z + 6, WHITE); solid(-190, -184, 3, 34, 250, 390, WHITE); block(b, -190, -90, 34, 39, 250, 390, PALE, WHITE); for (const z of [282, 320, 358]) lamp(-140, 33, z, 34, .8, 2); for (let i = 0; i < 5; i++) block(b, -186 + i * 20, -180 + i * 20, 39, 41, 250, 390, BLACK) })
add(3, [-76, 0, -150], () => { solid(-86, -66, -2, 46, -170, -130, WHITE); solid(-90, -62, 46, 57, -175, -125, BLACK); solid(-83, -69, 57, 63, -165, -135, PALE); beam(b, [-76, 63, -150], [-76, 92, -150], .8, GREY); lamp(-61.8, 50, -150, .3, 4, 20); lamp(-76, 50, -124.8, 11, 4, .3); lamp(-76, 92, -150, 1.2, 2.4, 1.2, 0xff6a4a) })
// The railgun: level beside the strip, then up a ramp. rail(s) is the same line for railgun.js
export const RAIL = { x: 112, z: 560, flat: 760, r: 900, turn: .85 }
export const railLong = RAIL.flat + RAIL.r * RAIL.turn
export const rail = (s, out) => { const { x, z, flat, r } = RAIL, a = Math.max(0, s - flat) / r; return out.set(x, r * (1 - Math.cos(a)), z - Math.min(s, flat) - r * Math.sin(a)) } // from the base, above the track
const p = new THREE.Vector3(), q = new THREE.Vector3(), BITS = Math.floor((railLong - 1) / 25) + 1
const spine = n => { rail(n * 25, p); rail(Math.min(n * 25 + 25, railLong), q); const dy = q.y - p.y, dz = q.z - p.z, l = Math.hypot(dy, dz), up = [dz ? -dz / l : 1, dy / l]; return (o, x, h) => [o.x + x, o.y + h * up[0], o.z + h * up[1]] } // one length of it, from p to q. up: straight off the track
// 4: the rails in lengths of eight, with what holds them up, and the tanks
for (let k = 0; k < BITS; k += 8) add(4, rail(k * 25, p).toArray(), () => { for (let n = k; n < Math.min(BITS, k + 8); n++) {
  const P = spine(n); b.poly([P(p, -8, 0), P(p, 8, 0), P(q, 8, 0), P(q, -8, 0)], COAL).poly([P(p, -8, -5), P(p, 8, -5), P(q, 8, -5), P(q, -8, -5)], PALE); for (const e of [-1, 1]) b.poly([P(p, e * 8, 0), P(q, e * 8, 0), P(q, e * 8, -5), P(p, e * 8, -5)], WHITE)
  if (n % 4 === 0 && p.y > 8) { for (const e of [-1, 1]) beam(b, [p.x + e * 7, p.y - 4, p.z], [p.x + e * (7 + p.y * .12), -4, p.z], 2.4, WHITE); beam(b, [p.x - 8, p.y * .5, p.z], [p.x + 8, p.y * .5, p.z], 1.4, COAL); boxes.push([p.x - 12, p.x + 12, q.z - 60, p.z, p.y + 8]) }
} })
add(4, [76, 0, 560], () => { block(b, 48, 104, -4, .3, 540, 580, COAL, 0x4a4c58); solid(130, 156, -2, 16, 520, 590, WHITE, PALE); lamp(129.8, 8, 555, .3, 3, 24, COLD) }) // the way over to it
add(4, [-120, 0, -311], () => { for (let i = 0; i < 4; i++) { const z = -260 - i * 34; shell(b, -120, 13, z, 14, 14, i % 2 ? PALE : WHITE, 10); shell(b, -120, 13, z, 14, -14, GREY, 10); boxes.push([-131, -109, z - 11, z + 11, 26]) } beam(b, [-120, 6, -245], [-120, 6, -380], 1.6, COAL) })
// 5: the coils
for (let n = 0; n < BITS; n += 2) add(5, rail(n * 25, p).toArray(), () => { const P = spine(n); for (const e of [-1, 1]) beam(b, P(p, e * 9, -4), P(p, e * 12, 9), 1.5, n % 4 ? WHITE : BLACK) })
// 6: solar panels past the end of the domes, and a dish that looks at the Earth
for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) { const x = -400 - k * 95, z = -150 + i * 100; add(6, [x, 14, z], () => { const P = (a, c, up) => [x + a, 14 + c * .5 + up, z + c]; beam(b, [x, 0, z], [x, 13, z], 1.6, GREY); b.poly([P(-40, -24, 0), P(40, -24, 0), P(40, 24, 0), P(-40, 24, 0)], PALE); for (let u = 0; u < 5; u++) for (let v = 0; v < 3; v++) b.poly([P(-39 + u * 16, -23 + v * 15.6, .6), P(-25 + u * 16, -23 + v * 15.6, .6), P(-25 + u * 16, -9.5 + v * 15.6, .6), P(-39 + u * 16, -9.5 + v * 15.6, .6)], (u * 3 + v * 5 + i) % 4 ? 0x24305a : 0x34507a); boxes.push([x - 40, x + 40, z - 22, z + 22, 26]) }) }
add(6, [-230, 0, -300], () => { beam(b, [-230, 0, -300], [-230, 40, -300], 5, PALE); shell(b, -230, 74, -300, 44, -26, WHITE); for (const [x, z] of [[-30, 0], [30, 0], [0, 30]]) beam(b, [-230 + x, 58, -300 + z], [-230, 92, -300], .7, GREY); lamp(-230, 91, -300, 1.6, 3, 1.6, 0xff6a4a); boxes.push([-262, -198, -332, -268, 74]) })

const base = new THREE.Group(), full = m => m.geometry.attributes.position?.count > 0; base.visible = false; scene.add(base)
export const model = base
export const site = { built: -1, busy: false } // built: how many of the six loads are there. In career mode only what the player has brought. busy: a scene is running
let put = []
export function assemble(n) {
  if (site.built === n) return; site.built = n; for (const m of put) { m.removeFromParent(); m.geometry.dispose() }
  b = new Build(); lit = new Build(); boxes = []; for (const p of PARTS.slice(0, n).flat()) p.draw()
  put = n ? [b.mesh(hull), lit.mesh(light)] : []; if (n) { put[0].receiveShadow = true; put[1].castShadow = false; base.add(...put) }
}
export function piece(p) { // one by itself, hung from where it hinges
  const was = [b, lit, boxes], g = new THREE.Group(); b = new Build(); lit = new Build(); boxes = []; p.draw(); g.position.set(...p.at); for (const [m, shade] of [[b.mesh(hull), true], [lit.mesh(light), false]]) if (full(m)) { m.castShadow = shade; m.position.set(-p.at[0], -p.at[1], -p.at[2]); g.add(m); if (!shade) g.lit = m }
  [b, lit, boxes] = was; g.home = g.position.clone(); g.part = p; base.add(g); return g
}
assemble(6)
export const hide = () => { land.visible = base.visible = false }
export const onStrip = o => !world.i && site.built > 2 && aloft(o.y) && Math.abs(o.x) < WIDE && Math.abs(o.z) < LONG && o.y < MOON + 8
export const hit = o => { if (world.i) return false; const y = o.y - MOON; return y < 110 && Math.abs(o.z) < 1400 && boxes.some(([x0, x1, z0, z1, top]) => y < top && o.x > x0 && o.x < x1 && o.z > z0 && o.z < z1) || y >= 110 && y < 400 && boxes.some(([x0, x1, z0, z1, top]) => top > 100 && y < top && y > top - 60 && o.x > x0 && o.x < x1 && o.z > z0 && o.z < z1) }
export function drawMoon() {
  const c = camera.position, up = c.y - MOON; if (!aloft(c.y) || world.i) return hide()
  land.visible = up < 2900; if (land.visible) from.value.set(Math.round(c.x / 128) * 128, Math.round(c.z / 128) * 128)
  const flat = Math.hypot(c.x, c.z); p.set(-c.x, -up - SINK(flat), -c.z); const d = p.length(), k = Math.min(1, 2400 / d); base.visible = (site.built > 0 || site.busy) && d < 60000 // like the station: far off it is drawn closer and smaller
  base.position.copy(c).addScaledVector(p, k); base.scale.setScalar(k); if (up < 2900) shade.on = true
}
