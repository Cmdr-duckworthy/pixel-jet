import * as THREE from 'three'
import { scene, clock, NOISE } from './render.js'
import { JETS, DT, EDGE, burn, vapour } from './flight.js'
import { cricket, lantern, salamander } from './trio.js'
import { shrike, SHRIKE } from './shrike.js'
import { tupolev, BEAR } from './tupolev.js'
import { guestShip, PAPER } from './paper.js'
import { strayShape, strayTones, strayGear } from './strayplan.js'
import { ROSTER } from './roster.js'
import { exhaust } from './exhaust.js'
import { make, tones as colours, legs } from './thirty.js'
import { camel, geebee, spitfire, forktail, vampire, horten } from './olds.js'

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
// What flying does to the paint: soot round the guns, salt from the sea, dust off the fields, and a panel put on after a bad day
const FILTH = `
#ifdef USE_COLOR
  if(vSkin.w>.5&&dot(filth,vec4(1.))>.01){vec3 P=vSkin.xyz;float n=vn(vec2(P.x*2.3+P.y*1.7,P.z*1.1)+7.),b=bayer(gl_FragCoord.xy)*.5+n*.7;
  if(filth.w>.5&&abs(P.x-1.1)<.62&&abs(P.z-.5)<.95)diffuseColor.rgb=vec3(.42,.47,.5)*(abs(P.x-1.1)>.46||abs(P.z-.5)>.78?.45:1.);
  if(filth.z*(.55+smoothstep(-2.,4.,P.z)*.6-P.y*.3)>b)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.27,.13),.72);
  if(filth.y*(.45+smoothstep(1.4,4.6,abs(P.x))*.55)>b)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.88,.88),.7);
  if(filth.x*smoothstep(2.6,.4,abs(P.x))*smoothstep(3.2,-1.6,P.z)*1.25>b)diffuseColor.rgb*=.2;}
#endif
`
export const makeMat = color => {
  const u = { filth: { value: new THREE.Vector4() }, hot: { value: 0 }, kind: { value: -1 }, lit: { value: 1 }, paintA: { value: new THREE.Color() }, paintB: { value: new THREE.Color() }, paintC: { value: new THREE.Color() } }
  const mat = new THREE.MeshLambertMaterial({ color,vertexColors: true, side: THREE.DoubleSide, flatShading: true, emissive: 0x34344a })
  mat.coat = u; mat.defines = { ...mat.defines, JET: '' } // its own burner and landing light do not shine on it
  mat.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 skin;varying vec4 vSkin;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSkin=skin;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vSkin;uniform float hot,kind,lit;uniform vec4 filth;uniform vec3 paintA,paintB,paintC;' + NOISE).replace('#include <color_fragment>', '#include <color_fragment>' + PATTERN + FILTH + '\nif(hot>0.)totalEmissiveRadiance+=vec3(1.,.36,.09)*hot*smoothstep(1.,6.,vSkin.z);').replace('#include <dithering_fragment>', 'gl_FragColor.a=.5; // marks pixels for the ink outline') }
  return mat
}
const mat = makeMat(0xffffff)
export const TIPS = [0xffc860, 0xff8a70, 0x9fd8ff, 0x8fa860, 0x7fe8ff].map(makeMat) // missile paint: homing, strike, swarm, bombs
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
const restless = new Map(), tones = [0xcfc6d8, 0x9fdcff, 0x8fe0c0, 0xffd070, 0xffa8d0, 0xa890f0].map(c => new THREE.Color(c)) // a paint that never settles, on whoever wears it
export function shiftPaint(t) { for (const [m, u] of restless) if (m.o.visible) [u.paintA, u.paintB, u.paintC].forEach((c, i) => { const k = t * .22 + i * 1.7, n = Math.floor(k); c.value.lerpColors(tones[n % 6], tones[(n + 1) % 6], THREE.MathUtils.smoothstep(k - n, .3, 1)) }) }
export function paint(model, look, plain = 0xffffff) { // plain: the colour it has without a paint job
  const u = model.material.coat; u.kind.value = look.name === 'Factory' ? -1 : look.kind ?? 0; [u.paintA, u.paintB, u.paintC].forEach((c, i) => c.value.setHex(look.c[i]))
  u.filth.value.w = 0; look.shift ? restless.set(model, u) : restless.delete(model); model.material.color.setHex(u.kind.value < 0 ? plain : 0xffffff); model.base = model.material.color.clone()
}

// Collects flat-coloured triangles; flat shading means winding does not matter.
export class Build {
  p = []; c = []
  tri(a, b, d, col) { const k = new THREE.Color(col); for (const v of [a, b, d]) { this.p.push(...v); this.c.push(k.r, k.g, k.b) } }
  poly(vs, col) { for (let i = 1; i < vs.length - 1; i++) this.tri(vs[0], vs[i], vs[i + 1], col); return this }
  // Hull through cross-sections [z, halfWidth, top, bottom, how much further back the bottom is, for a raked intake]
  loft(secs, top, bot = top, x = 0) {
    const ring = ([z, w, t, b, r = 0]) => { const m = (t + b) / 2; return [[-w * .5, t, 0], [w * .5, t, 0], [w, m, r / 2], [w * .6, b, r], [-w * .6, b, r], [-w, m, r / 2]].map(([a, y, d]) => [a + x, y, z + d]) }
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
  // A strip along the front edge of a wing, d deep
  edge(o, d, y, h, top, bot, map) { for (let i = 1; i < o.length; i++) { const [a, b] = [o[i - 1], o[i]]; this.slab([a, b, [b[0], b[1] + d], [a[0], a[1] + d]], y, h, top, bot, map) } return this }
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
export function propeller(mat, z, r, blades, y = 0, hub = 0xd9482f) {
  const b = new Build().loft([[z - .55, .05, .05, -.05], [z - .2, .24, .24, -.24], [z + .15, .3, .3, -.3]], hub)
  for (let i = 0; i < blades; i++) { const c = Math.cos(i / blades * 6.2832), s = Math.sin(i / blades * 6.2832); for (const [from, to, col] of [[0, r - .25, 0x303048], [r - .25, r, 0xf0b850]]) b.slab([[-.13, from], [.13, from], [.13, to], [-.13, to]], z, .08, col, col, ([x, y, l]) => [x * c - l * s, x * s + l * c, y]) }
  const m = b.mesh(mat), blur = new THREE.Mesh(new THREE.CircleGeometry(r, 20), blurMat); m.position.y = y; blur.position.z = z; m.add(blur); return { m, blur }
}
export const missileMesh = () => new Build()
  .loft([[-1.7, .05, .05, -.05], [-1.1, .24, .24, -.24], [1.4, .24, .24, -.24]], 0xf4f1e4, 0xc9c9c6)
  .loft([[-1.75, .05, .05, -.05], [-1.1, .27, .27, -.27], [-.8, .27, .27, -.27]], RED)
  .slab([[-.7, 1.4], [0, .7], [.7, 1.4]], 0, .1, DARK).slab([[-.7, 1.4], [0, .7], [.7, 1.4]], 0, .1, DARK, DARK, ([x, y, z]) => [y, x, z]).mesh()

export const pivot = (mesh, x, y, z) => { mesh.geometry.translate(-x, -y, -z); mesh.position.set(x, y, z); return mesh }

const LIT = 0xe6e9f2, MID = 0xa4abc2, LOW = 0x6a7092, LINE = 0x474a68
// Su-27: after a three-view drawing of the Su-27. Drooping nose, a hooded canopy, wings that flow out of the body, two engines slung underneath and a sting between them
function fighter(mat) {
  const surf = [], pylons = []
  const body = new Build()
    .loft([[-7.6, .04, .02, -.07], [-6.7, .26, .28, -.24], [-5.6, .39, .5, -.33], [-4.4, .46, .62, -.36], [-2.6, .56, .7, -.3], [-.5, .62, .7, -.2], [1.8, .5, .46, -.15], [4.4, .3, .28, -.2]], LIT, MID)
    .loft([[-7.64, .05, .03, -.08], [-6.7, .27, .29, -.25], [-5.7, .39, .49, -.33]], MID, LOW)
    .loft([[-5, .1, .62, .45], [-4.4, .33, 1, .45], [-3.7, .39, 1.25, .5], [-2.9, .34, 1.14, .5], [-2.3, .24, .98, .6]], 0xe0a85c, 0x4d7792).loft([[-4.46, .34, 1, .45], [-4.32, .36, 1.06, .45]], LINE)
    .loft([[-2.7, .3, 1.08, .5], [-1.8, .34, .95, .5], [0, .32, .78, .4], [2, .2, .45, .2]], LIT, MID)
    .loft([[-1.5, 1.05, .32, .02], [0, 1.42, .4, 0], [3, 1.4, .36, 0], [4.9, 1.2, .16, -.06]], LIT, LOW)
    .loft([[2.8, .12, .36, -.1], [4.2, .24, .3, -.22], [5.6, .19, .14, -.2], [6.7, .04, 0, -.07]], MID, LOW)
  for (const s of [-1, 1]) {
    const wing = ([x, y, z]) => [x, y - (Math.abs(x) - 1.4) * .07, z], lead = flip([[1.35, -.85], [4.6, 2]], s)
    body.slab(flip([[.3, 1], [.3, -5.6], [.5, -3.9], [.72, -2.6], [1.1, -1.5], [1.42, -.8], [1.42, 1]], s), .2, .12, LIT, LOW)
      .loft([[-1.95, .42, .1, -.7, .95], [-.2, .44, .2, -.74], [3.1, .46, .25, -.74], [4.6, .4, .18, -.56]], LIT, LOW, s * .9)
      .loft([[-2, .34, .02, -.62, .93], [-1.85, .34, .02, -.62, .93]], 0x1d1a2c, 0x1d1a2c, s * .9)
      .loft([[4.5, .4, .22, -.56], [5.45, .33, .13, -.47]], LINE, 0x303048, s * .76).loft([[5.42, .26, .07, -.41], [5.48, .26, .07, -.41]], 0x1d1a2c, 0x1d1a2c, s * .76)
      .slab(flip([[1.35, -.85], [4.6, 2], [4.6, 3.65], [3.55, 3.35], [3.55, 2.9], [1.35, 2.05]], s), .17, .16, LIT, LOW, wing).edge(lead, .3, .18, .18, 0xfffdf5, MID, wing)
      .slab(flip([[2.5, .4], [2.6, .5], [2.6, 2.4], [2.5, 2.4]], s), .25, .08, LINE, LINE, wing)
      .loft([[1.3, .02, -.03, -.07], [1.6, .08, .03, -.13], [3.8, .08, .03, -.13]], MID, LOW, s * 4.7) // wingtip rail
      .slab(flip([[1.15, 2.8], [1.44, 2.6], [1.44, 5.2], [1.15, 5.45]], s), .05, .3, MID, LOW)
    const fin = ([a, y, z]) => [s * (1.42 + a * .03) + y, .2 + a, z] // upright, on the beams outside the engines
    body.slab([[0, 2.3], [2.4, 3.93], [2.15, 4.5], [1.7, 4.48], [1.7, 4.1], [0, 3.85]], 0, .15, LIT, MID, fin).slab([[1.75, 3.47], [2.43, 3.93], [2.17, 4.52], [1.75, 4.5]], 0, .19, 0xd9482f, 0xb83a2e, fin)
    surf.push({ m: pivot(new Build().slab(flip([[1.4, 2.08], [3.52, 2.9], [3.52, 3.33], [1.4, 2.7]], s), .17, .13, MID, LOW, wing).mesh(mat), 0, .12, 2.4), roll: s * .5 })
    surf.push({ m: pivot(new Build().slab(flip([[1.44, 3.38], [3.1, 5.2], [2.78, 5.75], [1.44, 5.5]], s), .02, .14, LIT, LOW).mesh(mat), 0, .02, 4.6), pitch: -.4, roll: s * .15 })
    surf.push({ m: pivot(new Build().slab([[.1, 3.87], [1.68, 4.1], [1.68, 4.48], [.1, 4.37]], 0, .12, MID, MID, fin).mesh(mat), s * 1.44, 0, 3.95), yaw: .45 })
    for (const x of [2, 2.8, 3.6]) {
      body.slab(flip([[x - .06, .8], [x + .06, .8], [x + .06, 2.2], [x - .06, 2.2]], s), -.06, .34, LOW)
      const m = missileMesh(); m.position.set(s * x, -.46, 1.3); pylons.push(m)
    }
  }
  return { body, surf, pylons, flames: [[-.76, 5.35, .85], [.76, 5.35, .85]], low: -.17 }
}
// Exhaust: white core, gold sheath, orange tail that breaks into dither
const flameMat = new THREE.ShaderMaterial(flame('0xfffdf5', '0xffe9a0', '0xf08a50', true)), ionMat = new THREE.ShaderMaterial(flame('0xfffdf5', '0xcbe8ff', '0x4f8cff')), plumMat = new THREE.ShaderMaterial(flame('0xfffdf5', '0xffb8f0', '0xa858f0')) // blue for the space thruster, purple for the Shrike everywhere
function flame(core, sheath, tail, air) { return { // air: a burner in air, with a row of shock diamonds. The flame grows wider as the burner opens, see pose(), and that is how it knows
  vertexShader: 'varying vec3 n,e;varying float k,ab;void main(){k=position.z;ab=smoothstep(.85,1.03,length(modelMatrix[0].xyz));vec4 m=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-m.xyz;gl_Position=projectionMatrix*m;}',
  fragmentShader: `varying vec3 n,e;varying float k,ab;${NOISE}
  void main(){float f=abs(dot(normalize(n),normalize(e)))-k*.12;${air ? 'if(k>.2)f+=ab*(.62-1.5*abs(fract(k*1.05)-.5))*(1.-k*.16);' : ''}if(bayer(gl_FragCoord.xy)>(3.6-k)*.75)discard;
  gl_FragColor=vec4(f>.52?hex(${core}):f>.22?hex(${sheath}):hex(${tail}),1.);}`,
} }
// Gripen: after a three-view drawing. One engine, box intakes beside the seat with the canards on their shoulders, a notch in the wing's front edge and rails on the tips.
// Faster in a straight line and quicker to roll, but wider in the turn
function delta(mat) {
  const LIT = 0xb4c6d8, MID = 0x7d94b4, LOW = 0x4d5f84, LINE = 0x36405e, GOLD = 0xe8b050, surf = [], pylons = []
  const body = new Build()
    .loft([[-8, .04, -.33, -.41], [-7.2, .28, -.05, -.54], [-6.43, .48, .19, -.63], [-5.2, .56, .36, -.66], [-4, .6, .55, -.66], [-2, .75, .74, -.66], [1.8, .8, .74, -.64], [4.4, .74, .7, -.52], [5.35, .58, .62, -.42]], LIT, MID)
    .loft([[-8.04, .05, -.32, -.42], [-7.2, .29, -.04, -.55], [-6.5, .47, .18, -.63]], MID, LOW).loft([[-8.8, .03, -.34, -.4], [-7.9, .05, -.31, -.42]], LINE)
    .loft([[-6, .1, .4, .2], [-5.2, .34, .76, .3], [-4.5, .41, 1.04, .4], [-3.1, .36, .92, .5], [-2.2, .2, .78, .6]], 0xe0a85c, 0x4d7792).loft([[-4.95, .38, .86, .3], [-4.8, .39, .93, .3]], LINE)
    .loft([[-2.6, .26, .84, .5], [-1, .3, .84, .5], [3, .24, .84, .5]], MID)
    .loft([[5.3, .52, .6, -.42], [6.26, .38, .46, -.3]], LINE, 0x303048).loft([[6.22, .3, .38, -.22], [6.29, .3, .38, -.22]], 0x1d1a2c)
  const fin = ([a, y, z]) => [y, .7 + a, z]
  body.slab([[0, 1.9], [1.6, 3.9], [2.15, 4.54], [2.15, 5.15], [1.55, 5.15], [1.55, 4.68], [0, 4.6]], 0, .16, LIT, MID, fin).slab([[1.68, 4], [2.2, 4.56], [2.2, 5.17], [1.68, 5.17]], 0, .2, GOLD, GOLD, fin)
    .loft([[3.2, .03, 2.32, 2.24], [3.5, .11, 2.38, 2.18], [5.2, .1, 2.37, 2.19]], MID, LINE) // sensor pod across the fin
  for (const s of [-1, 1]) {
    const up = ([x, y, z]) => [x, y + (Math.abs(x) - .9) * .15, z]
    body.loft([[-4.15, .24, .3, -.52, .3], [-2, .27, .42, -.52], [2, .26, .4, -.48], [5, .08, .22, -.2]], LIT, LOW, s * .82).loft([[-4.2, .18, .23, -.45, .3], [-4.05, .18, .23, -.45, .3]], 0x1d1a2c, 0x1d1a2c, s * .82)
      .slab(flip([[.95, -1.8], [3.15, 1.12], [3.15, .84], [4.32, 2.3], [4.34, 3.2], [.95, 3.15]], s), .02, .15, LIT, LOW)
      .edge(flip([[.95, -1.82], [3.15, 1.1]], s), .3, .03, .17, 0xf3f6fa, MID).edge(flip([[3.15, .82], [4.36, 2.32]], s), .3, .03, .17, 0xf3f6fa, MID)
      .slab(flip([[3.8, 1.98], [4.35, 2.62], [4.35, 3.2], [3.8, 3.2]], s), .03, .18, GOLD, LOW)
      .loft([[.8, .02, .03, -.02], [1.1, .08, .09, -.09], [4.3, .08, .09, -.09]], MID, LOW, s * 4.45) // wingtip rail
    surf.push({ m: pivot(new Build().slab(flip([[1.05, 3.17], [4.34, 3.22], [4.34, 3.65], [1.05, 3.82]], s), .02, .13, MID, LOW).mesh(mat), 0, .02, 3.18), pitch: -.3, roll: s * .4 })
    surf.push({ m: pivot(new Build().slab(flip([[.9, -3.94], [2.45, -1.62], [2.45, -1.15], [1, -1.72]], s), .32, .11, LIT, LOW, up).mesh(mat), 0, .36, -2.5), pitch: .35 })
    for (const x of [1.7, 2.45, 3.2]) { body.slab(flip([[x - .05, x * .6 + .5], [x + .05, x * .6 + .5], [x + .05, 2.9], [x - .05, 2.9]], s), -.14, .24, LOW); const m = missileMesh(); m.position.set(s * x, -.5, x * .55 + .6); pylons.push(m) }
  }
  surf.push({ m: pivot(new Build().slab([[.05, 4.62], [1.53, 4.7], [1.53, 5.2], [.05, 5.3]], 0, .12, MID, MID, fin).mesh(mat), 0, 0, 4.65), yaw: .45 })
  return { body, surf, pylons, flames: [[0, 6.15, 1.2]], low: .08 }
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
// F-35B, after a three-view drawing: short and deep, intakes swept back beside the canopy, one round nozzle that swings down, and a lift fan under a lid in the hump behind the canopy
function lightning(mat) {
  const LIT = 0x9aa3ab, MID = 0x747d8b, LOW = 0x4b5265, LINE = 0x363b4e, PALE = 0xbcc3c6, HOLE = 0x1d1a2c, surf = []
  const body = new Build()
    .loft([[-6.9, .04, -.07, -.14], [-6.1, .32, .2, -.42], [-5.3, .5, .42, -.58], [-3.9, .66, .6, -.68], [-2.6, 1, .88, -.78], [-1.2, 1.15, .98, -.82], [1.2, 1.15, .92, -.84], [3.4, .9, .78, -.76], [4.8, .62, .5, -.56]], LIT, LOW)
    .loft([[-6.94, .05, -.06, -.15], [-6.1, .33, .21, -.43]], MID)
    .loft([[-5.35, .12, .48, .3], [-4.7, .38, .86, .3], [-3.9, .47, 1.12, .4], [-3.2, .44, 1.08, .5]], 0xe0a85c, 0x5a6478)
    .loft([[-3.25, .46, 1.1, .5], [-1.2, .64, 1.1, .5], [.1, .62, 1.04, .5], [3.6, .4, .8, .4]], MID)
    .slab([[-.46, -1.2], [.46, -1.2], [.46, .1], [-.46, .1]], 1.06, .1, HOLE)
    .slab([[-.46, -1.2], [.46, -1.2], [.46, .1], [-.46, .1]], -.83, .1, HOLE)
  for (const s of [-1, 1]) {
    body.loft([[-3.2, .32, .5, -.44, .5], [-1.2, .37, .66, -.66], [2, .36, .52, -.62], [5, .2, .3, -.26]], LIT, LOW, s * 1.2).loft([[-3.25, .25, .42, -.36, .47], [-3.1, .25, .42, -.36, .47]], HOLE, HOLE, s * 1.2)
      .slab(flip([[1.3, 1], [1.4, -2.3], [1.58, -.6], [2, .08], [2, 1]], s), .24, .13, LIT, LOW)
      .slab(flip([[1.4, -.31], [4.72, 1.85], [4.72, 3.28], [4.17, 3.42], [4.17, 2.74], [1.5, 3.4]], s), .22, .17, LIT, LOW)
      .edge(flip([[2, .05], [4.75, 1.84]], s), .27, .23, .19, PALE, MID).slab(flip([[2.7, 1], [2.8, 1.06], [2.8, 2.8], [2.7, 2.8]], s), .3, .08, LINE)
      .slab(flip([[.7, 3.6], [1.4, 3.4], [1.4, 5.3], [.85, 5.6]], s), .12, .3, MID, LOW)
    const fin = ([a, y, z]) => [s * (1.28 + a * .42) + y, .4 + a, z]
    body.slab([[0, 3.2], [1.8, 4.92], [1.8, 6.14], [0, 5.35]], 0, .16, LIT, MID, fin).slab([[1.5, 4.63], [1.84, 4.94], [1.84, 6.16], [1.5, 6.02]], 0, .2, PALE, LINE, fin).slab([[.1, 4.85], [1.5, 5.45], [1.5, 5.54], [.1, 4.94]], 0, .19, LINE, LINE, fin)
    surf.push({ m: pivot(new Build().slab(flip([[1.55, 3.38], [4.15, 2.74], [4.15, 3.42], [1.62, 4.02]], s), .22, .14, MID, LOW).mesh(mat), 0, .22, 3), roll: s * .5 })
    surf.push({ m: pivot(new Build().slab(flip([[1.05, 4.2], [2.05, 4.62], [3.2, 5.5], [3.2, 6.28], [.95, 6.83], [.85, 5.3]], s), .1, .15, LIT, LOW).mesh(mat), 0, .1, 5.2), pitch: -.4, roll: s * .15 })
  }
  surf.push({ m: pivot(new Build().slab([[-.52, -1.3], [.52, -1.3], [.52, .2], [-.52, .2]], 1.14, .12, MID, LINE).mesh(mat), 0, 1.14, .2), fan: 1.15 })
  surf.push({ m: pivot(new Build().loft([[4.6, .62, .5, -.56], [5.35, .45, .37, -.43]], LINE, 0x303048).loft([[5.31, .36, .28, -.34], [5.38, .36, .28, -.34]], HOLE).mesh(mat), 0, 0, 4.7), fan: 1.5, aim: true })
  return { body, surf, pylons: inside(), flames: [[0, 5.25, 1.3]], swing: 4.7 }
}
// SR-72: after Lockheed's published SR-72 concept. A long flat dart whose sharp sides run straight into small cranked wings, two engines side by side in flat boxes under the body, one tail fin and a spike behind.
// Black all over. The windows are ours: the concept has nobody in it
function comet(mat) {
  const LIT = 0x343640, MID = 0x2a2c36, LOW = 0x20212a, EDGE = 0x787c8a, LINE = 0x50535f, HOLE = 0x1d1a2c, surf = []
  mat.emissive.setHex(0x1c1c24) // the usual glow would turn black into purple
  const body = new Build()
    .loft([[-8.8, .03, -.05, -.11], [-7, .42, .3, -.14], [-5, .72, .58, -.18], [-3, .85, .74, -.2], [0, .8, .66, -.2], [3, .7, .45, -.2], [5.2, .5, .15, -.2]], LIT, LOW)
    .loft([[-6.5, .12, .4, .2], [-5.8, .33, .64, .25], [-5.1, .33, .7, .3], [-4.2, .2, .66, .3]], 0x4d7792, 0x2f3f5c).loft([[-5.86, .05, .68, .3], [-5.05, .05, .76, .3]], LINE)
    .loft([[4.8, .24, .2, -.18], [6.95, .02, .02, -.04]], MID, LINE)
  const fin = ([a, y, z]) => [y, .4 + a, z]
  body.slab([[0, 1.3], [1.2, 2.95], [1.2, 3.5], [0, 4.2]], 0, .15, LIT, MID, fin).slab([[.95, 2.6], [1.24, 2.97], [1.24, 3.52], [.95, 3.66]], 0, .19, EDGE, EDGE, fin)
  surf.push({ m: pivot(new Build().slab([[.05, 4.2], [1.2, 3.53], [1.2, 4], [.05, 4.95]], 0, .12, MID, MID, fin).mesh(mat), 0, 0, 3.9), yaw: .45 })
  for (const s of [-1, 1]) {
    const rim = [[.04, -8.85], [1.2, -4.27], [1.78, -2.27], [2, -.93], [3.7, 1.5]]
    body.slab(flip([[.05, 5.2], ...rim, [3.7, 2.3], [1.9, 3.2], [1.9, 4.1], [1.1, 5.2]], s), 0, .13, LIT, LOW).edge(flip(rim, s), .24, .01, .15, EDGE, LINE)
      .slab(flip([[2.05, -.4], [2.13, -.3], [2.13, 3], [2.05, 3.05]], s), .07, .06, LINE)
      .loft([[-2.3, .06, .1, 0], [-.6, .42, .4, 0], [2.6, .56, .42, -.1], [5.2, .5, .12, -.2]], LIT, MID, s * .85) // the engines show through the back
      // A ramp, then a flat box whose floor starts further back than its roof, and a wide slot for the exhaust
      .loft([[-3.2, .16, -.08, -.12], [-1.9, .46, -.08, -.2]], EDGE, LINE, s * .74)
      .loft([[-2.2, .5, -.06, -.48, .9], [0, .56, -.06, -.62], [4, .56, -.06, -.6], [5.25, .5, -.04, -.44]], MID, LINE, s * .74)
      .loft([[-2.26, .42, -.13, -.42, .82], [-2.1, .42, -.13, -.42, .82]], HOLE, HOLE, s * .74).loft([[5.2, .42, -.1, -.38], [5.31, .42, -.1, -.38]], HOLE, HOLE, s * .74)
    surf.push({ m: pivot(new Build().slab(flip([[1.92, 3.22], [3.68, 2.32], [3.68, 2.7], [1.92, 4.05]], s), 0, .11, MID, LOW).mesh(mat), 0, 0, 2.9), pitch: -.35, roll: s * .4 })
  }
  return { body, surf, pylons: inside(), flames: [[-.74, 5.15, .85, .95, .24], [.74, 5.15, .85, .95, .24]], low: -.24 }
}
// A bar between two points of a side view, [y, z] each, at x
export const strut = (b, x, [y, z], [Y, Z], c) => b.slab([[y, z - .055], [Y, Z - .055], [Y, Z + .055], [y, z + .055]], x, .1, c, c, ([a, t, l]) => [t, a, l])
// Grumman Ag Cat, a crop duster: after photos. A short deep body, a bare round engine, the seat perched high behind the hopper, square wings with the top one set forward, and a tall fin
function duster(mat) {
  const LIT = 0xf0b850, MID = 0xd0922f, LOW = 0x9a6428, RED = 0xd9482f, LINE = 0x5a3f38, STEEL = 0x8a8894, surf = [], pylons = []
  const body = new Build()
    .loft([[-2.45, .5, .52, -.56], [-2.2, .54, .57, -.62]], RED, 0xa8382c).loft([[-2.95, .16, .16, -.2], [-2.7, .3, .28, -.32], [-2.4, .34, .32, -.36]], STEEL, 0x303048)
    .loft([[-2.2, .52, .56, -.62], [-1, .54, .64, -.68], [.2, .52, .68, -.64], [1.6, .34, .46, -.42], [3.6, .09, .28, 0]], LIT, MID)
    .loft([[-1.1, .3, .66, .4], [-.3, .38, .9, .5]], LIT).loft([[-.35, .36, .88, .5], [0, .39, 1.32, .5], [.8, .37, 1.34, .5]], 0x9fc4cc, 0x4d7792).loft([[-.02, .4, 1.36, 1.26], [.82, .38, 1.38, 1.28]], LIT).loft([[.78, .37, 1.33, .5], [1.9, .12, .56, .3]], LIT, MID)
  for (let i = 0; i < 9; i++) { const c = Math.cos(i * .698), k = Math.sin(i * .698), turn = ([x, y, l]) => [x * c - l * k, x * k + l * c - .02, y]; body.slab([[-.1, .2], [.1, .2], [.1, .56], [-.1, .56]], -2.68, .26, 0x303048, 0x303048, turn).slab([[-.12, .5], [.12, .5], [.12, .68], [-.12, .68]], -2.68, .3, STEEL, STEEL, turn) } // nine cylinders
  const fin = ([a, y, z]) => [y, .2 + a, z]
  body.slab([[0, 2.4], [1.2, 2.8], [1.42, 2.95], [1.42, 3.2], [0, 3.2]], 0, .13, LIT, MID, fin).slab([[1.05, 2.75], [1.22, 2.8], [1.46, 2.95], [1.46, 3.22], [1.05, 3.22]], 0, .17, RED, RED, fin)
  for (const s of [-1, 1]) {
    const top = ([x, y, z]) => [x, y + Math.abs(x) * .035, z], bot = ([x, y, z]) => [x, y + Math.abs(x) * .055, z]
    body.slab(flip([[0, -2], [4.6, -2], [4.75, -1.85], [4.75, -.85], [4.6, -.7], [0, -.7]], s), 1.36, .15, LIT, LOW, top).edge(flip([[0, -2.03], [4.6, -2.03]], s), .28, 1.37, .17, 0xffe0a0, MID, top).slab(flip([[4, -2.02], [4.6, -2.02], [4.78, -1.85], [4.78, -.85], [4.6, -.68], [4, -.68]], s), 1.37, .18, RED, RED, top)
      .slab(flip([[.4, -1.15], [4.35, -1.15], [4.5, -1], [4.5, -.2], [.4, -.2]], s), -.52, .14, LIT, LOW, bot).edge(flip([[.4, -1.17], [4.35, -1.17]], s), .25, -.51, .16, 0xffe0a0, MID, bot)
      .slab(flip([[.5, .3], [3.8, .3], [3.8, .4], [.5, .4]], s), -.72, .08, LINE)
    strut(body, s * 3.3, [-.34, -.95], [1.45, -1.75], LINE); strut(body, s * 3.3, [-.34, -.35], [1.45, -.95], LINE); strut(body, s * 3.3, [-.34, -.35], [1.45, -1.75], LINE)
    strut(body, s * .42, [.5, -1.9], [1.35, -1.75], LINE); strut(body, s * .42, [.5, -.8], [1.35, -.95], LINE); strut(body, s * .42, [.5, -.8], [1.35, -1.75], LINE)
    for (let i = 0; i < 5; i++) body.slab([[s * (.8 + i * .7), .31], [s * (.9 + i * .7), .31], [s * (.9 + i * .7), .41], [s * (.8 + i * .7), .41]], -.83, .15, LINE)
    body.slab(flip([[.1, 2.45], [1.6, 2.65], [1.85, 2.85], [1.85, 3.1], [.1, 3.1]], s), .24, .11, LIT, LOW)
    surf.push({ m: pivot(new Build().slab(flip([[1.4, -.2], [4.5, -.2], [4.4, .12], [1.4, .12]], s), -.52, .11, MID, LOW, bot).mesh(mat), 0, -.36, -.2), roll: s * .5 })
    surf.push({ m: pivot(new Build().slab(flip([[.12, 3.1], [1.85, 3.1], [1.72, 3.5], [.3, 3.6]], s), .24, .1, MID, LOW).mesh(mat), 0, .24, 3.1), pitch: -.35 })
    for (const x of [1.5, 2.2, 2.9]) { const m = missileMesh(); m.scale.setScalar(.75); m.position.set(s * x, -.8 + x * .055, -.6); pylons.push(m) }
  }
  surf.push({ m: pivot(new Build().slab([[-.1, 3.2], [1.42, 3.2], [1.38, 3.6], [1.1, 3.8], [0, 3.75]], 0, .11, MID, MID, fin).mesh(mat), 0, 0, 3.2), yaw: .45 })
  return { body, surf, pylons, flames: [], prop: propeller(mat, -3.05, 1.2, 2) }
}
// DHC-2 Beaver on floats: a boxy cabin under one long straight wing, a round engine in a deep cowling, a tall fin, and two floats longer than you would think
function beaver(mat) {
  const LIT = 0xf4f1e4, MID = 0xd8d2c4, LOW = 0xa8a49c, BLUE = 0x3f6fa0, NAVY = 0x30567e, LINE = 0x4a4a68, STEEL = 0x8a8894, surf = [], pylons = []
  const body = new Build()
    .loft([[-3.5, .52, .42, -.72], [-3.2, .64, .55, -.88], [-2.2, .66, .6, -.96]], BLUE, NAVY).loft([[-3.62, .4, .3, -.6], [-3.48, .46, .36, -.66]], 0x303048)
    .loft([[-2.2, .62, .6, -.95], [-1.6, .66, .7, -1], [1.1, .64, .7, -.98], [2.6, .36, .74, -.3], [4.3, .1, .82, .26]], LIT, MID).loft([[-2.2, .635, -.18, -.5], [-1.6, .675, -.18, -.52], [1.1, .655, -.16, -.5], [2.6, .37, .16, -.06], [4.2, .12, .5, .38]], BLUE)
    .loft([[-1.85, .5, .72, .55], [-1.35, .6, 1.44, .55], [.9, .6, 1.46, .55], [2.1, .32, .8, .5]], LIT, MID) // the cabin
    .loft([[-1.78, .46, .8, .66], [-1.36, .53, 1.38, .66]], 0x9fc4cc, 0x4d7792)
  for (const s of [-1, 1]) for (const [a, b] of [[-1.25, -.6], [-.45, .2], [.35, .85]]) body.slab([[.78, a], [1.32, a + .06], [1.32, b], [.78, b]], s * .615, .03, 0x4d7792, 0x9fc4cc, ([y, x, z]) => [x, y, z]) // windows
  body.slab([[-.32, -3.3], [-.18, -3.3], [-.18, -2.5], [-.32, -2.5]], -1, .14, LINE)
  const fin = ([a, y, z]) => [y, .6 + a, z]
  body.slab([[0, 2.5], [1.85, 3.5], [1.95, 3.6], [1.95, 4], [0, 4.1]], 0, .14, LIT, MID, fin).slab([[1.4, 3.25], [1.87, 3.5], [1.98, 3.6], [1.98, 4.02], [1.4, 4.02]], 0, .17, BLUE, NAVY, fin)
  for (const s of [-1, 1]) {
    const up = ([x, y, z]) => [x, y + Math.abs(x) * .012, z]
    body.slab(flip([[0, -1.1], [6.6, -1.1], [6.75, -.95], [6.75, .62], [4, .72], [0, .8]], s), 1.52, .2, LIT, MID, up).edge(flip([[0, -1.13], [6.6, -1.13]], s), .25, 1.53, .22, 0xfffdf5, MID, up).slab(flip([[5.8, -1.12], [6.62, -1.12], [6.78, -.95], [6.78, .64], [5.8, .68]], s), 1.53, .23, BLUE, NAVY, up)
    body.slab([[s * .62, -.45], [s * 3.4, -.45], [s * 3.4, -.25], [s * .62, -.25]], 0, .1, LINE, LINE, ([x, y, z]) => [x, -.75 + (Math.abs(x) - .62) * .8 + y, z]) // wing struts
    body.slab(flip([[.1, 3.1], [2, 3.2], [2.1, 3.35], [2.1, 3.75], [.1, 3.85]], s), .74, .12, LIT, MID)
    // floats: a pointed nose turned up a little, a step underneath, a rudder at the back
    body.loft([[-3.9, .08, -1.72, -1.86], [-3.2, .36, -1.64, -2.3], [-1.6, .42, -1.64, -2.6], [.6, .42, -1.66, -2.62], [.62, .4, -1.66, -2.42], [3.3, .16, -1.7, -1.95]], MID, LOW, s * 1.6).loft([[-3.2, .2, -1.6, -1.66], [2.8, .16, -1.62, -1.7]], BLUE, NAVY, s * 1.6).slab([[-2.3, 3.2], [-1.6, 3.2], [-1.6, 3.5], [-2.3, 3.5]], s * 1.6, .08, LINE, LINE, ([y, x, z]) => [x, y, z])
    for (const [z, Z] of [[-1.7, -1.5], [.5, .4], [-1.5, .4]]) strut(body, s * 1.55, [-1.68, z], [-.9, Z], LINE)
    for (const z of [-1.6, .45]) body.slab([[s * .5, z - .07], [s * 1.6, z - .07], [s * 1.6, z + .07], [s * .5, z + .07]], 0, .1, LINE, LINE, ([x, y, Z]) => [x, -.9 - (Math.abs(x) - .5) * .7 + y, Z])
    surf.push({ m: pivot(new Build().slab(flip([[3.6, .72], [6.5, .62], [6.5, .95], [3.6, 1.12]], s), 1.52, .13, MID, LOW, up).mesh(mat), 0, 1.52, .7), roll: s * .5 })
    surf.push({ m: pivot(new Build().slab(flip([[.14, 3.86], [2.05, 3.76], [2, 4.1], [.2, 4.3]], s), .74, .1, MID, LOW).mesh(mat), 0, .74, 3.85), pitch: -.35 })
    for (const x of [2.2, 3, 3.8]) { const m = missileMesh(); m.scale.setScalar(.75); m.position.set(s * x, 1.2, -.2); pylons.push(m) }
  }
  surf.push({ m: pivot(new Build().slab([[.1, 4.1], [1.92, 4], [1.88, 4.4], [.1, 4.6]], 0, .11, MID, MID, fin).mesh(mat), 0, 0, 4.1), yaw: .45 })
  return { body, surf, pylons, flames: [], prop: propeller(mat, -3.75, 1.3, 2, -.12, STEEL) }
}
// CL-415: a flying boat with a deep keel under a straight wing up high, two turboprops on top of that, a float near each tip and a tail halfway up the fin
function scooper(mat) {
  const LIT = 0xf0b850, MID = 0xd0922f, LOW = 0xb87a2c, RED = 0xd9482f, DEEP = 0xa8382c, GLASS = 0x9fc4cc, LINE = 0x4a4a68, STEEL = 0x8a8894, WHITE = 0xf4f1e4, surf = [], Y = 1.5
  const body = new Build()
    .loft([[-5.35, .12, .1, -.25], [-5.1, .45, .4, -.62], [-4.5, .72, .72, -1.05], [-3.6, .84, 1.02, -1.35], [-1, .86, 1.12, -1.55], [.55, .84, 1.14, -1.6]], LIT, LOW) // the bow, and the keel as far as the step
    .loft([[.55, .84, 1.14, -1.32], [2.2, .7, 1.12, -.95], [4, .44, 1.1, -.2], [5.7, .16, 1.04, .42]], LIT, LOW)
    .loft([[-5.02, .47, -.12, -.36], [-4.5, .735, -.08, -.42], [-3.6, .855, -.06, -.46], [.55, .855, -.04, -.46], [2.2, .715, .1, -.3], [4, .455, .44, .12], [5.6, .18, .72, .5]], RED, DEEP) // the stripe
    .loft([[-4.42, .5, .74, .6], [-4.1, .66, 1.12, .6], [-3.5, .7, 1.26, .7], [-2.6, .5, 1.12, .8]], LIT).loft([[-4.46, .46, .82, .66], [-4.16, .6, 1.08, .66], [-3.95, .67, 1.12, .68]], GLASS, 0x4d7792)
    .loft([[-2.2, .5, 1.12, .9], [-1.7, .62, 1.62, .9], [.6, .62, 1.6, .9], [1.7, .4, 1.14, .9]], LIT, MID) // up to the wing
  const fin = ([a, y, z]) => [y, a, z]
  body.slab([[1, 3.1], [1.15, 3], [2.2, 3.95], [3.75, 4.5], [3.85, 4.7], [3.85, 5.5], [1, 5.7]], 0, .22, LIT, MID, fin).slab([[3, 4.24], [3.77, 4.5], [3.88, 4.7], [3.88, 5.52], [3, 5.58]], 0, .26, RED, DEEP, fin)
  surf.push({ m: pivot(new Build().slab([[1.05, 5.68], [3.75, 5.48], [3.7, 5.95], [1.1, 6.2]], 0, .15, MID, MID, fin).mesh(mat), 0, 0, 5.6), yaw: .45 })
  for (const s of [-1, 1]) {
    for (const z of [-2.9, -2.2, .9, 1.6]) body.slab([[.22, z], [.6, z], [.6, z + .36], [.22, z + .36]], s * (z > 0 ? .8 : .845), .03, 0x4d7792, GLASS, ([y, x, z]) => [x, y, z])
    body.slab(flip([[0, -1.75], [7.7, -1.75], [7.95, -1.5], [7.95, .1], [0, .25]], s), Y, .26, LIT, MID).edge(flip([[0, -1.78], [7.7, -1.78]], s), .3, Y + .01, .28, WHITE, MID).slab(flip([[6.4, -1.77], [7.72, -1.77], [7.98, -1.5], [7.98, .12], [6.4, .15]], s), Y, .3, RED, DEEP)
      .loft([[-3.05, .3, 2.18, 1.6], [-2.7, .42, 2.32, 1.5], [-1.3, .44, 2.36, 1.46], [.3, .32, 2.2, 1.56], [1, .12, 1.96, 1.66]], LIT, MID, s * 2.35).loft([[-3.1, .2, 1.72, 1.54], [-2.9, .24, 1.74, 1.5]], 0x303048, 0x303048, s * 2.35).slab([[s * 2.72 - .08, -.6], [s * 2.72 + .08, -.6], [s * 2.72 + .08, .2], [s * 2.72 - .08, .2]], 1.8, .16, STEEL, 0x303048) // engine and exhaust
      .loft([[-2.1, .06, -.5, -.6], [-1.6, .24, -.3, -.82], [-.3, .26, -.28, -.86], [.9, .06, -.4, -.55]], RED, DEEP, s * 6.9) // float
      .slab([[-.35, -1.3], [1.4, -1.3], [1.4, -1.05], [-.35, -1.05]], s * 6.9, .1, LINE, LINE, fin).slab([[-.35, -.6], [1.4, -.6], [1.4, -.4], [-.35, -.4]], s * 6.9, .1, LINE, LINE, fin)
      .slab(flip([[.1, 4.45], [2.95, 4.6], [2.95, 5.4], [.1, 5.45]], s), 2.35, .16, LIT, MID).slab([[1.95, 4.5], [2.8, 4.7], [2.8, 5.5], [1.95, 5.5]], s * 2.95, .12, RED, DEEP, fin)
      .slab([[-1.2, -.7], [-.55, -.7], [-.55, .9], [-1.2, .9]], s * .9, .34, MID, LOW, fin) // where the wheels fold up to
    surf.push({ m: pivot(new Build().slab(flip([[4.4, .2], [7.7, .1], [7.7, .5], [4.4, .62]], s), Y, .16, MID, LOW).mesh(mat), 0, Y, .2), roll: s * .4 })
    surf.push({ m: pivot(new Build().slab(flip([[.2, 5.45], [2.85, 5.4], [2.85, 5.8], [.2, 5.95]], s), 2.35, .12, MID, LOW).mesh(mat), 0, 2.35, 5.42), pitch: -.35 })
  }
  return { body, surf, pylons: Array.from({ length: 6 }, () => new THREE.Object3D()), flames: [], prop: [-1, 1].map(s => { const p = propeller(mat, -3.15, 1.15, 4, 1.92, LINE); p.m.position.x = s * 2.35; return p }) } // what it carries is inside
}
// P-51D: after the maker's own drawing. A long nose, a bubble canopy, a scoop under the belly, broad square-cut wings and stripes round them
function warbird(mat) {
  const LIT = 0x8a9460, MID = 0x68724a, LOW = 0xb4bcc0, LINE = 0x3f4634, RED = 0xd9482f, surf = [], pylons = []
  const body = new Build()
    .loft([[-3.85, .3, .32, -.34], [-3.3, .37, .38, -.47], [-1.6, .42, .5, -.57], [0, .43, .52, -.58], [1.6, .33, .5, -.42], [3, .15, .44, -.2], [3.8, .06, .4, 0]], LIT, LOW)
    .loft([[-3.9, .31, .33, -.35], [-3.3, .38, .39, -.48], [-3.05, .39, .41, -.5]], RED, 0xb83a2e)
    .loft([[-1.75, .16, .52, .4], [-1.25, .29, .84, .4], [-.5, .32, .94, .4], [.4, .24, .76, .4], [1.1, .08, .52, .4]], 0x9fc4cc, 0x4d7792).loft([[-1.32, .3, .8, .4], [-1.2, .31, .88, .4]], LINE)
    .loft([[-1.1, .22, -.5, -.92, .12], [0, .28, -.5, -.97], [1.6, .15, -.3, -.46]], MID, LOW).loft([[-1.16, .17, -.6, -.87, .1], [-1.08, .17, -.6, -.87, .1]], 0x1d1a2c)
  const fin = ([a, y, z]) => [y, .3 + a, z]
  body.slab([[.1, 3.3], [.1, 1.9], [.28, 2.6], [1, 3], [1.14, 3.15], [1.14, 3.3]], 0, .13, LIT, MID, fin).slab([[.78, 2.88], [1, 2.98], [1.18, 3.14], [1.18, 3.32], [.78, 3.32]], 0, .17, RED, RED, fin)
  for (const s of [-1, 1]) {
    const up = ([x, y, z]) => [x, y + Math.abs(x) * .087, z] // wings tilted up 5 degrees
    const front = x => -1.97 + (x - .95) * .065, back = x => .1 - (x - .3) * .2
    body.slab(flip([[.2, .1], [.2, -2.4], [.95, -1.97], [4.3, -1.75], [4.62, -1.55], [4.74, -1.05], [4.6, -.97], [2.84, -.74], [2.84, back(2.84)]], s), -.52, .16, LIT, LOW, up)
    for (let i = 0; i < 5; i++) { const x = 1.75 + i * .24, X = x + .24, c = i % 2 ? 0x242133 : 0xf4f1e4; body.slab(flip([[x, front(x) - .02], [X, front(X) - .02], [X, X > 2.84 ? -.74 : back(X)], [x, back(x)]], s), -.51, .19, c, c, up) }
    body.slab(flip([[4.1, -1.78], [4.32, -1.77], [4.65, -1.56], [4.77, -1.05], [4.6, -.96], [4.1, -.9]], s), -.51, .19, RED, LOW, up)
    for (let i = 0; i < 6; i++) body.slab([[s * .36, -3 + i * .2], [s * .48, -3 + i * .2], [s * .48, -2.89 + i * .2], [s * .36, -2.89 + i * .2]], .14, .11, LINE) // exhaust stubs
    for (const x of [1.95, 2.15, 2.35]) body.loft([[-2.25, .035, -.52 + x * .087, -.45 + x * .087], [-1.8, .035, -.52 + x * .087, -.45 + x * .087]], LINE, LINE, s * x) // three guns in each wing
    body.slab(flip([[.08, 2.2], [1.5, 2.58], [1.7, 2.78], [1.66, 3], [.08, 3]], s), .3, .1, LIT, LOW)
    surf.push({ m: pivot(new Build().slab(flip([[2.86, -.74], [4.5, -.97], [4.58, -.76], [2.86, back(2.86)]], s), -.52, .12, MID, LOW, up).mesh(mat), 0, -.2, -.85), roll: s * .5 })
    surf.push({ m: pivot(new Build().slab(flip([[.1, 3], [1.66, 3], [1.6, 3.27], [.18, 3.42]], s), .3, .09, MID, LOW).mesh(mat), 0, .3, 3), pitch: -.35 })
    for (const x of [1.6, 2.4, 3.2]) { const m = missileMesh(); m.scale.setScalar(.75); m.position.set(s * x, -.8 + x * .087, -1); pylons.push(m) }
  }
  surf.push({ m: pivot(new Build().slab([[-.3, 3.35], [1.14, 3.32], [1.1, 3.68], [.1, 3.88], [-.3, 3.78]], 0, .1, MID, MID, fin).mesh(mat), 0, 0, 3.3), yaw: .45 })
  return { body, surf, pylons, flames: [], prop: propeller(mat, -3.95, 1.43, 4) }
}
// B-25 Mitchell: after a drawing, the early kind with its gunner behind the wing, here in an open ring. Glass nose, wings that rise to the engines and level off, two tail fins. The body is a little wider than the real one's, to seat them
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
    .loft([[-4.95, .2, .1, -.22], [-4.5, .44, .35, -.47], [-3.8, .56, .51, -.56]], GLASS, 0x4d7792).loft([[-4.56, .45, .35, -.47], [-4.44, .47, .38, -.49]], LINE).loft([[-3.86, .57, .52, -.57], [-3.7, .58, .54, -.58]], LINE)
    .loft([[-3.72, .57, .53, -.57], [-2.6, .62, .76, -.58], [.9, .64, .76, -.56], [2.85, .48, .64, -.36], [4.4, .3, .52, -.08], [5.2, .2, .44, .06]], LIT, LOW)
    .loft([[-3.65, .34, .56, .4], [-3.25, .47, .94, .4], [-2.5, .47, .97, .4], [-1.9, .36, .78, .4]], GLASS, 0x4d7792).loft([[-3, .49, .99, .7], [-2.45, .48, 1, .7]], LIT).loft([[2.6, .52, .67, -.41], [3, .48, .65, -.36]], TEAL)
    .slab([[-.34, 4.98], [.34, 4.98], [.3, 5.26], [-.3, 5.26]], .28, .36, GLASS, 0x4d7792) // tail window
  const octagon = k => Array.from({ length: 8 }, (_, i) => [Math.sin((i + .5) * Math.PI / 4) * k, 1.4 + Math.cos((i + .5) * Math.PI / 4) * k])
  body.slab(octagon(.8), .74, .22, LINE).slab(octagon(.62), .85, .04, 0x1d1a2c)
  for (const s of [-1, 1]) {
    const up = ([x, y, z]) => [x, y + Math.min(Math.abs(x), 1.9) * .08 - Math.max(0, Math.abs(x) - 1.9) * .015, z] // a gull's wing: up to the engines, then level
    body.slab(flip([[.3, -1.87], [1.9, -1.73], [1.9, .25], [.3, .47]], s), .2, .24, LIT, LOW, up)
      .slab(flip([[1.9, -1.73], [6, -1.44], [6.4, -1.1], [6.4, -.8], [6.1, -.7], [3.9, -.4], [3.9, -.11], [1.9, .25]], s), .2, .18, LIT, LOW, up)
      .slab(flip([[5.3, -1.5], [6, -1.46], [6.43, -1.1], [6.43, -.8], [6.1, -.69], [5.3, -.58]], s), .2, .21, TEAL, LOW, up)
      .loft([[-2.54, .41, .38, -.44], [-2.2, .47, .45, -.51], [-1.5, .47, .45, -.51], [-.3, .42, .44, -.48], [1, .06, .02, -.14]], LIT, LOW, s * 1.9).loft([[-2.6, .34, .31, -.37], [-2.54, .34, .31, -.37]], 0x1d1a2c, 0x1d1a2c, s * 1.9).loft([[-2.3, .48, .46, -.52], [-2.05, .49, .47, -.53]], TEAL, TEAL, s * 1.9)
      .slab([[.02, 1.95], [.42, 1.95], [.42, 2.5], [.02, 2.5]], s * .56, .06, GLASS, 0x4d7792, ([x, y, z]) => [y, x, z]) // waist window
      .slab(flip([[0, 3.45], [2.05, 4.03], [2.05, 4.5], [0, 4.5]], s), .46, .13, LIT, LOW)
    const fin = ([a, y, z]) => [s * 2.08 + y, a, z]
    body.slab([[0, 4.5], [0, 4], [.35, 3.8], [1.35, 4.05], [1.57, 4.3], [1.52, 4.5]], 0, .14, LIT, MID, fin).slab([[1.1, 3.98], [1.37, 4.05], [1.6, 4.3], [1.55, 4.52], [1.1, 4.52]], 0, .18, TEAL, TEAL, fin)
    surf.push({ m: pivot(new Build().slab([[0, 4.5], [1.52, 4.5], [1.38, 4.9], [.15, 4.95]], 0, .11, MID, MID, fin).mesh(mat), s * 2.08, 0, 4.5), yaw: .45 })
    surf.push({ m: pivot(new Build().slab(flip([[3.92, -.4], [6.08, -.7], [6.08, -.5], [3.92, -.11]], s), .2, .13, MID, LOW, up).mesh(mat), 0, .3, -.5), roll: s * .5 })
    surf.push({ m: pivot(new Build().slab(flip([[.2, 4.5], [1.98, 4.5], [1.98, 4.95], [.5, 4.97]], s), .46, .1, MID, LOW).mesh(mat), 0, .46, 4.5), pitch: -.35 })
    for (const x of [3, 3.8, 4.6]) { const m = missileMesh(); m.scale.setScalar(.75); m.position.set(s * x, 0, -1); pylons.push(m) }
  }
  const crew = crewman(mat); crew.head.position.set(0, .48, 1.4); crew.head.scale.setScalar(1)
  return { body, surf, pylons, flames: [], crew, prop: [-1, 1].map(s => { const p = propeller(mat, -2.7, 1.18, 3, -.03); p.m.position.x = s * 1.9; return p }) }
}
// A-10: after a three-view drawing of the A-10A. Straight thick wings with the wheels in pods, two big fans high behind them, two square fins, and the gun sticking out of a shark's face
function warthog(mat) {
  const LIT = 0xa6acaf, MID = 0x7f878e, LOW = 0x656d77, EDGE = 0xc6cac6, LINE = 0x474d56, HOLE = 0x1d1a2c, WHITE = 0xfffdf5, surf = [], pylons = []
  const hull = [[-4.65, .1, -.02, -.24], [-4.2, .27, .19, -.4], [-3.5, .39, .41, -.43], [-2.6, .43, .6, -.43], [-1, .44, .62, -.42], [1.5, .42, .53, -.28], [2.6, .28, .43, -.24], [3.8, .2, .26, -.22], [4.9, .17, .22, -.08], [5.2, .03, .1, .03]]
  const body = new Build().loft(hull, LIT, LOW)
    .loft([[-3.8, .17, .37, .3], [-3.2, .27, .9, .4], [-2.9, .28, .95, .4], [-2.45, .25, .83, .4], [-1.75, .14, .61, .4]], 0x9fc4cc, 0x4d7792).loft([[-3.26, .28, .87, .4], [-3.12, .285, .94, .4]], LINE)
    .loft([[-5.05, .12, -.24, -.48], [-4.3, .13, -.23, -.49]], LINE, HOLE).loft([[-5.07, .07, -.29, -.43], [-5.04, .07, -.29, -.43]], HOLE)
  // A point on the side of the nose: v runs from its widest line, 0, down to 1 and up to -1
  const at = (s, z, v) => { const i = hull.findIndex((h, i) => z <= hull[i + 1][0]), [a, b] = [hull[i], hull[i + 1]], u = (z - a[0]) / (b[0] - a[0]), [, w, t, l] = a.map((k, n) => k + (b[n] - k) * u), m = (t + l) / 2; return [s * (w * (1 - Math.abs(v) * (v > 0 ? .4 : .5)) + .02), v > 0 ? m + (l - m) * v : m - (t - m) * v, z] }
  for (const s of [-1, 1]) {
    const lip = [[-4.55, .1, .5], [-4.2, .1, .85], [-3.85, 0, .85], [-3.4, -.25, .3], [-3.25, -.3, -.2]], jaw = z => { const i = lip.findIndex((h, i) => z <= lip[i + 1][0]), [a, b] = [lip[i], lip[i + 1]], u = (z - a[0]) / (b[0] - a[0]); return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u] }
    for (let i = 1; i < lip.length; i++) { const [a, b] = [lip[i - 1], lip[i]]; body.poly([at(s, a[0], a[1]), at(s, b[0], b[1]), at(s, b[0], b[2]), at(s, a[0], a[2])], 0xb83a2e) }
    for (let i = 0; i < 6; i++) { const z = -4.5 + i * .19, Z = z + .17, m = z + .085, [a, b] = jaw(z), [c, d] = jaw(Z), [e, f] = jaw(m), out = p => { p[0] += s * .02; return p }; body.poly([[z, a], [Z, c], [m, e + (f - e) * .5]].map(p => out(at(s, ...p))), WHITE).poly([[z, b], [Z, d], [m, f - (f - e) * .4]].map(p => out(at(s, ...p))), WHITE) }
    body.poly([[-4.15, -.35], [-3.8, -.45], [-3.85, -.8], [-4.05, -.75]].map(p => at(s, ...p)), WHITE).poly([[-4.05, -.42], [-3.92, -.45], [-3.92, -.68], [-4.05, -.65]].map(p => { const k = at(s, ...p); k[0] += s * .02; return k }), HOLE)
    const up = ([x, y, z]) => [x, y + Math.max(0, Math.abs(x) - 1.71) * .12, z] // level to the wheel pods, then tilted up
    body.slab(flip([[.3, -.56], [1.71, -.56], [1.71, 1.34], [.3, 1.34]], s), -.15, .26, LIT, LOW)
      .slab(flip([[1.71, -.5], [5.1, -.16], [5.4, .3], [5.4, .56], [3.12, .6], [3.12, 1.28], [1.71, 1.34]], s), -.15, .2, LIT, LOW, up).slab(flip([[4.93, .56], [5.4, .56], [5.4, 1.1], [4.93, 1.13]], s), -.15, .2, LIT, LOW, up)
      .edge(flip([[1.76, -.52], [5.1, -.18], [5.42, .28]], s), .22, -.145, .22, EDGE, MID, up)
      .slab(flip([[1.8, .84], [3.08, .8], [3.08, .87], [1.8, .91]], s), -.04, .03, LINE, LINE, up)
      .loft([[-1.19, .03, -.28, -.34], [-.9, .17, -.1, -.46], [-.3, .21, 0, -.54], [.9, .19, -.03, -.5], [1.42, .04, -.2, -.32]], LIT, LOW, s * 1.58)
      .slab(Array.from({ length: 8 }, (_, i) => [-.42 + Math.sin(i * Math.PI / 4) * .28, .1 + Math.cos(i * Math.PI / 4) * .28]), s * 1.58, .2, HOLE, 0x303048, ([x, y, z]) => [y, x, z]) // the wheels never go all the way in
      .slab(flip([[.2, 1.45], [.7, 1.45], [.7, 2.9], [.2, 2.7]], s), .46, .16, LIT, LOW)
      .loft([[1.13, .4, .97, .13], [1.32, .49, 1.05, .05], [2.2, .49, 1.05, .05], [2.9, .41, .97, .13], [3.16, .34, .9, .2]], LIT, MID, s * .91).loft([[1.1, .37, .94, .16], [1.15, .37, .94, .16]], HOLE, HOLE, s * .91).loft([[1.0, .02, .57, .53], [1.12, .13, .68, .42]], EDGE, MID, s * .91)
      .loft([[2.88, .42, .98, .12], [2.96, .41, .97, .13]], LINE, LINE, s * .91).loft([[3.14, .27, .83, .27], [3.38, .22, .77, .33]], LINE, HOLE, s * .91).loft([[3.36, .18, .73, .37], [3.4, .18, .73, .37]], HOLE, HOLE, s * .91)
      .slab(flip([[0, 3.86], [1.79, 3.86], [1.79, 4.6], [0, 4.6]], s), .1, .13, LIT, LOW)
    const fin = ([a, y, z]) => [s * 1.79 + y, a, z]
    body.slab([[-.35, 3.88], [-.1, 3.72], [1.3, 3.93], [1.42, 4.05], [1.42, 4.5], [-.3, 4.62]], 0, .14, LIT, MID, fin).slab([[1.12, 3.89], [1.32, 3.92], [1.45, 4.04], [1.45, 4.52], [1.12, 4.54]], 0, .18, EDGE, EDGE, fin)
    surf.push({ m: pivot(new Build().slab([[-.25, 4.62], [1.42, 4.5], [1.42, 4.8], [0, 5.05], [-.2, 5]], 0, .11, MID, MID, fin).mesh(mat), s * 1.79, 0, 4.55), yaw: .45 })
    surf.push({ m: pivot(new Build().slab(flip([[.12, 4.6], [1.7, 4.6], [1.7, 5.04], [.12, 5.04]], s), .1, .1, MID, LOW).mesh(mat), 0, .1, 4.6), pitch: -.35 })
    surf.push({ m: pivot(new Build().slab(flip([[3.14, .6], [4.91, .56], [4.91, 1.13], [3.14, 1.28]], s), -.15, .14, MID, LOW, up).mesh(mat), 0, .1, .58), roll: s * .5 })
    for (const x of [2.4, 3.2, 4]) { const m = missileMesh(); m.scale.setScalar(.75); m.position.set(s * x, -.5 + (x - 1.71) * .12, .2); pylons.push(m); body.slab([[s * x - .04, -.1], [s * x + .04, -.1], [s * x + .04, .7], [s * x - .04, .7]], -.3 + (x - 1.71) * .12, .22, LINE) }
  }
  return { body, surf, pylons, flames: [] }
}
// MH-60T Jayhawk: after a three-view drawing. A long low cabin under two engines, a tail that bends up to the fin, and the winch over the right-hand door
function jayhawk(mat) {
  const WHITE = 0xf4f1e4, SHADE = 0xcfcdd0, ORANGE = 0xe0592f, DEEP = 0xb0402a, GLASS = 0x4d7792, DARK = 0x303048, STEEL = 0x9a9fae, surf = [], pylons = [], side = ([x, y, z]) => [y, x, z]
  const body = new Build().loft([[-3.55, .22, -.3, -.55], [-3.2, .55, -.02, -.8], [-2.55, .77, .3, -.92], [-1.75, .82, .74, -.95]], ORANGE, DEEP)
    .loft([[-1.75, .82, .74, -.95], [1.55, .82, .74, -.92], [2.7, .56, .7, -.45]], WHITE, SHADE).loft([[2.7, .56, .7, -.45], [3.5, .37, .64, -.05]], ORANGE, DEEP).loft([[3.5, .37, .64, -.05], [5.7, .2, .62, .16]], WHITE, SHADE)
    .loft([[-3.1, .47, .04, -.1], [-2.5, .72, .62, 0], [-1.95, .77, .72, .1]], GLASS, DARK)
    .loft([[-1.35, .2, .8, .6], [-.8, .4, 1.28, .6], [.7, .38, 1.24, .6], [2.3, .2, .82, .5]], WHITE, SHADE)
    .slab([[.5, 5.1], [1, 5.35], [2.45, 6.15], [2.45, 6.75], [2.1, 6.75], [.2, 5.95], [.16, 5.2]], 0, .2, ORANGE, DEEP, side)
    .slab([[-1.5, 5.75], [1.5, 5.75], [1.5, 6.4], [-1.5, 6.4]], .36, .1, WHITE, SHADE)
    .slab([[-.03, -2.9], [.03, -2.9], [.03, -2], [-.03, -2]], .5, .4, WHITE)
  for (const s of [-1, 1]) {
    body.loft([[-1.15, .2, 1.05, .68], [-1, .27, 1.14, .6], [1.1, .27, 1.12, .6], [1.9, .2, 1, .66]], WHITE, SHADE, s * .58).loft([[-1.19, .14, .98, .74], [-1.14, .14, .98, .74]], DARK, DARK, s * .58).loft([[1.85, .16, .97, .7], [1.98, .16, .97, .7]], DARK, DARK, s * .58)
    for (const [a, b, c, d] of [[-1.5, -.95, .08, .52], [-.7, .1, .05, .52], [.3, 1.1, .05, .52]]) body.slab([[c, a], [d, a], [d, b], [c, b]], s * .825, .03, GLASS, DARK, side) // windows
    body.slab(flip([[.8, -.35], [2.9, -.3], [2.9, .25], [.8, .3]], s), .28, .1, SHADE, STEEL)
    for (const x of [1.45, 2.1, 2.75]) { const m = missileMesh(); m.scale.setScalar(.6); m.position.set(s * x, -.02, -.05); pylons.push(m); body.slab([[s * x - .04, -.2], [s * x + .04, -.2], [s * x + .04, .2], [s * x - .04, .2]], .16, .16, DARK) }
  }
  body.slab([[.82, -1], [1.25, -1], [1.25, -.6], [.82, -.6]], .72, .2, ORANGE, DEEP) // the winch
  body.slab([[-.1, -.65], [.1, -.65], [.1, -.4], [-.1, -.4]], 1.5, .55, STEEL, DARK)
  const top = new Build(), tail = new Build()
  for (let i = 0; i < 4; i++) { const c = Math.cos(i * Math.PI / 2), s = Math.sin(i * Math.PI / 2); for (const [from, to, col] of [[0, 4.6, DARK], [4.6, 5.3, 0xf0b850]]) top.slab([[-.17, from], [.17, from], [.17, to], [-.17, to]], 0, .07, col, col, ([x, y, l]) => [x * c - l * s, y, x * s + l * c]); tail.slab([[-.1, 0], [.1, 0], [.1, 1.05], [-.1, 1.05]], 0, .05, DARK, DARK, ([x, y, l]) => [y, x * c - l * s, x * s + l * c]) }
  const rotors = [{ m: top.mesh(mat), k: 'y', v: 27 }, { m: tail.mesh(mat), k: 'x', v: 41 }]; rotors[0].m.position.set(0, 1.8, -.52); rotors[1].m.position.set(.2, 2.25, 6.4)
  return { body, surf, pylons, flames: [], rotors }
}
// C-130 Hercules: a fat body under a high straight wing, four engines, a tail that sweeps up out of the way and the ramp under it
function hercules(mat) {
  const LIT = 0x8c9a6c, MID = 0x6c7a52, LOW = 0xb4bcc0, NOSE = 0x303048, BAND = 0xe8b050, GLASS = 0x9fc4cc, surf = [], Y = .95
  const body = new Build()
    .loft([[-6.2, .16, -.1, -.42], [-5.95, .4, .12, -.62]], NOSE).loft([[-5.95, .4, .12, -.62], [-5.35, .68, .4, -.8], [-4.55, .84, .95, -.88], [-3.7, .9, 1.02, -.9], [1.9, .9, 1.02, -.9], [3.9, .68, 1, -.06], [5.6, .36, .96, .46], [6.4, .16, .9, .66]], LIT, LOW)
    .loft([[-5.3, .56, .52, .16], [-4.95, .72, .82, .2], [-4.62, .84, .97, .26]], GLASS, 0x4d7792).loft([[-4.7, .3, 1, .5], [-4.55, .3, 1.02, .5]], LIT)
    .loft([[-1.5, 1.02, -.36, -.95], [-1.1, 1.22, -.28, -.98], [1.2, 1.22, -.28, -.98], [1.9, .98, -.4, -.88]], MID, LOW) // the wheels live in here
    .loft([[-2.1, .6, 1.02, .8], [-1.5, .8, 1.16, .8], [.2, .8, 1.16, .8], [1, .5, 1.02, .8]], LIT)
  const sloped = ([x, y, z]) => [x, -.92 + (z - 1.95) * .43 + y, z]
  body.slab([[-.42, 1.98], [.42, 1.98], [.34, 3.8], [-.34, 3.8]], -.01, .03, 0x1d1a2c, 0x1d1a2c, sloped) // the dark hold behind the ramp
  surf.push({ m: pivot(new Build().slab([[-.46, 1.95], [.46, 1.95], [.38, 3.85], [-.38, 3.85]], -.05, .05, MID, LOW, sloped).mesh(mat), 0, -.92, 1.95), ramp: .62 })
  const fin = ([a, y, z]) => [y, a, z]
  body.slab([[.95, 6.15], [.98, 2.5], [1.5, 4], [4.15, 5.25], [4.2, 6.05]], 0, .15, LIT, MID, fin).slab([[3.4, 4.92], [4.17, 5.24], [4.22, 6.06], [3.4, 6.08]], 0, .19, BAND, BAND, fin)
  surf.push({ m: pivot(new Build().slab([[1, 6.12], [4.1, 6.05], [4.02, 6.5], [1.05, 6.75]], 0, .12, MID, MID, fin).mesh(mat), 0, 0, 6.1), yaw: .45 })
  for (const s of [-1, 1]) {
    body.slab(flip([[0, -1.75], [4.3, -1.62], [8.1, -1.25], [8.4, -1], [8.4, -.5], [4.3, -.02], [4.3, .3], [0, .3]], s), Y, .22, LIT, LOW)
      .slab(flip([[7.2, -1.36], [8.1, -1.27], [8.44, -1], [8.44, -.5], [7.2, -.35]], s), Y, .25, BAND, LOW)
      .slab(flip([[0, 4.85], [2.9, 5.35], [3.15, 5.6], [3.15, 5.85], [0, 5.95]], s), .92, .14, LIT, LOW).slab(flip([[4.3, -.02], [4.4, -.03], [4.4, .25], [4.3, .3]], s), Y, .2, MID)
      .loft([[-1.9, .1, .52, .36], [-1.4, .27, .7, .16], [.2, .27, .7, .16], [.9, .08, .5, .36]], LIT, LOW, s * 3.2) // drop tank
      .slab([[.7, -1.3], [.85, -1.3], [.85, -.3], [.7, -.3]], s * 3.2, .1, MID, MID, fin)
    for (const x of [2.1, 4.25]) body.loft([[-3.02, .28, .98, .5], [-2.6, .36, 1.06, .36], [-1.4, .36, 1.08, .34], [-.2, .24, 1.02, .55]], LIT, MID, s * x).loft([[-2.75, .3, .46, .24], [-2.3, .3, .46, .22]], NOSE, NOSE, s * x)
    surf.push({ m: pivot(new Build().slab(flip([[4.4, -.03], [8.35, -.5], [8.35, -.25], [4.4, .27]], s), Y, .15, MID, LOW).mesh(mat), 0, Y, -.1), roll: s * .4 })
    surf.push({ m: pivot(new Build().slab(flip([[.2, 5.95], [3.1, 5.86], [3.1, 6.2], [.3, 6.4]], s), .92, .1, MID, LOW).mesh(mat), 0, .92, 5.9), pitch: -.35 })
  }
  return { body, surf, pylons: Array.from({ length: 6 }, () => new THREE.Object3D()), flames: [], prop: [-4.25, -2.1, 2.1, 4.25].map(x => { const p = propeller(mat, -3.05, .98, 6, .74, 0x4a4a68); p.m.position.x = x; return p }) } // nothing hangs under it: all it carries goes out of the back
}
// Albatross: wings like a glider's, as long as an airliner's, on a body a man can carry. Four small propellers to pull it through very little air
function albatross(mat) {
  const LIT = 0xf4f1e4, MID = 0xd8d2c4, LOW = 0xb9b0a8, BAND = 0x7cc7c4, GLASS = 0x2f6a6e, surf = [], rise = ([x, y, z]) => [x, y + .012 * Math.abs(x) ** 1.9, z], fin = ([a, y, z]) => [y, a, z]
  const body = new Build()
    .loft([[-4.1, .06, .16, .02], [-3.7, .26, .4, -.22], [-2.9, .4, .72, -.36], [-1.6, .42, .84, -.38], [.2, .32, .74, -.26], [2.2, .17, .52, .02], [3.5, .1, .42, .16]], LIT, MID)
    .loft([[-3.72, .24, .4, .1], [-3.1, .36, .7, .16], [-2.3, .36, .84, .3], [-1.9, .2, .86, .6]], GLASS, 0x34507a).loft([[2.2, .19, .54, 0], [2.6, .17, .5, .04]], BAND, BAND)
    .slab([[.3, 2.9], [1.9, 3.35], [2, 3.95], [.3, 3.6]], 0, .1, LIT, MID, fin).slab([[1.2, 3.15], [1.9, 3.35], [2, 3.95], [1.24, 3.8]], 0, .12, BAND, BAND, fin)
  surf.push({ m: pivot(new Build().slab([[.35, 3.6], [1.95, 3.95], [1.9, 4.25], [.4, 4.05]], 0, .08, MID, MID, fin).mesh(mat), 0, 0, 3.8), yaw: .45 })
  for (const s of [-1, 1]) {
    body.slab(flip([[0, -1.7], [2.6, -1.62], [2.6, -.62], [0, -.5]], s), .84, .16, LIT, LOW, rise).slab(flip([[2.6, -1.62], [5.1, -1.5], [5.1, -.68], [2.6, -.62]], s), .84, .14, LIT, LOW, rise)
      .slab(flip([[5.1, -1.5], [7.9, -1.12], [7.9, -.62], [5.1, -.68]], s), .84, .12, LIT, LOW, rise).slab(flip([[7.9, -1.12], [10.2, -.7], [10.2, -.4], [7.9, -.62]], s), .84, .1, BAND, LOW, rise)
      .slab(flip([[0, 3.05], [2, 3.2], [2, 3.6], [0, 3.6]], s), .42, .08, LIT, LOW)
    for (const [x, z, y] of [[2.6, -1.62, .9], [6.4, -1.3, 1.24]]) body.loft([[z - .62, .1, y + .1, y - .1], [z - .3, .17, y + .18, y - .18], [z + .5, .1, y + .1, y - .1]], MID, LOW, s * x)
    surf.push({ m: pivot(new Build().slab(flip([[5.2, -.7], [7.9, -.64], [7.9, -.44], [5.2, -.44]], s), 0, .09, MID, LOW).mesh(mat), 0, 1.24, -.68), roll: s * .4 })
    surf.push({ m: pivot(new Build().slab(flip([[.1, 3.6], [2, 3.6], [1.9, 3.95], [.1, 3.95]], s), .42, .07, MID, LOW).mesh(mat), 0, .42, 3.6), pitch: -.4 })
  }
  return { body, surf, pylons: Array.from({ length: 6 }, () => new THREE.Object3D()), flames: [], prop: [[-6.4, -1.98, 1.24], [-2.6, -2.3, .9], [2.6, -2.3, .9], [6.4, -1.98, 1.24]].map(([x, z, y]) => { const p = propeller(mat, z, .82, 2, y, 0x55597a); p.m.position.x = x; return p }) }
}
// Starling, the space plane: a fat white body on a black belly, black intakes on its shoulders, wings that turn up at the tips and three big rocket bells
function starling(mat) {
  const LIT = 0xf4f2ee, MID = 0xcdd0d9, LOW = 0x2b2d36, EDGE = 0x1f2028, LINE = 0x8f95ab, HOLE = 0x15141c, surf = []
  const body = new Build()
    .loft([[-9.2, .03, -.12, -.18], [-8, .3, .16, -.26], [-6.4, .58, .42, -.36], [-4.4, .82, .66, -.42], [-2, 1.02, .9, -.46], [.6, 1.2, 1.12, -.48], [3, 1.24, 1.2, -.46], [4.5, 1.16, 1.14, -.4]], LIT, LOW)
    .loft([[-9.24, .04, -.11, -.19], [-8.1, .3, .15, -.27], [-7.7, .36, .22, -.29]], EDGE)
    .loft([[-6.7, .1, .4, .3], [-6, .34, .66, .34], [-5.1, .42, .88, .45], [-4.2, .3, .84, .5]], 0x34507a, 0x1c2850).loft([[-6.02, .35, .67, .36], [-5.88, .37, .71, .36]], EDGE)
    .loft([[-4.4, .26, .8, .5], [-1, .4, 1.06, .6], [3, .34, 1.3, .8], [4.4, .3, 1.24, .8]], LIT, MID)
    .loft([[4.42, 1.05, 1.06, -.34], [4.52, 1.05, 1.06, -.34]], HOLE)
    .slab([[-1.5, 3.6], [1.5, 3.6], [1.35, 5.5], [-1.35, 5.5]], -.56, .14, MID, EDGE) // the flap under the engines
  for (const s of [-1, 1]) {
    const tip = ([x, y, z]) => { const a = Math.abs(x) - 3.9; return a > 0 ? [Math.sign(x) * (3.9 + a * .55), y + a * .95, z] : [x, y, z] } // the last bit bends up
    const rim = [[.5, -6.6], [1.15, -3.4], [1.7, -1.6], [3.9, 1.7], [5.3, 3.5]]
    body.slab(flip([[.3, 4.3], ...rim.slice(0, 4), [3.9, 3.6], [1.6, 4.3]], s), -.3, .16, LIT, LOW).slab(flip([[3.9, 1.7], [5.3, 3.5], [5.3, 4.5], [3.9, 3.6]], s), -.3, .15, EDGE, LOW, tip).edge(flip(rim, s), .26, -.3, .19, EDGE, EDGE, tip)
      .slab(flip([[1.9, 2.9], [3.75, 2.55], [3.75, 2.68], [1.9, 3.05]], s), -.2, .06, LINE).slab(flip([[1.5, -.6], [1.62, -.5], [2.9, 1.4], [2.75, 1.4]], s), -.2, .06, LINE)
      // The intake: a big slanted black mouth standing out from the shoulder, and the round duct behind it
      .loft([[-1.5, .42, .86, -.06, .5], [-.2, .56, 1, -.16], [1.8, .5, .92, -.2], [4.2, .2, .6, .1]], LIT, MID, s * 1.32).loft([[-1.72, .5, .96, -.14, .55], [-1.2, .52, .98, -.16, .5]], EDGE, EDGE, s * 1.32).loft([[-1.76, .36, .82, 0, .5], [-1.6, .36, .82, 0, .5]], HOLE, HOLE, s * 1.32)
      .slab(flip([[1.12, 3.4], [1.62, 3.4], [1.62, 5.3], [1.12, 5.1]], s), -.1, .3, LIT, LOW)
    for (let i = 0; i < 4; i++) body.slab(flip([[1.74, -.1 + i * .3], [1.86, -.1 + i * .3], [1.86, .08 + i * .3], [1.74, .08 + i * .3]], s), .4, .16, HOLE) // vents
    // Its number, 30, in little black bars on both sides of the back
    const bar = (x, z, w, l) => body.slab(flip([[.5 + x, 1.6 + z], [.5 + x + w, 1.6 + z], [.5 + x + w, 1.6 + z + l], [.5 + x, 1.6 + z + l]], s), 1.17 - x * .32, .05, EDGE); for (const z of [0, .7]) for (const x of [0, .22, .44]) bar(x, z, .07, .46); bar(0, .39, .5, .08); for (const x of [0, .44]) bar(x, .7, .07, .46); for (const z of [.7, 1.1]) bar(0, z, .5, .07)
    const fin = ([a, y, z]) => [s * (1.4 + a * .62) + y, 0 + a * .95, z]
    body.slab([[0, 2.9], [1.9, 4.7], [1.9, 5.5], [0, 5]], 0, .17, LIT, MID, fin).slab([[0, 2.86], [1.94, 4.68], [1.94, 5], [0, 3.2]], 0, .2, EDGE, EDGE, fin).slab([[1.6, 4.4], [1.95, 4.7], [1.95, 5.54], [1.6, 5.46]], 0, .21, EDGE, EDGE, fin)
    surf.push({ m: pivot(new Build().slab(flip([[1.7, 4.3], [3.85, 3.64], [3.85, 4.1], [1.7, 4.95]], s), -.3, .14, MID, LOW).mesh(mat), 0, -.3, 4), pitch: -.4, roll: s * .5 })
  }
  const jets = new Build(), at = (x, y, r, a, z) => [x + Math.sin(a) * r, y + Math.cos(a) * r, z]
  for (const [x, y] of BELLS) for (const [z0, r0, z1, r1, c] of [[4.4, .3, 4.75, .34, LINE], [4.75, .36, 5.1, .47, 0x4a4c58], [5.1, .47, 5.6, .55, LOW], [5.6, .58, 5.72, .58, 0x4a4c58], [5.55, .5, 4.9, .2, HOLE]]) for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, b = a + Math.PI / 5; jets.poly([at(x, y, r0, a, z0), at(x, y, r0, b, z0), at(x, y, r1, b, z1), at(x, y, r1, a, z1)], c) }
  surf.push({ m: pivot(jets.mesh(mat), 0, .2, 4.4), tilt: true })
  return { body, surf, pylons: inside(), flames: BELLS.map(([x, y]) => [x, 5.45, .85, 1, 1, y]), swing: 4.4 }
}
// Mule, the space tug: a cabin like a truck's, a spine with four round tanks on it, two big bells, and in front of it all two arms with claws
function tug(mat) {
  const LIT = 0xe8963c, MID = 0xb8682c, LOW = 0x5a4038, EDGE = 0x1f2028, STEEL = 0xc9ccd6, SHADE = 0x8f95ab, surf = []
  const body = new Build()
    .loft([[-7.4, 1.1, .5, -.9], [-6.9, 1.6, 1.3, -1.3], [-5.2, 1.9, 1.9, -1.5], [-2.2, 1.9, 1.9, -1.5], [-1.9, 1.5, 1.5, -1.2]], LIT, MID).loft([[-7.1, 1.2, 1.15, .1, .3], [-6.2, 1.62, 1.72, .5, .5], [-5.6, 1.7, 1.86, .6, .6]], 0x34507a, 0x1c2850)
    .loft([[-2.24, 1.95, 1.95, -1.55], [-2, 1.95, 1.95, -1.55]], EDGE).loft([[-2, .7, .9, -.7], [5, .7, .9, -.7]], STEEL, SHADE).loft([[4.2, 1.9, 1, -.9], [5.4, 1.9, 1, -.9]], LOW, EDGE)
  for (const z of [-1, .6, 2.2, 3.8]) body.loft([[z, .85, 1.05, -.85], [z + .3, .85, 1.05, -.85]], EDGE)
  for (let i = 0; i < 5; i++) body.slab([[-1.5 + i * .6, -2.05], [-1.2 + i * .6, -2.05], [-1.2 + i * .6, -2.6], [-1.5 + i * .6, -2.6]], 1.72, .12, i % 2 ? EDGE : 0xf0c860)
  const ball = (x, y, z, R, c, d) => { const P = (i, j) => { const a = i * Math.PI / 5, e = j * Math.PI / 6 - Math.PI / 2; return [x + Math.cos(a) * Math.cos(e) * R, y + Math.sin(e) * R, z + Math.sin(a) * Math.cos(e) * R] }; for (let i = 0; i < 10; i++) for (let j = 0; j < 6; j++) body.poly([P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], j === 2 ? EDGE : j < 2 ? d : c) }
  const rod = (b, p, q, w, c) => { const [x, y, z] = p, [X, Y, Z] = q; b.poly([[x - w, y, z], [x + w, y, z], [X + w, Y, Z], [X - w, Y, Z]], c).poly([[x, y - w, z], [x, y + w, z], [X, Y + w, Z], [X, Y - w, Z]], c) }
  for (const s of [-1, 1]) {
    ball(s * 2.3, .1, 0, 1.55, STEEL, SHADE); ball(s * 2.1, .1, 2.9, 1.2, 0xf4f2ee, SHADE)
    const arm = new Build(); rod(arm, [s * 1.7, -1, -5.2], [s * 3.6, -2.2, -7.2], .3, SHADE); rod(arm, [s * 3.6, -2.2, -7.2], [s * 3.1, -2.6, -10], .24, LIT); rod(arm, [s * 3.1, -2.6, -10], [s * 2.2, -2.2, -11], .18, EDGE); rod(arm, [s * 3.1, -2.6, -10], [s * 3.6, -3, -11], .18, EDGE); body.slab([[s * 3.6 - .4, -6.8], [s * 3.6 + .4, -6.8], [s * 3.6 + .4, -7.6], [s * 3.6 - .4, -7.6]], -2.2, .8, EDGE); surf.push({ m: pivot(arm.mesh(mat), s * 1.7, -1, -5.2), pitch: .1, roll: s * .1 })
  }
  const jets = new Build(), at = (x, r, a, z) => [x + Math.sin(a) * r, .1 + Math.cos(a) * r, z]
  for (const x of [-1.1, 1.1]) for (const [z0, r0, z1, r1, c] of [[5.3, .35, 5.8, .45, SHADE], [5.8, .5, 7.2, .95, LOW], [7.2, .98, 7.35, .98, STEEL], [7.1, .85, 6, .3, 0x15141c]]) for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, b = a + Math.PI / 5; jets.poly([at(x, r0, a, z0), at(x, r0, b, z0), at(x, r1, b, z1), at(x, r1, a, z1)], c) }
  surf.push({ m: pivot(jets.mesh(mat), 0, .1, 5.3), tilt: true })
  return { body, surf, pylons: inside(), flames: [-1.1, 1.1].map(x => [x, 7.1, 1.3, 1, 1, .1]), swing: 5.3 }
}
// Wren, the small one: a dart with a glass back, and four engines on four sticks, two of them with a gun in the nose
function wren(mat) {
  const LIT = 0xf4f2ee, MID = 0xcdd0d9, LOW = 0x4a4252, EDGE = 0x1f2028, RUST = 0xd9542f, surf = []
  const body = new Build()
    .loft([[-5.4, .04, .02, -.08], [-4.2, .42, .34, -.3], [-2.6, .8, .66, -.62], [-.4, .98, .82, -.86], [2, .86, .78, -.7], [4.2, .6, .58, -.44]], LIT, LOW).loft([[-5.44, .05, .03, -.09], [-4.7, .29, .24, -.21]], RUST, EDGE).loft([[4.18, .5, .48, -.34], [4.34, .5, .48, -.34]], EDGE)
    .loft([[-2.9, .14, .66, .5], [-2, .46, 1.12, .6], [-.7, .56, 1.34, .7], [.5, .42, 1.16, .7], [1.2, .16, .86, .7]], 0x34507a, 0x1c2850).loft([[-1.5, .53, 1.24, .62], [-1.36, .55, 1.28, .62]], EDGE).loft([[-.02, .53, 1.3, .7], [.12, .52, 1.27, .7]], EDGE)
    .slab([[-.34, 1.5], [.34, 1.5], [.24, 3.9], [-.24, 3.9]], .84, .12, RUST).slab([[-.1, 2], [.1, 2], [.1, 4.6], [-.1, 4.6]], 1.4, 1.1, MID, EDGE)
  const tubes = (b, X, Y, l) => { for (const [z0, r0, z1, r1, c] of l) for (let i = 0; i < 8; i++) { const P = (i, r, z) => [X + Math.sin(i * Math.PI / 4) * r, Y + Math.cos(i * Math.PI / 4) * r, z]; b.poly([P(i, r0, z0), P(i + 1, r0, z0), P(i + 1, r1, z1), P(i, r1, z1)], c) } }
  for (const s of [-1, 1]) for (const [z, y, k] of [[-1.9, .95, 1], [3.1, -.85, 0]]) {
    const x = s * 3.5, a = z + (k ? 1.4 : -1.4), b = z + (k ? .1 : -.1); for (const o of [-.16, .16]) body.poly([[s * .7, y * .4 + o, a - .3], [x, y + o, b - .3], [x, y + o, b + .3], [s * .7, y * .4 + o, a + .3]], o > 0 ? MID : LOW) // an arm
    body.poly([[s * .7, y * .4 - .16, a - .3], [s * .7, y * .4 + .16, a - .3], [x, y + .16, b - .3], [x, y - .16, b - .3]], EDGE)
    const pod = new Build(); tubes(pod, x, y, [[z - 1.75, .2, z - 1.4, .52, k ? RUST : MID], [z - 1.4, .54, z + 1, .54, LIT], [z - .3, .57, z + .05, .57, EDGE], [z + 1, .54, z + 1.45, .38, MID], [z + 1.45, .4, z + 1.95, .56, EDGE], [z + 1.9, .46, z + 1.4, .2, 0x15141c]]); pod.poly(Array.from({ length: 8 }, (_, i) => [x + Math.sin(i * Math.PI / 4) * .2, y + Math.cos(i * Math.PI / 4) * .2, z - 1.75]), EDGE)
    if (k) tubes(pod, x, y, [[z - 3.1, .1, z - 1.7, .1, EDGE]]); surf.push({ m: pivot(pod.mesh(mat), x, y, z), pitch: k ? .22 : -.22, roll: s * .3 })
  }
  return { body, surf, pylons: inside(), flames: [[3.5, .1, .55, 1, 1, .95], [-3.5, .1, .55, 1, 1, .95], [3.5, 5.1, .55, 1, 1, -.85], [-3.5, 5.1, .55, 1, 1, -.85]] }
}
// Heron, the cloud skimmer: a long neck, wide wings with their tips turned up, and two mouths under them you could park a car in
function heron(mat) {
  const LIT = 0xf0e2c8, MID = 0xcdb79c, LOW = 0x6a5648, EDGE = 0x2b2438, TEAL = 0x3f8f96, HOLE = 0x15141c, surf = []
  const body = new Build()
    .loft([[-12.4, .04, -.02, -.12], [-10.6, .5, .34, -.4], [-8.2, .92, .78, -.62], [-5.6, 1.2, 1.08, -.76], [-2, 1.5, 1.3, -.84], [3, 1.7, 1.42, -.8], [7, 1.6, 1.3, -.6], [9.4, 1.3, 1.02, -.34]], LIT, LOW).loft([[-12.44, .05, -.01, -.13], [-11.4, .3, .18, -.29]], EDGE)
    .loft([[-9.1, .16, .84, .4], [-8, .54, 1.4, .5], [-6.6, .7, 1.66, .7], [-5.1, .56, 1.6, .8], [-3.8, .2, 1.2, .8]], 0x34507a, 0x1c2850).loft([[-7.3, .64, 1.6, .7], [-7.1, .66, 1.63, .7]], EDGE).loft([[-3.6, .3, 1.52, 1], [1, .5, 1.9, 1.1], [8.4, .24, 1.5, 1]], TEAL, TEAL)
  for (const s of [-1, 1]) {
    const m = v => [v[0] * s, v[1], v[2]]
    body.slab([[s * 1.3, -6.2], [s * 3.6, -1.6], [s * 13.2, 5.4], [s * 13.2, 7.2], [s * 7, 7], [s * 1.4, 8]], .12, .4, LIT, LOW).slab([[s * 3.6, -1.62], [s * 13.2, 5.38], [s * 13.2, 5.8], [s * 3.6, -1]], .16, .46, TEAL, TEAL) // the wing and its front edge
    body.poly([[13.2, .3, 5.4], [13.2, .3, 7.2], [14.7, 2.1, 8.2], [14.6, 2, 7]].map(m), LIT).poly([[13.2, .1, 5.4], [14.6, 1.9, 7], [14.7, 2, 8.2], [13.2, .1, 7.2]].map(m), MID)
    for (const [x0, x1, y0, y1, z0, z1, c] of [[1.7, 4.6, -1.9, .1, -3.2, 5.6, LIT]]) { body.poly([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]].map(m), c).poly([[x0, y0, z0 + 1], [x0, y0 + .7, z1 + 1.4], [x1, y0 + .7, z1 + 1.4], [x1, y0, z0 + 1]].map(m), LOW); for (const x of [x0, x1]) body.poly([[x, y1, z0], [x, y0, z0 + 1], [x, y0 + .7, z1 + 1.4], [x, y1, z1 + 1.4]].map(m), MID)
      body.poly([[x0 + .16, y1 - .14, z0 + .16], [x1 - .16, y1 - .14, z0 + .16], [x1 - .16, y0 + .16, z0 + 1], [x0 + .16, y0 + .16, z0 + 1]].map(m), HOLE); for (const x of [x0 + .9, x1 - .9]) body.poly([[x, y1 - .1, z0 + .1], [x + .14, y1 - .1, z0 + .1], [x + .14, y0 + .1, z0 + .94], [x, y0 + .1, z0 + .94]].map(m), TEAL); body.poly([[x0, y1, z0 - .02], [x1, y1, z0 - .02], [x1, y1 - .2, z0 + .1], [x0, y1 - .2, z0 + .1]].map(m), TEAL) } // the mouths, with bars across them
    body.poly([[2.2, .7, 5.6], [2.1, 1, 9], [3.5, 4.4, 11.4], [3.5, 4.3, 9.4]].map(m), LIT).poly([[2.34, .7, 5.6], [3.62, 4.3, 9.4], [3.62, 4.4, 11.4], [2.24, 1, 9]].map(m), MID).poly([[3.2, 3.6, 8.8], [3.5, 4.3, 9.4], [3.5, 4.4, 11.4], [3.24, 3.8, 11]].map(m), TEAL) // fins that lean out
    for (let i = 0; i < 8; i++) { const P = (i, r, z) => [s * 1.2 + Math.sin(i * Math.PI / 4) * r, .3 + Math.cos(i * Math.PI / 4) * r, z]; body.poly([P(i, .9, 8.4), P(i + 1, .9, 8.4), P(i + 1, 1.12, 10.6), P(i, 1.12, 10.6)], EDGE).poly([P(i, 1.02, 10.5), P(i + 1, 1.02, 10.5), P(i + 1, .5, 9.6), P(i, .5, 9.6)], HOLE) }
    const flap = new Build().slab([[s * 7.4, 6.9], [s * 12.6, 7.1], [s * 12.6, 8.4], [s * 7.4, 8.6]], .1, .24, MID, LOW); surf.push({ m: pivot(flap.mesh(mat), s * 10, .1, 7), pitch: .3, roll: s * .35 })
  }
  return { body, surf, pylons: inside(), flames: [[1.2, 10.7, .95, 1, 1, .3], [-1.2, 10.7, .95, 1, 1, .3]] }
}
// Peregrine, from somewhen else: a flat arrowhead in two layers, a cheek on each side of a long amber canopy, tips turned up, and two flat nozzles that swing up and down
function peregrine(mat) {
  const LIT = 0xb6ccc6, MID = 0x7fa09e, LOW = 0x42565e, EDGE = 0x1f2028, GOLD = 0xd9a93c, HOLE = 0x15141c, surf = []
  const body = new Build()
    .loft([[-6.6, .04, 0, -.08], [-5.2, .42, .3, -.26], [-3.6, .8, .56, -.44], [-1.5, 1.1, .74, -.6], [1.5, 1.3, .72, -.66], [4, 1.35, .56, -.56], [5, 1.2, .46, -.46]], LIT, LOW).loft([[-6.64, .05, .01, -.09], [-6, .2, .13, -.17]], MID, EDGE)
    .loft([[-4.9, .1, .36, .2], [-4, .46, .8, .3], [-3, .58, 1.12, .4], [-2, .5, 1.1, .5], [-.9, .16, .84, .6]], 0xc9822f, 0x5a2a20).loft([[-4.92, .12, .37, .2], [-4.3, .4, .7, .28]], EDGE).loft([[-2.75, .585, 1.13, .4], [-2.6, .575, 1.13, .4]], EDGE)
    .loft([[-1.2, .3, 1, .7], [1, .4, 1.02, .7], [4.6, .26, .66, .5]], MID, MID).loft([[4.7, 1.24, .48, -.48], [5.1, 1.2, .46, -.46]], EDGE)
  for (const s of [-1, 1]) {
    const F = o => o.map(([x, z]) => [x * s * .82, z]), m = ([x, y, z]) => [x * s * .82, y, z]
    body.slab(F([[.3, -5], [2.6, -2.7], [2.8, -1.4], [1.7, -.5], [.6, -.5]]), .04, .28, LIT, LOW).slab(F([[.3, -5.03], [2.6, -2.73], [2.6, -2.5], [.3, -4.7]]), .05, .32, EDGE) // the cheek
      .poly([[2.58, .26, -2.75], [2.8, .24, -1.4], [2.8, -.44, -1.5], [2.62, -.36, -2.5]].map(m), EDGE).slab(F([[2.6, -2.3], [2.92, -2.3], [2.92, -2], [2.6, -2]]), .04, .16, s > 0 ? 0x5fd8a0 : 0xd9542f)
      .slab(F([[2.2, -1.1], [6.6, 3], [7, 4.6], [6.2, 5], [2.6, 4.6]]), -.12, .2, MID, LOW).slab(F([[2.2, -1.14], [6.6, 2.96], [6.7, 3.35], [2.2, -.75]]), -.12, .25, EDGE) // the lower, outer wing
      .slab(F([[1, -1.6], [4.6, 1.7], [4.8, 2.4], [4.5, 3.4], [3.4, 4.3], [1.2, 4.7]]), .2, .34, LIT, LOW).slab(F([[1, -1.66], [4.6, 1.64], [4.68, 2], [1, -1.3]]), .2, .4, EDGE) // the upper one
      .slab(F([[1.9, 1.1], [2.9, 1.5], [3.1, 2.6], [2.3, 3.1], [1.8, 2.2]]), .38, .05, MID).slab(F([[2.1, -.2], [3.9, 1.5], [3.9, 1.72], [2.1, .02]]), .38, .05, GOLD).slab(F([[3.5, 2.2], [3.66, 2.2], [3.66, 3.7], [3.5, 3.8]]), .38, .05, GOLD).slab(F([[.86, -4.1], [2, -2.5], [2, -2.34], [.86, -3.9]]), .19, .05, GOLD).slab(F([[4.9, 3], [5.9, 3.7], [6, 4.4], [5, 4.3]]), -.01, .05, LIT)
      .loft([[-1.7, .1, .76, .6], [-1.1, .36, 1.02, .6], [.4, .36, 1, .6], [2.4, .16, .76, .6]], LIT, MID, s * .95).loft([[-1.74, .12, .78, .6], [-1.3, .3, .95, .6]], HOLE, HOLE, s * .95) // breathes over its shoulders
    for (const o of [0, .1]) body.poly([[6.5 + o, -.04, 3], [6.95 + o, -.04, 4.65], [7.5 + o, 1.05, 5.4], [7.3 + o, 1, 4.7]].map(m), o ? MID : EDGE)
    body.slab(F([[7.25, 4.75], [7.55, 4.75], [7.55, 5.05], [7.25, 5.05]]), 1.02, .16, s > 0 ? 0x5fd8a0 : 0xd9542f)
    surf.push({ m: pivot(new Build().slab(F([[2.8, 4.4], [6, 4.8], [6, 5.4], [2.8, 5.2]]), -.12, .14, LIT, LOW).mesh(mat), 0, -.12, 4.6), pitch: .32, roll: s * .45 })
  }
  const jets = new Build(); for (const s of [-1, 1]) for (const [y, Y, c] of [[.44, .26, MID], [-.44, -.26, LOW]]) jets.poly([[s * .08, y, 5], [s * 1.12, y, 5], [s * 1.02, Y, 6.3], [s * .12, Y, 6.3]], c).poly([[s * .08, y * .8, 5], [s * 1.12, y * .8, 5], [s * 1.02, Y * .7, 6.28], [s * .12, Y * .7, 6.28]], HOLE)
    .poly([[s * 1.12, 0, 5], [s * 1.12, y, 5], [s * 1.02, Y, 6.3], [s * 1.02, 0, 6.1]], EDGE).poly([[s * .08, 0, 5], [s * .08, y, 5], [s * .12, Y, 6.3], [s * .12, 0, 6.1]], EDGE)
  surf.push({ m: pivot(jets.mesh(mat), 0, 0, 5), tilt: true })
  return { body, surf, pylons: inside(), flames: [-.58, .58].map(x => [x, 5.95, .8, 1.05, .5, 0]), swing: 5 }
}
// The rocket, nose first like everything else: a booster with folding legs and fins, and the ship on top of it
const SKIN = [0xf4f2ee, 0xcdd0d9, 0x1f2028]
const tube = (b, z0, z1, r0, r1, col, n = 12) => { const P = (i, r, z) => [Math.sin(i / n * 6.2832) * r, Math.cos(i / n * 6.2832) * r, z]; for (let i = 0; i < n; i++) b.poly([P(i, r0, z0), P(i + 1, r0, z0), P(i + 1, r1, z1), P(i, r1, z1)], col); for (const [z, r] of [[z0, r0], [z1, r1]]) if (r > .1) b.poly(Array.from({ length: n }, (_, i) => P(i, r, z)), col); return b }
const upper = () => { const [WHITE, SHADE, DARK] = SKIN; const b = new Build(); for (const [z0, z1, r0, r1, c] of [[-45, -43, .1, 1.3, WHITE], [-43, -40, 1.3, 2.4, WHITE], [-40, -37, 2.4, 2.9, WHITE], [-37, -29, 2.9, 2.9, WHITE], [-29, -27.6, 2.9, 2.4, DARK], [-27.6, -20.6, 2.4, 2.4, WHITE], [-20.6, -18.4, 1, 1.7, DARK]]) tube(b, z0, z1, r0, r1, c); for (const s of [-1, 1]) b.slab([[-.12, -42], [.12, -42], [.12, -29.2], [-.12, -29.2]], s * 2.75, .3, SHADE); return b }
export function shipMesh() { const o = new THREE.Group(), l = new THREE.Mesh(new THREE.SphereGeometry(1.7, 10, 10).scale(1, 1, 7).translate(0, 0, 9), ionMat); l.position.z = 26; const m = upper().mesh(); m.position.z = 33; l.position.z = 14; o.add(m, l); o.userData.flame = l; return o }
function rocket(mat) {
  const body = new Build(), surf = [], [WHITE, SHADE, DARK] = SKIN
  for (const [z0, z1, r0, r1, c] of [[-20.4, -15.4, 2.4, 2.4, DARK], [-15.4, -4, 2.4, 2.4, WHITE], [-4, -3.4, 2.44, 2.44, SHADE], [-3.4, 8, 2.4, 2.4, WHITE], [8, 8.6, 2.44, 2.44, DARK], [8.6, 16, 2.4, 2.4, SHADE], [16, 19.4, 2.5, 2.7, DARK]]) tube(body, z0, z1, r0, r1, c)
  tube(body, 19.4, 20.8, .5, .8, LINE); for (let i = 0; i < 8; i++) { const c = Math.cos(i * Math.PI / 4) * 1.7, s = Math.sin(i * Math.PI / 4) * 1.7; body.poly([[c - .5, s - .5, 19.45], [c + .5, s - .5, 19.45], [c + .5, s + .5, 19.45], [c - .5, s + .5, 19.45]], LINE); tube1(body, c, s) }
  for (let i = 0; i < 4; i++) {
    const hinge = (m, a, z) => { m.rotation.order = 'ZXY'; m.rotation.z = a; m.position.set(-Math.sin(a) * 2.4, Math.cos(a) * 2.4, z); return m }, a = i * Math.PI / 2 + Math.PI / 4
    surf.push({ leg: 2.1, m: hinge(new Build().slab([[-1.1, 0], [1.1, 0], [.45, -10], [-.45, -10]], .25, .5, DARK, WHITE).slab([[-1, -9.4], [1, -9.4], [1, -10.4], [-1, -10.4]], .3, .7, SHADE).mesh(mat), a, 18) })
    surf.push({ grid: -1.5, m: hinge(new Build().slab([[-1.5, .2], [1.5, .2], [1.5, 3.2], [-1.5, 3.2]], 0, .4, SHADE, DARK, ([x, y, z]) => [x, z, y]).slab([[-1, .8], [1, .8], [1, 2.7], [-1, 2.7]], 0, .5, LINE, LINE, ([x, y, z]) => [x, z, y]).mesh(mat), a, -16.6) })
  }
  surf.push({ ship: true, m: upper().mesh(mat) })
  return { body, surf, pylons: inside(), flames: [[0, 20.6, 3.6, 1, 1, 0]] }
}
const tube1 = (b, x, y) => { for (let i = 0; i < 6; i++) { const P = (k, r, z) => [x + Math.sin(k * 1.0472) * r, y + Math.cos(k * 1.0472) * r, z]; b.poly([P(i, .35, 19.4), P(i + 1, .35, 19.4), P(i + 1, .62, 20.8), P(i, .62, 20.8)], LINE) } }
const BELLS = [[0, .72], [-.6, -.12], [.6, -.12]]
const TONES = { // hull and accent colours of each, for the paint jobs
  0: [[LIT, MID, LOW, 0xfffdf5], [0xd9482f, 0xb83a2e]], 1: [[0xb4c6d8, 0x7d94b4, 0x4d5f84, 0xf3f6fa], [0xe8b050]],
  4: [[0xb9c0c9, 0x8a93a1, 0x596173], [0xd3d8dd]], 5: [[0x9aa3ab, 0x747d8b, 0x4b5265], [0xbcc3c6]], 6: [[0x343640, 0x2a2c36, 0x20212a], [0x787c8a]],
  7: [[0xf0b850, 0xd0922f, 0x9a6428, 0xffe0a0], [0xd9482f, 0xa8382c]], 8: [[0x8a9460, 0x68724a, 0xb4bcc0], [0xd9482f, 0xb83a2e]],
  9: [[0xd8b888, 0xb08e64, 0x8fb0bc], [0x3d7f7c]], 10: [[0xa6acaf, 0x7f878e, 0x656d77], [0xc6cac6]], 12: [[0xf4f1e4, 0xcfcdd0, 0x9a9fae], [0xe0592f, 0xb0402a]], 14: [[0xf4f2ee, 0xcdd0d9], [0x1f2028]], 15: [[0xf4f2ee, 0xcdd0d9], [0x1f2028]], 13: [[0x8c9a6c, 0x6c7a52, 0xb4bcc0], [0xe8b050]], 16: [[0xf4f1e4, 0xd8d2c4], [0x3f6fa0, 0x30567e]], 17: [[0xf0b850, 0xd0922f, 0xb87a2c], [0xd9482f, 0xa8382c]], 19: [[0xf4f1e4, 0xd8d2c4, 0xb9b0a8], [0x7cc7c4]], 18: [[0xe8963c, 0xb8682c], [0xf0c860]], 20: [[0xf4f2ee, 0xcdd0d9], [0xd9542f]], 22: [[0xb6ccc6, 0x7fa09e], [0xd9a93c]], 21: [[0xf0e2c8, 0xcdb79c], [0x3f8f96]],
  23: [[0x8a8a4c, 0x6f6c3c, 0xe6d8b4], [0x34507a]], 24: [[0xf4f1e4, 0xcfc8bc], [0xd9482f, 0xa8382c]], 25: [[0x7f8a56, 0x7d5f42, 0xb6d2d2], [0xb6e0d8]], 26: [[0xc6ccd2, 0x98a0aa, 0x848c98], [0xd9482f, 0xb83a2e]], 27: [[0xb8c4c4, 0x8d9a9e, 0x6f8290], [0xe8b050]], 28: [[0x6f7a5c, 0x59624c, 0x9db4b8], [0xe8b050]], 29: [[0xd8dccf, 0xa3ab9a], [0x6fae4a]], 30: [[0xe8dcc0, 0xb9a680], [0x3f9a98]], 31: [[0xd9733c, 0xa84e2e], [0xf0b850]], 32: [PAPER, []], 34: SHRIKE, 35: BEAR, get 33() { return strayTones() },
}
const SHAPES = { 0: fighter, 1: delta, 4: raptor, 5: lightning, 6: comet, 7: duster, 8: warbird, 9: gunship, 10: warthog, 12: jayhawk, 13: hercules, 14: starling, 15: rocket, 16: beaver, 17: scooper, 18: tug, 19: albatross, 20: wren, 21: heron, 22: peregrine, 23: camel, 24: geebee, 25: spitfire, 26: forktail, 27: vampire, 28: horten, 29: cricket, 30: lantern, 31: salamander, 32: guestShip, 33: strayShape, 34: shrike, 35: tupolev }
// Landing gear, nose first, mirrored if off the middle: [x, z, wheel radius, wheel width, how far it splays, half the gap of a pair side by side, of a pair in line, how much further down it reaches, where its top is]
const GEAR = {
  0: [[0, -3.3, .27, .16, 0, .15], [1.1, 1.3, .4, .28]], // under the engines
  1: [[0, -4.4, .25, .15, 0, .14], [.6, 1.3, .36, .24, .6]], // splayed out from a narrow body
  4: [[0, -3.7, .3, .24], [1.25, 1.5, .42, .3, .3]], // low and wide
  5: [[0, -3.6, .28, .17, 0, .16], [1.2, 1.5, .46, .38, .1]], // fat tyres for coming straight down
  6: [[0, -4.2, .24, .15, 0, .14], [1.7, 2, .27, .24, 0, 0, .31]], // wheels in line, outside the engines
  7: [[0, 3.1, .2, .16, 0, 0, 0, -.48], [.8, -1.5, .46, .24, .3, 0, 0, .25]], // sits back on a tail wheel
  8: [[0, 2.4, .18, .14, 0, 0, 0, -.36], [1.52, -2, .4, .22, 0, 0, 0, .3]],
  9: [[0, -3.8, .3, .18, 0, .12], [1.9, -.85, .46, .3]], // under the engines
  10: [[0, -2.9, .24, .16], [1.58, .1, .32, .22]], // out of the pods
  13: [[0, -4.2, .26, .16, 0, .14], [.95, .25, .34, .3, 0, 0, .5]], // two behind each other, under the bulges
  14: [[0, -4.6, .3, .2, 0, .16], [1.3, 1.9, .42, .3, .1, 0, .46]], // two behind each other
  15: [], // legs of its own
  16: [], // floats
  17: [[0, -3.7, .26, .16, 0, .14], [1.15, .1, .42, .28]],
  19: [[0, -.9, .2, .12, 0, 0, 0, -.14], [.2, 3.1, .12, .08, 0, 0, 0, .3]],
  18: [[0, -5.4, .34, .22, 0, .2], [1.7, 3.4, .44, .32, .1]],
  21: [[0, -7.4, .3, .2, 0, .4], [2.6, 4.4, .46, .3, .1, 0, .46]],
  35: [[0, -7.6, .3, .18, 0, .15], [2.76, -.3, .4, .22, 0, .2, .42]], // four wheels a side, under the inner engines
  34: [[0, -5, .28, .18, 0, .15], [1.7, 1.9, .42, .3, .1]],
  22: [[0, -3.4, .26, .16, 0, .14], [1.3, 2.4, .4, .28]],
  20: [[0, -3, .22, .14, 0, .12], [.7, 1.6, .28, .2, .4]],
  12: [[0, 4.7, .19, .14], [.85, -1.75, .27, .18, .3]],
  23: [[0, 3.2, .1, .08, 0, 0, 0, -.5], [.8, -1.6, .42, .1, .1]],
  24: [[0, 3, .16, .12, 0, 0, 0, -.6], [1.35, -1.3, .36, .2]],
  25: [[0, 2.9, .16, .12, 0, 0, 0, -.5], [.6, -1.35, .36, .18, .5]],
  26: [[0, -2.8, .32, .2], [1.75, .2, .42, .26]],
  27: [[0, -2.9, .26, .18], [1.7, .2, .32, .2]],
  28: [[0, -1.9, .44, .24], [1.3, .9, .32, .2]],
  29: [], // legs of its own
  30: [[0, -4, .26, .16, 0, .12], [1.1, 1.4, .34, .22, .3]],
  31: [[0, -3.8, .34, .24, 0, .2], [2, 1.4, .46, .34, .1]],
  32: [], get 33() { return strayGear() },
}
for (const { ride, name } of ROSTER) { SHAPES[ride] = make(name); TONES[ride] = colours(name); GEAR[ride] = legs(name) }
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
const LONGER = new THREE.Vector3(1.25, 1.25, 2.1)
export function jetModel(kind, foe) { // foe: painted dark red, or the colour given, without missiles
  const m = foe ? makeMat(foe === true ? 0xb0506a : foe) : makeMat(0xffffff), { body, surf, pylons, flames: F, swing = 0, low = -.03, prop: P = [], rotors = [], crew } = SHAPES[kind](m), props = [P].flat(), o = new THREE.Group()
  const own = JETS[kind].car && !foe ? exhaust(JETS[kind].wild) : null, flames = own ? own.m : F.map(([x, z, k, wide = 1, tall = 1, y = low]) => { const o = new THREE.Mesh(new THREE.SphereGeometry(.56 * k, 10, 10).scale(wide, tall, 3.4 / k).translate(0, 0, 1.6), JETS[kind].plum ? plumMat : flameMat); o.position.set(x, y, z); o.userData.y = y; return o })
  const hull = body.mesh(m); o.add(hull, ...surf.map(s => s.m), ...flames, ...props.map(p => p.m), ...rotors.map(r => r.m), ...crew ? [crew.head] : [], ...foe ? [] : pylons); o.visible = false; o.renderOrder = 2; scene.add(o)
  const sums = o.updateMatrixWorld; o.updateMatrixWorld = function (force) { if (this.visible) sums.call(this, force) } // sixty planes nobody sees cost nothing
  const nose = [.15, 0, 0], at = hull.geometry.attributes.position
  for (let i = 0; i < at.count; i++) if (Math.abs(at.getX(i)) < .6 && at.getZ(i) < nose[2]) { nose[1] = at.getY(i); nose[2] = at.getZ(i) } // the nose's own vortices start here
  const brakes = JETS[kind].orbit ? [-1, 1].map(s => { const l = new THREE.Mesh(new THREE.SphereGeometry(.3, 8, 8).scale(1, 1, 7).translate(0, 0, 1.6), ionMat); l.position.set(s * .32, -.08, JETS[kind].bow ?? -7.7); l.rotation.y = Math.PI + s * -.22; l.visible = false; return l }) : [] // fire forwards out of the nose
  if (brakes.length) o.add(...brakes)
  const rails = [2, 5, 1, 4, 0, 3].map(i => pylons[i]) // launch order alternates wings, outermost first
  rails.forEach(m => { m.home = m.position.clone() })
  const { stand } = JETS[kind], gear = new Build()
  for (const [x, z, r, w, lean = 0, twin = 0, tandem = 0, drop = 0, top = z > 3 ? .1 : -.1] of GEAR[kind]) for (const s of x ? [-1, 1] : [1]) {
    const axle = r - stand - drop, foot = x + lean, wheel = (x, z, r, w, c, side) => gear.slab(Array.from({ length: 8 }, (_, i) => [axle + Math.sin(i * Math.PI / 4) * r, z + Math.cos(i * Math.PI / 4) * r]), s * x, w, c, side, ([x, y, z]) => [y, x, z])
    gear.slab([[-.12, -.12], [.12, -.12], [.12, .12], [-.12, .12]], (top + axle) / 2, top - axle, LIT, MID, ([a, y, b]) => [s * (x + a + lean * (top - y) / (top - axle)), y, z + b])
      .slab([[Math.min(-.35, top - .1), z - .3], [Math.min(-.35, top - .1), z + .5], [axle + r * .7, z + .4], [axle + r * .7, z - .2]], s * (x + (x ? .3 : .26)), .07, LIT, MID, ([x, y, z]) => [y, x, z]) // door
    for (const dx of twin ? [-twin, twin] : [0]) for (const dz of tandem ? [-tandem, tandem] : [0]) { wheel(foot + dx, z + dz, r, w, 0x242133, 0x303048); wheel(foot + dx, z + dz, r * .45, w + .06, MID, LIT) }
  }
  const mist = !JETS[kind].prop && !JETS[kind].rocket && !JETS[kind].car && !foe ? cloud() : null; if (mist) { mist.visible = false; mist.renderOrder = 3; o.add(mist) }
  const wheels = gear.mesh(m); wheels.userData.gear = true; wheels.visible = false; o.add(wheels)
  let cold = false
  const park = on => { cold = on; for (const l of flames) l.visible = !on; for (const p of props) { p.blur.visible = !on; p.m.rotation.z = .4 } } // parked: engines cold
  let a = 0, e = 0, r = 0, n = 0 // n: the F-22's nozzles, up to 20 degrees either way
  function pose(f, input, loaded, t, sel, swap) {
    o.position.copy(f.pos); o.quaternion.copy(f.q)
    const k = .2
    a += ((f.barrel > 0 ? f.barrelDir : input.roll) - a) * k; e += (input.pitch - e) * k; r += (input.yaw - r) * k
    const fan = f.fan ?? 0; n += (.35 * Math.max(-1, Math.min(1, -input.pitch - (f.space ? f.sy : 0) - (f.pr ?? 0) * .7)) - n) * k
    if (JETS[kind].hop) o.position.y -= f.crouch * 1.9; for (const s of surf) if (s.move) s.move(f, t); else if (s.leg) s.m.rotation.x = (f.right ?? 0) * s.leg; else if (s.grid) s.m.rotation.x = (1 - (f.left ?? 0)) * s.grid; else if (s.ship) s.m.visible = !f.left; else if (s.ramp) s.m.rotation.x = (f.ramp ?? 0) * s.ramp; else if (s.fan) s.m.rotation.x = fan * s.fan + (s.aim ? n * (1 - fan) : 0); else if (s.tilt) s.m.rotation.x = n; else if (s.yaw) s.m.rotation.y = r * s.yaw; else s.m.rotation.x = e * (s.pitch ?? 0) + a * (s.roll ?? 0)
    rails.forEach((m, i) => { // after a swap each missile slides forward onto its rail, one after another
      const u = Math.max(0, Math.min(1, (swap - (5 - i) * .06) / .55))
      m.visible = loaded[i] && u < .98; m.material = TIPS[sel]; m.position.copy(m.home); m.position.z += u * u * 5; m.position.y -= u * 1.2
    })
    const g = JETS[kind].fixed ? 1 : f.wet ? 0 : f.gear; wheels.visible = g > 0; wheels.scale.y = g // folds up into the belly
    for (const p of props) if (p.blur.visible && !(f.cut > 0)) p.m.rotation.z = (p.way ?? 1) * -t * (f.throttle > .02 || f.speed > 30 ? 23 : 5)
    for (const r of rotors) r.m.rotation[r.k] = (r.m.rotation[r.k] + DT * r.v * (cold ? 0 : f.landed ? f.throttle > .02 ? .5 : .3 : 1)) % (Math.PI * 2)
    if (swing) for (const l of flames) { const a = fan * 1.5 + n * (1 - fan), r = F[0][1] - swing; l.rotation.x = a; l.position.y = l.userData.y - Math.sin(a) * r; l.position.z = swing + Math.cos(a) * r } // follows the nozzle
    const power = Math.max(burn(f), (f.flip ?? 0) * .85), ab = Math.max(0, power - .75) * 4
    if (!own) for (const l of flames) l.scale.set(.75 + ab * .3, .75 + ab * .3, (.35 + power * .5 + ab * .7) * (.85 + .3 * Math.abs(Math.sin(t * 47 + l.position.x)))).multiplyScalar(f.cut > 0 ? .001 : Math.max(.001, 1 - (f.rest ?? 0) / 1.5))
    m.coat.hot.value = cold || f.cut > 0 ? 0 : f.rest > 0 ? JETS[kind].prop || JETS[kind].dry || own ? 0 : f.warm * (.35 + .35 * clock.dark) : ab * clock.dark * (.55 + .12 * Math.sin(t * 31)) // the burner lights the tail at night
    const space = JETS[kind].orbit && f.pos.y > EDGE && !f.landed; own?.step(f, t, power, ab, space)
    if (JETS[kind].rocket) for (const l of flames) { l.visible = power > .02; l.scale.multiplyScalar(f.left ? .55 : 1); l.scale.z *= 6 }
    if (JETS[kind].orbit && !own) for (const l of flames) { l.material = JETS[kind].plum ? plumMat : space ? ionMat : flameMat; if (space) l.scale.multiply(LONGER).multiplyScalar(f.throttle < .03 && !(f.kick > 0) ? .3 : 1) }
    for (const l of brakes) { l.visible = space && f.retro > .05; l.scale.setScalar((f.retro ?? 0) * (.8 + .3 * Math.abs(Math.sin(t * 53 + l.position.x)))) }
    if (mist) { const u = mist.material.uniforms, to = vapour(f); u.k.value += (to - u.k.value) * (to > u.k.value ? .2 : .07); u.t.value = t % 100; mist.visible = u.k.value > .02 }
  }
  for (const m of pylons) m.userData.arm = true
  return primed({ o, pose, crew, park, nose, stand, rails: rails.map(m => m.home), material: m }, ...TONES[kind])
}
