// The panel career mode is run from: the logbook, the job board, the hangar and the save code, one page at a time.
import { career, board, buy, takeStray, begin, away, spare, hire, recall, ROUTES, LOADS, called, planeOf, next, know, pack, unpack, restore, PLANES, forSale, write, CHAPTERS } from './career.js'
import { fast, CAST, face, still } from './talk.js'
import { play } from './scene.js'
import { nameIt, known } from './scan.js'
import { sky, system, placeOf, starOf, worldOf } from './stars.js'
import { findOf, picture } from './finds.js'
import { HOMES, world } from './worlds.js'
import { where } from './harrow.js'
import * as sfx from './audio.js'

const box = document.getElementById('office'), n = v => Math.round(v).toLocaleString('en'), digits = v => String(Math.round(v)).padStart(7, '0').split('').map(d => `<span>${d}</span>`).join('')
let view = 0 // which Stray is on show, once there are several
const lone = () => career.data.strays.l[view], owns = p => p.stray ? !!lone()?.done : career.data.own.includes(p.ride), lack = p => owns(p) ? 0 : p.stray ? 3 - lone().k.length : p.old !== undefined ? 5 - career.data.barn.p[p.old] : 0
let to = {}, page = '', at = 0, tickets = [], shown = 0, t = 0, since = 0, sold = -1, saving = null, sale = PLANES, hand = 'magpie', dest = 0, spot = 0, named = null // spot: the place being named. named: what to do afterwards, when the star map asked
export const office = { get open() { return box.open }, get page() { return page }, get tickets() { return tickets } }
// go: { fly(ticket), pick(ride), leave(), name(canvas, text), icon(canvas, ride) } from main.js
export const setupOffice = go => { to = go }
const $ = s => box.querySelector(s), all = s => [...box.querySelectorAll(s)]
const head = (word, more = '') => `<header><h1><canvas id="o-title" role="img" aria-label="${word}"></canvas></h1>${more}<div class="odo" role="img">${digits(shown)}</div></header>`
const portrait = (who, mood, dark = false) => `<canvas data-face="${who}" data-mood="${mood}" ${dark ? 'data-dark="1"' : ''} width="40" height="40" aria-hidden="true"></canvas>`

const PAGES = {
  book() {
    const c = career.data, p = c && next(c)
    return head('LOGBOOK') + `<div class="pair"><p><b>${c ? `${c.ch}. ${CHAPTERS[c.ch - 1]}` : 'Harrow Field'}</b><br>${c ? `Day ${c.day}, ${c.flights} job${c.flights === 1 ? '' : 's'} flown` : 'An airfield that needs a pilot'}</p>${p ? `<p><b>Next: ${p.name}</b><br>${c.cash >= p.cost ? 'You can buy it' : n(p.cost - c.cash) + ' to go'}</p>` : ''}</div>`
      + (p ? `<div class="save" role="img" aria-label="${n(c.cash)} of ${n(p.cost)} saved"><i style="width:${Math.min(100, c.cash / p.cost * 100)}%"></i></div>` : '')
      + `<p><b>People you know</b></p><div class="people">${Object.keys(CAST).sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b)).map(w => portrait(w, 'calm', c?.met[w] === undefined)).join('')}</div>`
      + `<footer>${c ? '<button class="go" data-do="on">Continue</button><button data-do="new">New career</button><button data-do="code">Save code</button>' : '<button class="go" data-do="start">Start</button><button data-do="code">Save code</button>'}<button data-do="back">Back</button></footer>`
  },
  sure: () => head('LOGBOOK') + `<p><b>Start again?</b></p><p>Day ${career.data.day} and everything you own at Harrow Field will be gone. Copy the save code first if you might want it back.</p><footer><button class="go" data-do="keep">Keep this career</button><button data-do="wipe">Start again</button></footer>`,
  board() {
    const c = career.data
    return head('JOB BOARD', `<p>Harrow Field, day ${c.day}</p>`) + `<div class="tickets">${tickets.map((k, i) => `<button class="ticket${k.ride === undefined ? ' off' : ''}" data-ticket="${i}"><span class="top">${portrait(k.who, k.mood)}<b>${n(k.pay)}</b></span><span class="tape" style="background:${CAST[k.who].tape}">${CAST[k.who].name}</span><b>${k.title}</b><span>${k.ride === undefined ? 'Needs a ' + k.what : k.what}. ${k.more}</span><span class="stamp">TAKEN</span></button>`).join('')}</div>`
      + `<footer><button class="go" data-do="fly"></button><button data-do="hangar">Hangar</button><button data-do="back">Back</button></footer>`
  },
  hangar() {
    return head('HANGAR') + `<div class="shed"><div class="boss">${portrait('otis', 'calm')}<span class="tape">OTIS</span><p class="crt" role="status"></p></div><div class="planes">${sale.map(p => `<button class="card" data-plane="${p.ride}"><canvas data-icon="${p.ride}" width="44" height="44" aria-hidden="true"></canvas><span><b>${p.name}</b>${p.job}</span><span class="tag"></span></button>`).join('')}</div></div>`
      + `<footer><button class="go" data-do="buy"></button>${HANDS.some(w => career.data.met[w] !== undefined) ? '<button data-do="crew">Pilots</button>' : ''}${career.data.finds.length ? '<button data-do="shelf">Shelf</button>' : ''}${far() ? '<button data-do="map">Map</button>' : ''}<button data-do="board">Back</button></footer>`
  },
  crew: () => head('PILOTS') + `<p>They fly planes you can spare while you work. Every job you finish, they bring something home.</p><div class="planes one">${HANDS.filter(w => career.data.met[w] !== undefined).map(w => { const h = career.data.hire[w], p = h && planeOf(h.ride); return `<button class="card" data-hand="${w}">${portrait(w, h ? 'happy' : 'calm')}<span><b>${title(w)}</b>${h ? h.back ? `${p.name}, on the way home` : `${p.name}, ${ROUTES[h.ride].toLowerCase()}${h.to ? ' to ' + called(h.to) : ''}` : 'Free, waiting for a plane'}</span><span class="tag${h ? ' mine' : ''}">${h ? h.back ? 'BACK TOMORROW' : n(Math.round(p.rate / 50) * 10) + ' A JOB' : 'GIVE A PLANE'}</span></button>` }).join('')}</div><p id="o-note" role="status"></p><footer><button class="go" data-do="hangar">Back</button></footer>`,
  lend: () => head('PILOTS') + `<p>Which one does ${title(hand)} fly${dest ? ' to ' + called(dest) : ''}?</p><div class="planes one">${spare().filter(r => !dest || planeOf(r).space).map(r => { const p = planeOf(r); return `<button class="card" data-lend="${r}"><canvas data-icon="${r}" width="44" height="44" aria-hidden="true"></canvas><span><b>${p.name}</b>${ROUTES[r]}</span><span class="tag">${n(Math.round(p.rate / 50) * 10)}</span></button>` }).join('')}</div><footer><button class="go" data-do="${dest ? 'map' : 'crew'}">Back</button></footer>`,
  shelf() { const f = career.data.finds, l = []; for (let i = 0; i < Math.max(6, f.length); i += 3) l.push([f[i], f[i + 1], f[i + 2]]); return head('SHELF') + `<div class="planes one">${l.map(r => `<div class="plank">${r.map(id => { const o = id && findOf(id); return o ? `<div><canvas data-find="${o.kind}" width="16" height="16" aria-hidden="true"></canvas>${o.name}<span class="faint">${title((career.data.worlds[o.w]?.name || 'a far world').toLowerCase())}</span></div>` : '<div></div>' }).join('')}</div>`).join('')}</div><footer><button class="go" data-do="hangar">Back</button></footer>` },
  name: () => `<header><h1><canvas id="o-title" role="img" aria-label="NAME IT"></canvas></h1></header><p id="o-note" role="status">You got here first. What is it called?</p><div class="names">${(starOf(spot) ? system(starOf(spot)) : HOMES)[worldOf(spot)].names.map(n => `<button data-call="${n}">${n}</button>`).join('')}</div><div class="type"><input id="o-call" type="text" value="${known(worldOf(spot), starOf(spot)).name}" maxlength="12" aria-label="Your own name for it" placeholder="Or type one" autocapitalize="characters" autocomplete="off" spellcheck="false"><button data-do="call">Use it</button></div><footer><button data-do="back">Later</button></footer>`,
  code: () => head('SAVE CODE') + `<p id="o-note" role="status">${saving ? `Day ${saving.day}, ${n(saving.cash)} saved, ${saving.own.length} plane${saving.own.length > 1 ? 's' : ''}. Put this in place of the career you have now?` : 'Copy this and keep it somewhere safe. Paste one here to go on from it.'}</p>${saving ? '' : `<textarea id="o-code" aria-label="Save code" spellcheck="false" autocapitalize="off" autocomplete="off">${career.data ? pack(career.data) : ''}</textarea>`}`
    + (saving ? '<footer><button class="go" data-do="swap">Use it</button><button data-do="code">No</button></footer>' : `<footer><button class="go" data-do="copy" ${career.data ? '' : 'disabled'}>Copy</button><button data-do="paste">Paste</button><button data-do="load">Use this code</button><button data-do="book">Back</button></footer>`),
}
const ORDER = ['june', 'otis', 'toby', 'kestrel', 'magpie', 'finch', 'vale'], HANDS = ['magpie', 'finch'], title = s => s[0].toUpperCase() + s.slice(1), WORD = { crew: 'PILOTS', lend: 'PILOTS', book: 'LOGBOOK', sure: 'LOGBOOK', board: 'JOB BOARD', hangar: 'HANGAR', code: 'SAVE CODE', shelf: 'SHELF', name: 'NAME IT' }
const far = () => career.data.moon === LOADS.length
function turn(name) {
  page = name; sale = PLANES.filter(p => forSale(p) || career.data?.own.includes(p.ride)); if (name === 'board') { tickets = board(where); at = Math.max(0, tickets.findIndex(k => k.ride !== undefined)) } if (name === 'hangar') { at = sale.indexOf(next(career.data)) ; if (sold >= 0) at = sale.indexOf(planeOf(sold)); if (at < 0) at = 0; sold = -1 }
  if (career.data) { view = career.data.strays.at; if (lone()) to.look(33, lone().id) } if (name !== 'hangar') shown = career.data?.cash ?? 0
  box.className = ['board', 'hangar'].includes(name) ? '' : 'book'; box.ariaLabel = WORD[name].toLowerCase(); box.innerHTML = PAGES[name](); to.name($('#o-title'), WORD[name]); if ($('.odo')) $('.odo').ariaLabel = n(shown) + ' credits'
  for (const c of all('[data-find]')) picture(c.getContext('2d'), c.dataset.find)
  for (const c of all('[data-icon]')) { const r = +c.dataset.icon; if (planeOf(r).old !== undefined) to.look(r); to.icon(c, r) }
  since = t; update(); paint(); (name === 'board' ? $(`[data-ticket="${at}"]`) : name === 'hangar' ? all('.card')[at] : name === 'crew' || name === 'lend' ? $('.card') ?? $('.go') : $('button.go:not(:disabled)') ?? $('button'))?.focus({ focusVisible: false })
}
const history = ride => { const l = career.data.log[ride]; return l && (l.h > 60 || l.land) ? `<small>${l.h < 3600 ? Math.round(l.h / 60) + ' min' : (l.h / 3600).toFixed(1) + ' h'}, ${l.land} landing${l.land === 1 ? '' : 's'}${l.kill ? `, ${l.kill} kills` : ''}${l.patch.length ? `, ${l.patch.length} patch${l.patch.length > 1 ? 'es' : ''}` : ''}</small>` : '' }
function update() { // what is picked, without building the page again, so nothing loses its place
  if (page === 'board') {
    all('.ticket').forEach((b, i) => { b.classList.toggle('up', i === at); b.ariaPressed = i === at; b.querySelector('canvas').dataset.mood = i === at ? 'happy' : tickets[i].mood })
    const k = tickets[at], go = $('.go'); go.disabled = !k || k.ride === undefined; go.textContent = !k ? 'No jobs today' : k.ride === undefined ? 'Needs a ' + k.what : 'Fly: ' + k.title
  } else if (page === 'hangar') {
    const c = career.data, p = sale[at], mine = owns(p), go = $('.go'), short = p.cost - c.cash
    all('.card').forEach((b, i) => { const own = owns(sale[i]), g = b.querySelector('.tag'); b.classList.toggle('up', i === at); b.ariaPressed = i === at; g.textContent = own ? away(sale[i].ride) ? 'AWAY' : 'YOURS' : lack(sale[i]) ? `${3 - lack(sale[i])} OF 3 PARTS` : n(sale[i].cost); g.classList.toggle('mine', own && !away(sale[i].ride)) })
    $('.crt').innerHTML = (sold === p.ride ? 'SOLD. ' : '') + (p.stray ? `${to.from(lone().id)}${c.strays.l.length > 1 ? `, ${view + 1} of ${c.strays.l.length}. Press the card for the next` : ''}. ` : '') + p.says + (mine ? history(p.ride) : ''); $('[data-face]').dataset.mood = sold === p.ride ? 'happy' : p.mood
    const out = away(p.ride), miss = lack(p); if (miss) { $('.crt').innerHTML += ` ${['', 'ONE MORE PART.', 'TWO MORE PARTS.', 'THREE PARTS.'][miss]} EACH FROM A KIND OF JOB THAT HAS NOT SENT ONE.`; go.disabled = true; go.textContent = `${miss} part${miss > 1 ? 's' : ''} to go`; return }
    go.disabled = out || !mine && short > 0; go.textContent = out ? `The ${p.name} is out` : mine ? `Fly the ${p.name}` : short > 0 ? n(short) + ' short' : `${p.old === undefined && !p.stray ? 'Buy' : 'Finish'} the ${p.name} for ${n(p.cost)}`
  }
}
const say = s => { const e = $('#o-note'); if (e) e.textContent = s }
const DO = {
  start: () => { begin(); DO.on() }, on: () => { box.close(); to.enter() }, new: () => turn('sure'), keep: () => turn('book'), wipe: () => DO.start(), book: () => turn('book'), board: () => turn('board'), hangar: () => turn('hangar'), crew: () => { dest = 0; turn('crew') }, map: () => { box.close(); to.map() }, 
  shelf: () => turn('shelf'), call: () => { if (nameIt($('#o-call').value, spot)) DO.back(); else say('Letters and numbers, up to twelve.') },
  code: () => { saving = null; turn('code') }, back: () => { box.close(); if (page === 'name' && named) named(); else to.leave(page) },
  fly() { const k = tickets[at]; if (!k || k.ride === undefined) return; const go = () => { box.close(); to.fly(k) }; if (k.who === 'kestrel' && !career.data.seen.includes('rival')) { box.close(); play('rival', () => to.fly(k)) } else go() },
  buy() {
    const p = sale[at]; if (owns(p)) { if (p.stray) takeStray(view); box.close(); return to.pick(p.ride) }
    const first = career.data.own.length === 1; if (!(p.stray ? takeStray(view) : buy(p.ride))) return; sold = p.ride; since = t; if (p.old !== undefined) { to.look(p.ride); to.icon($(`[data-icon="${p.ride}"]`), p.ride) } sfx.fanfare(); sfx.clunk(); update()
    if (first) setTimeout(() => { box.close(); play('bought', () => { open('hangar') }) }, still.matches ? 300 : 1900) // once the money has rolled away
  },
  async copy() { const c = $('#o-code'); try { await navigator.clipboard.writeText(c.value); say('Copied. Keep it somewhere safe.') } catch { c.focus(); c.select(); say(document.execCommand?.('copy') ? 'Copied. Keep it somewhere safe.' : 'Select the code and copy it by hand.') } },
  async paste() { try { $('#o-code').value = await navigator.clipboard.readText(); DO.load() } catch { const c = $('#o-code'); c.value = ''; c.focus(); say('Paste the code in the box, then press Use this code.') } },
  load() { const c = unpack($('#o-code').value); if (!c) return say('That code is not right. Nothing has been changed.'); if (career.data) { saving = c; turn('code') } else { restore(c); turn('book') } },
  swap() { restore(saving); saving = null; turn('book') },
}
box.addEventListener('close', () => { if (career.data?.strays.l.length) to.look(33) }) // back to the one that is flown
let down = false; box.addEventListener('pointerdown', () => { down = true }) // the finger that pressed Jobs comes up over the board, and that is not a tap on it
box.addEventListener('click', e => {
  const b = e.target.closest('button'), own = down || !e.detail; down = false; if (!b || b.disabled || !own) return; sfx.notch()
  if (b.dataset.ticket !== undefined) { at = +b.dataset.ticket; sfx.clunk(); update() } else if (b.dataset.plane !== undefined) { const p = planeOf(+b.dataset.plane), { l } = career.data.strays; if (p.stray && sale[at] === p && l.length > 1) { view = (view + 1) % l.length; to.look(33, lone().id); to.icon(b.querySelector('canvas'), 33) } at = sale.indexOf(planeOf(+b.dataset.plane)); since = t; update() } 
  else if (b.dataset.hand) { hand = b.dataset.hand; const h = career.data.hire[hand]; if (!h) { if (spare().length) turn('lend'); else say('No plane to spare. The Ag Cat stays, and so does the one you fly.') } else if (!h.back) { recall(hand); turn('crew') } }
  else if (b.dataset.call) { nameIt(b.dataset.call, spot); DO.back() }
  else if (b.dataset.lend) { hire(hand, +b.dataset.lend, dest || undefined); sfx.clunk(); dest ? DO.map() : turn('crew') }
  else DO[b.dataset.do]?.()
})
export const back = () => ({ sure: DO.keep, hangar: DO.board, crew: DO.hangar, lend: dest ? DO.map : DO.crew, code: DO.book, shelf: DO.hangar }[page] ?? DO.back)()
box.oncancel = e => { e.preventDefault(); back() }
export function open(name, w = 0, who = '') { // w, who: from the star map, a route to that world for that pilot, or the place to name and what to do afterwards
  if (name === 'name') { spot = w || placeOf(sky.at, world.i); named = who } else { dest = w; if (who) hand = who }
  if (name === 'board' && career.data.worlds[1]?.col === 8 && !career.data.seen.includes('field')) { box.close(); return play('field', () => open('board')) }
  if (name === 'board' && fast(career.data) && career.data.flights > 9 && !career.data.seen.includes('vale')) { box.close(); return play('vale', () => { career.data.ch = 3; write(); to.news(); open('board') }) }
  if (name === 'board' && career.data.drive > 3 && !career.data.seen.includes('drive')) { box.close(); return play('drive', () => open('board')) }
  saving = null; if (!box.open) box.showModal(); if (career.data && name === 'hangar') shown = career.data.cash; turn(name) }
let drawn = 0
function paint() { drawn = t; for (const c of all('canvas[data-face]')) face(c.getContext('2d'), 0, 0, c.dataset.face, c.dataset.mood, t, page === 'hangar' && t - since < 1.8, !!c.dataset.dark) }
export function stepOffice(dt) {
  t += dt; const cash = career.data?.cash ?? 0
  if (shown !== cash) { const d = cash - shown; shown = still.matches || Math.abs(d) < 40 ? cash : shown + Math.trunc(d * .12) + Math.sign(d); const o = $('.odo'); if (o) { o.innerHTML = digits(shown); o.ariaLabel = n(cash) + ' credits' } if (Math.random() < .5) sfx.notch() }
  if (t - drawn > .066) paint()
}
