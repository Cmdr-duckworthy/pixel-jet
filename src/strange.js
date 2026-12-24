// What is only on one far world: the platform over the gas giant, the town that hangs in the hollow moon, its waterfalls and icicles, and smoke over the fire cones.
// main.js calls stepStrange() once per step, which also says what the deep does to a hull, and drawStrange() once per picture
import * as THREE from 'three'
import { scene, camera, far } from './render.js'
import { Build } from './jet.js'
import { MOON, aloft, tide, onDeck, under } from './lunar.js'
import { world, gap, cone, terrain, site, ROOF, DEEP, DECK, GAP, LAMPAT } from './worlds.js'
import { hash } from './height.js'
import { stuff } from './planet.js'
import { block, beam, light, WHITE, PALE, GREY, BLACK, GLASS } from './station.js'
import { puff, hurt } from './fx.js'
import * as sfx from './audio.js'

const GOLD = 0xe8b050, ORANGE = 0xd9542f, STEEL = 0x55597a, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, { sin, cos, min, max, floor, hypot, abs } = Math
const put = (b, l, m = stuff) => { const g = new THREE.Group(), o = b.mesh(m); o.castShadow = o.receiveShadow = true; g.add(o); if (l) g.add(l.mesh(light)); g.visible = false; scene.add(g); return g }

// The platform: 1,400 long, on a truss with fuel scoops under it, held up by bags of warm gas along both sides
const boxes = [], solid = (b, x0, x1, y0, y1, z0, z1, c, top) => { boxes.push([x0, x1, y0, y1, z0, z1]); block(b, x0, x1, y0, y1, z0, z1, c, top) }
const platform = (() => {
  const b = new Build(), l = new Build(), { w, l: L } = DECK; block(b, -w, w, -9, 0, -L, L, WHITE, 0x4c495d); block(b, -w * .55, w * .55, -34, -9, -L * .82, L * .82, STEEL, STEEL)
  for (let z = -L + 30; z < L; z += 70) block(b, -1.4, 1.4, 0, .25, z, z + 34, PALE, WHITE); for (const s of [-1, 1]) { block(b, s * 60 - 1, s * 60 + 1, 0, .25, -L, L, GOLD, GOLD); for (let z = -L + 10; z <= L - 10; z += 40) block(l, s * 62.5 - .8, s * 62.5 + .8, 0, 1.6, z - .8, z + .8, 0xffd070); for (const e of [-1, 1]) for (let i = 0; i < 6; i++) block(b, s * (8 + i * 8) - 2.4, s * (8 + i * 8) + 2.4, 0, .26, e * (L - 34) - 16, e * (L - 34) + 16, WHITE, WHITE) }
  for (const z of [-430, -140, 140, 430]) { beam(b, [0, -34, z], [0, -150, z], 5, GREY); block(b, -26, 26, -160, -148, z - 14, z + 14, ORANGE, GOLD); for (const s of [-1, 1]) beam(b, [s * 30, -30, z], [s * 4, -120, z], 2, GREY) }
  for (let i = 0; i < 5; i++) { const x = 78, z = -300 + i * 56; solid(b, x - 13, x + 13, 0, 13 + i % 2 * 8, z - 17, z + 17, [WHITE, 0xe3cdbb, 0xcf8f78][i % 3], 0x906752); for (const u of [-9, 0, 9]) block(l, x - 13.4, x - 12.8, 5, 8.4, z + u - 2, z + u + 2, 0xffe9a0) }
  solid(b, 70, 90, 0, 54, 60, 80, WHITE, ORANGE); block(l, 69.4, 90.6, 42, 50, 59.4, 80.6, 0xa9e4ec); beam(b, [80, 54, 70], [80, 88, 70], 1.2, GREY); block(l, 78.8, 81.2, 88, 90.6, 68.8, 71.2, 0xff6a4a) // the tower
  for (const z of [180, 230, 280]) { boxes.push([66, 92, 0, 26, z - 14, z + 14]); for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) { const P = (i, j) => [79 + sin(i / 8 * TAU) * sin(j / 4 * Math.PI) * 13, 13 + cos(j / 4 * Math.PI) * 13, z + cos(i / 8 * TAU) * sin(j / 4 * Math.PI) * 13]; b.poly([P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], j === 2 && i % 2 ? GOLD : PALE) } } // tanks
  const g = put(b, l); g.bags = []
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { // the bags lean about in the wind, so each is a piece of its own, hung from its foot
    const q = new Build(), R = 74, P = (a, k) => { const t = k / 7 * Math.PI, r = sin(t) * R * (k > 4 ? .92 : 1); return [cos(a / 12 * TAU) * r, 210 + cos(t) * R * .86, sin(a / 12 * TAU) * r] }; for (let a = 0; a < 12; a++) for (let k = 0; k < 7; k++) q.poly([P(a, k), P(a + 1, k), P(a + 1, k + 1), P(a, k + 1)], a % 3 ? (k === 3 ? GOLD : 0xf0dcc0) : ORANGE)
    for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) beam(q, [x * 7, 0, z * 7], [x * 38, 152, z * 38], .8, GREY)
    const o = q.mesh(stuff); o.castShadow = true; o.position.set(s * (DECK.w + 60), -4, -525 + i * 350); g.add(o); g.bags.push(o)
  }
  const arms = new Build(); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) beam(arms, [s * (DECK.w - 4), -5, -525 + i * 350], [s * (DECK.w + 66), -5, -525 + i * 350], 5, STEEL); g.add(arms.mesh(stuff)); return g
})()

// The hollow moon: a town upside down under the roof, one near each opening, water falling from the openings' edges, and ice hanging about
const hanging = (() => {
  const b = new Build(), l = new Build(); block(b, -170, 170, -6, 60, -130, 130, 0x3a5478, 0x4d6a8c)
  for (let i = 0; i < 30; i++) { const x = -140 + i % 6 * 56 + hash(i, 1, 401) * 14, z = -100 + floor(i / 6) * 50 + hash(i, 2, 401) * 10, w = 11 + hash(i, 3, 401) * 7, h = 34 + hash(i, 4, 401) ** 2 * 120, c = [0x9fb8cc, 0x7a96b0, 0xc5cad6, 0xa07a90][i % 4]; block(b, x - w, x + w, -h, 0, z - w, z + w, c, 0x4d6a8c); block(b, x - w * .5, x + w * .5, -h - 12, -h, z - w * .5, z + w * .5, 0x4d6a8c, STEEL); for (let y = 9; y < h - 6; y += 10) for (const s of [-1, 1]) if (hash(i * 7 + y, s, 402) < .7) { const u = hash(i, y, 403) * w - w / 2, k = (i + y) % 3 ? 0xffd890 : 0x7fe8ff; block(l, x + u - 2.4, x + u + 2.4, -y - 4, -y, z + s * w - .4, z + s * w + .4, k); block(l, x + s * w - .4, x + s * w + .4, -y - 4, -y, z + u - 2.4, z + u + 2.4, k) } }
  for (let i = 0; i < 5; i++) beam(b, [-130 + i * 56, -26, -100], [-130 + i * 56, -26, 100], 1.4, GREY); return put(b, l)
})()
const TOWN = { x: 0, z: 0 }, MOST = 220
const icicle = (() => { const b = new Build(); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, e = (i + 1) / 5 * TAU; b.poly([[cos(a), 0, sin(a)], [cos(e), 0, sin(e)], [.2, -6, .1]], i % 2 ? 0x86aec2 : 0xc5dce8) } const o = new THREE.InstancedMesh(b.mesh(stuff).geometry, stuff, MOST); o.frustumCulled = false; o.visible = false; scene.add(o); return o })()
const falls = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1, 1, 12).translate(0, -.5, 0), new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t: { value: 0 } },
  vertexShader: 'varying vec2 k;varying float d;void main(){k=vec2(uv.x,1.-uv.y);vec3 p=position;p.x*=1.+k.y*.8;p.z+=k.y*k.y*.14*(1.-k.y*.5);vec4 q=modelViewMatrix*instanceMatrix*vec4(p,1.);d=-q.z;gl_Position=projectionMatrix*q;}',
  fragmentShader: 'uniform float t;varying vec2 k;varying float d;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}void main(){float s=k.y*24.-t*2.2*(1.+k.y),c=floor(k.x*18.),n=h(vec2(c,floor(s+h(vec2(c,3.))*9.)));if(n<.12+k.y*.3||abs(k.x-.5)>.5-.1*h(vec2(floor(s*2.),1.)))discard;if(fract(gl_FragCoord.x*.5+gl_FragCoord.y*.25)<smoothstep(2000.,4200.,d))discard;gl_FragColor=vec4(mix(vec3(.24,.6,.68),vec3(.8,.95,1.),n*n),1.);}' }), 24)
falls.frustumCulled = false; falls.visible = false; scene.add(falls)
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = V(), P = V(), Y = V(0, 1, 0), HARD = [] // HARD: icicles big enough to hit
let laid = ''
function hang(c) { // around the camera, when it has got somewhere else
  const I = floor(c.x / 900), K = floor(c.z / 900), key = world.i + ',' + I + ',' + K; if (key === laid) return; laid = key; const s = world.card.seed; let n = 0; HARD.length = 0
  for (let i = I - 4; i <= I + 4; i++) for (let k = K - 4; k <= K + 4; k++) for (let j = 0; j < 3 && n < MOST; j++) { const x = (i + hash(i, k, s + 101 + j)) * 900, z = (k + hash(i, k, s + 111 + j)) * 900, r = 8 + hash(i, k, s + 121 + j) ** 3 * 42; if (gap(x, z) < 60 || abs(x - TOWN.x) < 260 && abs(z - TOWN.z) < 220) continue; icicle.setMatrixAt(n++, M.compose(P.set(x, MOON + ROOF + 4, z), Q.identity(), S.set(r, r, r))); HARD.push([x, z, r]) }
  icicle.count = n; icicle.instanceMatrix.needsUpdate = true
  const i = floor(c.x / GAP), k = floor(c.z / GAP), X = (i + .5 + (hash(i, k, s + 71) - .5) * .4) * GAP, Z = (k + .5 + (hash(i, k, s + 72) - .5) * .4) * GAP, R = 1500 + 900 * hash(i, k, s + 73); n = 0
  for (let j = 0; j < 7; j++) { const a = j * .9 + hash(i, k, s + 74) * 6, w = 60 + 90 * hash(j, i + k, s + 75); falls.setMatrixAt(n++, M.compose(P.set(X + sin(a) * (R + 14), MOON + ROOF + 6, Z + cos(a) * (R + 14)), Q.setFromAxisAngle(Y, a + Math.PI), S.set(w, ROOF - DEEP, 1400))) }
  falls.count = n; falls.instanceMatrix.needsUpdate = true; TOWN.x = X + sin(4.9) * (R + 520); TOWN.z = Z + cos(4.9) * (R + 520); hanging.position.set(TOWN.x, MOON + ROOF, TOWN.z)
}
export const strange = { town: TOWN, creak: 0, fill: 0, deep: 0 } // deep: how far under the cloud tops, 0 to 1 where the hull starts to give. fill: how full a skimmer's tanks are
export function hit(o) { // does a point lie inside something solid?
  const c = world.card; if (!c) return false; const y = o.y - MOON
  if (c.gas) { const x = o.x - DECK.x, z = o.z - DECK.z, h = y - tide.y; if (abs(x) < DECK.w && abs(z) < DECK.l && h < -2.6 && h > -34) return true
    if (h > 120 && h < 280 && abs(abs(x) - DECK.w - 60) < 74) for (let i = 0; i < 4; i++) if (hypot(abs(x) - DECK.w - 60, (h - 206) * 1.16, z + 525 - i * 350) < 68) return true
    return boxes.some(([a, b, d, e, f, g]) => x > a && x < b && h > d && h < e - 1 && z > f && z < g) }
  if (ruin.at === c && hypot(o.x - ruin.position.x, o.z - ruin.position.z) < 130) { const x = o.x - ruin.position.x, z = o.z - ruin.position.z, h = o.y - ruin.position.y; if (h < 60 && STONES.some(([a, b, t]) => hypot(x - a, z - b) < 6 && h < t)) return true }
  if (c.hollow && !c.star && under(o.y)) { if (y > ROOF - 160 && abs(o.x - TOWN.x) < 150 && abs(o.z - TOWN.z) < 125 && y > ROOF - 44) return true; return y > ROOF - 300 && HARD.some(([x, z, r]) => { const d = hypot(o.x - x, o.z - z); return d < r * (1 - (ROOF - y) / (r * 6)) }) }
  return false
}
// Worlds made from a number: what lives there, who used to, and the one strange rule each may have
const FLOCK = 18, herd = (() => { // flat, slow, and as long as a bus. They do not mind anybody
  const b = new Build(); for (const s of [-1, 1]) b.poly([[0, .5, -5], [s * 6, 1.6, 0], [s * 1.4, .4, 4]], 0x6f9ac0).poly([[0, -.4, -5], [s * 6, 1.6, 0], [s * 1.4, -.2, 4]], 0xc5dce8).poly([[s * 1.4, .4, 4], [s * .3, .2, 13], [0, .1, 4]], 0x4a6a94); b.poly([[0, 1, -3.4], [1, .5, 1], [0, .8, 4], [-1, .5, 1]], 0x8fb4d0)
  const o = new THREE.InstancedMesh(b.mesh(stuff).geometry, stuff, FLOCK); o.frustumCulled = false; o.visible = false; scene.add(o); return o
})()
const STONES = Array.from({ length: 9 }, (_, i) => [cos(i / 9 * TAU) * 88, sin(i / 9 * TAU) * 88, i % 4 === 1 ? 14 : 40 + hash(i, 5, 404) * 16])
const ruin = (() => { // a ring of tall stones, some of them down, round something that was a door
  const b = new Build(), l = new Build(); block(b, -96, 96, -30, .8, -96, 96, 0x6e6a80, 0x85809a); STONES.forEach(([x, z, h], i) => { block(b, x - 5, x + 5, -8, h, z - 5, z + 5, i % 2 ? 0x8b8396 : 0x7a7488, 0xa8a9b8); if (h > 20) block(l, x - 1, x + 1, h * .5, h * .5 + 8, z - 5.4, z + 5.4, 0x7fe8ff) })
  for (const s of [-1, 1]) block(b, s * 22 - 6, s * 22 + 6, 0, 46, -5, 5, 0x5a5670, 0x8b8396); block(b, -31, 31, 46, 56, -6, 6, 0x5a5670, 0x8b8396); block(l, -15.5, 15.5, 1, 2, -3, 3, 0x7fe8ff); return put(b, l)
})()
const funnel = new THREE.Mesh(new THREE.CylinderGeometry(520, 60, 2100, 20, 14, true).translate(0, 1050, 0), new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t: { value: 0 }, c: { value: new THREE.Color() } },
  vertexShader: 'uniform float t;varying vec2 k;varying float d;void main(){k=uv;vec3 p=position;float y=uv.y;p.x+=sin(t*.7+y*5.)*70.*(1.-y);p.z+=cos(t*.6+y*4.)*70.*(1.-y);vec4 q=modelViewMatrix*vec4(p,1.);d=-q.z;gl_Position=projectionMatrix*q;}',
  fragmentShader: 'uniform float t;uniform vec3 c;varying vec2 k;varying float d;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}void main(){float a=floor((k.x*2.+k.y*1.6+t*.45)*22.),n=h(vec2(a,floor(k.y*26.-t*3.)));if(n<.34||h(gl_FragCoord.xy)<smoothstep(1500.,5200.,d))discard;gl_FragColor=vec4(c*(.45+.6*n),1.);}' })); funnel.frustumCulled = false; funnel.visible = false; scene.add(funnel)
let low = 0, blink = 1, flash = 0
function odd(dt, t, f, alive, c) {
  if (alive && c.rule === 'wind') { f.pos.x += sin(c.seed) * 13 * dt; f.pos.z += cos(c.seed) * 13 * dt }
  if (c.rule === 'hum' && (low -= dt) <= 0) { low = 5.5; sfx.beep(58, 2.6, .07) }
  if (c.rule === 'blink') blink = 1 - .86 * THREE.MathUtils.smoothstep(sin(t * .42), .72, .8); else blink = 1
  if ((c.stormy || c.rule === 'storm') && (flash -= dt) <= 0) { flash = 5 + Math.random() * 9; blink = 2.2; sfx.beep(46, 1.4, .08) }
  if (c.rule === 'storm' && alive && f.pos.y - MOON < 2300) { const [x, z] = site(46, c), X = f.pos.x - x, Z = f.pos.z - z, d = hypot(X, Z); if (d < 1100) { const k = (1 - d / 1100) ** 2 * 90 * dt; f.pos.x += (-Z / d - X / d * .4) * k; f.pos.z += (X / d - Z / d * .4) * k; if (d < 110) hurt(30 * dt, f) } } // it pulls whoever comes close round and round
}
function drawOdd(t, c, near, card) {
  const s = near && card.star ? card.sun : null; if (s) far.sunTone.value.set(s[0] * blink, s[1] * blink, s[2] * blink, card.second)
  herd.visible = !!s && card.life === 'herd'; if (herd.visible) { const span = 3000; for (let i = 0; i < FLOCK; i++) { const g = floor(i / 6), a = hash(g, 1, card.seed) * TAU, v = 11, X = hash(i, 2, card.seed) * 260 + hash(g, 3, card.seed) * span + sin(a) * t * v, Z = hash(i, 4, card.seed) * 260 + hash(g, 5, card.seed) * span + cos(a) * t * v, x = c.x + ((X - c.x) % span + span * 1.5) % span - span / 2, z = c.z + ((Z - c.z) % span + span * 1.5) % span - span / 2, k = 2.6 + hash(i, 6, card.seed) * 3
    herd.setMatrixAt(i, M.compose(P.set(x, MOON + terrain(x, z) + 130 + hash(i, 7, card.seed) * 120 + sin(t * .5 + i) * 12, z), Q.setFromAxisAngle(Y, a + Math.PI), S.set(k, k * (1 + sin(t * 1.3 + i) * .5), k))) } herd.instanceMatrix.needsUpdate = true }
  ruin.visible = !!s && card.life === 'ruins'; ruin.at = null; if (ruin.visible) { const [x, z] = site(45, card); ruin.at = card; ruin.position.set(x, MOON + terrain(x, z) + 1, z); ruin.visible = hypot(c.x - x, c.z - z) < 3200 }
  funnel.visible = !!s && card.rule === 'storm'; if (funnel.visible) { const [x, z] = site(46, card); funnel.position.set(x, MOON + terrain(x, z) - 20, z); funnel.material.uniforms.t.value = t % 3600; funnel.material.uniforms.c.value.copy(far.tint.value[3]); funnel.visible = hypot(c.x - x, c.z - z) < 6000 }
}
const LIMIT = 700
export function stepStrange(dt, t, f, alive, hurt) {
  const c = world.card; strange.deep = 0; if (!c || !aloft(f.pos.y)) { strange.fill = 0; return }
  if (c.star) odd(dt, t, f, alive, c)
  if (!c.gas) return; tide.y = DECK.y + sin(t / 11) * 26 + sin(t / 4.3) * 5
  const down = -(f.pos.y - MOON); if (!alive || down < 0) { strange.creak = 0; return }
  const most = LIMIT * (f.spec.skim ? 2 : 1); strange.deep = down / most; if (f.spec.skim && f.speed > 90) strange.fill = min(1, strange.fill + dt / 16 * min(1.6, .5 + down / 700))
  if (strange.deep > .6 && (strange.creak -= dt) <= 0) { strange.creak = max(.35, 2.2 - strange.deep * 1.4); sfx.beep(70 + hash(floor(t * 9), 1, 3) * 50, .5, .12); if (strange.deep > 1) hurt(4 + (strange.deep - 1) * 60) } // the hull says so first
}
const HOME = V()
export function drawStrange(t) {
  const c = camera.position, card = world.card, near = !!card && aloft(c.y) && c.y - MOON < 2900, inside = near && !!card.hollow, gas = near && !!card.gas; drawOdd(t, c, near, card)
  platform.visible = gas && hypot(c.x - DECK.x, c.z - DECK.z) < 3600; if (platform.visible) { platform.position.set(DECK.x, MOON + tide.y, DECK.z); platform.bags.forEach((o, i) => { o.rotation.z = sin(t * .5 + i * 1.7) * .05; o.rotation.x = sin(t * .37 + i) * .04 }) }
  icicle.visible = falls.visible = hanging.visible = inside && !card.star && c.y < MOON + 200; if (icicle.visible) { hang(c); falls.material.uniforms.t.value = t % 600; hanging.visible &&= hypot(c.x - TOWN.x, c.z - TOWN.z) < 3000 }
  if (near && card.id === 3 && !card.star && Math.random() < .3) { const i = floor(c.x / 2600) + floor(Math.random() * 3) - 1, k = floor(c.z / 2600) + floor(Math.random() * 3) - 1, s = card.seed; if (hash(i, k, s + 23) <= .7) { HOME.set((i + .35 + hash(i, k, s + 24) * .3) * 2600, 0, (k + .35 + hash(i, k, s + 25) * .3) * 2600); const h = terrain(HOME.x, HOME.z); if (h > 200) puff(HOME.x, MOON + h + 30, HOME.z, 60, 34, 0x4a4048, 7) } }
}
export const hideStrange = () => { herd.visible = ruin.visible = funnel.visible = platform.visible = icicle.visible = falls.visible = hanging.visible = false }
