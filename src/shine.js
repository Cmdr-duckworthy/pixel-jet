// Small lights: lamps on the wingtips, a landing light, the glow of the burner on the ground at night, the sun that flashes off the wings and in the lens, and the jet's shadow on the clouds.
// air.js calls stepShine() once per step. What shaders need goes into `flare`, `lamp`, `shaft` and `glory`
import * as THREE from 'three'
import { scene, camera, clock, flare, lamp, passes, shaft, skyUniform, NOISE, SUN, W, H } from './render.js'
import { HIGH, JETS, burn } from './flight.js'
import { detail, ground } from './world.js'
import { glory } from './clouds.js'
import { muzzle } from './fx.js'

const v = new THREE.Vector3(), w = new THREE.Vector3(), sun = new THREE.Vector3(), { clamp } = THREE.MathUtils
const OLD = [JETS[23], JETS[24]] // nobody had lamps on a Sopwith Camel or a Gee Bee
const N = 4, at = new THREE.BufferAttribute(new Float32Array(N * 3), 3), tone = new THREE.BufferAttribute(new Float32Array(N * 4), 4) // left tip, right tip, tail, the flash of the sun. tone: colour and size
const points = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', at).setAttribute('tone', tone), new THREE.ShaderMaterial({ depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, // like the vapour in jet.js: no ink outline round every speck
 
  vertexShader: `attribute vec4 tone;varying vec4 c;void main(){c=tone;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_Position.z-=.6*gl_Position.w/max(gl_Position.w,1.);gl_PointSize=tone.a;}`,
  fragmentShader: `varying vec4 c;${NOISE}void main(){vec2 p=abs(gl_PointCoord-.5)*c.a;float d=length(p),core=min(1.8,c.a*.3),cross=min(p.x,p.y);
    if(d>core&&bayer(gl_FragCoord.xy)>.55*pow(1.-min(1.,d/(c.a*.5)),1.5)&&!(c.a>24.&&cross<.6&&d<c.a*.42))discard;gl_FragColor=vec4(d<core*.6&&c.a>12.?vec3(1.):c.rgb,1.);}` }))
points.frustumCulled = points.visible = false; points.renderOrder = 3; scene.add(points)
const RED = [1, .05, .03], GREEN = [.05, .9, .25], WHITE = [1, .95, .85]

export const shine = { points, lit: false, glint: 0, flash: 0 }
let me = null, inside = false, fresh = 0, away = 9, was = 0
export function stepShine(f, alive, seat) {
  me = alive ? f : null; inside = seat; fresh = 3; flare[11] = lamp[3] = 0
  const s = f.spec; if (!alive || detail.saver || clock.dark < .3 || f.tank || s.foot || s.ship || f.pos.y > HIGH) return
  const up = f.pos.y - Math.max(0, ground(f.pos.x, f.pos.z)), ab = Math.max(0, burn(f) - .75) * 4
  if (ab > 0 && up < 130 && !s.prop && !s.dry && !(f.cut > 0)) { v.set(0, -1, 12).applyQuaternion(f.q).add(f.pos); flare.set([v.x, v.y, v.z, 95 * ab * clock.dark * (.93 + Math.random() * .07)], 8) }
  if (muzzle.k > .05 && up < 150) { v.set(0, -2, -12).applyQuaternion(f.q).add(f.pos); flare.set([v.x, v.y, v.z, Math.max(flare[11], 70 + 110 * muzzle.k)], 8) } // and the flash of the guns
  if (f.gear > .5 && up < 220 && !s.rocket && !OLD.includes(s)) { v.set(0, 0, -5).applyQuaternion(f.q).add(f.pos); w.set(0, -.13, -1).normalize().applyQuaternion(f.q); lamp.set([v.x, v.y, v.z, 280, w.x, w.y, w.z, clock.dark * 2.4]) }
}
passes.push(level => {
  const s = skyUniform.value, dt = clamp(clock.t - was, 0, .1), low = camera.position.y < HIGH; was = clock.t; camera.updateMatrixWorld(); if (fresh-- <= 0) me = null
  // the lens: once, when the sun comes into the picture
  const sunny = low && s[31] > -.02 && clock.storm < .4 && !detail.calm && !detail.saver && level < 2; let seen = false
  if (sunny) { sun.set(s[30], s[31], s[32]); v.copy(sun).transformDirection(camera.matrixWorldInverse); if (v.z < -.1) { v.applyMatrix4(camera.projectionMatrix); seen = Math.abs(v.x) < .92 && Math.abs(v.y) < .92 } }
  if (seen && away > 1.5 && me) shine.glint = 1
  away = seen ? 0 : away + dt; shine.glint = seen ? Math.max(0, shine.glint - dt / .9) : 0; shaft.w = shine.glint; if (seen && shine.glint) { shaft.x = (v.x * .5 + .5) * W; shaft.y = (v.y * .5 + .5) * H }
  glory.at.value.w = 0; points.visible = false; if (!me || me.tank || me.spec.foot || me.spec.ship || me.spec.car || me.spec.rocket) return
  const f = me, tip = f.spec.tip, dark = Math.max(clock.dark, clock.storm * .8); if (!tip || !low) return
  if (!detail.saver && clock.dark < .4 && clock.storm < .4 && f.pos.y > 380) { glory.at.value.set(...f.pos, (1 - clock.dark * 2) * (1 - clock.storm)); glory.right.value.set(1, 0, 0).applyQuaternion(f.q); glory.ahead.value.set(0, 0, -1).applyQuaternion(f.q) }
  if (inside) return
  const k = clamp(camera.projectionMatrix.elements[5] * H / 2 / camera.position.distanceTo(f.pos), .5, 8), on = dark > .3 && !OLD.includes(f.spec) && !(f.cut > 0), beat = clock.t % 1.3, strobe = on && !detail.calm && (beat < .07 || beat > .16 && beat < .23)
  const end = f.spec.sweep ? tip.map((n, i) => n + (f.spec.sweep[i] - n) * (f.wings ?? 0)) : tip
  // flat metal: it flashes for the moment in which it throws the sun straight at whoever looks
  w.copy(camera.position).sub(f.pos).normalize().add(SUN).normalize(); v.set(0, 1, 0).applyQuaternion(f.q); const hit = low && clock.dark < .5 && clock.storm < .4 && !detail.calm ? Math.max(0, (Math.abs(w.dot(v)) - .985) / .015) : 0; shine.flash = hit
  points.visible = (shine.lit = on) || hit > 0; if (!points.visible) return
  points.position.copy(f.pos); points.quaternion.copy(f.q)
  const lamps = (i, x, y, z, c, size) => { at.setXYZ(i, x, y, z); tone.setXYZW(i, ...c, size) }, size = clamp(k * 2, 5, 12)
  lamps(0, -end[0] - .1, end[1], end[2], strobe ? WHITE : RED, on ? strobe ? size * 1.9 : size : 0); lamps(1, end[0] + .1, end[1], end[2], strobe ? WHITE : GREEN, on ? strobe ? size * 1.9 : size : 0)
  lamps(2, 0, .3, Math.max(4.5, end[2] + 2), WHITE, on ? size * .7 : 0); lamps(3, 1.3, .3, 0, WHITE, hit > 0 ? clamp(k * 6, 26, 46) * (.5 + hit * .5) : 0); at.needsUpdate = tone.needsUpdate = true
})
