// Signing in, so the career and everything earned is the same on every phone and computer. The game never needs it: everything is kept here first, and sent when there is time.
// main.js calls keepUp() now and then. The other half is the end of server/worker.js
import { saved, save } from './touch.js'
import { career, bind, clean, goodYards, goodTowns, goodNames, goodMarks, rivals } from './career.js'
import { best, putBest } from './races.js'
import { COURSES } from './racemap.js'
import { kept } from './offline.js'
import { tidy, spread, gather, merge } from './saves.js'

const SERVER = import.meta.env.VITE_ROOMS?.replace(/^ws/, 'http'), CLIENT = '663002666394-i4slhehrfg1ndno796rr5pnk92e6bhe5.apps.googleusercontent.com', KEY = 'pixel-jet-account', EVERY = 30e3, $ = id => document.getElementById(id), { max, min } = Math
export const box = $('account')
let me = null; try { me = JSON.parse(localStorage.getItem(KEY)) } catch {} // token, n: the number of the save both sides have, sent: that save, so it is known when something changed here
let going = null, busy = false, clash = null, old = null, wait = false, last = 0, page = 'main', word = '', code = '', hooks = { applied() {}, free: () => true }
export const account = { get in() { return !!me }, get clash() { return clash }, get wait() { return wait }, get n() { return me?.n }, enter, send, pull, use: c => come('use', { code: c }) } // the tests hold on here
const note = () => { try { me ? localStorage.setItem(KEY, JSON.stringify(me)) : localStorage.removeItem(KEY) } catch {} }

// What goes along. Settings, pictures and flights stay on the device
const snapshot = () => ({ games: tidy(saved).games, cur: saved.cur, career: career.data ?? undefined, war: saved.war, paint: saved.paint, coat: saved.coat, trail: saved.trail, tally: saved.tally, best: saved.best, race: COURSES.map((_, i) => { const b = best(i); return b ? { t: b.t, splits: b.splits, ride: b.ride } : null }), rival: saved.rival, name: saved.name, parts: saved.parts, yards: saved.yards, towns: saved.towns, names: saved.names, marks: saved.marks, corvus: saved.corvus?.own.length || saved.corvus?.to || saved.corvus?.back ? saved.corvus : undefined, eras: Object.keys(saved.eras ?? {}).length ? saved.eras : undefined }) // empty ones stay out: just looking at them would count as something new here
const num = (v, a = 0, b = 1e12) => typeof v === 'number' && v >= a && v <= b, plain = o => o !== null && typeof o === 'object' && !Array.isArray(o), row = (l, n, a) => Array.isArray(l) && l.length <= n && l.every(v => num(v, a))
function world(o) { // what belongs to one free flight
  const out = {}; if (o.yards !== undefined) out.yards = goodYards(o.yards) ?? undefined
  if (o.towns !== undefined) out.towns = goodTowns(o.towns)
  if (o.names !== undefined) out.names = goodNames(o.names)
  if (o.marks !== undefined) out.marks = goodMarks(o.marks)
  if (o.corvus !== undefined) out.corvus = rivals(o.corvus) ?? undefined
  if (num(o.parts, 0, 6)) out.parts = Math.floor(o.parts)
  return out
}
function sane(text) { // a save from elsewhere is read as carefully as a pasted save code
  try {
    const o = JSON.parse(text), out = {}; if (!plain(o)) return null
    if (o.career !== undefined && !(out.career = clean(o.career))) return null
    if (plain(o.war) && num(o.war.lv, 1, 1e4) && num(o.war.won, 0, 1e4) && row(o.war.own, 90, -1) && row(o.war.hold, 90)) out.war = { lv: o.war.lv, won: o.war.won, own: o.war.own, hold: o.war.hold }
    for (const k of ['paint', 'coat', 'trail']) if (num(o[k], 0, 99)) out[k] = Math.floor(o[k])
    if (o.games !== undefined) { // the ones put away are looked at the same way
      out.games = {}; for (const [id, g] of Object.entries(o.games).slice(0, 99)) {
        if (!/^[a-z0-9]{2,12}$/.test(id) || !['career', 'free'].includes(g?.kind) || !num(g.at, 0, 1e14)) return null
        const { data } = g, n = out.games[id] = { kind: g.kind, at: g.at }; if (num(g.ride, 0, 99)) n.ride = g.ride; if (data === undefined) continue
        if (g.kind === 'career') { if (!(n.data = clean(data))) return null } else if (plain(data)) n.data = world(data)
      }
      out.cur = Object.fromEntries(['career', 'free'].filter(k => out.games[o.cur?.[k]]?.kind === k).map(k => [k, o.cur[k]]))
    }
    Object.assign(out, world(o))
    if (plain(o.eras)) out.eras = Object.fromEntries(Object.entries(o.eras).filter(([k, v]) => /^[a-z]{1,12}$/.test(k) && num(v, 1, 1e5)).slice(0, 60))
    if (plain(o.tally)) out.tally = Object.fromEntries(Object.entries(o.tally).filter(([k, v]) => /^[a-zA-Z]{1,16}$/.test(k) && num(v)).slice(0, 200))
    if (row((o.best ?? []).map?.(v => v ?? 0), 60)) out.best = (o.best ?? []).map(v => v ?? 0)
    out.race = COURSES.map((_, i) => { const b = o.race?.[i]; return plain(b) && num(b.t, 1, 1e5) && row(b.splits, 99) && num(b.ride, 0, 99) ? { t: b.t, splits: b.splits, ride: b.ride } : null })
    if (plain(o.rival) && ['met', 'won', 'lost'].every(k => num(o.rival[k], 0, 1e7))) out.rival = { met: o.rival.met, won: o.rival.won, lost: o.rival.lost, last: String(o.rival.last ?? '').slice(0, 24) }
    if (typeof o.name === 'string') out.name = o.name.replace(/[^A-Za-z0-9 ]/g, '').slice(0, 10)
    return out
  } catch { return null }
}
const records = (a, b) => ({ ...a, tally: Object.fromEntries([...new Set([...Object.keys(a.tally ?? {}), ...Object.keys(b.tally ?? {})])].map(k => [k, max(a.tally?.[k] ?? 0, b.tally?.[k] ?? 0)])), best: Array.from({ length: max(a.best?.length ?? 0, b.best?.length ?? 0) }, (_, i) => max(a.best?.[i] ?? 0, b.best?.[i] ?? 0)), eras: a.eras || b.eras ? Object.fromEntries(Object.entries({ ...a.eras, ...b.eras }).map(([k, v]) => [k, min(v, a.eras?.[k] ?? v)])) : undefined, race: COURSES.map((_, i) => { const x = a.race?.[i], y = b.race?.[i]; return x && y ? x.t <= y.t ? x : y : x ?? y ?? null }) }) // a's save with the better of both records
function apply(o) {
  for (const k of ['career', 'war', 'paint', 'coat', 'trail', 'tally', 'best', 'rival', 'name', 'parts', 'yards', 'towns', 'names', 'marks', 'corvus', 'eras', 'games', 'cur']) if (o[k] === undefined) delete saved[k]; else saved[k] = o[k]
  o.race.forEach((b, i) => b && putBest(i, b)); save(); bind(saved, save); hooks.applied()
}

async function ask(what, o = {}) {
  const body = JSON.stringify({ token: me?.token, ...o }), r = await fetch(`${SERVER}/account/${what}`, { method: 'POST', body, headers: { 'Content-Type': 'text/plain' }, keepalive: document.hidden && body.length < 60000, signal: AbortSignal.timeout?.(12000) })
  return [r.status, await r.json().catch(() => ({}))]
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const meet = (theirs, mine, prefer) => merge(spread(sane(JSON.stringify(mine)) ?? mine), spread(theirs), me.sent ? spread(sane(me.sent) ?? {}) : {}, prefer) // read alike, so that only what really differs does
async function settle(there) { // the server has a save that this device has not seen
  old = there.old ?? null; const mine = snapshot(), text = JSON.stringify(mine)
  if (!there.data) { me.n = there.n; me.sent = ''; note(); return put(text) }
  if (there.data === text) { me.n = there.n; me.sent = text; return note() }
  if (!hooks.free()) { wait = true; return } // not under somebody who is flying: the main menu asks
  wait = false; const theirs = sane(there.data); if (!theirs) { word = `The save in your account cannot be read by this version. ${kept() ? 'Press Update the game in Settings' : 'Reload the game'} and try again.`; wait = true; return }
  const { games, clash: both } = meet(theirs, mine)
  if (text !== me.sent && (both || mine.war && theirs.war && !same(mine.war, theirs.war))) { clash = { theirs, text: there.data, n: there.n, at: there.at, cards: [both?.mine ?? mine.career, both?.theirs ?? theirs.career] }; page = 'main'; if (!box.open) openAccount(); return }
  const all = text === me.sent ? theirs : records(gather({ ...theirs, war: theirs.war ?? mine.war }, games), mine)
  apply(all); me.n = there.n; me.sent = there.data; note(); if (text !== me.sent) await put(JSON.stringify(snapshot()))
}
async function put(data, keepOld) {
  if (data === me.sent) return
  try { const now = JSON.parse(data).games; if (!keepOld && Object.keys(JSON.parse(me.sent || '{}').games ?? {}).some(id => !now[id])) keepOld = me.sent } catch {} // a game was deleted: how it was before is kept a while
  const [status, o] = await ask('put', { base: me.n, data, old: keepOld })
  if (status === 200) { me.n = o.n; me.sent = data; if (keepOld) old = { data: keepOld, at: Date.now() }; note() } else if (status === 409) await settle(o); else refused(status)
}
function refused(status) { if (status === 401 && me) { me = null; clash = null; note(); word = 'You are signed out here. Your game is still on this device.' } else throw status }
const run = f => async (...a) => { if (!SERVER || busy) return; busy = true; draw(); try { await f(...a); if (word === LATER) word = '' } catch { word = LATER } finally { busy = false; last = Date.now(); draw() } }, LATER = 'No connection just now. Your game is safe on this device and goes along later.'
export async function send() { return run(async () => { if (me && !clash && !wait) await put(JSON.stringify(snapshot())) })() }
export function pull() { return going = run(async () => { if (!me || clash) return; const [status, o] = await ask('get'); if (status !== 200) return refused(status); old = o.old; if (o.n !== me.n) await settle(o); else { wait = false; await put(JSON.stringify(snapshot())) } })() }
async function come(what, o) { word = ''; return run(async () => { const [status, a] = await ask(what, o); if (status !== 200) { word = what === 'use' && status === 404 ? 'That code is not right, or it is too old. They last five minutes.' : status === 401 ? 'Google did not confirm that sign-in. Please try again.' : LATER; return } me = { token: a.token, n: 0, sent: '' }; page = 'main'; note(); await settle(a) })() }
// Before a game is loaded: what the other devices did, if that takes no longer than a moment. False if there is something to answer first
export async function newest() { if (me && navigator.onLine !== false) { if (wait || !last && !busy) pull(); await Promise.race([going, new Promise(r => setTimeout(r, 4000))]) } return !box.open }
function enter(credential) { return come('in', { credential }) }
export function keepUp() { if (me && navigator.onLine !== false && Date.now() - last > EVERY && !document.hidden) wait || !last ? hooks.free() && pull() : send() }

// The page itself
const day = t => new Date(t).toLocaleDateString('en', { day: 'numeric', month: 'long' }), about = o => o.career ? `Day ${o.career.day}, ${o.career.cash.toLocaleString('en')} saved, ${o.career.own.length} plane${o.career.own.length > 1 ? 's' : ''}` : 'No career yet'
const PAGES = {
  out: () => ['Sign in and your career, paint, records and stations are the same on every phone and computer. You can play without it.', '<div id="c-google"></div><label class="wide">Signed in somewhere else, or in Safari? Get a code there and type it here<span><input id="c-code" maxlength="9" autocapitalize="characters" autocomplete="off" spellcheck="false"><button data-do="use">Use code</button></span></label>', ''],
  main: () => ['You are signed in. ' + (wait ? 'Another device has saved something newer. Go to the main menu to bring it here.' : busy ? 'Saving...' : 'Your game is saved in your account.'), '', '<button data-do="code">Code for another device</button>' + (old && sane(old.data) && hooks.free() ? '<button data-do="old">Other save</button>' : '') + '<button data-do="out">Sign out</button><button data-do="sure">Delete my account</button>'],
  clash: () => ['This device and your account both have something new. Which one do you want to go on with? The other is kept for 30 days.', `<button class="card" data-do="here"><b>This device</b>${about({ career: clash.cards[0] })}</button><button class="card" data-do="there"><b>Your account</b>${about({ career: clash.cards[1] })}<br>Saved ${day(clash.at)}</button>`, ''],
  code: () => [`Type this on the other device, under Account. It works once, for five minutes.`, `<output>${code.slice(0, 4)} ${code.slice(4)}</output>`, '<button data-do="main">Back</button>'],
  old: () => [`The save you did not choose is kept until ${day(old.at + 30 * 864e5)}.`, `<p><b>${about(sane(old.data))}</b></p>`, '<button data-do="swap">Go on with this one</button><button data-do="main">Back</button>'],
  sure: () => ['Delete your account? The save in it is gone for good, and every device is signed out. The game on this device stays.', '', '<button data-do="main">Keep it</button><button data-do="gone">Delete it</button>'],
}
const DO = {
  use: () => account.use($('c-code').value), main: () => { page = 'main'; draw() }, sure: () => { page = 'sure'; draw() }, old: () => { page = 'old'; draw() },
  code: run(async () => { const [status, o] = await ask('code'); if (status !== 200) return refused(status); code = o.code; page = 'code' }),
  out: run(async () => { await put(JSON.stringify(snapshot())).catch(() => {}); await ask('out').catch(() => {}); me = null; note(); window.google?.accounts.id.disableAutoSelect(); word = 'Signed out. Your game is still on this device.' }),
  gone: run(async () => { const [status] = await ask('gone'); if (status !== 200) return refused(status); me = old = clash = null; page = 'main'; note(); word = 'Your account is deleted. Your game is still on this device.' }),
  here: run(async () => { const c = clash, now = snapshot(), mine = records(gather(now, meet(c.theirs, now, 'mine').games), c.theirs); clash = null; try { me.n = c.n; apply(mine); await put(JSON.stringify(snapshot()), c.text) } catch (e) { clash = c; throw e } }),
  there: run(async () => { const c = clash, now = snapshot(), mine = JSON.stringify(now), games = meet(c.theirs, now, 'theirs').games; clash = null; try { me.n = c.n; const all = records(gather(c.theirs, games), JSON.parse(mine)); await put(JSON.stringify(all), mine); if (me && !clash) apply(all) } catch (e) { clash = c; throw e } }),
  swap: run(async () => { const o = sane(old.data), mine = JSON.stringify(snapshot()), all = records(gather(o, merge(spread(JSON.parse(mine)), spread(o), {}, 'theirs').games), JSON.parse(mine)); await put(JSON.stringify(all), mine); if (me && !clash) apply(all); page = 'main' }),
}
let drawn = ''
function draw() {
  if (!box.open) return
  const at = me ? clash ? 'clash' : page === 'old' && !old ? 'main' : page : 'out', [line, body, foot] = PAGES[at](), all = body + foot, on = document.activeElement?.dataset?.do
  $('c-line').textContent = line; $('c-word').textContent = word; if (all !== drawn) { drawn = all; $('c-body').innerHTML = body; $('c-foot').innerHTML = foot + '<button data-do="close">Close</button>'; if (at === 'out') button(); (box.querySelector(`[data-do="${on}"]`) ?? box.querySelector('button'))?.focus({ focusVisible: false }) }
  for (const b of box.querySelectorAll('button')) b.ariaDisabled = busy && b.dataset.do !== 'close'
}
let script = null
function button() { // Google's own button, fetched only once somebody opens this page
  script ??= new Promise((done, fail) => { const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.onload = done; s.onerror = () => { script = null; s.remove(); fail() }; document.head.append(s) })
  script.then(() => { const at = $('c-google'); if (!at || at.childElementCount) return; const id = window.google.accounts.id; id.initialize({ client_id: CLIENT, callback: r => enter(r.credential), ux_mode: 'popup' }); id.renderButton(at, { theme: 'filled_black', size: 'large', text: 'signin_with', shape: 'rectangular', width: min(320, at.clientWidth || 280) }) }).catch(() => { word = 'Google cannot be reached just now.'; if ($('c-google')) $('c-word').textContent = word })
}
export function openAccount() { if (!clash) { word = ''; page = 'main' } drawn = ''; if (!box.open) box.showModal(); draw(); if (me && !clash) pull() }
export function setupAccount(h, name) {
  hooks = h; name($('c-title'), 'ACCOUNT'); $('t-account').hidden = !SERVER; $('t-account').onclick = openAccount
  box.onclick = e => { const k = e.target.closest('button')?.dataset.do; if (k === 'close') box.close(); else if (k) DO[k]() }
  box.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'c-code') { e.preventDefault(); DO.use() } })
  if (me) setTimeout(() => last || busy || !hooks.free() || pull())
  document.addEventListener('visibilitychange', () => { if (!me) return; if (document.hidden) send(); else if (hooks.free()) pull() })
}
