import * as THREE from 'three'
import { scene, NOISE } from './render.js'
import { surface, solid } from './world.js'
// Where a stick of bombs dropped right now would land, drawn on the ground as wide as the blasts reach.
export const FALL = 45, COUNT = 8, GAP = .11 // pull on a bomb, bombs in a stick, seconds between them
export const CHUTE = { free: 1.1, sink: 52 } // the one bomb with a parachute: seconds before it opens, how fast it comes down under it
export function chuted(v, age, dt) { if (age < CHUTE.free) { v.y -= FALL * dt; return } const k = Math.min(1, 1.3 * dt); v.x -= v.x * k; v.z -= v.z * k; v.y += (-CHUTE.sink - v.y) * k }
const p = new THREE.Vector3(), v = new THREE.Vector3(), first = new THREE.Vector3(), last = new THREE.Vector3(), way = new THREE.Vector3()
function land(f, late, out, chute) { // straight on for `late` seconds, then falling
  p.copy(f.pos).addScaledVector(f.vel, late); v.copy(f.vel)
  if (chute) { for (let i = 0; i < 900; i++) { chuted(v, i / 10, .1); p.addScaledVector(v, .1); if (solid(p.x, p.y, p.z)) { out.copy(p); return true } } return }
  for (let i = 0; i < 480; i++) { v.y -= FALL / 60; p.addScaledVector(v, 1 / 60); if (solid(p.x, p.y, p.z)) { out.copy(p); return true } }
}
const NU = 30, NV = 8, g = new THREE.PlaneGeometry(1, 1, NU, NV), size = { value: new THREE.Vector2() }
const mark = new THREE.Mesh(g, new THREE.ShaderMaterial({
  side: THREE.DoubleSide, depthTest: false, depthWrite: false, uniforms: { size }, // painted over the ground and buildings, under everything with a higher renderOrder: vehicles, smoke, rubble
  vertexShader: 'attribute vec2 at;varying vec2 a;void main(){a=at;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform vec2 size;varying vec2 a;${NOISE}
  void main(){
    float R=size.y,h=size.x*.5,x=a.x-h,w=max(2.6,1.6*length(fwidth(a)));
    float d=length(vec2(max(abs(x)-(h-R),0.),a.y)),c=length(vec2(x,a.y));
    if(d>R)discard;
    vec3 k=hex(0xffe9a0);
    if(d>R-w)k=hex(0xe0603c);                                        // as far as the blasts reach
    else if(abs(c-R*.62)<w*.5||c<w*1.1)k=hex(0xfffdf5);              // bullseye in the middle of the stick
    else if(min(abs(x),abs(a.y))<w*.4&&c>R*.62&&c<R*.62+R*.3)k=hex(0xfffdf5);
    else if(bayer(gl_FragCoord.xy)>.24)discard;                      // light tint, the ground stays visible
    else k=hex(0xe08a35);
    gl_FragColor=vec4(k,1.);}`,
}))
g.setAttribute('at', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); mark.frustumCulled = false; mark.visible = false; mark.renderOrder = 1; scene.add(mark)
export const sight = { on: false, p: new THREE.Vector3(), r: 0, first, last }
export function aimBombs(f, r, count = COUNT, chute) { // r 0: put away
  sight.on = r > 0 && !!land(f, 0, first, chute) && (count < 2 ? !!last.copy(first) : !!land(f, GAP * (count - 1), last)); mark.visible = sight.on; if (!sight.on) return
  way.subVectors(last, first).setY(0); const l = way.length(); if (l > .01) way.divideScalar(l); else way.set(Math.sin(f.yaw ?? 0), 0, -1)
  size.value.set(l + r * 2, r); sight.r = r; sight.p.lerpVectors(first, last, .5)
  const pos = g.attributes.position, at = g.attributes.at
  for (let j = 0, n = 0; j <= NV; j++) for (let i = 0; i <= NU; i++, n++) {
    const a = i / NU * size.value.x, b = (j / NV * 2 - 1) * r, x = first.x + way.x * (a - r) - way.z * b, z = first.z + way.z * (a - r) + way.x * b
    pos.setXYZ(n, x, surface(x, z, first.y) + 1.5, z); at.setXY(n, a, b)
  }
  pos.needsUpdate = at.needsUpdate = true
}
