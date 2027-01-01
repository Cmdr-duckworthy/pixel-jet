// The variable editor on the Cheats page. vite.config.js writes every module's own variables into window.tuned.vars, and this page finds, shows and changes them, plus whatever hangs on the running game.
// A change lasts until the page is loaded again. Some numbers are only read while the game starts: "Restart with these" carries the changes over one reload
const $ = id => document.getElementById(id), MOST = 60, DEEP = 4, LONG = 64, edits = new Map() // path -> { o, k, was, now }
let game, index = null

// The ones worth knowing, in words. Each: name, where it lives, its key, and what it is when nothing is set
const on = k => [() => game.f.spec, k], of = (file, k) => [() => tuned.vars[file], k]
const PLANE = [['Max speed (1 is normal)', ...on('top'), 1], ['Engine power', ...on('thrust'), 1], ['Turning speed', ...on('pitch'), 1], ['Rolling speed', ...on('roll'), 1], ['Extra turning at any speed', ...on('nimble'), 0], ['Agility in space', ...on('agile'), 1], ['Gun power', ...on('power'), 1], ['Shield points', ...on('guard'), 60]]
const TANK = [['Max speed', ...on('max')], ['Acceleration', ...on('accel')], ['Turning speed', ...on('turn')]]
const ALL = [['Gravity', ...of('flight', 'G')], ['Lift of the wings', ...of('flight', 'LIFT')], ['Stall speed', ...of('flight', 'V_STALL')], ['Seconds for a barrel roll', ...of('flight', 'ROLL_T')], ['Top speed in space', ...of('flight', 'WARP')], ['DeLorean fall speed', ...of('flight', 'FALL')], ['Bullet speed', ...of('fx', 'SPEED')], ['Blast size of this weapon', () => game.fx.AMMO[game.fx.sel], 'r'], ['Hull left', () => game.fx.player, 'hp'], ['Speed of time', () => game.cheat, 'fast']]

const holds = v => ['number', 'boolean', 'string'].includes(typeof v)
const skip = v => typeof v !== 'object' || !v || v.isObject3D || v.isMaterial || v.isBufferGeometry || v.isTexture || v.isBufferAttribute || v.isWebGLRenderer || ArrayBuffer.isView(v) || v instanceof Map || v instanceof Set || v instanceof WeakMap || v instanceof Node || v === window
function walk(o, path, out, seen, deep) {
  if (skip(o) || seen.has(o)) return; seen.add(o)
  const all = Object.keys(o); if (Array.isArray(o)) all.length = Math.min(all.length, LONG) // the rest of a long list is raw shape data, and more of it than a phone can hold
  for (const k of all) {
    let v; try { v = o[k] } catch { continue } // not set up yet
    const name = path + (path && ' ') + (Array.isArray(o) && v?.name && holds(v.name) ? `${k} ${v.name}` : k)
    if (holds(v)) out.push({ name, low: name.toLowerCase(), o, k }); else if (deep) walk(v, name, out, seen, deep - 1)
  }
}
function list() { const out = [], seen = new Set(); walk(game.f, 'me', out, seen, 2); for (const [file, v] of Object.entries(tuned.vars)) walk(v, file, out, seen, DEEP); return out }

function change(name, o, k, v) {
  const was = edits.get(name)?.was ?? { v: o[k], had: k in o }; try { o[k] = v } catch {} const took = Object.is(o[k], v)
  if (took) edits.set(name, { o, k, was, now: v }); $('q-say').textContent = took ? `${name}: ${v}` : `${name} can't be changed`; return took
}
export function putBack() { for (const { o, k, was, now } of edits.values()) if (Object.is(o[k], now)) { if (was.had) o[k] = was.v; else delete o[k] } edits.clear() } // what the game has changed since is left alone
function row(name, o, k, or) {
  const l = document.createElement('label'), i = document.createElement('input'), v = o[k] ?? or, s = document.createElement('span'); s.textContent = name; l.className = 'q-row'
  if (typeof v === 'boolean') { i.type = 'checkbox'; i.checked = v } else { i.type = typeof v === 'number' ? 'number' : 'text'; i.step = 'any'; i.value = typeof v === 'number' ? +v.toPrecision(7) : v }
  i.onchange = () => { const n = i.type === 'checkbox' ? i.checked : i.type === 'number' ? i.valueAsNumber : i.value; if (Number.isNaN(n) || !change(name, o, k, n)) i.type === 'checkbox' ? i.checked = o[k] : i.value = o[k] ?? or }
  l.append(s, i); return l
}
const rows = l => l.filter(([, at, k, or]) => holds(at()?.[k] ?? or)).map(([name, at, k, or]) => row(name, at(), k, or))
export function showTune() { // each time the page opens: another vehicle has other numbers
  $('q-plane').replaceChildren(...rows(game.f.tank ? TANK : PLANE)); $('q-all').replaceChildren(...rows(ALL)); index = null; find()
}
function find() {
  const words = $('q-find').value.toLowerCase().split(/\s+/).filter(Boolean); if (!words.length) return void $('q-found').replaceChildren()
  const hits = (index ??= list()).filter(e => words.every(w => e.low.includes(w))).sort((a, b) => a.name.length - b.name.length), p = document.createElement('p')
  p.textContent = hits.length > MOST ? `${hits.length} found, the first ${MOST} are here. Add a word to narrow it down` : `${hits.length} found`; $('q-found').replaceChildren(p, ...hits.slice(0, MOST).map(e => row(e.name, e.o, e.k)))
}
export function setupTune(g, box) {
  game = g; const part = (title, html) => { const s = document.createElement('fieldset'); s.innerHTML = `<legend>${title}</legend>${html}`; box.append(s) }
  part('This vehicle', '<div id="q-plane"></div>'); part('Every vehicle', '<div id="q-all"></div>')
  part('Every variable in the game', '<input id="q-find" type="search" aria-label="Find a variable" placeholder="Find: flight, gravity, color, wait" autocomplete="off" autocapitalize="off" spellcheck="false"><div id="q-found"></div><button id="q-back">Put them all back</button><button id="q-again">Restart with these</button>')
  let typing; $('q-find').oninput = () => { clearTimeout(typing); typing = setTimeout(find, 180) }
  $('q-back').onclick = () => { const n = edits.size; putBack(); showTune(); $('q-say').textContent = n ? 'All back to normal' : 'Nothing was changed' }
  $('q-again').onclick = () => { const s = {}; for (const [file, v] of Object.entries(tuned.vars)) for (const e of edits.values()) if (e.o === v) s[file + '.' + e.k] = e.now; if (!Object.keys(s).length) return void ($('q-say').textContent = 'Change one of the variables of a file first, such as flight G'); sessionStorage.setItem('tuned', JSON.stringify(s)); location.reload() }
}
