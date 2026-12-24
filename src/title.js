import * as THREE from 'three'
import { scene, camera, W, H } from './render.js'
import { Build } from './jet.js'
import { BASE } from './height.js'
// The main menu: a hangar at the airbase with the chosen vehicle parked outside, seen from near the ground.
const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, flatShading: true })
const glow = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })
export const PARK = new THREE.Vector3(BASE.x + 87, BASE.h, BASE.z - 37)
const set = new THREE.Group(); set.visible = false; scene.add(set)
{ // local axes: the door faces +z, x runs across it
  const WIDE = 23, DEEP = 24, TALL = 17, N = 12, b = new Build(), lamps = new Build()
  const arch = (k, z) => Array.from({ length: N + 1 }, (_, i) => { const a = Math.PI * i / N; return [-Math.cos(a) * WIDE * k, Math.sin(a) ** .8 * TALL * k, z] })
  const span = (p, q, c) => { for (let i = 0; i < N; i++) b.poly([p[i], p[i + 1], q[i + 1], q[i]], typeof c === 'function' ? c(i) : c) }
  const box = (x, y, z, w, h, d, c, side = c) => b.slab([[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]], y + h / 2, h, c, side)
  for (let z = 0; z > -DEEP; z -= 4) span(arch(1, z), arch(1, z - 4), i => (i + z / 4) % 2 ? 0x8f95ab : 0x7d849e)       // corrugated roof
  for (let z = -1; z > -DEEP; z -= 4) { span(arch(.97, z), arch(.97, z - 3), 0x3a3553); span(arch(.96, z - 3), arch(.96, z - 4), 0x57506a) } // inside, with ribs
  span(arch(1.035, .6), arch(.93, .6), 0xdbd2d0); span(arch(1.035, .6), arch(1.035, -.8), 0xb9b0c4); span(arch(.93, .6), arch(.93, -.8), 0x57506a) // door frame
  b.poly(arch(.97, -DEEP + .5), 0x4c4566)
  for (const s of [-1, 1]) { // doors slid back, with warning stripes along the edge
    for (let i = 0; i < 2; i++) box(s * (WIDE - 2.6 - i * 2.6), 0, .9 + i * .5, 4.6, 10.6 + i * 1.6, .4, 0x4d7792, 0x3b5a78)
    for (let y = 0; y < 8; y++) box(s * (WIDE - 7.3), y * 1.5, 1.7, .5, 1.5, .3, y % 2 ? 0x242133 : 0xe8b050)
    for (let z = -4; z > -DEEP; z -= 6) { lamps.slab([[s * 6 - 1.6, z - .5], [s * 6 + 1.6, z - .5], [s * 6 + 1.6, z + .5], [s * 6 - 1.6, z + .5]], 14.2, .3, 0xffe9a0) }
  }
  lamps.slab([[-1.4, 1], [1.4, 1], [1.4, 1.5], [-1.4, 1.5]], TALL + .6, .7, 0xffe9a0)
  box(-12, 0, -21, 9, 3.2, 3, 0x906752, 0x664f53); box(-13, 3.2, -21, 3, 1.4, 2, 0xd9542f, 0xa54d45); box(11, 0, -20, 6, 6.4, 3, 0x6f7fa0, 0x4d5f84) // workbench and lockers
  const drum = (x, z, c) => b.slab(Array.from({ length: 8 }, (_, i) => [x + Math.cos(i * Math.PI / 4) * .8, z + Math.sin(i * Math.PI / 4) * .8]), 1.1, 2.2, 0xdbd2d0, c)
  drum(18.5, 4, 0xd9542f); drum(20.3, 4.4, 0xd9542f); drum(19.3, 5.9, 0x4d7792)
  box(-19, 0, 5, 3, 2.4, 3, 0xceb084, 0xa79071); box(-19.3, 2.4, 5.2, 2, 1.7, 2, 0xe9c49b, 0xb89a70); box(-22, 0, 5.4, 2, 1.8, 2.4, 0x8a9a45, 0x6d7d48)
  const m = b.mesh(mat); m.receiveShadow = true; const l = lamps.mesh(glow); l.castShadow = false; set.add(m, l)
  set.position.set(BASE.x + 107, BASE.h - .05, BASE.z - 64); set.rotation.y = Math.atan2(-.6, .8)
}
const fill = new THREE.DirectionalLight(0xffd9b8, 0); fill.position.set(-.5, .5, 1); scene.add(fill) // stays in the scene at zero: adding a light later would rebuild every shader
export const showHangar = on => { set.visible = on } // in career mode it is there in the air as well
export const showSet = on => { set.visible = on; fill.intensity = on ? 1.7 : 0 }
const eye = new THREE.Vector3(), dir = new THREE.Vector3()
export function titleCamera(span, t, picking, at = PARK, turn = 0, high = 0) { // the vehicle sits right of the buttons, or above them on an upright screen
  const up = W < H, lens = up ? 46 : 32, share = up ? .56 : picking ? .3 : .35, a = turn + .14 + Math.sin(t * .25) * .025
  dir.set(Math.sin(a), 0, -Math.cos(a)); eye.copy(at); eye.y += 1.9 + high
  camera.position.copy(eye).addScaledVector(dir, -span / share / (2 * Math.tan(lens * Math.PI / 360) * W / H)); camera.position.y = at.y + 1.5 + high * 1.4
  camera.lookAt(eye); camera.fov = lens
  camera.setViewOffset(W, H, up ? 0 : Math.round(-W * (picking ? .2 : .17)), Math.round(up ? H * (picking ? .27 : .16) : -H * .1), W, H)
  camera.updateProjectionMatrix(); camera.updateMatrixWorld()
}

// Picker icons: the real models seen from above, one flat colour per pixel, so an icon always matches its vehicle
export function icon(canvas, o, n = 44) {
  const g = canvas.getContext('2d'), v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], tris = [], box = new THREE.Box3(); canvas.width = canvas.height = n
  o.updateMatrixWorld(true); const home = o.matrixWorld.clone().invert(), m = new THREE.Matrix4()
  o.traverse(q => {
    const c = q.geometry?.attributes.color; if (!c || q.isInstancedMesh || q.userData.gear) return
    const p = q.geometry.attributes.position; m.multiplyMatrices(home, q.matrixWorld)
    for (let i = 0; i < p.count; i += 3) { v.forEach((a, k) => box.expandByPoint(a.fromBufferAttribute(p, i + k).applyMatrix4(m))); tris.push([...v.flatMap(a => [a.x, a.y, a.z]), new THREE.Color(c.getX(i), c.getY(i), c.getZ(i)).getStyle()]) }
  })
  const s = Math.max(box.max.x - box.min.x, box.max.z - box.min.z) / (n - 4), cx = (box.max.x + box.min.x) / 2, cz = (box.max.z + box.min.z) / 2, hit = new Uint8Array(n * n)
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = cx + (i + .5 - n / 2) * s, z = cz + (j + .5 - n / 2) * s; let top = -1e9, col
    for (const [ax, ay, az, bx, by, bz, dx, dy, dz, c] of tris) {
      const k = (bz - dz) * (ax - dx) + (dx - bx) * (az - dz); if (Math.abs(k) < 1e-9) continue
      const u = ((bz - dz) * (x - dx) + (dx - bx) * (z - dz)) / k, w = ((dz - az) * (x - dx) + (ax - dx) * (z - dz)) / k, y = u * ay + w * by + (1 - u - w) * dy
      if (u >= 0 && w >= 0 && u + w <= 1 && y > top) { top = y; col = c }
    }
    if (col) { hit[j * n + i] = 1; g.fillStyle = col; g.fillRect(i, j, 1, 1) }
  }
  g.fillStyle = '#110f1c'; for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { const k = j * n + i; if (!hit[k] && (hit[k - 1] || hit[k + 1] || hit[k - n] || hit[k + n])) g.fillRect(i, j, 1, 1) }
}
