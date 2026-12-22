import * as THREE from 'three'
import { scene, NOISE } from './render.js'

const makeMat = color => {
  const mat = new THREE.MeshLambertMaterial({ color,vertexColors: true, side: THREE.DoubleSide, flatShading: true, emissive: 0x34344a })
  mat.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', 'gl_FragColor.a=.5; // marks pixels for the ink outline') }
  return mat
}
const mat = makeMat(0xffffff)
export const TIPS = [0xffc860, 0xff8a70, 0x9fd8ff].map(makeMat) // missile paint: homing, strike, swarm
const RED = 0xd9482f, DARK = 0x303048

// Collects flat-coloured triangles; flat shading means winding does not matter.
class Build {
  p = []; c = []
  tri(a, b, d, col) { const k = new THREE.Color(col); for (const v of [a, b, d]) { this.p.push(...v); this.c.push(k.r, k.g, k.b) } }
  poly(vs, col) { for (let i = 1; i < vs.length - 1; i++) this.tri(vs[0], vs[i], vs[i + 1], col) }
  // Hull through cross-sections [z, halfWidth, top, bottom]
  loft(secs, top, bot = top, x = 0) {
    const ring = ([z, w, t, b]) => { const m = (t + b) / 2; return [[-w * .5, t], [w * .5, t], [w, m], [w * .6, b], [-w * .6, b], [-w, m]].map(([a, y]) => [a + x, y, z]) }
    const rs = secs.map(ring)
    for (let s = 0; s < rs.length - 1; s++) for (let i = 0; i < 6; i++) {
      const j = (i + 1) % 6
      this.poly([rs[s][i], rs[s][j], rs[s + 1][j], rs[s + 1][i]], i < 2 || i === 5 ? top : bot)
    }
    this.poly(rs[0], top); this.poly(rs.at(-1), bot)
    return this
  }
  // Flat panel from an [x, z] outline, optional map() to stand it up as a fin
  slab(o, y, h, top, bot = top, map = v => v) {
    const a = o.map(([x, z]) => map([x, y + h / 2, z])), b = o.map(([x, z]) => map([x, y - h / 2, z]))
    this.poly(a, top); this.poly(b, bot)
    a.forEach((v, i) => { const j = (i + 1) % a.length; this.poly([v, a[j], b[j], b[i]], top) })
    return this
  }
  mesh(m = mat) {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3))
    g.computeVertexNormals()
    const o = new THREE.Mesh(g, m); o.castShadow = true; return o
  }
}
const flip = (o, s) => o.map(([x, z]) => [x * s, z])

export const missileMesh = () => new Build()
  .loft([[-1.7, .05, .05, -.05], [-1.1, .24, .24, -.24], [1.4, .24, .24, -.24]], 0xf4f1e4, 0xc9c9c6)
  .loft([[-1.75, .05, .05, -.05], [-1.1, .27, .27, -.27], [-.8, .27, .27, -.27]], RED)
  .slab([[-.7, 1.4], [0, .7], [.7, 1.4]], 0, .1, DARK).slab([[-.7, 1.4], [0, .7], [.7, 1.4]], 0, .1, DARK, DARK, ([x, y, z]) => [y, x, z]).mesh()

const pivot = (mesh, x, y, z) => { mesh.geometry.translate(-x, -y, -z); mesh.position.set(x, y, z); return mesh }

const LIT = 0xe6e9f2, MID = 0xa4abc2, LOW = 0x6a7092, LINE = 0x474a68
export const jet = new THREE.Group()
const body = new Build()
  .loft([[-6.4, .05, .03, -.08], [-5.2, .38, .3, -.32], [-3.4, .62, .55, -.5], [-1.4, .7, .7, -.45], [1.5, .5, .55, -.3], [4.2, .25, .3, -.15]], LIT, MID)
  .loft([[-6.45, .05, .04, -.09], [-5.7, .27, .2, -.25]], LINE)
  .loft([[-4.5, .2, .5, .3], [-3.7, .42, 1.1, .4], [-2.6, .44, 1.2, .5], [-1.1, .2, .75, .5]], 0xe0a85c, 0x4d7792)
  .loft([[-3.55, .45, 1.12, .4], [-3.4, .45, 1.13, .4]], LINE)
const surf = {}, pylons = []
for (const s of [-1, 1]) {
  // Separate engine nacelles with dark intakes and nozzles
  body.loft([[-2.4, .5, .42, -.62], [-.5, .6, .5, -.72], [2.6, .62, .5, -.66], [4.1, .55, .42, -.5]], LIT, LOW, s * 1.15)
    .loft([[-2.5, .42, .34, -.54], [-2.3, .42, .34, -.54]], 0x1d1a2c, 0x1d1a2c, s * 1.15)
    .loft([[4, .56, .45, -.52], [4.9, .44, .34, -.42]], LINE, 0x303048, s * 1.15)
    .slab(flip([[.4, -1.2], [1.1, -1.2], [1.1, 3.4], [.4, 3.4]], s), .22, .2, MID, LOW)
    .slab(flip([[1.5, -1.9], [4.75, 1.7], [4.75, 2.55], [1.5, 2.5]], s), .12, .2, LIT, LOW)
    .slab(flip([[1.55, -1.9], [4.8, 1.7], [4.8, 1.95], [1.55, -1.35]], s), .13, .22, 0xfffdf5, MID)
    .slab(flip([[2.6, .2], [2.72, .3], [2.72, 2.4], [2.6, 2.4]], s), .2, .1, LINE)
    .slab(flip([[1.6, 1.1], [4.2, 1.75], [4.2, 1.87], [1.6, 1.25]], s), .2, .1, LINE)
  const fin = ([a, y, z]) => [s * (1.15 + a * .3) + y, .35 + a, z] // canted twin tails
  body.slab([[0, 1.9], [2.1, 3.4], [2.1, 4.1], [0, 3.9]], 0, .16, LIT, MID, fin).slab([[1.6, 3], [2.4, 3.6], [2.4, 4.2], [1.6, 4.1]], 0, .2, 0xd9482f, 0xb83a2e, fin)
  surf['ail' + s] = pivot(new Build().slab(flip([[2, 2.5], [4.6, 2.55], [4.6, 3.1], [2, 3.1]], s), .12, .16, MID, LOW).mesh(), 0, .12, 2.5)
  surf['ele' + s] = pivot(new Build().slab(flip([[1.7, 3.2], [3.3, 4.5], [3.3, 5.2], [1.7, 4.8]], s), 0, .16, LIT, LOW).mesh(), 0, 0, 4)
  surf['rud' + s] = pivot(new Build().slab([[.2, 3.9], [1.7, 4.1], [1.7, 4.6], [.2, 4.5]], 0, .14, MID, MID, fin).mesh(), s * 1.4, 0, 4)
  for (const x of [2.15, 3.05, 3.95]) {
    body.slab(flip([[x - .06, .8], [x + .06, .8], [x + .06, 2.2], [x - .06, 2.2]], s), -.15, .4, LOW)
    const m = missileMesh(); m.position.set(s * x, -.55, 1.3); pylons.push(m)
  }
}
// Exhaust: white core, gold sheath, orange tail that breaks into dither
const flameMat = new THREE.ShaderMaterial({
  vertexShader: 'varying vec3 n,e;varying float k;void main(){k=position.z;vec4 m=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-m.xyz;gl_Position=projectionMatrix*m;}',
  fragmentShader: `varying vec3 n,e;varying float k;${NOISE}
  void main(){float f=abs(dot(normalize(n),normalize(e)))-k*.12;if(bayer(gl_FragCoord.xy)>(3.6-k)*.75)discard;
  gl_FragColor=vec4(f>.52?hex(0xfffdf5):f>.22?hex(0xffe9a0):hex(0xf08a50),1.);}`,
})
const flames = [-1, 1].map(s => {
  const o = new THREE.Mesh(new THREE.SphereGeometry(.56, 10, 10).scale(1, 1, 3.4).translate(0, 0, 1.6), flameMat)
  o.position.set(s * 1.15, -.03, 4.85); return o
})
jet.add(body.mesh(), ...Object.values(surf), ...pylons, ...flames)
scene.add(jet)

// Launch order alternates wings, outermost first.
export const RAILS = [2, 5, 1, 4, 0, 3].map(i => pylons[i])
let a = 0, e = 0, r = 0
RAILS.forEach(m => { m.home = m.position.clone() })
export function foeMesh() { // same airframe in dark red, without missiles
  const paint = makeMat(0xb0506a), g = jet.clone()
  for (const o of [...g.children]) { if (pylonGeo.has(o.geometry)) g.remove(o); else if (o.material === mat) o.material = paint }
  return g
}
const pylonGeo = new Set(pylons.map(m => m.geometry))
export function poseJet(f, input, loaded, t, sel, swap) {
  jet.position.copy(f.pos); jet.quaternion.copy(f.q)
  const k = .2
  a += ((f.barrel > 0 ? f.barrelDir : input.roll) - a) * k; e += (input.pitch - e) * k; r += (input.yaw - r) * k
  for (const s of [-1, 1]) {
    surf['ail' + s].rotation.x = s * a * .5
    surf['ele' + s].rotation.x = -e * .4 + s * a * .15
    surf['rud' + s].rotation.y = r * .45
  }
  RAILS.forEach((m, i) => { // after a swap each missile slides forward onto its rail, one after another
    const u = Math.max(0, Math.min(1, (swap - (5 - i) * .06) / .55))
    m.visible = loaded[i] && u < .98; m.material = TIPS[sel]; m.position.copy(m.home); m.position.z += u * u * 5; m.position.y -= u * 1.2
  })
  const ab = Math.max(0, f.throttle - .75) * 4
  for (const l of flames) l.scale.set(.75 + ab * .3, .75 + ab * .3, (.35 + f.throttle * .5 + ab * .7) * (.85 + .3 * Math.abs(Math.sin(t * 47 + l.position.x))))
}
