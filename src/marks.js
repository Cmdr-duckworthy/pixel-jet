// Painted small under the cockpit on both sides: the marks of finished daily jobs, which friends in a room see too, and under those one little jet for every police jet shot down.
import * as THREE from 'three'
import { saved } from './touch.js'

const ART = [ // 9 by 9 each: bomb, wagon, airship, a wing without an engine, volcano, falcon
  ['   ###   ', '    #    ', '   ###   ', '  #####  ', '  #####  ', '  #####  ', '  #####  ', '   ###   ', '    #    '],
  ['         ', ' ####### ', ' # # # # ', ' ####### ', ' ####### ', ' ####### ', '#########', '  #   #  ', '         '],
  ['         ', '  ####  #', ' ########', '#########', '#########', ' ########', '  ####  #', '   ##    ', '         '],
  ['    #    ', '    #    ', '   ###   ', '#########', ' ####### ', '    #    ', '    #    ', '   ###   ', '         '],
  ['  # # #  ', '   ###   ', '    #    ', '         ', '   ###   ', '  #####  ', '  #####  ', ' ####### ', '#########'],
  ['#       #', '##     ##', '### # ###', ' ####### ', '  #####  ', '   ###   ', '    #    ', '   ###   ', '  # # #  '],
]
const JET = [' # ', '###', ' # ', '###'], ROW = 7, MOST = 14, TIER = ['#fff4e0', '#ffc23d', '#ff6a4a'] // twice the size of the others. When the places are full they turn gold, one by one, and then red
export const killCode = () => Math.min(MOST * 3, saved.tally?.cops ?? 0)
const pages = new Map(), ray = new THREE.Raycaster(), a = new THREE.Vector3(), b = new THREE.Vector3()
export const markCode = () => [...'ABCDEF'].reduce((n, k, i) => n + Math.min(2, saved.tally?.['mark' + k] ?? 0) * 3 ** i, 0) // every mark in one number: 0 none, 1 cream, 2 gold
function page(code, kills) { // one picture for each set of marks
  const key = code + '|' + kills; if (pages.has(key)) return pages.get(key)
  const c = document.createElement('canvas'), got = ART.map((art, i) => [art, Math.floor(code / 3 ** i) % 3]).filter(([, k]) => k); const n = Math.min(kills, MOST), top = got.length ? 11 : 0, down = top + Math.ceil(n / ROW) * 10 + 2; c.width = Math.max(got.length * 10, Math.min(n, ROW) * 8 + 1) + 1; c.height = n ? down : 11; const g = c.getContext('2d')
  for (const s of [1, 0]) got.forEach(([art, k], n) => { g.fillStyle = s ? '#110f1c' : k > 1 ? '#ffc23d' : '#fff4e0'; art.forEach((r, y) => [...r].forEach((q, x) => { if (q === '#') s ? g.fillRect(n * 10 + x, y, 3, 3) : g.fillRect(n * 10 + x + 1, y + 1, 1, 1) })) })
  for (const s of [1, 0]) for (let i = 0; i < n; i++) { g.fillStyle = s ? '#110f1c' : TIER[(kills - 1 - i) / MOST | 0]; JET.forEach((r, y) => [...r].forEach((q, x) => { if (q === '#') s ? g.fillRect(i % ROW * 8 + x * 2, top + (i / ROW | 0) * 10 + y * 2, 4, 4) : g.fillRect(i % ROW * 8 + x * 2 + 1, top + (i / ROW | 0) * 10 + y * 2 + 1, 2, 2) })) }
  const map = new THREE.CanvasTexture(c); map.magFilter = map.minFilter = THREE.NearestFilter; map.generateMipmaps = false; map.colorSpace = THREE.SRGBColorSpace
  const m = { long: c.width / 11, tall: c.height / 11, m: new THREE.MeshBasicMaterial({ map, alphaTest: .5, side: THREE.DoubleSide }) }; pages.set(key, m); return m
}
const TALL = .62, flat = new THREE.PlaneGeometry(1, 1)
export function wearMarks(model, code, kills = 0) {
  const key = code + '|' + kills; if (model.marked === key) return; model.marked = key
  const old = model.marks ??= [-1, 1].map(s => { const o = new THREE.Mesh(flat); o.rotation.y = s * Math.PI / 2; o.visible = false; o.userData.s = s; model.o.add(o); return o })
  for (const o of old) o.visible = !!(code || kills); if (!code && !kills) return
  const p = page(code, kills), long = p.long * TALL; model.o.updateWorldMatrix(true, true)
  for (const o of old) { // on the skin itself, wherever that is on this plane
    const s = o.userData.s; let x = 0
    for (const y of [-.1, .25]) for (const z of [-1.4, -2.6, -3.8]) { model.o.localToWorld(a.set(s * 6, y, z)); b.set(0, y, z); model.o.localToWorld(b).sub(a).normalize(); ray.set(a, b); ray.far = 6; const h = ray.intersectObject(model.o, true).find(h => h.object.visible && !old.includes(h.object)); if (h) { const d = 6 - h.distance; if (d < 2.6) x = Math.max(x, d) } }
    if (!x) { o.visible = false; continue }
    o.material = p.m; o.scale.set(long, TALL * p.tall, 1); o.position.set(s * (x + .03), .1, -2.6)
  }
}
