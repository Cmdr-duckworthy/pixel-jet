// The picture is only 360 big pixels tall, so high up a whole sixtieth of a second can go by without anything moving by even one of them. On a phone such a picture is left out.
import { Vector3, Quaternion } from 'three'
import { H, camera } from './render.js'
import { ground } from './world.js'
const was = new Vector3(), v = new Vector3(), d = new Vector3(), turned = new Quaternion(), nose = new Quaternion(), flow = [9, 9, 9]; let look = 0
export const whole = { px: 9, n: 0, get still() { return whole.n > 30 } } // px: the most that anything moved in the last step. n: steps in a row in which that was less than one pixel
export function stepWhole(f, quiet) { // after the camera has moved. quiet: nothing close by that moves by itself
  const e = camera.projectionMatrix.elements, focal = H / 2 * e[5], p = camera.position, turn = turned.angleTo(camera.quaternion), roll = nose.angleTo(f.q)
  v.subVectors(p, was); was.copy(p); turned.copy(camera.quaternion); nose.copy(f.q)
  if (!quiet) { whole.n = 0; whole.px = 9; return }
  const i = look = (look + 1) % 3; flow[i] = 0 // the land runs past fastest at the edges: a third of the picture is looked at each step, along lines to whatever could stand there
  for (const y of [-1, 0, 1]) {
    const l = d.set((i - 1) / e[0], y / e[5], -1).length(); d.applyQuaternion(camera.quaternion).divideScalar(l)
    let t = 120; while (t < 2000 && p.y + d.y * t * 1.4 > ground(p.x + d.x * t * 1.4, p.z + d.z * t * 1.4) + 110) t *= 1.4 // 110: taller than nearly every house
    flow[i] = Math.max(flow[i], Math.sqrt(Math.max(0, v.lengthSq() - v.dot(d) ** 2)) / t * focal * l)
  }
  whole.px = Math.max(turn * focal + Math.max(...flow), roll * 80) // 80: half the jet's wingspan on the screen
  whole.n = whole.px < 1 ? whole.n + 1 : 0
}
