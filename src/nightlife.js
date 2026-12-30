// Cities after dark: neon signs, red lamps on the towers, and searchlights while the police are after somebody, or in endless mode. The windows are done in world.js.
import * as THREE from 'three'
import { scene, clock, NOISE } from './render.js'
import { Build } from './jet.js'
import { box, many, put } from './life.js'
import { chunks, surface, BH, outage } from './world.js'
import { CITY, cityAt, cityDist, hash } from './height.js'
import { pointsNear, clear } from './roads.js'
import { railNear } from './rail.js'
import { foes } from './fx.js'
import { heat } from './heat.js'
import { hudParts, text } from './hud.js'

const SIGNS = 170, NAMES = [['HOTEL', '#ff8a70'], ['CAFE', '#7cc7c4'], ['BAR', '#ffe9a0'], ['CINEMA', '#f08a50'], ['DINER', '#86f0a8'], ['JAZZ', '#cbe8ff'], ['RADIO', '#ff5a40'], ['PIZZA', '#ffe9a0']]
const art = document.createElement('canvas'); art.width = 64; art.height = 40; { const g = art.getContext('2d'), was = hudParts.swap(g); NAMES.forEach(([n, c], i) => { g.fillStyle = c; g.fillRect(i * 8, 0, 8, 40); g.fillStyle = '#1d1a2c'; g.fillRect(i * 8 + 1, 1, 6, 38); const top = 20 - n.length * 3; [...n].forEach((l, k) => text(l, i * 8 + 2, top + k * 6 + 1, c)) }); hudParts.swap(was) }
const map = new THREE.CanvasTexture(art); map.magFilter = map.minFilter = THREE.NearestFilter; map.generateMipmaps = false; map.colorSpace = THREE.SRGBColorSpace
const board = new THREE.BoxGeometry(4.4, 22, .8); { const uv = board.attributes.uv; for (let i = 0; i < 24; i++) { uv.setX(i, i < 16 ? .003 : uv.getX(i) / 8); if (i < 16) uv.setY(i, .5) } } // the edges show the colour of the frame
const which = new THREE.InstancedBufferAttribute(new Float32Array(SIGNS * 2), 2), night = { value: 0 }; board.setAttribute('which', which)
const neon = new THREE.MeshBasicMaterial({ map }); neon.onBeforeCompile = s => { s.uniforms.night = night; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 which;varying float on;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv.x+=which.x/8.;on=which.y;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float night;varying float on;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb*=mix(.42,mix(.3,1.5,on),night);') }
const signs = new THREE.InstancedMesh(board, neon, SIGNS); signs.frustumCulled = false; scene.add(signs)
const beacons = many(box(new Build(), 0, 0, 0, 1.8, 1.8, 1.8, 0xff5a40), 60, new THREE.MeshBasicMaterial({ vertexColors: true }))
let tick = 0, count = 0, tops = []
function hang(p) { // looks through the buildings that stand near by
  count = 0; tops = []
  for (const c of chunks.values()) if (c.buildings.length && cityDist(c.x + 240, c.z + 240) < 1000 && Math.hypot(c.x + 240 - p.x, c.z + 240 - p.z) < 1500) for (const b of c.buildings) {
    if (b.ny < 3) continue; const h = hash(b.x | 0, b.z | 0, 170), lost = n => c.edit?.blocks.has(b.base + n), per = b.nx * b.nz
    if (h < .55 && count < SIGNS) { // on one of its four sides, as long as the wall behind is there
      const side = h * 40 & 3, i = side < 2 ? side * (b.nx - 1) : 0, j = side < 2 ? b.nz >> 1 : (side - 2) * (b.nz - 1), n = j * b.nx + i; if (lost(per + n) || lost(per * 2 + n)) continue
      const x = side === 0 ? b.x - 2.5 : side === 1 ? b.x1 + 2.5 : b.x + 7, z = side < 2 ? b.z + (j + .5) * 14 : side === 2 ? b.z - 2.5 : b.z1 + 2.5
      put(signs, count, x, b.y + BH + 11.5, z, side < 2 ? 0 : Math.PI / 2); (hung[count] ??= []).splice(0, 4, x, b.y + BH + 11.5, z, side < 2 ? 0 : Math.PI / 2); which.setX(count, h * 1000 & 7); broken[count++] = h * 333 % 1 < .14
    }
    if (b.ny > 7 && tops.length < 60 && !lost((b.ny - 1) * per)) tops.push([b.x + 7, b.y + b.ny * BH, b.z + 7])
  }
  signs.count = count; signs.instanceMatrix.needsUpdate = true; signs.visible = count > 0
}
const broken = [], hung = [], sway = new Float32Array(SIGNS)
let swinging = 0
export function gustSigns(p) { for (let i = 0; i < count; i++) { const h = hung[i], d = Math.hypot(h[0] - p.x, h[2] - p.z); if (d < 46 && Math.abs(h[1] - p.y) < 50) { sway[i] = Math.max(sway[i], 1 - d / 60); swinging = 3 } } } // a jet with its burner lit just went by
const unlit = i => { const o = outage.value; if (o.z <= 0 || Math.hypot(hung[i][0] - o.x, hung[i][2] - o.y) > o.w) return false; return hash(hung[i][0] / 60 | 0, hung[i][2] / 120 | 0, 41) < o.z }

const BEAMS = 5, LONG = 620, shaft = new THREE.CylinderGeometry(26, 2.2, LONG, 14, 1, true).translate(0, LONG / 2, 0)
const beams = new THREE.InstancedMesh(shaft, new THREE.ShaderMaterial({ side: THREE.DoubleSide, depthWrite: false, uniforms: { k: { value: 0 } },
  vertexShader: `varying float h,e;void main(){h=position.y/${LONG}.;vec4 m=modelViewMatrix*instanceMatrix*vec4(position,1.);e=abs(dot(normalize(mat3(modelViewMatrix)*mat3(instanceMatrix)*vec3(normal.x,0.,normal.z)),normalize(m.xyz)));gl_Position=projectionMatrix*m;}`,
  fragmentShader: `uniform float k;varying float h,e;${NOISE}\nvoid main(){if(bayer(gl_FragCoord.xy)>k*e*(1.-h)*(1.-h)*.6+.02*k)discard;gl_FragColor=vec4(hex(0xeafff6),1.);}` }), BEAMS); beams.frustumCulled = false; beams.renderOrder = 2; beams.visible = false; scene.add(beams)
const lamps = many(box(box(new Build(), 0, 0, 0, 7, 3, 7, 0x4a4a68), 0, 3, 0, 5, 3, 5, 0x8a8fa8), BEAMS), UP = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3(), aim = Array.from({ length: BEAMS }, () => new THREE.Vector3(0, 1, 0)), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), ONE = new THREE.Vector3(1, 1, 1)
let town = null, spots = [], alert = 0
function place(c) { // around the edge of the city, off the roads
  town = c; spots = []; for (let i = 0; i < 40 && spots.length < BEAMS; i++) { const a = (i * 2 % 5 + (i / 5 | 0) * .13) / 5 * 6.2832, x = c.x + Math.cos(a) * 690, z = c.z + Math.sin(a) * 690; if (surface(x, z) > 3 && !railNear(x, z) && clear(pointsNear(Math.floor(x / 480), Math.floor(z / 480)), x, z) > 24) spots.push(new THREE.Vector3(x, surface(x, z), z)) }
  spots.forEach((s, i) => put(lamps, i, s.x, s.y, s.z, i)); lamps.count = beams.count = spots.length; lamps.instanceMatrix.needsUpdate = true
}
export const nightlife = { signs, beacons, beams, get spots() { return spots } }
export function stepNightlife(t, dt, p, riders) {
  const c = cityAt(p.x, p.z), near = Math.hypot(p.x - c.x, p.z - c.z) < 1900; night.value = Math.min(1, clock.dark * 1.3)
  if (tick++ % 30 === 0) near ? hang(p) : signs.visible = false
  if (near) { for (let i = 0; i < count; i++) which.setY(i, unlit(i) || broken[i] && (t * .7 + i * .37) % 3 < .35 ? 0 : 1); which.needsUpdate = true }
  if (swinging > 0) { swinging -= dt; for (let i = 0; i < count; i++) if (sway[i] > .01) { sway[i] *= 1 - dt * 1.3; const h = hung[i]; put(signs, i, h[0], h[1], h[2], h[3], 1, Math.sin(t * 9 + i) * sway[i] * .8) } signs.instanceMatrix.needsUpdate = true } // a few have a loose contact
  beacons.visible = near && clock.dark > .3 && tops.length > 0; if (beacons.visible) { beacons.count = tops.length; tops.forEach(([x, y, z], i) => put(beacons, i, x, y, z, 0, (t * .5 + i * .3) % 1 < .5 ? Math.max(1, Math.hypot(x - p.x, z - p.z) / 420) : 0)); beacons.instanceMatrix.needsUpdate = true }
  const wanted = near && clock.dark > .3 && (heat.on ? heat.stars > 0 : foes.some(e => !e.friend && e.hp > 0)); alert += ((wanted ? 1 : 0) - alert) * Math.min(1, dt * 1.5); beams.visible = alert > .03; lamps.visible = near
  if (near && c !== town && chunks.size > 20) place(c)
  if (!beams.visible) return
  beams.material.uniforms.k.value = alert
  spots.forEach((s, i) => { // they point to where the police last saw somebody, and sweep around there once that is a while ago
    let who = null, best = 1100; for (const r of riders) if (!r.tank) { const d = r.pos.distanceTo(s); if (d < best) { best = d; who = r } }
    if (heat.stars) { const lost = Math.min(150, heat.lost * 30); dir.set(heat.at.x + Math.sin(t * .8 + i * 2) * lost, Math.max(heat.at.y, s.y + 60) + lost * .4, heat.at.z + Math.cos(t * .6 + i * 3) * lost).sub(s).normalize() } else if (who) dir.subVectors(who.pos, s).normalize(); else dir.set(Math.cos(t * .35 + i * 2) * .5, 1, Math.sin(t * .27 + i * 3) * .5).normalize()
    if (dir.y < .12) dir.setY(.12).normalize(); aim[i].lerp(dir, Math.min(1, dt * 1.6)).normalize(); beams.setMatrixAt(i, M.compose(dir.copy(s).setY(s.y + 5), Q.setFromUnitVectors(UP, aim[i]), ONE))
  }); beams.instanceMatrix.needsUpdate = true
}
