// Wilder weather: whirlwinds out at sea, fog banks on low ground and northern lights. When and where follows from the shared time, like the storms, so a room needs no messages.
import * as THREE from 'three'
import { scene, camera, clock, skyUniform, skyTime, NOISE, SKY, FOG } from './render.js'
import { hash, height, baseDist, CARRIER } from './height.js'
import { stormAt } from './storm.js'
import { spray } from './fx.js'
import { hear } from './radio.js'

const ease = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x) }, swell = (t, lasts, slow) => ease(t / slow) * ease((lasts - t) / slow)
export const wild = { hold: {}, spout: null, fog: null, near: 0 } // hold: { spout: [x, z], fog: [x, z], lights: 0 to 1 } fixes them for the tests. near: how much of the whirlwind this player feels, 0 to 1
const offCarrier = (x, z, d) => Math.hypot(x - CARRIER.x, z - CARRIER.z) > d

// Each square of the map may get one of a kind for each stretch of time, somewhere it fits. Worked out once, then only the closest matters
function patches(EVERY, CELL, seed, chance, fits, drift) {
  let was = '', list = [], then = -1, odds = 0; const known = new Map()
  const one = (n, i, j) => { // the one of this square, if it has any
    if (n !== then) { then = n; known.clear(); odds = chance(n * EVERY) }
    const id = i + ',' + j, k = n % 9973; if (known.has(id)) return known.get(id); let o = null
    if (hash(i, j, k + seed) < odds) for (let m = 0; m < 6 && !o; m++) {
      const x = (i + hash(i * 7 + m, j, k + seed + 1)) * CELL, z = (j + hash(i, j * 7 + m, k + seed + 2)) * CELL, w = hash(i, j, k + seed + 3) * 6.283, vx = Math.sin(w) * drift, vz = Math.cos(w) * drift
      if ([0, .5, 1].every(u => fits(x + vx * EVERY * u, z + vz * EVERY * u))) o = { x, z, vx, vz, id: hash(i, j, k + seed + 4) }
    }
    known.set(id, o); return o
  }
  const nearest = (now, p) => {
    const n = Math.floor(now / EVERY), a = Math.floor(p.x / CELL), b = Math.floor(p.z / CELL), t = now - n * EVERY, key = n + ',' + a + ',' + b
    if (key !== was) { was = key; list = []; for (let i = a - 1; i < a + 2; i++) for (let j = b - 1; j < b + 2; j++) { const o = one(n, i, j); if (o) list.push(o) } }
    let best = null, d = 1e9
    for (const o of list) { const e = Math.hypot(o.x + o.vx * t - p.x, o.z + o.vz * t - p.z); if (e < d) { d = e; best = o } }
    return best && { x: best.x + best.vx * t, z: best.z + best.vz * t, id: best.id, t, d }
  }
  nearest.within = (now, x0, z0, x1, z1) => { // all of them on a piece of the map
    const n = Math.floor(now / EVERY), t = now - n * EVERY, out = [], far = drift * EVERY
    for (let i = Math.floor((x0 - far) / CELL); i <= (x1 + far) / CELL; i++) for (let j = Math.floor((z0 - far) / CELL); j <= (z1 + far) / CELL; j++) { const o = one(n, i, j); if (o) { const x = o.x + o.vx * t, z = o.z + o.vz * t; if (x > x0 && x < x1 && z > z0 && z < z1) out.push({ x, z, t }) } }
    return out
  }
  return nearest
}
export const spoutAt = patches(300, 4200, 500, t => [40, 150, 260].some(s => stormAt(t + s) > .5) ? .45 : .12, (x, z) => height(x, z) < -8 && offCarrier(x, z, 800), 5)
export const fogAt = patches(480, 3600, 600, () => .3, (x, z) => height(x, z) < 45 && baseDist(x, z) > 1100 && offCarrier(x, z, 1200), 1.5) // never over an airstrip or the carrier
export const lightsAt = now => hash(Math.floor(now / 360) % 9973, 11) < .5 ? swell(now % 360, 360, 40) : 0 // about every other night

const TOP = 520, REACH = 170 // up into the clouds, and how far from the middle it pulls
const bend = (y, t, id) => [Math.sin(y * .006 + t * .5 + id * 9) * y * .12, Math.cos(y * .0047 + t * .37 + id * 5) * y * .1] // the shader below does the same
const funnel = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 14, 22, true).translate(0, .5, 0), new THREE.ShaderMaterial({
  side: THREE.DoubleSide, uniforms: { sky: skyUniform, time: skyTime, at: { value: new THREE.Vector3() }, k: { value: 0 }, t: { value: 0 }, id: { value: 0 } },
  vertexShader: `uniform vec3 at;uniform float t,id,k;varying vec3 vP;varying vec2 vU;void main(){
    float y=position.y*${TOP}.,r=(7.+4.*sin(y*.03-t*3.)+95.*pow(position.y,2.6)+16.*exp(-y*.07))*(.35+.65*k);
    vec3 p=vec3(position.x*r+sin(y*.006+t*.5+id*9.)*y*.12,y,position.z*r+cos(y*.0047+t*.37+id*5.)*y*.1)+at;
    vU=vec2(uv.x,position.y);vP=p-cameraPosition;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  fragmentShader: `uniform float time,k;varying vec3 vP;varying vec2 vU;${NOISE}${SKY}void main(){
    float turn=abs(fract(vU.x*3.+vU.y*5.-time*1.6)*2.-1.),d=length(vP),b=bayer(gl_FragCoord.xy); // bands that wind up it as it spins
    if(b>k*1.1*(1.-smoothstep(.72,1.,vU.y))*(.62+.5*turn)||vU.y<(1.-k)*.9)discard; // it grows down out of the clouds
    vec3 c=mix(hex(0x4c495d),hex(0x8b8396),step(.45,turn+(b-.5)*.4));c=mix(c,hex(0xdbd2d0),step(.86,turn)*.7+smoothstep(.08,0.,vU.y)*.6);
    vec3 v=vP/d;gl_FragColor=vec4(bank(mix(c*sky[12].y,skyCol(v),smoothstep(600.,2900.,d)*.92),v,d),1.);}`,
}))
funnel.frustumCulled = funnel.visible = false; scene.add(funnel)
const R = a => (Math.random() - .5) * 2 * a, out = skyUniform.value
export function calmWild() { funnel.visible = false; wild.spout = wild.fog = null; wild.near = out[42] = out[43] = 0 }

export function stepWild(now, dt, p) { // p: where this player is
  out[42] = wild.hold.lights ?? (clock.dark > 0 ? lightsAt(now) : 0)
  const f = wild.hold.fog ? { x: wild.hold.fog[0], z: wild.hold.fog[1], id: .3, t: 240, d: 0 } : fogAt(now, p); wild.fog = f && f.d < 3600 ? f : null
  out[43] = wild.fog ? 1 : 0
  if (wild.fog) {
    let inside = 0
    for (let i = 0; i < 4; i++) { const a = f.id * 40 + i * 2.1, l = i && 380 + hash(i, 1, 9) * 240; out.set([f.x + Math.sin(a) * l, f.z + Math.cos(a) * l * .7, i ? 260 + hash(i, f.id * 1e4 | 0, 9) * 260 : 460], 45 + i * 3); const [x, z, r] = out.subarray(45 + i * 3), c = camera.position; inside = Math.max(inside, 1 - ((c.x - x) / r) ** 2 - ((c.z - z) / r) ** 2 - (c.y / FOG) ** 2) }
    out[44] = .014 * swell(f.t, 480, 70) * (1 - .72 * ease(inside * 2.5)) // it thins out around whoever is in it, so nobody flies blind
  }
  const s = wild.hold.spout ? { x: wild.hold.spout[0], z: wild.hold.spout[1], id: .4, t: 150 } : spoutAt(now, p), u = funnel.material.uniforms
  wild.spout = null; if (s) { s.k = swell(s.t - 20, 260, 30); s.now = now % 6283; if (s.k > .02 && Math.hypot(s.x - p.x, s.z - p.z) < 3000) wild.spout = s }
  funnel.visible = !!wild.spout; if (!wild.spout) return
  u.at.value.set(s.x, 0, s.z); u.k.value = s.k; u.t.value = s.now; u.id.value = s.id
  if (s.k > .7 && Math.hypot(s.x - camera.position.x, s.z - camera.position.z) < 1800) { // spray torn off the sea, thrown round
    const a = Math.random() * 6.283, r = 14 + Math.random() * 16, x = Math.sin(a), z = Math.cos(a)
    spray(s.x + x * r, 2, s.z + z * r, z * 38 + R(5), 12 + Math.random() * 22, -x * 38 + R(5), { size: 4, end: 10, life: .9 + Math.random() * .6, color: Math.random() < .6 ? 0xf3f8f8 : 0xcfe0e4, g: 9, drag: .7, spin: 0 })
  }
}
const spin = new THREE.Quaternion(), NOSE = new THREE.Vector3(0, 0, 1)
export function swirl(f, dt) { // round, in and up: a plane that comes too close is flung out again, shaken but whole. Returns how hard
  const s = wild.spout; wild.near = 0; if (!s || f.pos.y > TOP) return 0
  const [bx, bz] = bend(f.pos.y, s.now, s.id), x = f.pos.x - s.x - bx, z = f.pos.z - s.z - bz, d = Math.hypot(x, z) || 1, k = s.k * ease(1 - d / REACH) * ease((TOP - f.pos.y) / 80); if (k < .01) return 0
  wild.near = k; f.vel.x += (z * 75 - x * 25) / d * k * dt; f.vel.z += (-x * 75 - z * 25) / d * k * dt; f.vel.y += 34 * k * dt
  f.q.multiply(spin.setFromAxisAngle(NOSE, 1.5 * k * dt)); if (k > .45) hear('spout')
  return k
}
