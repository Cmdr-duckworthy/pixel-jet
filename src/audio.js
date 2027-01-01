import { burn } from './flight.js'
import { Vector3 } from 'three'
import { height } from './height.js'
// Every sound is synthesised from one noise buffer and a few oscillators.
let deaf = 0, thin = false // deaf: 0 to 1, how much a blast close by has taken out of your ears. thin: out in space, where only what comes through the frame is heard
let spool = 0, held = 0, gasp = 0 // spool: 0 to 1, how fast the engine turns while parked. held: seconds of hard turning, gasp: until the next breath
let still = 0, hushed = 0, beat = 0; export const hush = k => { hushed = k } // nearly dead: nothing but the wind and a heartbeat, see details.js
const WAYS = 12, FAR = 1900, walls = new Float32Array(WAYS); let way = 0 // how far off the nearest mountainside is, looked up one direction at a time
export const deafen = k => { deaf = Math.max(deaf, Math.min(1, k)) }
let ctx, out, engines, drone, dull, tones, canopy, noise, loops, muted = false, voices = 0, tick = 0
const last = {}, ear = new Vector3(), right = new Vector3(), d = new Vector3()
const SOUND_SPEED = 700 // faster than real air, so distant blasts lag without feeling broken
const clamp = (x, a, b) => Math.min(b, Math.max(a, x))

const gain = v => { const g = ctx.createGain(); g.gain.value = v; return g }
const filter = (type, f, q = .7) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b }
function chain(...n) { n.reduce((a, b) => (a.connect(b), b)); return n.at(-1) }
function loop(type, f, q, to = drone) {
  const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true
  const b = filter(type, f, q), g = gain(0); chain(s, b, g, to); s.start(0, Math.random() * 2)
  return { f: b.frequency, g: Object.assign(g.gain, { idle: 0, end: g, to }) }
}
function tone(type, f) {
  const o = ctx.createOscillator(); o.type = type; o.frequency.value = f
  const g = gain(0); chain(o, filter('lowpass', 3200), g, drone); o.start(); return { f: o.frequency, g: Object.assign(g.gain, { idle: 0, end: g, to: drone }) }
}

// Browsers only allow audio after a click or key press, so main.js calls this from those.
export function start(c) {
  if (ctx) return resume()
  try { navigator.audioSession.type = 'ambient' } catch {} // iPhone: play along with the player's own music instead of stopping it
  ctx = c ?? new AudioContext()
  noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
  const a = noise.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1
  out = gain(loud('effects')); engines = gain(loud('engine'))
  const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -14; limit.ratio.value = 10; limit.attack.value = .002; limit.release.value = .2
  const soft = ctx.createWaveShaper(); soft.curve = Float32Array.from({ length: 1025 }, (_, i) => .95 * Math.tanh(i / 256 - 2)) // cannot clip, however much explodes
  canopy = [filter('lowpass', 2e4), filter('lowpass', 2e4), filter('lowpass', 2e4)]; tones = gain(loud('effects')) // closing the canopy dulls everything; beeps a little less, or warnings would vanish on a phone
  drone = gain(1); drone.connect(engines); dull = gain(1); chain(out, dull)
  chain(dull, canopy[0], canopy[1], limit, gain(.5), soft, ctx.destination)
  engines.connect(canopy[0]); chain(tones, canopy[2], limit); loops = { roar: loop('lowpass', 300), burner: loop('lowpass', 120, 2), wind: loop('lowpass', 500, .5, engines), rain: loop('lowpass', 1300, .5, out), buffet: loop('lowpass', 90, 3), rumble: tone('sawtooth', 48), whine: tone('triangle', 900) }
  if (silent()) ctx.suspend()
}
export const pause = () => { if (ctx?.state === 'running') ctx.suspend() }
export const resume = () => { if (ctx && ctx.state !== 'running' && !silent()) ctx.resume() }
// Two volumes, 0 to 1 each: the engine with its wind, and everything else
const level = { engine: 1, effects: 1 }, loud = k => muted ? 0 : .8 * level[k] ** 2
const silent = () => muted || !level.engine && !level.effects // nothing to hear: the sound hardware can sleep
const mix = () => { if (silent()) pause(); else resume(); if (ctx) for (const [o, k] of [[engines, 'engine'], [out, 'effects'], [tones, 'effects']]) o.gain.setTargetAtTime(loud(k), ctx.currentTime, .03) }
export function setLevel(k, v) { level[k] = v; mix() }
export function toggleMute() { muted = !muted; mix(); return muted }

let pitch = 1
export const setPitch = k => { pitch = k } // focus drops the whole engine note
export function update(f, camera, alive, cockpit, wet = 0) { // wet: how hard it rains, 0 to 1
  camera.getWorldPosition(ear); right.setFromMatrixColumn(camera.matrixWorld, 0)
  if (!ctx || silent() || tick++ % 3) return
  const set = (p, v) => { const on = v > .0005; if (on && p.idle > 10) p.end.connect(p.to); if (on) p.idle = 0; p.setTargetAtTime(v > 2 ? v * pitch : v, ctx.currentTime, .07) } // over 2 it is a frequency, not a loudness
  for (const { g } of Object.values(loops)) if (g.idle++ === 10) g.end.disconnect() // silent for half a second: unplugged until it is wanted, or the phone goes on working it out
  set(loops.rain.g, wet * .07)
  still += (hushed - still) * (hushed ? .06 : .4); set(drone.gain, 1 - still * .96); set(dull.gain, 1 - still * .82)
  if (still > .5 && alive && every('heart', .86)) for (const [vol, wait] of [[.9, 0], [.6, .24]]) hit({ vol, wait, dur: .3, f0: 120, f1: 40, thump: 58, attack: .012, to: engines })
  { const a = (way = (way + 1) % WAYS) / WAYS * 6.2832, x = Math.cos(a), z = Math.sin(a); walls[way] = 0; if (ear.y < 1600 && !f.space) for (let r = 90; r < FAR; r += 60 + r * .16) if (height(ear.x + x * r, ear.z + z * r) > ear.y + r * .04 + 12) { walls[way] = r; break } }
  deaf = Math.max(0, deaf - .035); thin = !!f.space; canopy.forEach((c, i) => set(c.frequency, (cockpit && alive ? i < 2 ? 340 : 1000 : 2e4) * (i < 2 ? .012 ** deaf : 1)))
  spool += clamp((f.rest > 0 ? Math.max(0, 1 - f.rest / 4.5) : 1) - spool, -.05, .09); breathe(f, alive && cockpit && !f.tank && !f.space)
  if (f.tank) { // diesel clatter and a turret motor instead of a jet
    const on = alive && !f.spec.foot ? 1 : 0, r = f.throttle, k = f.spec.ship ? .5 : cockpit ? .6 : 1
    set(loops.roar.f, (170 + r * 300 + f.speed * 2) * k); set(loops.roar.g, on * (.05 + r * .09)); set(loops.burner.g, 0); set(loops.wind.g, 0)
    set(loops.rumble.f, f.spec.ship ? 26 + r * 10 : 34 + r * 34); set(loops.rumble.g, on * (.07 + r * .08)); set(loops.whine.f, 420 + f.slew * 260); set(loops.whine.g, on * f.slew * .02)
    set(loops.buffet.f, 90 + f.speed * 2); set(loops.buffet.g, on * clamp(f.speed / 70, 0, 1) * .45); return
  }
  if (f.spec.prop) { // a piston engine: a low beat that rises with the throttle, and more wind than noise
    const on = alive ? 1 : 0, run = f.cut > 0 ? 0 : on, r = f.throttle, k = cockpit ? .7 : 1, beat = (20 + f.spec.slow * 30) * (.35 + spool * .65)
    set(loops.rumble.f, beat + r * 34 + f.speed * .06); set(loops.rumble.g, run * (.07 + r * .08) * k * Math.min(1, spool * 3)); set(loops.roar.f, (150 + r * 260) * k); set(loops.roar.g, run * (.08 + r * .13) * spool); set(loops.burner.g, 0); set(loops.whine.g, 0)
    const v = clamp(f.speed / f.spec.slow / 240, 0, 1.3); set(loops.wind.f, 240 + v * 300); set(loops.wind.g, on * v * v * .14); set(loops.buffet.f, 100); set(loops.buffet.g, on * (f.stalled ? .7 : clamp((Math.abs(f.g) - 3) / 6, 0, .7))); return
  }
  if (f.spec.car && f.landed) { // on its wheels it is a car: the engine climbs through five gears
    const on = alive && !(f.cut > 0) ? spool : 0, v = Math.abs(f.v), g = Math.min(4, v / 16 | 0), r = clamp(g ? .42 + (v / 16 - g) * .5 : v / 17, 0, 1), k = cockpit ? .7 : 1, gas = f.throttle
    set(loops.rumble.f, 38 + r * 78); set(loops.rumble.g, on * (.06 + gas * .1) * k); set(loops.roar.f, (190 + r * 420) * k); set(loops.roar.g, on * (.05 + gas * .12)); set(loops.burner.g, 0); set(loops.whine.g, 0)
    set(loops.wind.f, 260 + v * 3); set(loops.wind.g, on * (v / 90) ** 2 * .14); set(loops.buffet.f, 110 + v); set(loops.buffet.g, on * (f.brake && v > 12 ? .35 : Math.min(.16, v / 400))); return
  }
  const on = alive ? 1 : 0, run = (f.cut > 0 ? 0 : on) * spool, t = f.spec.dry ? f.throttle * .7 : burn(f), ab = clamp((t - .75) * 4, 0, 1), v = clamp(f.speed / 240, 0, 1.3), hull = cockpit ? .55 : 1
  set(loops.roar.f, (220 + t * 480) * hull); set(loops.roar.g, run * (.12 + t * .24) * hull)
  set(loops.burner.f, 150 + ab * 180); set(loops.burner.g, on * ab * .55 * hull)
  set(loops.rumble.f, 42 + t * 34); set(loops.rumble.g, run * (.025 + t * .035))
  set(loops.whine.f, (260 + t * 240 + v * 40) * (.3 + spool * .7)); set(loops.whine.g, (f.cut > 0 ? 0 : on) * Math.min(1, spool * 2.5) * (.012 + t * .008 + (f.rest > 0) * .008) * (cockpit ? 1.5 : 1)) // a hum: anything higher is tiring on a phone's speaker
  set(loops.wind.f, 260 + v * 420); set(loops.wind.g, on * v * v * (cockpit ? .24 : .16) * Math.min(1, Math.exp((2900 - f.pos.y) / 9000)))
  if (f.space) { // no wind out here: only what comes through the frame, a deep growl under a hollow whistle, and the hiss of the brakes
    set(loops.roar.f, 160 + t * 260); set(loops.burner.f, 80 + t * 90); set(loops.burner.g, on * (t * .5 + f.retro * .3) * hull); set(loops.rumble.f, 30 + t * 22); set(loops.rumble.g, run * (.03 + t * .05))
    set(loops.whine.f, 180 + t * 420); set(loops.wind.f, 2600); set(loops.wind.g, on * f.retro * .16)
  }
  const strain = clamp((Math.abs(f.g) - 4) / 11, 0, 1) + (f.stalled ? .7 : 0)
  set(loops.buffet.f, 130 + strain * 160); set(loops.buffet.g, on * clamp(strain, 0, 1) * .9)
}

// The pilot, heard from the inside: short breaths held against the pull, and one long one when it is over
const air = (vol, dur, f0, f1, attack, wait = 0) => hit({ vol, dur, f0, f1, attack, wait, type: 'bandpass', q: 1.6, to: tones })
export const gasps = (k = 1, wait = 0) => { air(.34 * k, .2, 620, 1150, .07, wait); air(.46 * k, .3, 900, 420, .015, wait + .27) }, sigh = (wait = .15) => air(.55, 1.5, 980, 340, .22, wait)
function breathe(f, on) {
  const g = on ? Math.abs(f.g) : 0
  if (!on) { held = 0; return }
  if (g > 4.5) { held += .05; if (held > .5 && (gasp -= .05) <= 0) { gasp = 1.15 + Math.random() * .3; gasps(Math.min(1, .45 + held * .1)) } }
  else if (g < 2.2) { if (held > 1.4) sigh(); held = gasp = 0 }
}
// A plane that crosses close by. Where it will be is known well enough to write the whole sound at once: the side it is on, how loud, and its pitch, which drops as it goes past. r: from the ear to it, v: how it moves past
export function scream(r, v, near) { // near: seconds until it is closest
  if (!ctx || silent() || voices > 26) return
  const N = 40, T = near + 1.3, t = ctx.currentTime, [side, loud, pitch, hiss] = Array.from({ length: 4 }, () => new Float32Array(N))
  for (let i = 0; i < N; i++) { const s = i / (N - 1) * T; d.copy(r).addScaledVector(v, s); const far = d.length() || 1, k = SOUND_SPEED / Math.max(180, SOUND_SPEED + d.dot(v) / far); side[i] = clamp(d.dot(right) / (far + 8), -.95, .95); loud[i] = .5 * Math.min(1, i / 4, (N - 1 - i) / 8) / (1 + (far / 75) ** 1.6) + 1e-5; pitch[i] = Math.min(900, 210 * k); hiss[i] = Math.min(2600, 720 * k) }
  const o = ctx.createOscillator(), s = ctx.createBufferSource(), b = filter('bandpass', 700, 1.4), g = gain(0), og = gain(.22), st = ctx.createStereoPanner(); o.type = 'sawtooth'; s.buffer = noise; s.loop = true
  o.frequency.setValueCurveAtTime(pitch, t, T); b.frequency.setValueCurveAtTime(hiss, t, T); st.pan.setValueCurveAtTime(side, t, T); g.gain.setValueCurveAtTime(loud, t, T)
  chain(o, og, g); chain(s, b, gain(2.4), g, st, tones); for (const n of [o, s]) { n.start(t); n.stop(t + T) } voices++; s.onended = () => voices--
}
// Filtered noise hit that falls from f0 to f1, plus an optional falling sine thump.
function hit({ p, vol, dur, f0, f1, type = 'lowpass', q = .7, thump = 0, attack = .003, range = 260, wait = 0, to = out }) {
  if (!ctx || silent() || voices > 28) return
  let v = vol, pan = 0, delay = 0, far = 0; if (thin && p) { type = 'lowpass'; q = .7; f0 = Math.min(f0, 260); f1 = Math.min(f1, 50); range *= 1.6 } // no air: a thump and nothing else
  if (p) {
    d.subVectors(p, ear); const dist = d.length()
    far = clamp(dist / 1500, 0, .85); v /= 1 + (dist / range) ** 1.5; delay = dist / SOUND_SPEED; pan = clamp(d.dot(right) / (dist + 40), -.8, .8)
  }
  if (v < .004) return
  const t = ctx.currentTime + delay + wait, g = gain(0), b = filter(type, f0, q), s = ctx.createBufferSource(), st = ctx.createStereoPanner()
  st.pan.value = pan; s.buffer = noise; s.loop = true
  b.frequency.setValueAtTime(f0 * (1 - far), t); b.frequency.exponentialRampToValueAtTime(Math.max(30, f1 * (1 - far * .5)), t + dur)
  const env = (g, v, dur) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + dur) }
  env(g, v, dur); chain(s, b, g, st, to); s.start(t, Math.random() * 2); s.stop(t + dur + .02)
  if (thump) {
    const o = ctx.createOscillator(), og = gain(0)
    o.frequency.setValueAtTime(thump, t); o.frequency.exponentialRampToValueAtTime(thump * .3, t + dur * .6)
    env(og, v * 1.15, dur * .7); chain(o, og, st); o.start(t); o.stop(t + dur)
  }
  voices++; s.onended = () => voices--
}
// What comes back off the mountains, late and duller. In a canyon there are walls close by on both sides, and it goes to and fro between them
function echo(kind, gap, vol, sound) {
  if (!ctx || thin || !every('echo' + kind, gap)) return
  const near = [...walls.keys()].filter(i => walls[i]).sort((a, b) => walls[a] - walls[b]), first = near[0]; if (first === undefined) return
  const other = near.find(i => Math.abs((i - first + WAYS * 1.5) % WAYS - WAYS / 2) > 3), say = (i, r, k) => hit({ ...sound, p: back.set(ear.x + Math.cos(i / WAYS * 6.2832) * 60, ear.y, ear.z + Math.sin(i / WAYS * 6.2832) * 60), range: 1e4, vol: vol * k / (1 + r / 700), wait: r * 2 / SOUND_SPEED })
  say(first, walls[first], 1); if (other === undefined) return
  const both = walls[first] + walls[other]; say(other, walls[other], .9); if (both < 1300) for (let n = 1; n < 4; n++) say(n % 2 ? first : other, walls[n % 2 ? first : other] + both * n * .5, .75 ** n)
}
const back = new Vector3()
const every = (k, s) => { if (!ctx || ctx.currentTime - (last[k] ?? -9) < s) return false; last[k] = ctx.currentTime; return true }

export const gun = () => { hit({ vol: .44, dur: .13, f0: 2900, f1: 260, thump: 105 }); echo('gun', .26, .3, { dur: .3, f0: 1100, f1: 160 }) }
// The A-10's gun: 65 rounds a second run together into one long tearing growl. Called for every round, and rumbles away by itself after the last one
const growl = {}
export function brrt(p) { // p: somebody else's, heard from there
  if (!ctx || silent()) return
  const k = p ? 'far' : 'me', t = ctx.currentTime, rate = ctx.sampleRate
  if (!growl.wave) {
    const a = (growl.wave = ctx.createBuffer(1, rate, rate)).getChannelData(0), gap = rate / 65
    for (let i = 0; i < 65; i++) { const at = Math.floor(i * gap + Math.random() * gap * .08), loud = .8 + Math.random() * .2; for (let j = 0; j < gap * 1.6; j++) { const s = j / rate; a[(at + j) % rate] += loud * ((Math.random() * 2 - 1) * 1.5 * Math.exp(-s / .0045) + Math.sin(s * 1130) * Math.exp(-s / .006) * .45) } }
  }
  const b = growl[k] ??= (() => {
    const s = ctx.createBufferSource(), f = filter('lowpass', 3400), g = gain(0), pan = ctx.createStereoPanner(); s.buffer = growl.wave; s.loop = true
    chain(s, f, g, pan, out); s.start(); s.onended = () => { delete growl[k]; pan.disconnect() }; return { s, f: f.frequency, g: g.gain, pan: pan.pan }
  })()
  let v = 1.1; if (p) { d.subVectors(p, ear); const far = d.length(); v /= 1 + (far / 420) ** 1.5; b.pan.value = clamp(d.dot(right) / (far + 40), -.8, .8) }
  for (const [o, on, off, fade] of [[b.g, v, 0, .2], [b.f, 3400, 380, .1]]) { o.cancelScheduledValues(t); o.setTargetAtTime(on, t, .012); o.setTargetAtTime(off, t + .1, fade) }
  b.s.stop(t + 1.8)
}
export const impact = p => every('impact', .06) && hit({ p, vol: .4, dur: .12, f0: 2600, f1: 600, range: 160 })
export const launch = () => { hit({ vol: 1.6, dur: 1.5, f0: 2400, f1: 260, type: 'bandpass', q: .8, attack: .12 }); hit({ vol: .6, dur: .2, f0: 900, f1: 150, thump: 120 }) }
export const ignite = () => { hit({ vol: 1.7, dur: 2.2, f0: 5200, f1: 90, thump: 60, attack: .03 }); hit({ vol: .7, dur: 1.4, f0: 300, f1: 3400, type: 'bandpass', q: 3, attack: .25 }) }
export const beam = p => { hit({ p, vol: 1, dur: 1.7, f0: 2600, f1: 900, type: 'bandpass', q: 9, attack: .05 }); hit({ p, vol: .8, dur: 1.6, f0: 420, f1: 160, thump: 95, attack: .02 }) }
export const plasma = p => hit({ p, vol: .3, dur: .11, f0: 5200, f1: 700, type: 'bandpass', q: 3, thump: 420 })
export const boom = (p, r) => {
  const off = p ? d.subVectors(p, ear).length() : 0; if (off < 900) echo('boom', .5, 1.1 * Math.min(r, 130) / 62 / (1 + off / 420), { dur: 2.6, f0: 620, f1: 48, attack: .05 })
  r = Math.min(r, 130) // the biggest bomb is not five times as loud
  hit({ p, vol: 1.1 * r / 62, dur: 2.8, f0: 2200, f1: 60, thump: 90, range: 420 })
  hit({ p, vol: .8 * r / 62, dur: .3, f0: 6000, f1: 700, range: 300 })
}
export const thunder = p => { hit({ p, vol: 1.5, dur: 3.6, f0: 420, f1: 45, thump: 52, attack: .12, range: 1500 }); hit({ p, vol: .7, dur: 1.1, f0: 1300, f1: 120, attack: .02, range: 700 }) }
export const quake = (p, k) => hit({ p, vol: 1.9 * k, dur: 2.6, f0: 210, f1: 38, thump: 40, attack: .15, range: 900 })
export const sonic = p => { if (!p) echo('boom', .5, 1.2, { dur: 1.8, f0: 900, f1: 50, attack: .02 }); for (const [vol, wait] of [[1.5, 0], [1.1, .13]]) hit({ p, vol, wait, dur: 1.3, f0: 5200, f1: 55, thump: 70, attack: .001, range: 700 }) } // the double crack
export const glass = p => every('glass', .07) && (hit({ p, vol: .5, dur: .35, f0: 5200, f1: 2600, type: 'bandpass', q: 1.5, range: 200 }), hit({ p, vol: .3, wait: .1, dur: .5, f0: 6800, f1: 3800, type: 'bandpass', q: 5, range: 200 }))
export const cannon = p => { if (!p || d.subVectors(p, ear).length() < 500) echo('boom', .5, .9, { dur: 1.6, f0: 700, f1: 55, attack: .03 }); hit({ p, vol: 1.3, dur: 1, f0: 3200, f1: 70, thump: 105, range: 420 }); hit({ p, vol: .8, dur: .12, f0: 7000, f1: 900, range: 300 }) }
export const flak = p => every('flak', .05) && hit({ p, vol: .7, dur: .28, f0: 1500, f1: 160, thump: 90, range: 260 })
export const rubble = p => every('rubble', .09) && hit({ p, vol: .7, dur: .7, f0: 650, f1: 90, thump: 65, range: 330 })
export const snap = p => every('snap', .08) && hit({ p, vol: .5, dur: .22, f0: 1900, f1: 350, type: 'bandpass', q: 2, range: 160 })
export const notch = () => hit({ vol: .28, dur: .03, f0: 3000, f1: 1500, type: 'bandpass', q: 4 })
export const step = () => hit({ vol: .16, dur: .05, f0: 700, f1: 180, type: 'bandpass', q: 1.5 })
export const dry = () => hit({ vol: .22, dur: .04, f0: 2600, f1: 1400, type: 'bandpass', q: 5 })
export const ratchet = () => { hit({ vol: .5, dur: .035, f0: 4200, f1: 1800, type: 'bandpass', q: 3 }); hit({ vol: .3, dur: .05, f0: 900, f1: 400, type: 'bandpass', q: 4 }) }
export const creak = k => { hit({ vol: .22 + .3 * k, dur: .3, f0: 190 + Math.random() * 90, f1: 120, type: 'bandpass', q: 14, attack: .05 }); hit({ vol: .2 * k, dur: .16, f0: 620, f1: 480, type: 'bandpass', q: 18, attack: .03, wait: .1 }) } // the frame, bending
export const clunk = () => { hit({ vol: .65, dur: .13, f0: 1500, f1: 160, thump: 150 }); hit({ vol: .35, dur: .05, f0: 3600, f1: 2200, type: 'bandpass', q: 6 }) }
// overdrive going into step n: the lever hits its gate, then the latch drops behind it. Higher and harder each step
export const gate = n => { const k = 1 + n * .12; hit({ vol: 1.1, dur: .2, f0: 900 * k, f1: 70, thump: 70 + n * 12 }); hit({ vol: .7, dur: .06, f0: 4200 * k, f1: 1800, type: 'bandpass', q: 5 }); hit({ vol: .6, wait: .07, dur: .1, f0: 1600 * k, f1: 200, thump: 120 }) }
export const chirp = () => { for (const [vol, wait] of [[.6, 0], [.45, .09]]) hit({ vol, wait, dur: .2, f0: 3400, f1: 1500, type: 'bandpass', q: 8, attack: .01 }) } // tyres that were standing still meet the runway
export const foeGun = p => every('foeGun', .07) && hit({ p, vol: .4, dur: .09, f0: 2200, f1: 380, thump: 130, range: 300 })
export const struck = () => hit({ vol: .8, dur: .2, f0: 2400, f1: 180, thump: 110 })
export const whoosh = () => hit({ vol: .55, dur: .45, f0: 500, f1: 2600, type: 'bandpass', q: .9, attack: .16 })
export const graze = (p, n) => { const k = 1 + Math.min(n, 6) * .13; hit({ p, vol: 1, dur: .42, f0: 2300 * k, f1: 380 * k, type: 'bandpass', q: 1.1, attack: .05 }); hit({ p, vol: .55, dur: .22, f0: 700, f1: 130, thump: 70, attack: .03 }) } // air torn off something close by, sharper each time in a row
export function beep(freq, dur, vol, from) { // from: where in the world it comes from, heard on that side
  if (!ctx || silent()) return
  const o = ctx.createOscillator(), g = gain(0), t = ctx.currentTime; o.type = 'square'; o.frequency.value = freq
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + .004); g.gain.setValueAtTime(vol, t + dur); g.gain.linearRampToValueAtTime(.0001, t + dur + .02)
  const side = ctx.createStereoPanner(); if (from) { d.subVectors(from, ear); side.pan.value = clamp(d.dot(right) / (d.length() + 1), -.9, .9) }
  chain(o, filter('lowpass', 2600), g, side, tones); o.start(t); o.stop(t + dur + .03)
}
export function chime(freq, dur, from) { beep(freq, dur, .07, from); beep(freq * 1.5, dur * .6, .03, from) } // how the visitors talk
const SCALE = [0, 2, 4, 7, 9]
export const combo = (n, notes) => { for (let i = 0; i < notes; i++) { const k = n + i; setTimeout(beep, i * 65, 330 * 2 ** ((SCALE[k % 5] + 12 * Math.floor(k / 5) / 1.6) / 12), .07, .1) } } // climbs with the multiplier
export const drain = () => { beep(300, .06, .06); setTimeout(beep, 70, 220, .09, .06) }
export const fanfare = boss => (boss ? [[0, 196], [160, 185], [320, 175], [480, 131]] : [[0, 392], [110, 523], [220, 659], [330, 784]]).forEach(([t, f]) => setTimeout(beep, t, f, boss ? .14 : .09, .12))
export const alarm = () => { for (const [i, f] of [[0, 620], [1, 880], [2, 620], [3, 880]]) setTimeout(beep, i * 130, f, .09, .1) }
export const pops = p => { for (let i = 0; i < 5; i++) setTimeout(() => hit({ p, vol: .7, dur: .09, f0: 3800, f1: 700, thump: 190 }), i * 55) }
export const tink = p => every('tink', .045) && hit({ p, vol: .3, dur: .09, f0: 6200 + Math.random() * 1800, f1: 4200, type: 'bandpass', q: 14, range: 130 }) // brass on a roof
export const cooling = (k = 1) => hit({ vol: .13 * k, dur: .025, f0: 5200, f1: 3800, type: 'bandpass', q: 9 }) // hot metal cooling
export const ricochet = p => { if (!every('ricochet', .12)) return; const f = 2600 + Math.random() * 1500; hit({ p, vol: .42, dur: .38, f0: f, f1: f * .35, type: 'bandpass', q: 16, range: 260 }) }
export const slam = p => { hit({ p, vol: 1.4, dur: 1.6, f0: 900, f1: 60, thump: 46, attack: .03, range: 700 }); hit({ p, vol: .6, dur: 1.9, f0: 3600, f1: 700, type: 'bandpass', q: .6, attack: .12, range: 420 }) } // the sea falling shut
export const fooled = () => { beep(660, .08, .1); setTimeout(beep, 90, 990, .16, .1) }
export const grind = () => every('grind', .1) && hit({ vol: .6, dur: .24, f0: 1700 + Math.random() * 900, f1: 700, type: 'bandpass', q: 7, thump: 60, attack: .01 }) // a saw in the hull
// The Night Train: wheels over a joint, the breath of the engine, and a horn of four low notes that do not go together
export const wheels = (p, k) => { for (const wait of [0, .09]) hit({ p, vol: .8 * k, wait, dur: .16, f0: 1100, f1: 90, thump: 62, range: 330 }) }
export const chuff = (p, k) => hit({ p, vol: .7 + k * .5, dur: .34, f0: 900 + k * 500, f1: 110, attack: .03, range: 480 })
export const horn = p => { if (every('horn', 2.5)) for (const f of [73, 92, 110, 155]) beep(f, 2.1, .055, p) }
export const hiss = () => hit({ vol: .3, dur: .55, f0: 3600, f1: 2400, type: 'bandpass', q: .8 }) // a radio with nobody on it any more
export const reloaded = () => hit({ vol: .1, dur: .07, f0: 1500, f1: 700, type: 'bandpass', q: 4 })
