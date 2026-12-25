import * as THREE from 'three'
import { scene, camera, renderer, W, H } from './render.js'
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
export function titleCamera(span, t, at = PARK, turn = 0, high = 0) { // the vehicle sits right of the buttons, or above them on an upright screen
  const up = W < H, lens = up ? 46 : 32, share = up ? .56 : .35, a = turn + .14 + Math.sin(t * .25) * .025
  dir.set(Math.sin(a), 0, -Math.cos(a)); eye.copy(at); eye.y += 1.9 + high
  camera.position.copy(eye).addScaledVector(dir, -span / share / (2 * Math.tan(lens * Math.PI / 360) * W / H)); camera.position.y = at.y + 1.5 + high * 1.4
  camera.lookAt(eye); camera.fov = lens
  camera.setViewOffset(W, H, up ? 0 : Math.round(-W * .17), Math.round(up ? H * .16 : -H * .1), W, H)
  camera.updateProjectionMatrix(); camera.updateMatrixWorld()
}

// The vehicle page: the real model on a turntable, lit for itself, drawn small and read back so the page can show it anywhere
const stand = new THREE.Scene(), eyes = new THREE.PerspectiveCamera(28, 1, .1, 900), film = new THREE.WebGLRenderTarget(8, 8, { colorSpace: THREE.SRGBColorSpace, magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter }), sizes = new WeakMap(), spot = new THREE.Vector3(), way = new THREE.Quaternion(), clear = new THREE.Color()
{ const key = new THREE.DirectionalLight(0xfff0d8, 3.2), back = new THREE.DirectionalLight(0x9ab8e8, 1.2); key.position.set(-.6, 1, .8); back.position.set(.7, .3, -1); stand.add(key, back, new THREE.AmbientLight(0x8b90b8, 1.3)) }
const rims = new WeakMap()
function rimOf(o, box) { // how far out it reaches at each height, which is all a full turn can show
  const rim = Array(24).fill(0), v = new THREE.Vector3(), mid = box.getCenter(new THREE.Vector3()), tall = box.max.y - box.min.y || 1
  o.traverseVisible(q => { const p = q.isMesh && !q.isInstancedMesh && !q.material.transparent && q.geometry.attributes.color && q.geometry.attributes.position; if (p) for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(q.matrixWorld).sub(mid); const k = Math.min(23, Math.floor((v.y / tall + .5) * 24)); rim[k] = Math.max(rim[k], Math.hypot(v.x, v.z)) } })
  return rim.map((r, k) => [((k + .5) / 24 - .5) * tall, r]).filter(l => l[1])
}
export function turntable(o, c, turn, view) { // view: { tilt, zoom, at(p) } for the station builder, which also asks where a place ends up on the picture
  const w = Math.max(8, Math.round(c.clientWidth / 2)), h = Math.max(8, Math.round(c.clientHeight / 2)); if (c.width !== w || c.height !== h) { c.width = w; c.height = h } film.setSize(w, h) // every page shares the film, so another may have changed it
  const home = o.parent, seen = o.visible; spot.copy(o.position); way.copy(o.quaternion); stand.add(o); o.visible = true; o.position.set(0, 0, 0); o.quaternion.identity(); o.updateMatrixWorld(true)
  if (!sizes.has(o)) { const b = new THREE.Box3(), a = new THREE.Box3(); o.traverseVisible(q => { if (q.isMesh && !q.isInstancedMesh && !q.material.transparent && q.geometry.attributes.color) b.union(a.setFromObject(q)) }); sizes.set(o, [b.getCenter(new THREE.Vector3()), Math.hypot(b.max.x - b.min.x, b.max.z - b.min.z) / 2, (b.max.y - b.min.y) / 2]); if (!view) rims.set(o, rimOf(o, b)) }
  const [mid, wide, high] = sizes.get(o); let far = Math.max(wide * 1.02 / w * h, high + wide * .34) / Math.tan(eyes.fov * Math.PI / 360) + wide * .3
  let mean = 0
  if (!view) for (let n = 0; n < 6; n++) { // as near as a whole turn allows, with the space above and below shared out
    let top = -9, low = 9, side = 0; const l = far * 1.044, cos = Math.cos(.291), sin = Math.sin(.291), lens = Math.tan(eyes.fov * Math.PI / 360)
    for (const [y, r] of rims.get(o)) { const z = l - y * sin; low = Math.min(low, (y * cos - r * sin) / (z - r * cos)); top = Math.max(top, (y * cos + r * sin) / (z + r * cos), (y * cos - r * sin) / (z - r * cos)); low = Math.min(low, (y * cos + r * sin) / (z + r * cos)); side = Math.max(side, r / Math.sqrt(Math.max(z * z - r * r * cos * cos, .01))) }
    mean = (top + low) / 2 / lens; far *= Math.max((top - low) / 2 / .9, side / w * h / .76) / lens // engine flames reach past the sides
  }
  o.quaternion.setFromAxisAngle(o.up, turn); o.position.copy(mid).applyQuaternion(o.quaternion).negate(); eyes.aspect = w / h; { const l = view ? far / view.zoom : far, k = view?.tilt ?? .291; eyes.position.set(0, Math.sin(k) * l * 1.044, Math.cos(k) * l * 1.044) } eyes.lookAt(0, 0, 0); eyes.far = far * 6 + 900; eyes.updateProjectionMatrix(); eyes.projectionMatrix.elements[9] = mean; eyes.projectionMatrixInverse.copy(eyes.projectionMatrix).invert()
  if (view) { eyes.updateMatrixWorld(); o.updateMatrixWorld(true); const m = o.matrixWorld.clone(), e = eyes.clone(); view.at = p => { const v = new THREE.Vector3(...p).applyMatrix4(m).project(e); return [(v.x + 1) / 2 * c.clientWidth, (1 - v.y) / 2 * c.clientHeight, v.z] } }
  const a = renderer.getClearAlpha(); renderer.getClearColor(clear); renderer.setClearColor(0, 0); renderer.setRenderTarget(film); renderer.clear(); renderer.render(stand, eyes); const bits = new Uint8Array(w * h * 4); renderer.readRenderTargetPixels(film, 0, 0, w, h, bits); renderer.setRenderTarget(null); renderer.setClearColor(clear, a)
  o.position.copy(spot); o.quaternion.copy(way); o.visible = seen; home ? home.add(o) : stand.remove(o)
  const g = c.getContext('2d'), art = g.createImageData(w, h), d = art.data, full = (i, j) => i >= 0 && j >= 0 && i < w && j < h && bits[((h - 1 - j) * w + i) * 4 + 3] > 63 // a model's own alpha is a half, which some cards round to 127 and others to 128
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = (j * w + i) * 4, b = ((h - 1 - j) * w + i) * 4; if (full(i, j)) { d[k] = bits[b]; d[k + 1] = bits[b + 1]; d[k + 2] = bits[b + 2]; d[k + 3] = 255 } else if (full(i - 1, j) || full(i + 1, j) || full(i, j - 1) || full(i, j + 1)) { d[k] = 17; d[k + 1] = 15; d[k + 2] = 28; d[k + 3] = 255 } }
  g.putImageData(art, 0, 0)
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
  const top = new Float64Array(n * n).fill(-1e9), cols = [], at = (a, c) => (a - c) / s + n / 2 - .5
  for (const [ax, ay, az, bx, by, bz, dx, dy, dz, c] of tris) {
    const k = (bz - dz) * (ax - dx) + (dx - bx) * (az - dz); if (Math.abs(k) < 1e-9) continue
    for (let j = Math.max(0, Math.floor(at(Math.min(az, bz, dz), cz))); j < n && j <= at(Math.max(az, bz, dz), cz) + 1; j++) for (let i = Math.max(0, Math.floor(at(Math.min(ax, bx, dx), cx))); i < n && i <= at(Math.max(ax, bx, dx), cx) + 1; i++) { // only the pixels it can reach
      const x = cx + (i + .5 - n / 2) * s, z = cz + (j + .5 - n / 2) * s, u = ((bz - dz) * (x - dx) + (dx - bx) * (z - dz)) / k, w = ((dz - az) * (x - dx) + (ax - dx) * (z - dz)) / k, y = u * ay + w * by + (1 - u - w) * dy
      if (u >= 0 && w >= 0 && u + w <= 1 && y > top[j * n + i]) { top[j * n + i] = y; cols[j * n + i] = c }
    }
  }
  cols.forEach((c, k) => { hit[k] = 1; g.fillStyle = c; g.fillRect(k % n, Math.floor(k / n), 1, 1) })
  g.fillStyle = '#110f1c'; for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { const k = j * n + i; if (!hit[k] && (hit[k - 1] || hit[k + 1] || hit[k - n] || hit[k + n])) g.fillRect(i, j, 1, 1) }
}
