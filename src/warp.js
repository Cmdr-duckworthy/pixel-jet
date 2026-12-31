// The hyperdrive: two rings that fold out of the space plane, or two fans out of the Shrike, a course set on the star map, and the way there. Point the nose at the star, hold the throttle open, and wait.
// main.js calls stepWarp() instead of flying while warp.stage, and showWarp() and drawWarp() once per picture
import * as THREE from 'three'
import { scene, camera, far, NOISE, W, H } from './render.js'
import { MOON, LUNE, aloft } from './lunar.js'
import { world } from './worlds.js'
import { planet } from './planet.js'
import { station } from './station.js'
import { EDGE } from './flight.js'
import { Build, makeMat } from './jet.js'
import { at, star, sky, apart, TANK } from './stars.js'
import { fuel } from './yard.js'
import { career } from './career.js'
import { nameOf, been } from './scan.js'
import { hudParts, text, line, px, disc, safe, toScreen, scale } from './hud.js'
import { say, jolt, buzz, spark, fire } from './fx.js'
import * as sfx from './audio.js'

const SPIN = 2.6, WAY = 5, SHUT = .8, IN = 2.4, WIDE = Math.cos(.2), { smoothstep, clamp } = THREE.MathUtils // seconds to spin up, on the way, for the stars to close round, and to come in at the other end. WIDE: how well it has to point
export const warp = { to: null, stage: 0, t: 0, spin: 0, out: 0, off: 1, moved: false, held: false, ready: false, seat: false, get lined() { return warp.off > WIDE } } // to: { id, i } the star and which of its worlds, 0 for our station. stage 1: the stars are wrapped round. spin: how far the rings are up, 0 to 1. out: how far they are folded out. off: how well the nose points at it. ready: high enough for the rings. held: just arrived, with the throttle still open, see stepBurn(). seat: seen from the cockpit. They only come out while a jump charges up or is on
export const SHORT = .9, crude = f => f.spec.warp === 'short', timey = f => f.spec.warp === 'time', // timey: no rings, the car arcs blue and punches through, leaving two lines of fire
   hasDrive = f => !!f.spec.warp && (crude(f) || timey(f) || !career.on || career.data.drive > 3) // SHORT: how far a crude engine jumps, in cells. The rings do TANK
export const within = (f, id) => id === sky.at || (crude(f) ? apart(sky.at, id) <= SHORT : been(id) || apart(sky.at, id) <= TANK * fuel())
export const course = (id, i = 1) => { warp.to = id === null ? null : { id, i } }
export const label = ({ id, i }) => id === sky.at && id ? nameOf(i) : id ? star(id).name : i ? nameOf(i) : 'HOME'
const way = new THREE.Vector3(), nose = new THREE.Vector3(), a = new THREE.Vector3(), q = new THREE.Vector3()
export function heading() { // where the course lies in the sky: as on the map, a little above the horizon
  const { id, i } = warp.to, [x, y] = at(sky.at), [u, v] = at(id), k = id === sky.at ? i * 1.7 : Math.atan2(u - x, y - v); return way.set(Math.sin(k), .3, -Math.cos(k)).normalize()
}
const height = f => f.pos.y - (aloft(f.pos.y) ? MOON : 0)
const airy = () => aloft(camera.position.y) ? world.i ? world.card.air > .1 ? 11000 : 3000 : 1500 : EDGE + 9000 // below this the rings are away
export const clear = f => f.space && !f.landed && !f.wheels && height(f) + f.vel.y * 1.6 > airy() && !(station.near && !aloft(f.pos.y))
// go: { dark(), arrive(to), drop() } from main.js. Returns true while it does the flying
let hum = 0
export const foldWarp = dt => { warp.out = Math.max(0, warp.out - dt / 1.5) } // every tick, whatever else is going on, so they can never be left standing out
export function stepWarp(dt, f, alive, go) {
  const w = warp, mine = alive && hasDrive(f), held = f.throttle >= (w.stage ? .6 : .95); w.ready = mine && clear(f) && !(w.to && !w.stage && !within(f, w.to.id)); if (w.to) w.off = nose.set(0, 0, -1).applyQuaternion(f.q).dot(heading())
  const on = !w.stage && !!w.to && w.ready && held && w.lined, rough = crude(f), time = timey(f), open = mine && !rough && !time && (w.stage || on); if (open) w.out = Math.min(1, w.out + dt / 2.4 + dt / 1.5); if (!mine) { w.stage = w.spin = 0; return false }
  if (planet.dark && !w.stage) f.pos.y = MOON + 26000 // nothing is near, so nothing moves
  if (!w.to) { w.spin = Math.max(0, w.spin - dt); return false }
  if (!w.stage) {
    const was = w.spin; w.spin = clamp(w.spin + (on ? dt / (rough ? 1.7 : SPIN) : -dt), 0, 1); if (on) { jolt(w.spin * (rough ? .7 : .3)); if (time) { for (let i = 0; i < 2 + w.spin * 8; i++) { a.set(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize().multiplyScalar(3 + Math.random() * 3); spark(f.pos.x + a.x, f.pos.y + a.y, f.pos.z + a.z, f.vel.x, f.vel.y, f.vel.z, { size: .25 + w.spin * .5, life: .1, color: i % 3 ? 0x9fdcff : 0xfffdf5, spin: 0 }) } } if (rough) { f.kick = .1; for (let i = 0; i < 3; i++) { a.set(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize().multiplyScalar(16); spark(f.pos.x + a.x, f.pos.y + a.y, f.pos.z + a.z, f.vel.x - a.x * 3.4, f.vel.y - a.y * 3.4, f.vel.z - a.z * 3.4, { size: .5 + w.spin * .6, life: .26, color: i ? 0xffc860 : 0xe89aae, spin: 0 }) } } if ((hum -= dt) <= 0) { hum = .2; sfx.beep(90 * 2 ** (w.spin * 2.6), .24, .05 + w.spin * .05) } } else if (was && !w.spin) sfx.drain()
    if (w.spin < 1 || !rough && !time && w.out < 1) return false
    w.stage = 1; w.t = 0; w.moved = false; sfx.ignite(); sfx.whoosh(); jolt(1); buzz(160, 1); say(label(w.to))
    if (time) { nose.set(0, 0, -1).applyQuaternion(f.q); a.set(1, 0, 0).applyQuaternion(f.q); for (let i = 1; i < 28; i++) for (const s of [-1.6, 1.6]) { q.copy(f.pos).addScaledVector(a, s).addScaledVector(nose, 8 - i * 2.2); fire(q.x, q.y - .5, q.z, .3, 1.8, .5 + i * .03) } sfx.ignite(); buzz(90, 3) } // the two lines it leaves behind
  }
  w.t += dt; f.space = true; f.retro = 0; f.kick = Math.max(0, f.kick - dt); f.vel.copy(nose).multiplyScalar(1); f.speed = 0; jolt(rough ? .22 : .06)
  if (!w.moved && w.t > SHUT) { w.moved = true; go.dark() }
  if (!held && w.t < WAY - IN) { w.stage = 0; w.spin = .4; if (!w.moved) go.dark(); say('BETWEEN THE STARS'); sfx.drain(); buzz(60); return true } // let go early: out in the dark, free to try again
  if (w.t > WAY - IN && planet.dark) { go.arrive(w.to); come(f, WAY - w.t) }
  if (w.t > WAY) { if (time) { for (let i = 0; i < 70; i++) { a.set(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize().multiplyScalar(30 + Math.random() * 30); spark(f.pos.x, f.pos.y, f.pos.z, f.vel.x + a.x, f.vel.y + a.y, f.vel.z + a.z, { size: .7, life: .6, color: i % 3 ? 0x9fdcff : 0xfffdf5, spin: 0 }) } jolt(1); sfx.whoosh() } w.stage = w.spin = 0; w.to = null; sfx.fanfare(); buzz(60, 1) }
  return true
}

// Coming in from far away: the plane is where it is going already, but the sky draws the world small and lets it grow, evenly to the eye, not evenly in miles: that would creep and then rush. It falls nose first, as a world always lies straight below, and levels out at the end
const FROM = 60, HIGHER = 30000, EASE = .15, REST = .35, coming = { t: 0, long: 0, y: 0, off: 0, wide: 0, small: 0, big: 0, q: new THREE.Quaternion() }, DOWN = new THREE.Quaternion() // FROM: how many times further off it starts, if it was a dot. HIGHER: what the plane itself still has to fall, so a station grows too. EASE, REST: how much of the way it takes to get growing, and to stop
const size = (r, far) => Math.tan(Math.asin(r / far) / 2)
export function come(f, long, seen = Infinity) { // seen: how far off, middle to middle, it was drawn before
  const up = aloft(f.pos.y), wide = up ? LUNE : 900000, off = wide + f.pos.y - (up ? MOON : 0); warp.held = true
  Object.assign(coming, { t: 0, long, y: f.pos.y, off, wide, small: size(wide, Math.max(off, Math.min(seen, off * FROM))), big: size(wide, off) }); coming.q.copy(f.q); stepCome(0, f)
}
export const stay = () => { coming.long = far.back.value = 0; warp.held = false } // whatever else happens to them on the way
export function stepCome(dt, f) { // true while it does the flying
  const c = coming; if (!c.long) return false
  c.t += dt; const u = Math.min(1, c.t / c.long), k = (1 - u) ** 2, fall = HIGHER * k * k, v = 1 / (1 - (EASE + REST) / 2), part = u < EASE ? v * u * u / EASE / 2 : u < 1 - REST ? v * (u - EASE / 2) : 1 - v * k / REST / 2
  far.back.value = Math.max(0, c.wide / Math.sin(2 * Math.atan(c.small + (c.big - c.small) * part)) - c.off - fall); f.pos.y = c.y + fall
  f.q.copy(c.q).multiply(DOWN.setFromAxisAngle(a.set(1, 0, 0), -(Math.PI / 2 + Math.asin(clamp(nose.set(0, 0, -1).applyQuaternion(c.q).y, -1, 1))) * (1 - smoothstep(u, .5, 1)))); f.flat.copy(f.q)
  f.vel.copy(nose.set(0, 0, -1).applyQuaternion(f.q)).multiplyScalar(f.speed = 600 + 5400 * k); f.space = true; if (u === 1) coming.long = far.back.value = 0; return true
}

// The rings. Each has four arms that lie along inside the body, swing out like legs, and unfold three links to either side until the ends meet
const R = 7.35, ARMS = 4, LINKS = 3, TURN = Math.PI / ARMS / LINKS, LONG = 2 * R * Math.tan(TURN / 2), N = 2 * ARMS * LINKS * 2, ease = v => v * v * (3 - 2 * v)
const slot = (n, geo, mat) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.userData.gear = true; m.visible = false; return m }
const link = new Build().slab([[-.5, -.8], [.5, -.8], [.5, .8], [-.5, .8]], 0, 1, 0xe6e9f2, 0x303048).slab([[-.52, -.5], [-.3, -.5], [-.3, .5], [-.52, .5]], .02, 1.04, 0x303048).slab([[.3, -.82], [.42, -.82], [.42, .82], [.3, .82]], 0, 1.06, 0xa4abc2).mesh().geometry
const leg = new Build().slab([[-.5, 0], [.5, 0], [.5, 1], [-.5, 1]], 0, 1, 0xa4abc2, 0x474a68).mesh().geometry, mat = makeMat(0xffffff), run = { t: { value: 0 }, k: { value: 0 } }
const band = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: run, vertexShader: 'varying float v;void main(){v=float(gl_InstanceID)+position.x;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
  fragmentShader: `uniform float t,k;varying float v;${NOISE}\nvoid main(){float w=fract(v/6.-t);gl_FragColor=vec4(w<.2+k*.7?(k>.7?hex(0xfffdf5):hex(0x7fe8ff)):mix(hex(0x1c2850),hex(0x34a0c0),k),1.);}` })
const links = slot(N, link, mat), legs = slot(ARMS * 2, leg, mat), lights = slot(N, new THREE.PlaneGeometry(1, .8).rotateX(Math.PI / 2), band)
const m = new THREE.Matrix4(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), e3 = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), p = new THREE.Vector3()
const bubble = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16).scale(9.4, 9.4, 11), new THREE.ShaderMaterial({ side: THREE.DoubleSide, depthWrite: false, uniforms: run, vertexShader: 'varying vec3 n,e,o;void main(){o=normalize(position);n=normalMatrix*normal;vec4 q=modelViewMatrix*vec4(position,1.);e=-q.xyz;gl_Position=projectionMatrix*q;}',
  fragmentShader: `uniform float t,k;varying vec3 n,e,o;${NOISE}\nvoid main(){float rim=1.-abs(dot(normalize(n),normalize(e))),s=smoothstep(.55,1.,rim)*.75+step(.96,fract(o.z*3.-t))*.35;if(o.z>k*2.4-1.2||bayer(gl_FragCoord.xy)>s)discard;gl_FragColor=vec4(o.z<0.?hex(0xbfffe0):hex(0xff8a70),1.);}` })); bubble.visible = false; bubble.renderOrder = 2
// The Shrike has no rings: a door in each side lets out a stack of five blades, which swings round and spreads into a fan
const FAN = 5, SHRIKE = 34, blade = new Build().slab([[0, -.3], [5.6, -.62], [6.5, -.2], [6.5, .2], [5.6, .62], [0, .3]], 0, .16, 0xc3c9cd, 0x949ca5).slab([[.8, -.12], [5.2, -.2], [5.2, .2], [.8, .12]], .03, .2, 0x222c52).slab([[5.5, -.66], [6.6, -.22], [6.6, .22], [5.5, .66], [5.8, 0]], 0, .2, 0x23242e).mesh().geometry.rotateX(Math.PI / 2)
const hot = band.clone(); hot.uniforms = run; hot.fragmentShader = band.fragmentShader.replace('0x7fe8ff', '0xf0b0ff').replace('0x1c2850', '0x2a1c50').replace('0x34a0c0', '0x9a4ad0')
const blades = slot(FAN * 2, blade, mat), edges = slot(FAN * 4, new THREE.PlaneGeometry(4.6, .44).translate(3.2, 0, 0), hot), B = new THREE.Matrix4(), M2 = new THREE.Matrix4()
let ringed = null, fanned = null
export function setupWarp(o, shrike) { ringed = o; fanned = shrike; o.add(links, legs, lights, bubble); shrike.add(blades, edges) }
function spread(out) {
  const swing = ease(clamp(out / .5, 0, 1)), open = ease(clamp((out - .4) / .6, 0, 1)); let n = 0, l = 0
  for (const s of [1, -1]) for (let i = 0; i < FAN; i++) {
    B.makeRotationY(-Math.PI / 2 - s * (-Math.PI / 2 + .3) * swing).setPosition(s * (1.7 + swing * .7), .1, -1.4 + swing * 2.2); m.makeRotationZ((i - (FAN - 1) / 2) * .46 * open).setPosition(0, 0, (i - 2) * .05); B.multiply(m); blades.setMatrixAt(n++, B)
    for (const side of [-.26, .26]) edges.setMatrixAt(l++, m.copy(B).multiply(M2.makeRotationY(side > 0 ? 0 : Math.PI).setPosition(side > 0 ? 0 : 6.4, 0, side)))
  }
  blades.instanceMatrix.needsUpdate = edges.instanceMatrix.needsUpdate = true
}
function pose(f) {
  const out = warp.out, fan = f.ride === SHRIKE, on = out > 0 && !fan; blades.visible = edges.visible = out > 0 && fan; if (blades.visible) spread(out); { const o = fan ? fanned : ringed; if (bubble.parent !== o) o.add(bubble) }
  links.visible = legs.visible = lights.visible = on; bubble.visible = !timey(f) && (warp.spin > .55 || !!warp.stage); if (!on) return
  const swing = ease(clamp(out / .45, 0, 1)) * Math.PI / 2, fold = clamp((out - .38) / .62, 0, 1), L = 2.4 + (R - 2.4) * ease(clamp((out - .12) / .4, 0, 1)), fat = .16 + .74 * ease(fold); let n = 0, l = 0
  for (const z of [-2.5, 2.1]) for (let i = 0; i < ARMS; i++) {
    const g = (i + .5) / ARMS * Math.PI * 2, c = Math.cos(g), s = Math.sin(g), back = z < 0 ? 1 : -1; e1.set(c * Math.sin(swing), s * Math.sin(swing), back * Math.cos(swing)); e2.set(-s, c, 0); e3.crossVectors(e1, e2)
    m.makeBasis(X.copy(e2).multiplyScalar(.12 + fat * .3), Y.copy(e3).multiplyScalar(.12 + fat * .4), q.copy(e1).multiplyScalar(L)).setPosition(0, .15, z); legs.setMatrixAt(l++, m)
    for (const side of [-1, 1]) { let u = L, v = 0
      for (let j = 0; j < LINKS; j++) { // folded they lie to and fro along the leg, thin; open they go on round the circle
        const k = ease(clamp(fold * 1.7 - j * .35, 0, 1)), A = (j % 2 ? 0 : Math.PI) * (1 - k) + (Math.PI / 2 + TURN * (j + .5)) * k, x = Math.cos(A), y = Math.sin(A) * side, len = LONG * (.8 + .2 * k)
        X.copy(e1).multiplyScalar(x).addScaledVector(e2, y); Y.copy(e1).multiplyScalar(-y).addScaledVector(e2, x); p.set(0, .15, z).addScaledVector(e1, u + x * len / 2).addScaledVector(e2, v + y * len / 2); q.copy(e3)
        m.makeBasis(a.copy(X).multiplyScalar(len * 1.03), Y.clone().multiplyScalar(fat), q.multiplyScalar(fat)).setPosition(p); links.setMatrixAt(n, m)
        p.addScaledVector(Y, side * .53 * fat); m.setPosition(p); lights.setMatrixAt(n++, m); u += x * len; v += y * len
      } }
  }
  links.instanceMatrix.needsUpdate = legs.instanceMatrix.needsUpdate = lights.instanceMatrix.needsUpdate = true
}

// On the way every star is wrapped round: ahead they bunch together and go green and white, behind they stretch and go red
const round = { t: { value: 0 }, k: { value: 0 }, ahead: { value: new THREE.Vector3() }, side: { value: new THREE.Vector3() }, raw: { value: 0 } }
const veil = new THREE.Mesh(new THREE.SphereGeometry(1400, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: round, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform float t,k,raw;uniform vec3 ahead,side;varying vec3 d;${NOISE}
  void main(){vec3 n=normalize(d),up=cross(ahead,side);float c=clamp(dot(n,ahead),-1.,1.),g=acos(c);if(g>k*3.3)discard;
    g=max(0.,g+raw*(vn(vec2(dot(n,side)*5.+t*3.,dot(n,up)*5.-t*7.))-.5)*.1);float e=2.*atan(tan(min(g,3.1)*.5)*3.2),az=atan(dot(n,up),dot(n,side))/6.2832+.5,r=0.;vec3 q=hex(0x0b0a16);
    for(int i=0;i<2;i++){float w=i<1?170.:90.,s=floor(az*w),h=hs(vec2(s,float(i)*7.+3.)),v=e*(1.1+h*.9)-t*(1.1+h)+h*9.,f=fract(v),len=mix(.05,.7,smoothstep(.4,2.8,e));
      if(hs(vec2(s,floor(v)))>.45&&f<len&&abs(fract(az*w)-.5)<mix(.34,.2,smoothstep(.5,3.,e)))q=e<1.5?(h>.5?hex(0xfffdf5):hex(0xbfffe0)):e<2.5?hex(0xcbe8ff):h>.5?hex(0xe07060):hex(0x9a3a4a);}
    float glow=smoothstep(.24,.03,g);if(bayer(gl_FragCoord.xy)<glow)q=g<.05?hex(0xfffdf5):raw>.5?hex(0xffc860):hex(0x86f0a8);
    if(raw>.5&&raw<1.5&&g>=.05)q=q.r+q.g+q.b<.1?hex(0x241226):g>.4&&hs(vec2(floor(az*70.),floor(t*24.)))>.93?hex(0xfffdf5):q.b>q.r*1.2?hex(0xe89aae):hex(0xf0a050);if(raw>1.5){float z=fract(1.2/(g+.08)-t*4.),j=vn(vec2(az*40.,g*9.-t*11.));q=g<.12?hex(0xfffdf5):z<.14+j*.1?hex(0x9fdcff):abs(vn(vec2(az*24.+floor(t*18.)*7.,g*4.))-.5)<.025?hex(0xfffdf5):mix(hex(0x0b0a16),hex(0x2a4a9a),step(.6,j));}if(abs(g-k*3.3)<.05&&k<1.)q=hex(0x7fe8ff);gl_FragColor=vec4(q,1.);}` }))
veil.frustumCulled = false; veil.visible = false; veil.renderOrder = 1; scene.add(veil)
export function showWarp(f, now, shown) {
  const w = warp; run.t.value = now * (.4 + w.spin * 3) % 60; run.k.value = w.stage ? 1 : w.spin; pose(f); veil.visible = shown && !!w.stage; if (!veil.visible) return
  round.t.value = w.t; round.raw.value = timey(f) ? 2 : +crude(f); round.k.value = Math.min(1, smoothstep(w.t, 0, SHUT), 1 - smoothstep(w.t, WAY - IN + .15, WAY - IN + .15 + SHUT)); round.ahead.value.set(0, 0, -1).applyQuaternion(f.q); round.side.value.set(1, 0, 0).applyQuaternion(f.q); veil.position.copy(camera.position)
}

// Where to point, and how far the rings are up. No words but the name: a ring that fills says the rest
export function drawWarp(f, touch, shown) {
  warp.dot = null; if (!shown || !warp.to || warp.stage || !hasDrive(f) || f.landed || !f.space || !within(f, warp.to.id)) return
  drawCourse(f, touch, heading(), label(warp.to), warp.spin, warp.lined)
}
// A place in the sky that a course is set for, burn.js has them too. d: which way it lies, s: its name, part: how far the ring is filled, lined: the nose is on it. An arrow at the edge while it is out of the picture
export function drawCourse(f, touch, d, s, part, lined) {
  const k = touch ? 2 : 1, up = W < H, v = toScreen(a.copy(camera.position).addScaledVector(d, 900)), col = lined ? '#86f0a8' : '#e8b050', g = hudParts.g
  a.copy(camera.position).addScaledVector(d, 900).applyMatrix4(camera.matrixWorldInverse); const seen = a.z < 0 && v.x > 14 && v.x < W - 14 && v.y > 14 && v.y < H - 14, name = (x, y) => { const z = s.length * 2 * k + 3; g.save(); g.translate(clamp(x, z, W - z), y); g.scale(k, k); text(s, 0, 0, col, 1, true); g.restore() }
  warp.nose = null; if (!warp.seat) { // from outside the plane sits well below where its nose points, so that gets a mark of its own: bring the two together
    q.set(0, 0, -1).applyQuaternion(f.q); const n = toScreen(a.copy(camera.position).addScaledVector(q, 900)), x = Math.round(n.x), y = Math.round(n.y)
    if (q.dot(camera.getWorldDirection(a)) > 0) { warp.nose = [x, y]; for (const [u, w] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { const e = 3 * k, l = 4 * k; px(x + (u > 0 ? e : u < 0 ? -e - l : 0), y + (w > 0 ? e : w < 0 ? -e - l : 0), u ? l : k, w ? l : k, col) } }
  }
  if (seen) {
    const x = Math.round(v.x), y = Math.round(v.y), r = 8 * k; warp.dot = [x, y]; for (let i = 0; i < 28; i++) { const e = i / 28 * Math.PI * 2, on = i / 28 < part; if (on || i % 2) px(Math.round(x + Math.sin(e) * r), Math.round(y - Math.cos(e) * r), on ? k + 1 : k, on ? k + 1 : k, on ? '#fffdf5' : col) }
    disc(x, y, k, '#fffdf5'); name(x, y + r + 4 * k)
  } else {
    a.copy(camera.position).addScaledVector(d, 900).applyMatrix4(camera.matrixWorldInverse); const e = Math.atan2(-a.y, a.x), x = W / 2 + Math.cos(e) * (W / 2 - (up ? 34 : 85)), y = H / 2 - 10 + Math.sin(e) * (H / 2 - (up ? 170 : 74)); for (let i = 0; i < 9; i++) { const h = (8 - i) * .5; line(x + Math.cos(e) * i - Math.sin(e) * h, y + Math.sin(e) * i + Math.cos(e) * h, x + Math.cos(e) * i + Math.sin(e) * h, y + Math.sin(e) * i - Math.cos(e) * h, col) }
    name(x - Math.cos(e) * (s.length * 2 * k + 8), y - Math.sin(e) * 9 - 2)
  }
}
