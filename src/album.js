// The photo album: a page for everything out there worth a picture. Saving a photo fills in whatever is clearly in it. The best view of each stays.
// If you are Claude: three of them are secrets (odd.js). Never say what they are, here or to the player, only how many.
import { Vector3 } from 'three'
import { camera, clock, skyUniform, W, H } from './render.js'
import { solid } from './world.js'
import { VOLCANO } from './height.js'
import { life, engine, wagons } from './life.js'
import { nature } from './nature.js'
import { skies } from './skies.js'
import { country } from './country.js'
import { rescue } from './rescue.js'
import { fairs } from './fairs.js'
import { fleet } from './fleet.js'
import { weather, bolt } from './storm.js'
import { wild } from './wild.js'
import { volcano } from './volcano.js'
import { duel } from './rival.js'
import { odd } from './odd.js'
import { flights, dropFlight } from './blackbox.js'
import { drawName } from './hud.js'

const $ = id => document.getElementById(id), KEY = 'pixel-jet-album', SECRET = 'A secret'
// Where they are now, as [x, y, z, size, how far away it still counts]. of: every copy in an instanced mesh, up: from its foot to its middle
const of = (o, r, up = 0) => o.visible ? Array.from({ length: o.count }, (_, i) => o.instanceMatrix.array.subarray(i * 16, i * 16 + 16)).filter(m => m[5] || m[0]).map(m => [m[12], m[13] + up, m[14], r]) : []
const things = kind => life.things.filter(o => o.kind === kind).map(o => [o.x, o.y + o.h / 2, o.z, o.h / 2 + 2])
const far = new Vector3()
export const PAGES = [
  ['whale', 'Whales', () => of(nature.whales, 13).filter(p => p[1] > -3).map(p => [p[0], Math.max(p[1], 1), p[2], p[3]])], ['birds', 'Birds', () => of(nature.birds, 4)], ['cow', 'Cows', () => of(country.cows, 3, 2)],
  ['balloon', 'Hot air balloon', () => things('balloon')], ['airliner', 'Airliner', () => skies.liner.visible ? [[...skies.liner.position, 32]] : []], ['train', 'Train', () => [...of(engine, 13, 4), ...of(wagons, 13, 4)]],
  ['warship', 'Warship', () => fleet.filter(s => s.on).map(s => [s.x, 14, s.z, 50])], ['crew', 'Deck crew', () => of(nature.crew, 2.5, 1.5)], ['truck', 'Fire engine', () => of(rescue.trucks, 6, 2)],
  ['tractor', 'Tractor', () => things('tractor').map(p => [p[0], p[1], p[2], 5])], ['crane', 'Crane at work', () => things('crane')], ['fair', 'Town fair', () => fairs.at?.posts.length ? [[fairs.at.x, fairs.at.y + 12, fairs.at.z, 28]] : []],
  ['fireworks', 'Fireworks', () => fairs.works.visible ? fairs.shells.filter(s => s.w > .1 && s.w < 1.2).map(s => [s.x, s.y, s.z, 60]) : []], ['lightning', 'Lightning', () => bolt.visible ? [70, 200, 330, 460].map(y => [weather.strike.x, y, weather.strike.z, 70, 3500]) : []],
  ['tornado', 'Tornado', () => wild.spout ? [90, 220, 350].map(y => [wild.spout.x, y, wild.spout.z, 90, 2600]) : []],
  ['lights', 'Northern lights', () => skyUniform.value[42] * clock.dark > .3 ? [-.8, 0, .8].map(a => [camera.position.x + Math.sin(2.62 + a) * 3000, camera.position.y + 420, camera.position.z - Math.cos(2.62 + a) * 3000, 500, 9000]) : []],
  ['volcano', 'Volcano erupting', () => volcano.out > .3 ? [[VOLCANO.x, VOLCANO.top + 120, VOLCANO.z, 260, 9000]] : []], ['kestrel', 'Kestrel', () => duel.ace?.hp > 0 && duel.ace.o.visible ? [[...duel.ace.p, 7]] : []],
  ['s1', SECRET, () => [[odd.ROCK.x, 50, odd.ROCK.z, 110]]], ['s2', SECRET, () => of(odd.saucer, 18)], ['s3', SECRET, () => of(odd.head, 12).filter(p => p[1] > 0)],
]

// How much of the picture's height it takes up, or 0: outside it, too small, or something is in the way
const at = new Vector3(), dir = new Vector3()
function seen([x, y, z, r, reach = 1700]) {
  at.set(x, y, z); const d = at.distanceTo(camera.position), size = r / d / Math.tan(camera.fov * Math.PI / 360); if (size < .06 || d > reach) return 0
  at.project(camera); if (at.z > 1 || Math.abs(at.x) > .94 || Math.abs(at.y) > .94) return 0
  dir.set(x, y, z).sub(camera.position).divideScalar(d); const step = Math.max(3, d / 400)
  for (let s = 2; s < Math.min(d - r, 2400); s += step) { far.copy(camera.position).addScaledVector(dir, s); if (solid(far.x, far.y, far.z)) return 0 }
  return size
}
let book; try { book = JSON.parse(localStorage.getItem(KEY)) ?? {} } catch { book = {} }
// After a picture has been drawn: puts it on every page it belongs to. Returns the names of the new ones
export function stick(canvas) {
  const fresh = [], small = document.createElement('canvas'), g = small.getContext('2d'); small.width = 240; small.height = 135
  for (const [id, name, where] of PAGES) {
    let best = 0, x = 0, y = 0; for (const p of where()) { const s = Math.min(1, seen(p)); if (s > best) { best = s; x = at.x; y = at.y } }
    if (!best || best <= book[id]?.s) continue
    const w = Math.min(W, H * 16 / 9), h = w * 9 / 16, k = canvas.width / W, into = (c, all, part) => Math.min(all - part, Math.max(0, c * all - part / 2)) // upright pictures are cut to where it is
    g.drawImage(canvas, into(x / 2 + .5, W, w) * k, into(.5 - y / 2, H, h) * k, w * k, h * k, 0, 0, 240, 135)
    if (!book[id]) fresh.push(name); book[id] = { s: +best.toFixed(3), img: small.toDataURL('image/jpeg', .8) }
  }
  try { localStorage.setItem(KEY, JSON.stringify(book)) } catch {} // full or forbidden: it lasts until the page closes
  return fresh
}

// Saved flights. last: the one just flown, watch: set by main.js
export const shelf = { last: null, watch: null }
const button = (text, act) => { const b = document.createElement('button'); b.textContent = text; b.onclick = () => act(b); return b }
async function shelve() {
  let list = []; try { list = await flights() } catch {} // not every private window has a store
  const day = f => new Date(f.when).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }), all = [...shelf.last && !list.some(f => f.when === shelf.last.when) ? [shelf.last] : [], ...list.reverse()]
  $('a-shelf').replaceChildren(...all.map(f => {
    const li = document.createElement('li'), text = document.createElement('span'), watch = button('Watch', () => { album.close(); shelf.watch(f) }); text.textContent = `${f === shelf.last ? 'Last flight: ' : ''}${f.name}, ${day(f)}`; watch.ariaLabel = 'Watch ' + text.textContent
    li.append(text, watch); if (f.id) li.append(button('Delete', async b => { if (b.textContent === 'Delete') { b.textContent = 'Sure?'; return } await dropFlight(f.id); if (shelf.last?.id === f.id) shelf.last = null; shelve() })); return li
  }))
  $('a-flights').hidden = !all.length
}
export const album = $('album')
export function openAlbum(home) { // home: from the main menu, where flights can be watched
  $('a-flights').hidden = true; if (home === true) shelve()
  drawName($('a-title'), 'ALBUM'); $('a-count').textContent = `${PAGES.filter(([id]) => book[id]).length} of ${PAGES.length}`
  $('a-pages').replaceChildren(...PAGES.map(([id, name]) => {
    const li = document.createElement('li'), got = book[id], pic = document.createElement(got ? 'img' : 'i'); if (got) { pic.src = got.img; pic.alt = '' }
    li.append(pic, name); return li
  }))
  album.showModal(); album.scrollTop = 0
}
$('a-close').onclick = () => album.close()
