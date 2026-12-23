import * as THREE from 'three'
import { scene, NOISE } from './render.js'
import { JETS, burn, vapour } from './flight.js'

// Paint jobs: `skin` holds where a panel is on the vehicle, and w which part it is: 2 bodywork, 3 fins and tips. Anything without it keeps its own colour
const PATTERN = `
#ifdef USE_COLOR
  if(kind>=0.&&vSkin.w>1.5){vec3 P=vSkin.xyz;float m=0.;float a=abs(P.x);bool tip=a>2.6||P.z>2.9;
  if(kind==1.)m=float(abs(a-.3)<.15||abs(a-3.3)<.35);
  else if(kind==2.){float n=sin(P.x*1.7+sin(P.z*1.1)*1.6)+sin(P.z*1.5+sin(P.x*1.3+P.y)*1.8);m=n>.6?1.:n<-1.?2.:0.;}
  else if(kind==3.)m=float(sin(P.z*3.4+a*1.7+sin(P.x*3.+P.y)*.9)>.4);
  else if(kind==4.)m=float(tip&&mod(floor(P.x*1.7)+floor(P.z*1.7)+floor(P.y*1.7),2.)>.5);
  else if(kind==5.)m=tip?1.+step(.5,fract((P.x+P.z+P.y)*.55)):0.;
  else if(kind==6.){float e=P.z+2.6*abs(fract(P.x*.9+P.y*.6+.25)-.5);m=e<-2.6?2.:e<-.6?1.:0.;}
  else if(kind==7.)m=float(bayer(gl_FragCoord.xy)<(P.z+4.5)/9.);
  else if(kind==8.)m=tip?floor(mod((P.x+P.z+P.y)*1.1,3.)):0.;
  else if(kind==9.){float e=abs(a-.9-1.1*abs(fract(P.z*.4)-.5)*2.);m=e<.2?1.:e<.42?2.:0.;}
  else if(kind==10.)m=P.z>-1.8&&P.z<1.6?1.:P.z>1.6&&P.z<2.1?2.:0.;
  else if(kind==11.){vec2 e=abs(fract(vec2(P.x+P.y,P.z)*.62)-.5);m=e.x*1.4+e.y<.26?1.+step(.5,fract(floor((P.x+P.y)*.62)*.5+floor(P.z*.62)*.5)):0.;}
  if(vSkin.w>2.5)m=m==2.&&kind!=5.?0.:2.;
  diffuseColor.rgb=diffuse*(m<.5?paintA:m<1.5?paintB:paintC)*clamp(dot(vColor.rgb,vec3(.3,.6,.1))/lit,.32,1.1);}
#endif
`
export const makeMat = color => {
  const u = { kind: { value: -1 }, lit: { value: 1 }, paintA: { value: new THREE.Color() }, paintB: { value: new THREE.Color() }, paintC: { value: new THREE.Color() } }
  const mat = new THREE.MeshLambertMaterial({ color,vertexColors: true, side: THREE.DoubleSide, flatShading: true, emissive: 0x34344a })
  mat.coat = u
  mat.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 skin;varying vec4 vSkin;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSkin=skin;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vSkin;uniform float kind,lit;uniform vec3 paintA,paintB,paintC;' + NOISE).replace('#include <color_fragment>', '#include <color_fragment>' + PATTERN).replace('#include <dithering_fragment>', 'gl_FragColor.a=.5; // marks pixels for the ink outline') }
  return mat
}
const mat = makeMat(0xffffff)
export const TIPS = [0xffc860, 0xff8a70, 0x9fd8ff, 0x8fa860].map(makeMat) // missile paint: homing, strike, swarm, bombs
const RED = 0xd9482f, DARK = 0x303048

const key = (r, g, b) => [r, g, b].map(v => v.toFixed(3)).join(), tone = h => { const k = new THREE.Color(h); return key(k.r, k.g, k.b) }
export function primed(model, body, accent) { // work out once which panels can be painted
  const B = new Set(body.map(tone)), A = new Set(accent.map(tone)), l = new THREE.Color(body[0]); model.material.coat.lit.value = l.r * .3 + l.g * .6 + l.b * .1
  model.o.traverse(o => {
    const c = o.geometry?.attributes.color, p = o.geometry?.attributes.position; if (!c || o.isInstancedMesh || o.userData.gear || o.userData.arm) return
    const s = new Float32Array(c.count * 4); for (let i = 0; i < c.count; i++) { const k = key(c.getX(i), c.getY(i), c.getZ(i)); s.set([p.getX(i) + o.position.x, p.getY(i) + o.position.y, p.getZ(i) + o.position.z, B.has(k) ? 2 : A.has(k) ? 3 : 1], i * 4) }
    o.geometry.setAttribute('skin', new THREE.BufferAttribute(s, 4))
  })
  return model
}
export function paint(model, look, plain = 0xffffff) { // plain: the colour it has without a paint job
  const u = model.material.coat; u.kind.value = look.name === 'Factory' ? -1 : look.kind ?? 0; [u.paintA, u.paintB, u.paintC].forEach((c, i) => c.value.setHex(look.c[i]))
  model.material.color.setHex(u.kind.value < 0 ? plain : 0xffffff); model.base = model.material.color.clone()
}

// Collects flat-coloured triangles; flat shading means winding does not matter.
export class Build {
  p = []; c = []
  tri(a, b, d, col) { const k = new THREE.Color(col); for (const v of [a, b, d]) { this.p.push(...v); this.c.push(k.r, k.g, k.b) } }
  poly(vs, col) { for (let i = 1; i < vs.length - 1; i++) this.tri(vs[0], vs[i], vs[i + 1], col); return this }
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

// A propeller: blades you can see while it is slow, and a see-through blur once it spins
const blurMat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'varying vec2 p;void main(){p=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec2 p;${NOISE}\nvoid main(){float r=length(p)*2.;if(bayer(gl_FragCoord.xy)>(r>.88?.42:.2))discard;gl_FragColor=vec4(r>.88?hex(0xf0b850):hex(0x3a3042),1.);}` })
function propeller(mat, z, r, blades, y = 0) {
  const b = new Build().loft([[z - .55, .05, .05, -.05], [z - .2, .24, .24, -.24], [z + .15, .3, .3, -.3]], 0xd9482f)
  for (let i = 0; i < blades; i++) { const c = Math.cos(i / blades * 6.2832), s = Math.sin(i / blades * 6.2832); for (const [from, to, col] of [[0, r - .25, 0x303048], [r - .25, r, 0xf0b850]]) b.slab([[-.13, from], [.13, from], [.13, to], [-.13, to]], z, .08, col, col, ([x, y, l]) => [x * c - l * s, x * s + l * c, y]) }
  const m = b.mesh(mat), blur = new THREE.Mesh(new THREE.CircleGeometry(r, 20), blurMat); m.position.y = y; blur.position.z = z; m.add(blur); return { m, blur }
}
export const missileMesh = () => new Build()
  .loft([[-1.7, .05, .05, -.05], [-1.1, .24, .24, -.24], [1.4, .24, .24, -.24]], 0xf4f1e4, 0xc9c9c6)
  .loft([[-1.75, .05, .05, -.05], [-1.1, .27, .27, -.27], [-.8, .27, .27, -.27]], RED)
  .slab([[-.7, 1.4], [0, .7], [.7, 1.4]], 0, .1, DARK).slab([[-.7, 1.4], [0, .7], [.7, 1.4]], 0, .1, DARK, DARK, ([x, y, z]) => [y, x, z]).mesh()

const pivot = (mesh, x, y, z) => { mesh.geometry.translate(-x, -y, -z); mesh.position.set(x, y, z); return mesh }

const LIT = 0xe6e9f2, MID = 0xa4abc2, LOW = 0x6a7092, LINE = 0x474a68
// Twin-tail fighter
function fighter(mat) {
  const surf = [], pylons = []
  const body = new Build()
    .loft([[-6.4, .05, .03, -.08], [-5.2, .38, .3, -.32], [-3.4, .62, .55, -.5], [-1.4, .7, .7, -.45], [1.5, .5, .55, -.3], [4.2, .25, .3, -.15]], LIT, MID)
    .loft([[-6.45, .05, .04, -.09], [-5.7, .27, .2, -.25]], LINE)
    .loft([[-4.5, .2, .5, .3], [-3.7, .42, 1.1, .4], [-2.6, .44, 1.2, .5], [-1.1, .2, .75, .5]], 0xe0a85c, 0x4d7792)
    .loft([[-3.55, .45, 1.12, .4], [-3.4, .45, 1.13, .4]], LINE)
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
    surf.push({ m: pivot(new Build().slab(flip([[2, 2.5], [4.6, 2.55], [4.6, 3.1], [2, 3.1]], s), .12, .16, MID, LOW).mesh(mat), 0, .12, 2.5), roll: s * .5 })
    surf.push({ m: pivot(new Build().slab(flip([[1.7, 3.2], [3.3, 4.5], [3.3, 5.2], [1.7, 4.8]], s), 0, .16, LIT, LOW).mesh(mat), 0, 0, 4), pitch: -.4, roll: s * .15 })
    surf.push({ m: pivot(new Build().slab([[.2, 3.9], [1.7, 4.1], [1.7, 4.6], [.2, 4.5]], 0, .14, MID, MID, fin).mesh(mat), s * 1.4, 0, 4), yaw: .45 })
    for (const x of [2.15, 3.05, 3.95]) {
      body.slab(flip([[x - .06, .8], [x + .06, .8], [x + .06, 2.2], [x - .06, 2.2]], s), -.15, .4, LOW)
      const m = missileMesh(); m.position.set(s * x, -.55, 1.3); pylons.push(m)
    }
  }
  return { body, surf, pylons, flames: [[-1.15, 4.85, 1], [1.15, 4.85, 1]] }
}
// Exhaust: white core, gold sheath, orange tail that breaks into dither
const flameMat = new THREE.ShaderMaterial({
  vertexShader: 'varying vec3 n,e;varying float k;void main(){k=position.z;vec4 m=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-m.xyz;gl_Position=projectionMatrix*m;}',
  fragmentShader: `varying vec3 n,e;varying float k;${NOISE}
  void main(){float f=abs(dot(normalize(n),normalize(e)))-k*.12;if(bayer(gl_FragCoord.xy)>(3.6-k)*.75)discard;
  gl_FragColor=vec4(f>.52?hex(0xfffdf5):f>.22?hex(0xffe9a0):hex(0xf08a50),1.);}`,
})
// Single-engine delta with canards: faster in a straight line and quicker to roll, but wider in the turn
function delta(mat) {
  const LIT = 0xb4c6d8, MID = 0x7d94b4, LOW = 0x4d5f84, LINE = 0x36405e, GOLD = 0xe8b050, surf = [], pylons = []
  const body = new Build()
    .loft([[-7.6, .04, .02, -.08], [-6, .36, .28, -.32], [-3.6, .66, .56, -.6], [-1, .86, .72, -.8], [2.6, .84, .66, -.74], [4.6, .62, .5, -.56]], LIT, MID)
    .loft([[-7.65, .05, .03, -.09], [-6.7, .22, .16, -.22]], LINE)
    .loft([[-5, .18, .4, .2], [-4.1, .4, 1.02, .3], [-3, .42, 1.12, .4], [-1, .22, .86, .5]], 0xe0a85c, 0x4d7792)
    .loft([[-1.2, .3, .98, .5], [3.6, .2, .72, .4]], MID)
    .loft([[-3.2, .62, -.5, -1.05], [-.2, .6, -.5, -1.05], [1.6, .4, -.5, -.8]], MID, LOW)
    .loft([[-3.28, .5, -.56, -.98], [-3.1, .5, -.56, -.98]], 0x1d1a2c)
    .loft([[4.5, .66, .52, -.58], [5.5, .5, .4, -.46]], LINE, 0x303048)
  const fin = ([a, y, z]) => [y, .5 + a, z]
  body.slab([[0, .8], [2.7, 3.7], [2.7, 4.6], [0, 4.7]], 0, .18, LIT, MID, fin).slab([[2.1, 3.1], [2.75, 3.75], [2.75, 4.65], [2.1, 4.65]], 0, .22, GOLD, GOLD, fin)
  for (const s of [-1, 1]) {
    body.slab(flip([[.6, -3], [4.7, 2.9], [4.7, 3.6], [.6, 3.7]], s), -.06, .2, LIT, LOW).slab(flip([[.65, -3], [4.75, 2.9], [4.75, 3.15], [.65, -2.5]], s), -.05, .22, 0xf3f6fa, MID)
      .slab(flip([[3.9, 1.78], [4.7, 2.9], [4.7, 3.6], [3.9, 3.62]], s), -.04, .24, GOLD, LOW)
      .slab(flip([[1.4, 1], [3.6, 2.6], [3.6, 2.72], [1.4, 1.14]], s), .04, .1, LINE)
    surf.push({ m: pivot(new Build().slab(flip([[.8, 3.7], [4.6, 3.6], [4.6, 4.2], [.8, 4.5]], s), -.06, .16, MID, LOW).mesh(mat), 0, -.06, 3.7), pitch: -.3, roll: s * .4 })
    surf.push({ m: pivot(new Build().slab(flip([[.6, -4.4], [2.5, -3.3], [2.5, -2.9], [.6, -3.2]], s), .2, .12, LIT, LOW).mesh(mat), 0, .2, -3.7), pitch: .35 })
    for (const x of [1.5, 2.4, 3.3]) { const m = missileMesh(); m.position.set(s * x, -.62, x * .55 + .6); pylons.push(m) }
  }
  surf.push({ m: pivot(new Build().slab([[.2, 4.7], [2, 4.65], [2, 5.2], [.2, 5.4]], 0, .14, MID, MID, fin).mesh(mat), 0, 0, 4.7), yaw: .45 })
  return { body, surf, pylons, flames: [[0, 5.4, 1.45]] }
}
// F-22, to the real one's proportions: wings swept 42 degrees in front and 17 forwards behind, fins leaning out 28, tailplanes reaching back past two flat nozzles. Missiles stay inside
const BAY = [-1, 1].flatMap(s => [.3, .7, 1.1].map(x => [s * x, -.7, .4]))
const inside = () => BAY.map(p => { const m = missileMesh(); m.position.set(...p); m.scale.setScalar(.01); return m })
function raptor(mat) {
  const LIT = 0xb9c0c9, MID = 0x8a93a1, LOW = 0x596173, LINE = 0x3f4558, EDGE = 0xd3d8dd, HOLE = 0x1d1a2c, surf = []
  const body = new Build()
    .loft([[-7.1, .03, -.02, -.07], [-6.3, .3, .16, -.24], [-5.2, .58, .32, -.4], [-3.8, .8, .44, -.52], [-2.6, .95, .52, -.6], [0, 1.1, .56, -.64], [2.6, 1.15, .46, -.6], [4.3, 1.02, .3, -.42]], LIT, LOW)
    .loft([[-7.14, .04, -.01, -.08], [-6.3, .31, .17, -.25]], MID)
    .loft([[-5.45, .1, .3, .2], [-4.8, .36, .82, .25], [-4.1, .45, 1.08, .3], [-3.3, .42, 1.04, .4], [-2.5, .28, .74, .45]], 0xe0a85c, 0x8a6a48)
    .loft([[-2.7, .3, .78, .4], [-.5, .5, .74, .4], [3.6, .3, .42, .25]], LIT, MID)
  for (const s of [-1, 1]) {
    // Slanted intake standing clear of the nose, and the straight flank behind it that carries the tails
    body.loft([[-3.25, .32, .4, -.5], [-1.6, .42, .46, -.6], [1.5, .46, .4, -.58], [4.9, .2, .16, -.2]], LIT, LOW, s * 1.12).loft([[-3.3, .26, .33, -.43], [-3.1, .26, .33, -.43]], HOLE, HOLE, s * 1.12)
      .slab(flip([[1.2, -3], [1.62, -1.62], [1.2, -1.4]], s), .16, .12, EDGE, MID)
      .slab(flip([[1.2, -1.99], [4.8, 1.26], [4.8, 2.05], [4.4, 2.2], [1.2, 2.98]], s), .05, .2, LIT, LOW)
      .slab(flip([[1.25, -2], [4.82, 1.24], [4.82, 1.5], [1.25, -1.65]], s), .06, .22, EDGE, MID)
      .slab(flip([[1.5, 2.3], [4.3, 1.62], [4.3, 1.72], [1.5, 2.4]], s), .13, .1, LINE)
      .slab(flip([[1.02, 3.6], [1.42, 3.4], [1.42, 5], [1.12, 5.15]], s), -.02, .26, MID, LOW)
    const fin = ([a, y, z]) => [s * (1.3 + a * .47) + y, .3 + a * .88, z]
    body.slab([[0, 1.1], [2.35, 2.1], [2.35, 3], [2.05, 3.5], [0, 4.35]], 0, .18, LIT, MID, fin).slab([[1.95, 1.93], [2.4, 2.12], [2.4, 3], [2.08, 3.52], [1.95, 3.55]], 0, .22, MID, LINE, fin).slab([[.25, 3.45], [1.8, 2.85], [1.8, 2.94], [.25, 3.54]], 0, .21, LINE, LINE, fin)
    surf.push({ m: pivot(new Build().slab(flip([[1.4, 2.88], [4.4, 2.15], [4.4, 2.52], [1.4, 3.44]], s), .05, .16, MID, LOW).mesh(mat), 0, .05, 2.9), roll: s * .5 })
    surf.push({ m: pivot(new Build().slab(flip([[1.4, 3.35], [3.15, 4.92], [3.15, 5.3], [2.1, 6.3], [1.4, 5.75]], s), -.02, .16, LIT, LOW).mesh(mat), 0, -.02, 4.4), pitch: -.45, roll: s * .15 })
  }
  // Each nozzle is two wide flaps closing on a slot, with pointed ends, over a dark throat
  const jets = new Build()
  for (const x of [-.52, .52]) {
    jets.loft([[4.2, .46, .24, -.36], [4.9, .4, .1, -.22]], HOLE, HOLE, x)
    for (const u of [1, -1]) jets.slab([[-.47, 4.2], [.47, 4.2], [.45, 5.15], [0, 5.5], [-.45, 5.15]], 0, .07, u > 0 ? MID : LOW, 0x303048, ([a, y, z]) => [x + a, -.06 + y + u * (.32 - (z - 4.2) * .15), z])
      .slab([[-.4, 4.75], [.4, 4.75], [.4, 5.1], [0, 5.38], [-.4, 5.1]], 0, .09, LINE, 0x303048, ([a, y, z]) => [x + a, -.06 + y + u * (.32 - (z - 4.2) * .15), z])
  }
  surf.push({ m: pivot(jets.mesh(mat), 0, -.06, 4.4), tilt: true })
  return { body, surf, pylons: inside(), flames: [[-.52, 5.3, .8, .9, .32], [.52, 5.3, .8, .9, .32]], swing: 4.4, low: -.06 }
}
// F-35B: short and deep, one round nozzle that swings down, and a lift fan under a lid behind the canopy
function lightning(mat) {
  const LIT = 0x9aa3ab, MID = 0x747d8b, LOW = 0x4b5265, LINE = 0x363b4e, PALE = 0xbcc3c6, surf = []
  const body = new Build()
    .loft([[-6.3, .05, .02, -.1], [-5, .56, .36, -.4], [-3.4, .92, .6, -.66], [-1.2, 1.35, .84, -.86], [1.6, 1.4, .78, -.86], [3.6, .95, .56, -.66], [4.5, .72, .5, -.56]], LIT, LOW)
    .loft([[-6.35, .06, .03, -.11], [-5.7, .3, .18, -.24]], MID)
    .loft([[-4.7, .18, .44, .2], [-3.9, .44, 1.08, .3], [-3, .46, 1.22, .4], [-2.1, .4, 1.12, .5]], 0xe0a85c, 0x5a6478)
    .loft([[-.4, .56, 1.12, .5], [3.2, .3, .72, .4]], MID)
    .slab([[-.5, -2], [.5, -2], [.5, -.5], [-.5, -.5]], .96, .1, 0x1d1a2c)
    .slab([[-.5, -2], [.5, -2], [.5, -.5], [-.5, -.5]], -.86, .1, 0x1d1a2c)
  for (const s of [-1, 1]) {
    body.loft([[-3, .38, .5, -.46], [-.6, .46, .66, -.66]], LIT, LOW, s * 1.12).loft([[-3.06, .3, .42, -.38], [-2.9, .3, .42, -.38]], 0x1d1a2c, 0x1d1a2c, s * 1.12)
      .slab(flip([[1.2, -1.1], [4.6, 1.7], [4.6, 2.6], [1.2, 2.9]], s), .15, .2, LIT, LOW)
      .slab(flip([[1.25, -1.1], [4.63, 1.7], [4.63, 1.95], [1.25, -.7]], s), .16, .22, PALE, MID)
      .slab(flip([[2.7, .8], [2.8, .85], [2.8, 2.5], [2.7, 2.5]], s), .24, .1, LINE)
    const fin = ([a, y, z]) => [s * (1.15 + a * .44) + y, .45 + a * .9, z]
    body.slab([[0, 2], [2.1, 3.5], [2.1, 4.4], [0, 4.3]], 0, .18, LIT, MID, fin).slab([[1.7, 3.2], [2.15, 3.52], [2.15, 4.4], [1.7, 4.38]], 0, .22, PALE, LINE, fin)
    surf.push({ m: pivot(new Build().slab(flip([[1.3, 2.9], [4, 2.65], [4, 3.1], [1.3, 3.5]], s), .15, .16, MID, LOW).mesh(mat), 0, .15, 2.9), roll: s * .5 })
    surf.push({ m: pivot(new Build().slab(flip([[1, 3.5], [3.2, 4.5], [3.2, 5.2], [1, 5.3]], s), 0, .16, LIT, LOW).mesh(mat), 0, 0, 4.2), pitch: -.4, roll: s * .15 })
  }
  surf.push({ m: pivot(new Build().slab([[-.56, -2.1], [.56, -2.1], [.56, -.4], [-.56, -.4]], 1.08, .14, MID, LINE).mesh(mat), 0, 1.08, -.4), fan: 1.15 })
  surf.push({ m: pivot(new Build().loft([[4.4, .7, .5, -.56], [5.5, .5, .4, -.46]], LINE, 0x303048).mesh(mat), 0, 0, 4.5), fan: 1.5, aim: true })
  return { body, surf, pylons: inside(), flames: [[0, 5.4, 1.4]], swing: 4.5 }
}
// Comet: our own hypersonic jet. A flat wedge that rides its own shock wave, drooped tips, copper edges, a scramjet under each wing
function comet(mat) {
  const LIT = 0xf0e4d2, MID = 0xc9b7a4, LOW = 0x4a3d4c, COPPER = 0xc8743c, LINE = 0x6a5560, surf = []
  const body = new Build()
    .loft([[-8.6, .06, .02, -.06], [-5, .75, .34, -.2], [-1, 1.4, .72, -.34], [3, 1.5, .7, -.4], [5.4, 1.2, .3, -.34]], LIT, LOW)
    .loft([[-4.3, .2, .42, .2], [-3.5, .36, .74, .3], [-2.3, .3, .8, .4]], 0x4d7792, 0x2f3f5c)
    .slab([[-.16, -1.6], [.16, -1.6], [.16, 5], [-.16, 5]], .74, .16, COPPER)
  for (const s of [-1, 1]) {
    body.slab(flip([[.05, -8.4], [1.2, -3.6], [2.9, 1.8], [2.9, 4.4], [1, 5]], s), 0, .2, LIT, LOW)
      .slab(flip([[.05, -8.5], [1.24, -3.6], [2.95, 1.8], [2.95, 2.5], [1.05, -2.8]], s), .02, .22, COPPER, LINE)
    // Scramjet: a thin flat duct lying against each wing, a long ramp ahead of a slit intake and a wide slot for the exhaust
    body.loft([[-3, .3, -.06, -.12], [-1.2, .74, -.06, -.2]], COPPER, LINE, s * 1.6)
      .loft([[-1.2, .78, -.06, -.46], [1.4, .84, -.06, -.5], [3.8, .84, -.06, -.44], [5.4, .92, -.06, -.36]], MID, LINE, s * 1.6)
      .loft([[-1.26, .68, -.22, -.42], [-1, .68, -.22, -.42]], 0x1d1a2c, 0x1d1a2c, s * 1.6)
      .loft([[5.36, .82, -.11, -.31], [5.46, .82, -.11, -.31]], 0x1d1a2c, 0x1d1a2c, s * 1.6)
    const tip = ([x, y, z]) => [s * (2.9 + x * .72), y - x * .62, z]
    body.slab([[0, 1.8], [1.7, 4], [1.7, 5], [0, 4.4]], 0, .18, MID, LOW, tip)
    const fin = ([a, y, z]) => [s * (1.35 - a * .22) + y, .3 + a, z] // leaning inwards
    body.slab([[0, 2.6], [1.5, 4.4], [1.5, 5.2], [0, 5]], 0, .16, LIT, MID, fin).slab([[1.1, 3.9], [1.55, 4.42], [1.55, 5.2], [1.1, 5.15]], 0, .2, COPPER, COPPER, fin)
    surf.push({ m: pivot(new Build().slab(flip([[1.1, 4.7], [2.8, 4.4], [2.8, 5], [1.1, 5.5]], s), 0, .15, MID, LOW).mesh(mat), 0, 0, 4.7), pitch: -.35, roll: s * .4 })
  }
  return { body, surf, pylons: inside(), flames: [[-1.6, 5.3, .9, 1.1, .24], [1.6, 5.3, .9, 1.1, .24]], low: -.21 }
}
// Crop duster: a stubby yellow biplane with a round engine, a high cabin behind the hopper and a spray boom under the lower wing
function duster(mat) {
  const LIT = 0xf0b850, MID = 0xd0922f, LOW = 0x9a6428, RED = 0xd9482f, LINE = 0x5a3f38, surf = [], pylons = []
  const body = new Build()
    .loft([[-3.9, .55, .5, -.6], [-3.4, .82, .78, -.88], [-2.5, .84, .8, -.9]], RED, 0xa8382c).loft([[-3.96, .44, .4, -.5], [-3.9, .44, .4, -.5]], 0x1d1a2c)
    .loft([[-2.5, .7, .74, -.82], [-.6, .72, .95, -.84], [1.6, .5, .7, -.56], [4.3, .13, .34, 0]], LIT, MID)
    .loft([[-.7, .3, 1, .7], [-.2, .46, 1.56, .6], [.9, .44, 1.56, .6], [1.9, .18, .8, .5]], 0x9fc4cc, 0x4d7792).loft([[-.25, .47, 1.62, 1.5], [.95, .45, 1.62, 1.5]], LIT)
    .slab([[-4.7, -1.9], [4.7, -1.9], [4.7, -.45], [-4.7, -.45]], 2.05, .18, LIT, LOW).slab([[-4.75, -1.95], [4.75, -1.95], [4.75, -1.6], [-4.75, -1.6]], 2.05, .22, 0xffe0a0, MID)
    .slab([[-4.3, -1.3], [4.3, -1.3], [4.3, .1], [-4.3, .1]], -.6, .16, LIT, LOW)
    .slab([[-3.9, .3], [3.9, .3], [3.9, .42], [-3.9, .42]], -.86, .1, LINE)
  const fin = ([a, y, z]) => [y, .3 + a, z]
  body.slab([[0, 2.9], [1.5, 3.7], [1.7, 4.3], [0, 4.3]], 0, .16, LIT, MID, fin).slab([[1.1, 3.5], [1.55, 3.7], [1.75, 4.3], [1.1, 4.3]], 0, .2, RED, RED, fin)
  for (const s of [-1, 1]) {
    for (const [x, z] of [[3.3, -1.5], [3.3, -.4], [.55, -1.5]]) body.slab([[s * x - .06, z - .08], [s * x + .06, z - .08], [s * x + .06, z + .08], [s * x - .06, z + .08]], .72, 2.6, LINE)
    body.slab(flip([[3.75, -1.92], [4.72, -1.92], [4.72, -.43], [3.75, -.43]], s), 2.06, .2, RED, RED)
    for (let i = 0; i < 5; i++) body.slab([[s * (.9 + i * .7), .33], [s * (1 + i * .7), .33], [s * (1 + i * .7), .43], [s * (.9 + i * .7), .43]], -.98, .16, LINE)
    surf.push({ m: pivot(new Build().slab(flip([[1.4, .1], [4.2, .1], [4.2, .5], [1.4, .5]], s), -.6, .13, MID, LOW).mesh(mat), 0, -.6, .1), roll: s * .5 })
    surf.push({ m: pivot(new Build().slab(flip([[.1, 3.3], [1.9, 3.5], [1.9, 4.4], [.1, 4.5]], s), .3, .13, LIT, LOW).mesh(mat), 0, .3, 3.5), pitch: -.35 })
    for (const x of [1.7, 2.4, 3.1]) { const m = missileMesh(); m.scale.setScalar(.8); m.position.set(s * x, -1.05, -.6); pylons.push(m) }
  }
  surf.push({ m: pivot(new Build().slab([[0, 4.3], [1.65, 4.3], [1.5, 4.85], [0, 4.9]], 0, .13, MID, MID, fin).mesh(mat), 0, 0, 4.3), yaw: .45 })
  return { body, surf, pylons, flames: [], prop: propeller(mat, -4.05, 1.7, 2) }
}
// Old warbird: a slim piston fighter after the P-51, with a long nose, a bubble canopy, a scoop under the belly and stripes round the wings
function warbird(mat) {
  const LIT = 0x8a9460, MID = 0x68724a, LOW = 0xb4bcc0, LINE = 0x3f4634, RED = 0xd9482f, surf = [], pylons = []
  const body = new Build()
    .loft([[-5, .36, .34, -.36], [-3.6, .54, .52, -.6], [-1, .6, .64, -.68], [1.4, .52, .62, -.6], [4.9, .12, .34, .02]], LIT, LOW)
    .loft([[-5.06, .38, .36, -.38], [-4.3, .5, .47, -.52]], RED, 0xb83a2e)
    .loft([[-1.2, .2, .72, .5], [-.5, .36, 1.14, .5], [.4, .38, 1.24, .5], [1.6, .16, .72, .5]], 0x9fc4cc, 0x4d7792)
    .loft([[.2, .3, -.55, -1.05], [1.6, .32, -.5, -1.08], [2.9, .16, -.3, -.6]], MID, LOW).loft([[.14, .24, -.62, -1], [.2, .24, -.62, -1]], 0x1d1a2c)
  const fin = ([a, y, z]) => [y, .3 + a, z]
  body.slab([[0, 3.1], [1.5, 4.1], [1.6, 4.7], [0, 4.8]], 0, .15, LIT, MID, fin).slab([[1.1, 3.8], [1.55, 4.1], [1.65, 4.7], [1.1, 4.74]], 0, .19, RED, RED, fin)
  for (const s of [-1, 1]) {
    const up = ([x, y, z]) => [x, y + Math.abs(x) * .09, z] // wings tilted up a little towards the tips
    body.slab(flip([[.4, -1.7], [4.5, -.7], [4.75, -.2], [4.6, .4], [.4, 1.1]], s), -.42, .2, LIT, LOW, up)
    for (let i = 0; i < 5; i++) { const x = 1.9 + i * .26, z = -1.7 + (x - .4) * .245; body.slab(flip([[x, z - .02], [x + .26, z + .05], [x + .26, .8], [x, .84]], s), -.41, .23, i % 2 ? 0x242133 : 0xf4f1e4, i % 2 ? 0x242133 : 0xf4f1e4, up) }
    body.slab(flip([[3.95, -.84], [4.5, -.7], [4.78, -.2], [4.62, .42], [3.95, .54]], s), -.41, .22, RED, LOW, up)
    for (let i = 0; i < 5; i++) body.slab([[s * .5, -3.5 + i * .4], [s * .66, -3.5 + i * .4], [s * .66, -3.3 + i * .4], [s * .5, -3.3 + i * .4]], .16, .12, LINE) // exhaust stubs
    for (const x of [1.35, 1.6]) body.loft([[-2.1, .05, -.2, -.3], [-1, .05, -.2, -.3]], LINE, LINE, s * x)
    surf.push({ m: pivot(new Build().slab(flip([[2.6, .82], [4.3, .5], [4.3, .85], [2.6, 1.2]], s), -.12, .12, MID, LOW).mesh(mat), 0, -.12, .8), roll: s * .5 })
    surf.push({ m: pivot(new Build().slab(flip([[.1, 3.7], [1.9, 4.1], [1.95, 4.8], [.1, 4.9]], s), .3, .13, LIT, LOW).mesh(mat), 0, .3, 4), pitch: -.35 })
    for (const x of [1.5, 2.3, 3.1]) { const m = missileMesh(); m.scale.setScalar(.8); m.position.set(s * x, -.72 + x * .09, -.1); pylons.push(m) }
  }
  surf.push({ m: pivot(new Build().slab([[0, 4.8], [1.6, 4.7], [1.4, 5.3], [0, 5.4]], 0, .12, MID, MID, fin).mesh(mat), 0, 0, 4.8), yaw: .45 })
  return { body, surf, pylons, flames: [], prop: propeller(mat, -5.2, 1.75, 4) }
}
// Gunner plane: a sand-coloured twin-propeller bomber with a glass nose, two tail fins and an open ring in its back where the gunner sits
const block = (b, x, y, z, w, h, d, c, side = c) => b.slab([[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]], y, h, c, side)
function crewman(mat) { // faces -z. head: turns with the ring, gun: tips up and down with the arms on it
  const head = new THREE.Group(), body = new Build(), arms = new Build(), Z = -.35, SKIN = 0xf0c8a0, COAT = 0xa8683c, CAP = 0x7a4a30, VEST = 0xf0c040
  block(body, 0, .45, .15, .84, .9, .56, COAT, 0x5e3826); block(body, 0, .5, .15, .6, .75, .62, VEST) // life vest
  block(body, 0, .93, .12, .6, .18, .6, 0xf4f1e4) // sheepskin collar
  block(body, 0, 1.22, .12, .56, .48, .52, SKIN); block(body, 0, 1.5, .16, .64, .22, .64, CAP); block(body, 0, 1.24, .42, .62, .5, .12, CAP); for (const s of [-1, 1]) block(body, s * .31, 1.24, .2, .08, .4, .34, CAP)
  block(body, 0, 1.31, -.17, .54, .17, .08, 0x9fe0e8, 0x242133) // goggles
  for (const s of [-1, 1]) { block(arms, s * .4, .02, .1, .2, .2, .7, COAT); block(arms, s * .3, .02, -.3, .18, .18, .2, SKIN); block(arms, s * .22, .04, -.5, .17, .24, .8, 0x303048); block(arms, s * .22, .06, -1.4, .1, .1, 1.1, 0x242133) }
  const gun = new THREE.Group(); gun.position.set(0, .72, Z); gun.add(arms.mesh(mat)); head.add(body.mesh(mat), gun); head.rotation.y = Math.PI
  head.scale.setScalar(1.25); return { head, gun, z: Z }
}
function gunship(mat) {
  const LIT = 0xd8b888, MID = 0xb08e64, LOW = 0x8fb0bc, LINE = 0x5a4a40, TEAL = 0x3d7f7c, GLASS = 0x9fc4cc, surf = [], pylons = []
  const body = new Build()
    .loft([[-6.4, .3, .1, -.45], [-5.9, .62, .42, -.72], [-5.1, .78, .62, -.86]], GLASS, 0x4d7792).loft([[-5.94, .64, .44, -.74], [-5.8, .66, .47, -.76]], LINE).loft([[-5.12, .8, .64, -.88], [-4.9, .82, .68, -.9]], LINE)
    .loft([[-4.95, .8, .66, -.88], [-3.4, .9, .86, -.96], [1.8, .86, .86, -.9], [3.2, .62, .74, -.55], [6.1, .24, .5, 0]], LIT, LOW)
    .loft([[-4.2, .44, .84, .6], [-3.6, .62, 1.42, .6], [-2.5, .6, 1.46, .6], [-1.9, .4, .9, .6]], GLASS, 0x4d7792).loft([[-3.2, .64, 1.5, .7], [-2.5, .62, 1.5, .7]], LIT)
    .loft([[3, .63, .75, -.56], [3.5, .57, .72, -.47]], TEAL)
  const octagon = k => Array.from({ length: 8 }, (_, i) => [Math.sin((i + .5) * Math.PI / 4) * k, 1.4 + Math.cos((i + .5) * Math.PI / 4) * k])
  body.slab(octagon(1.05), .9, .2, LINE).slab(octagon(.82), 1, .04, 0x1d1a2c)
  for (const s of [-1, 1]) {
    const up = ([x, y, z]) => [x, y + Math.abs(x) * .05, z]
    body.slab(flip([[.6, -2.3], [5.3, -1.5], [5.7, -1], [5.6, -.2], [.6, .6]], s), .2, .24, LIT, LOW, up).slab(flip([[4.6, -1.63], [5.3, -1.51], [5.72, -1], [5.62, -.2], [4.6, -.05]], s), .21, .26, TEAL, LOW, up)
      .loft([[-3.7, .5, .72, -.44], [-3.1, .6, .82, -.56], [-.6, .56, .74, -.56], [1.3, .14, .34, .1]], LIT, LOW, s * 2.35).loft([[-3.76, .42, .62, -.34], [-3.7, .42, .62, -.34]], 0x1d1a2c, 0x1d1a2c, s * 2.35).loft([[-3.2, .62, .84, -.58], [-2.95, .62, .84, -.58]], TEAL, TEAL, s * 2.35)
    body.slab(flip([[0, 4.6], [2.4, 4.8], [2.4, 5.7], [0, 5.8]], s), .42, .16, LIT, LOW)
    const fin = ([a, y, z]) => [s * 2.4 + y, a, z]
    body.slab([[-.35, 4.9], [.5, 4.5], [1.5, 4.9], [1.7, 5.5], [1.4, 5.9], [-.3, 5.9]], 0, .16, LIT, MID, fin).slab([[1.05, 4.72], [1.52, 4.9], [1.72, 5.5], [1.42, 5.9], [1.05, 5.9]], 0, .2, TEAL, TEAL, fin)
    surf.push({ m: pivot(new Build().slab([[-.25, 5.9], [1.35, 5.9], [1.2, 6.4], [-.1, 6.4]], 0, .13, MID, MID, fin).mesh(mat), s * 2.4, 0, 5.9), yaw: .45 })
    surf.push({ m: pivot(new Build().slab(flip([[3, .22], [5.5, -.18], [5.5, .22], [3, .62]], s), .4, .14, MID, LOW).mesh(mat), 0, .4, .2), roll: s * .5 })
    surf.push({ m: pivot(new Build().slab(flip([[.2, 5.78], [2.25, 5.7], [2.25, 6.15], [.2, 6.25]], s), .42, .13, MID, LOW).mesh(mat), 0, .42, 5.75), pitch: -.35 })
    for (const x of [3.4, 4.1, 4.8]) { const m = missileMesh(); m.scale.setScalar(.8); m.position.set(s * x, -.1, -1); pylons.push(m) }
  }
  const crew = crewman(mat); crew.head.position.set(0, .82, 1.4)
  return { body, surf, pylons, flames: [], crew, prop: [-1, 1].map(s => { const p = propeller(mat, -3.95, 1.4, 3, .14); p.m.position.x = s * 2.35; return p }) }
}
const TONES = { // hull and accent colours of each, for the paint jobs
  0: [[LIT, MID, LOW, 0xfffdf5], [0xd9482f, 0xb83a2e]], 1: [[0xb4c6d8, 0x7d94b4, 0x4d5f84, 0xf3f6fa], [0xe8b050]],
  4: [[0xb9c0c9, 0x8a93a1, 0x596173], [0xd3d8dd]], 5: [[0x9aa3ab, 0x747d8b, 0x4b5265], [0xbcc3c6]], 6: [[0xf0e4d2, 0xc9b7a4, 0x4a3d4c], [0xc8743c]],
  7: [[0xf0b850, 0xd0922f, 0x9a6428, 0xffe0a0], [0xd9482f, 0xa8382c]], 8: [[0x8a9460, 0x68724a, 0xb4bcc0], [0xd9482f, 0xb83a2e]],
  9: [[0xd8b888, 0xb08e64, 0x8fb0bc], [0x3d7f7c]],
}
const SHAPES = { 0: fighter, 1: delta, 4: raptor, 5: lightning, 6: comet, 7: duster, 8: warbird, 9: gunship }
// Landing gear, nose first, mirrored if off the middle: [x, z, wheel radius, wheel width, how far it splays, half the gap of a pair side by side, of a pair in line, how much further down it reaches]
const GEAR = {
  0: [[0, -3.3, .27, .16, 0, .15], [1.15, 1.5, .4, .28]], // under the engines
  1: [[0, -3.9, .25, .15, 0, .14], [.6, 1.3, .36, .24, .6]], // splayed out from a narrow body
  4: [[0, -3.7, .3, .24], [1.25, 1.5, .42, .3, .3]], // low and wide
  5: [[0, -3.6, .28, .17, 0, .16], [1.2, 1.3, .46, .38, .1]], // fat tyres for coming straight down
  6: [[0, -4.2, .24, .15, 0, .14], [2.62, 2.9, .27, .24, 0, 0, .31]], // wheels in line, outside the scramjets
  7: [[0, 3.9, .2, .16, 0, 0, 0, -.6], [1, -1.7, .48, .26, .25, 0, 0, .25]], // sits back on a tail wheel
  8: [[0, 4, .18, .14, 0, 0, 0, -.55], [1.5, -1.4, .42, .24, 0, 0, 0, .2]],
  9: [[0, -4.4, .32, .2, 0, .14], [2.35, -.9, .5, .32]], // under the engines
}
// Vapour: in a hard pull the air over the wing roots and the back goes white and tears off behind. One small dithered mesh, only drawn while it shows.
// It leaves the ink outline's marks in the picture alone, or every speck of it would get a black edge
const puffs = new THREE.BufferGeometry()
{
  const at = [], nor = [], idx = [], pulls = []
  // x, y, z, half sizes, and how hard a pull it takes
  for (const [x, y, z, a, b, c, need] of [[1.25, .65, -1, .55, .5, 1.3, 0], [2, .55, .6, .85, .55, 1.4, .15], [3, .4, 1.8, .85, .45, 1.2, .45], [.7, .95, 1, .8, .6, 1.8, .3], [1.9, .6, 3.1, 1, .6, 1.7, .55]]) for (const s of [-1, 1]) {
    const g = new THREE.SphereGeometry(1, 10, 7), p = g.attributes.position, n = at.length / 3
    for (let i = 0; i < p.count; i++) { at.push(s * x + p.getX(i) * a, y + p.getY(i) * b, z + p.getZ(i) * c); nor.push(p.getX(i) / a, p.getY(i) / b, p.getZ(i) / c); pulls.push(need) }
    for (const i of g.index.array) idx.push(i + n)
  }
  puffs.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); puffs.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); puffs.setAttribute('need', new THREE.Float32BufferAttribute(pulls, 1)); puffs.setIndex(idx)
}
const cloud = () => new THREE.Mesh(puffs, new THREE.ShaderMaterial({ depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { k: { value: 0 }, t: { value: 0 } },
  vertexShader: 'attribute float need;uniform float k;varying vec3 p,n,e;varying float a;void main(){p=position;a=clamp((k-need)*2.2,0.,1.);vec4 m=modelViewMatrix*vec4(p,1.);n=normalMatrix*normal;e=-m.xyz;gl_Position=projectionMatrix*m;}',
  fragmentShader: `uniform float t;varying vec3 p,n,e;varying float a;${NOISE}\nvoid main(){float f=abs(dot(normalize(n),normalize(e))),w=vn(vec2(p.x*2.1+p.y*3.,p.z*1.1-t*9.));if(bayer(gl_FragCoord.xy)>a*f*(.25+w*1.05))discard;gl_FragColor=vec4(hex(w>.42?0xfffdf5:0xdbd2d0),1.);}` }))
export function jetModel(kind, foe) { // foe: painted dark red, or the colour given, without missiles
  const m = foe ? makeMat(foe === true ? 0xb0506a : foe) : makeMat(0xffffff), { body, surf, pylons, flames: F, swing = 0, low = -.03, prop: P = [], crew } = SHAPES[kind](m), props = [P].flat(), o = new THREE.Group()
  const flames = F.map(([x, z, k, wide = 1, tall = 1]) => { const o = new THREE.Mesh(new THREE.SphereGeometry(.56 * k, 10, 10).scale(wide, tall, 3.4 / k).translate(0, 0, 1.6), flameMat); o.position.set(x, low, z); return o })
  o.add(body.mesh(m), ...surf.map(s => s.m), ...flames, ...props.map(p => p.m), ...crew ? [crew.head] : [], ...foe ? [] : pylons); o.visible = false; o.renderOrder = 2; scene.add(o)
  const rails = [2, 5, 1, 4, 0, 3].map(i => pylons[i]) // launch order alternates wings, outermost first
  rails.forEach(m => { m.home = m.position.clone() })
  const { stand } = JETS[kind], gear = new Build()
  for (const [x, z, r, w, lean = 0, twin = 0, tandem = 0, drop = 0] of GEAR[kind]) for (const s of x ? [-1, 1] : [1]) {
    const top = z > 3 ? .1 : -.1, axle = r - stand - drop, foot = x + lean, wheel = (x, z, r, w, c, side) => gear.slab(Array.from({ length: 8 }, (_, i) => [axle + Math.sin(i * Math.PI / 4) * r, z + Math.cos(i * Math.PI / 4) * r]), s * x, w, c, side, ([x, y, z]) => [y, x, z])
    gear.slab([[-.12, -.12], [.12, -.12], [.12, .12], [-.12, .12]], (top + axle) / 2, top - axle, LIT, MID, ([a, y, b]) => [s * (x + a + lean * (top - y) / (top - axle)), y, z + b])
      .slab([[-.35, z - .3], [-.35, z + .5], [axle + r * .7, z + .4], [axle + r * .7, z - .2]], s * (x + (x ? .3 : .26)), .07, LIT, MID, ([x, y, z]) => [y, x, z]) // door
    for (const dx of twin ? [-twin, twin] : [0]) for (const dz of tandem ? [-tandem, tandem] : [0]) { wheel(foot + dx, z + dz, r, w, 0x242133, 0x303048); wheel(foot + dx, z + dz, r * .45, w + .06, MID, LIT) }
  }
  const mist = JETS[kind].vector && !foe ? cloud() : null; if (mist) { mist.visible = false; mist.renderOrder = 3; o.add(mist) }
  const wheels = gear.mesh(m); wheels.userData.gear = true; wheels.visible = false; o.add(wheels)
  const park = on => { for (const l of flames) l.visible = !on; for (const p of props) { p.blur.visible = !on; p.m.rotation.z = .4 } } // parked: engines cold
  let a = 0, e = 0, r = 0, n = 0 // n: the F-22's nozzles, up to 20 degrees either way
  function pose(f, input, loaded, t, sel, swap) {
    o.position.copy(f.pos); o.quaternion.copy(f.q)
    const k = .2
    a += ((f.barrel > 0 ? f.barrelDir : input.roll) - a) * k; e += (input.pitch - e) * k; r += (input.yaw - r) * k
    const fan = f.fan ?? 0; n += (.35 * Math.max(-1, Math.min(1, -input.pitch - (f.pr ?? 0) * .7)) - n) * k
    for (const s of surf) if (s.fan) s.m.rotation.x = fan * s.fan + (s.aim ? n * (1 - fan) : 0); else if (s.tilt) s.m.rotation.x = n; else if (s.yaw) s.m.rotation.y = r * s.yaw; else s.m.rotation.x = e * (s.pitch ?? 0) + a * (s.roll ?? 0)
    rails.forEach((m, i) => { // after a swap each missile slides forward onto its rail, one after another
      const u = Math.max(0, Math.min(1, (swap - (5 - i) * .06) / .55))
      m.visible = loaded[i] && u < .98; m.material = TIPS[sel]; m.position.copy(m.home); m.position.z += u * u * 5; m.position.y -= u * 1.2
    })
    const g = JETS[kind].fixed ? 1 : f.gear; wheels.visible = g > 0; wheels.scale.y = g // folds up into the belly
    for (const p of props) if (p.blur.visible && !(f.cut > 0)) p.m.rotation.z = -t * (f.throttle > .02 || f.speed > 30 ? 23 : 5)
    if (swing) for (const l of flames) { const a = fan * 1.5 + n * (1 - fan), r = F[0][1] - swing; l.rotation.x = a; l.position.y = low - Math.sin(a) * r; l.position.z = swing + Math.cos(a) * r } // follows the nozzle
    const power = Math.max(burn(f), (f.flip ?? 0) * .85), ab = Math.max(0, power - .75) * 4
    for (const l of flames) l.scale.set(.75 + ab * .3, .75 + ab * .3, (.35 + power * .5 + ab * .7) * (.85 + .3 * Math.abs(Math.sin(t * 47 + l.position.x)))).multiplyScalar(f.cut > 0 ? .001 : 1)
    if (mist) { const u = mist.material.uniforms, to = vapour(f); u.k.value += (to - u.k.value) * (to > u.k.value ? .2 : .07); u.t.value = t % 100; mist.visible = u.k.value > .02 }
  }
  for (const m of pylons) m.userData.arm = true
  return primed({ o, pose, crew, park, stand, rails: rails.map(m => m.home), material: m }, ...TONES[kind])
}
