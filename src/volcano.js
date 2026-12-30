// Volcano island: it always smokes a little, now and then it rumbles, and sometimes it erupts. When follows from the shared time alone, so a room needs no messages.
import * as THREE from 'three'
import { scene, camera, skyUniform, skyTime, NOISE, SKY } from './render.js'
import { hash, ss, VOLCANO as V } from './height.js'
import { lava } from './world.js'
import { fire, spark, chunksPool, jolt, hurt } from './fx.js'
import { hear } from './radio.js'
import * as sfx from './audio.js'

const EVERY = 660, LASTS = 80, HIGH = 1100, SEEN = 3300 // seconds, how tall the ash gets, and how far off things are really drawn: beyond that they are drawn smaller and closer, which looks the same
export const volcano = { hold: null, rest: false, out: 0, rumble: 0, felt: 0 } // hold: seconds into an eruption, for the tests and the daily jobs. rest: it carries on by itself from there. out, rumble: how hard, 0 to 1. felt: how much of the ash this player is in
export const eruptAt = now => { const n = Math.floor(now / EVERY); return volcano.hold ?? now - n * EVERY - 170 - hash(n % 9973, 230) * 220 } // seconds since the last or until the next one

const far = `vec3 v=p-cameraPosition;vD=length(v);vP=v;gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+v*min(1.,${SEEN}./vD),1.);`
const uniforms = { sky: skyUniform, time: skyTime, k: { value: 0 }, tall: { value: 0 } }
const ash = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 18, 26, true).translate(0, .5, 0), new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms,
  vertexShader: `uniform float time,k,tall;varying vec3 vP;varying vec2 vU;varying float vD;${NOISE}void main(){
    float u=position.y,y=u*tall,a=uv.x*6.2832,r=(16.+26.*k)+u*(60.+130.*k)+k*150.*smoothstep(.6,1.,u);
    r*=.72+.56*vn(vec2(sin(a)*1.4+3.,y*.012-time*(.22+.5*k)+cos(a)*1.4));
    vec3 p=vec3(position.x*r+u*u*tall*.34,y+${V.lake}.,position.z*r-u*u*tall*.12)+vec3(${V.x}.,0.,${V.z}.);vU=vec2(uv.x,u);${far}}`,
  fragmentShader: `uniform float time,k,tall;varying vec3 vP;varying vec2 vU;varying float vD;${NOISE}${SKY}void main(){
    float b=bayer(gl_FragCoord.xy),y=vU.y*tall,puff=vn(vec2(vU.x*9.,y*.02-time*(.3+.6*k)))*.6+vn(vec2(vU.x*21.,y*.05-time*(.5+k)))*.4;
    if(b>(.3+.95*k)*(1.-smoothstep(.55,1.,vU.y))*(.55+puff))discard;
    vec3 v=vP/vD,c=mix(mix(hex(0x817275),hex(0xb39ca5),step(.5,puff+(b-.5)*.3)),mix(hex(0x333045),hex(0x686077),step(.5,puff+(b-.5)*.3)),k)*sky[12].y;
    c=mix(c,hex(0xe0603c),k*smoothstep(.16,0.,vU.y)*step(.42,puff));
    gl_FragColor=vec4(bank(mix(c,skyCol(v),smoothstep(700.,9500.,vD)*.8),v,vD),1.);}` }))
// The mountain itself from further away than land is drawn, so there is something under the smoke. Its foot melts into the haze, like the sea around it
const cone = new THREE.Mesh(new THREE.LatheGeometry([[640, -20], [430, 30], [290, 105], [190, 205], [120, 305], [80, 385], [60, 360]].map(q => new THREE.Vector2(...q)), 20), new THREE.ShaderMaterial({ uniforms,
  vertexShader: `varying vec3 vP;varying float vD,vY;void main(){vY=position.y;vec3 p=position+vec3(${V.x}.,0.,${V.z}.);${far}}`,
  fragmentShader: `varying vec3 vP;varying float vD,vY;${NOISE}${SKY}void main(){if(bayer(gl_FragCoord.xy)<smoothstep(230.,30.,vY)*1.05*smoothstep(2700.,3600.,vD))discard;vec3 v=vP/vD;gl_FragColor=vec4(bank(mix(sky[5]*.8,skyCol(v),smoothstep(2000.,9500.,vD)*.6+.4),v,vD),1.);}` }))
for (const o of [ash, cone]) { o.frustumCulled = o.visible = false; scene.add(o) }

let beat = 0, burn = 0
const R = a => (Math.random() - .5) * 2 * a, at = new THREE.Vector3()
export const calmVolcano = () => { ash.visible = cone.visible = false; volcano.felt = 0 }
export function stepVolcano(now, dt, p, feel = true) { // feel: false in a replay, where nobody is shaken
  if (volcano.rest && (volcano.hold += dt) > LASTS + 150) { volcano.hold = null; volcano.rest = false }
  const t = eruptAt(now), d = Math.hypot(p.x - V.x, p.z - V.z), c = camera.position, look = Math.hypot(c.x - V.x, c.z - V.z)
  const k = volcano.out = ss(0, 5, t) * (1 - ss(LASTS - 14, LASTS, t)); volcano.rumble = Math.max(k, ss(-40, -4, t) * .6 * (t < 0))
  lava.value.set(ss(2, LASTS * .8, t), ss(0, 4, t) * (1 - ss(LASTS + 20, LASTS + 150, t)))
  ash.visible = d < 9500; cone.visible = d < 9500 && d > 2300
  uniforms.k.value = Math.max(k, volcano.rumble * .5); uniforms.tall.value = 330 + (HIGH - 330) * ss(0, 16, t) * (1 - ss(LASTS - 8, LASTS + 40, t))
  volcano.felt = 0; if (d > 3000 || !volcano.rumble) return
  if ((beat -= dt) <= 0) { beat = (k ? .5 : 1.3) + Math.random(); const loud = (k ? 1 : .5) * Math.max(0, 1 - d / 2600); if (loud > .05) { sfx.quake(at.set(V.x, V.top, V.z), k ? 1 : .5); if (feel) jolt(.9 * loud * loud) } }
  if (k > .2 && look < 2600) { // glowing rocks in long arcs, and fire at the rim
    if (Math.random() < .55 * k) { const a = Math.random() * 6.283, o = 18 + Math.random() * 60, up = 70 + Math.random() * 75; spark(V.x + R(30), V.top - 20, V.z + R(30), Math.sin(a) * o, up, Math.cos(a) * o, { size: 2.5 + Math.random() * 4, life: 7, color: Math.random() < .5 ? 0xf08a50 : 0xe0603c, g: 26, spin: 4 }) }
    if (Math.random() < .12 * k) { const a = Math.random() * 6.283; chunksPool.add(V.x, V.top, V.z, Math.sin(a) * 45, 95 + Math.random() * 40, Math.cos(a) * 45, { size: 5 + Math.random() * 4, life: 9, color: 0x3a3042, g: 28, trail: true }) }
    if (Math.random() < .5 * k) fire(V.x + R(34), V.lake + 16 + Math.random() * 40, V.z + R(34), 14, 30 + Math.random() * 26, 1.3)
  }
}
// Through the ash of an eruption: hot air throws the jet up and the hull suffers. Returns how hard
export function scorch(f, dt) {
  const u = (f.pos.y - V.lake) / uniforms.tall.value, k = volcano.out; if (k < .05 || u < 0 || u > 1) return 0
  const bend = u * u * uniforms.tall.value, x = f.pos.x - V.x - bend * .34, z = f.pos.z - V.z + bend * .12, r = 42 + u * 190
  const s = volcano.felt = k * ss(1, .5, Math.hypot(x, z) / r); if (s < .02) return 0
  f.vel.y += 70 * s * (1 - u * .6) * dt; if ((burn -= s * dt) <= 0) { burn = .7; hurt(5, f, at.copy(f.pos).setY(f.pos.y - 5)) } hear('ash'); return s
}
