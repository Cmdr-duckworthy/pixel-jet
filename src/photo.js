// Photo mode: alone the world stands still, in a room it goes on and the jet circles by itself. The camera flies free, and Save keeps the bare picture without instruments.
import * as THREE from 'three'
import { camera, renderer, render, W, H } from './render.js'
import { surface } from './world.js'
import { pad } from './touch.js'
import { gp } from './gamepad.js'
import * as sfx from './audio.js'
import { relight } from './storm.js'
import { stick, album, openAlbum } from './album.js'

const $ = id => document.getElementById(id), { clamp } = THREE.MathUtils
export const photo = { on: false, pos: new THREE.Vector3(), yaw: 0, pitch: 0, fov: 55, keys: new Set() }
const e = new THREE.Euler(0, 0, 0, 'YXZ'), move = new THREE.Vector3(), REACH = 900, SCALE = 3
let back = () => {}
export function openPhoto(done) { // starts from wherever the camera is now
  back = done; photo.on = true; photo.keys.clear(); photo.pos.copy(camera.position); photo.fov = clamp(camera.fov, 20, 80); e.setFromQuaternion(camera.quaternion); photo.yaw = e.y; photo.pitch = e.x
  document.body.classList.add('photo'); $('p-new').textContent = ''; document.activeElement?.blur(); relight()
}
export function closePhoto() { if (album.open) album.close(); if (!photo.on) return; photo.on = false; photo.keys.clear(); document.body.classList.remove('photo'); back() }
export function turnPhoto(dx, dy) { const k = photo.fov / 55; photo.yaw += dx * .004 * k; photo.pitch = clamp(photo.pitch + dy * .004 * k, -1.5, 1.5) } // the picture follows the finger
export function zoomPhoto(n) { photo.fov = clamp(photo.fov * (1 + n * .8), 12, 95) }
export function stepPhoto(dt, home) { // home: the camera stays within reach of this, where the world is loaded
  const k = photo.keys, on = (a, b) => k.has(a) - k.has(b), s = { x: gp.name ? gp.x : pad.x, y: gp.name ? gp.y : pad.y }
  turnPhoto(-gp.lookX * 500 * dt, -gp.lookY * 400 * dt)
  move.set(on('KeyD', 'KeyA') + s.x * Math.abs(s.x), 0, on('KeyS', 'KeyW') + s.y * Math.abs(s.y)).applyEuler(e.set(photo.pitch, photo.yaw, 0)); move.y += on('KeyE', 'KeyQ') + gp.throttle
  photo.pos.addScaledVector(move, (k.has('ShiftLeft') ? 220 : 70) * dt)
  move.subVectors(photo.pos, home); if (move.length() > REACH) photo.pos.copy(home).add(move.setLength(REACH))
  photo.pos.y = Math.max(photo.pos.y, surface(photo.pos.x, photo.pos.z, photo.pos.y) + 1.5)
}
export function placePhoto() {
  camera.position.copy(photo.pos); camera.quaternion.setFromEuler(e.set(photo.pitch, photo.yaw, 0)); camera.clearViewOffset(); camera.fov = photo.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld()
}
export async function savePhoto(level) {
  render(level); const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = W * SCALE; c.height = H * SCALE; g.imageSmoothingEnabled = false; g.drawImage(renderer.domElement, 0, 0, c.width, c.height) // enlarged in whole steps, so the pixels stay sharp
  const fresh = stick(renderer.domElement); $('p-new').textContent = fresh.length ? 'New in the album: ' + fresh.join(', ') : ''
  const flash = $('photo'); flash.classList.remove('snap'); void flash.offsetWidth; flash.classList.add('snap'); sfx.clunk()
  const blob = await new Promise(r => c.toBlob(r, 'image/png')), file = new File([blob], `pixel-jet-${new Date().toISOString().slice(0, 19).replace(/\D/g, '')}.png`, { type: 'image/png' })
  if (pad.on && navigator.canShare?.({ files: [file] })) return navigator.share({ files: [file] }).catch(() => {}) // on a phone this is the way into the photo library
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000)
}
$('p-album').onclick = openAlbum; $('t-album').onclick = () => openAlbum(true)
