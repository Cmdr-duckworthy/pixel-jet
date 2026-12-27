// Rooms and accounts for Pixel jet. Accounts are at the end. For rooms, one Durable Object per join code passes messages between up to eight players and
// remembers the damage to the world, so someone who joins late sees the same ruins.
import { DurableObject } from 'cloudflare:workers'

const MAX = 8, KEEP = 10 * 60e3, LOG = 4000, FAST = 30, SAVE = 6e3 // players, how long an empty room stays open, damage remembered, messages a second, how often damage is saved
const SITES = /^(https:\/\/cmdr-duckworthy\.github\.io|https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?)$/
const KINDS = { x: 1, b: 1, t: 1, u: 1, v: 1, f: 0, h: 0, k: 0, d: 0, g: 0, c: 0, l: 0, m: 0, s: 0, p: 0, w: 0, e: 0, q: 0, j: 0 } // events, and whether they change the world for good

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname.startsWith('/account/')) return account(request, env)
    const code = new URL(request.url).pathname.slice(1)
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('Pixel jet rooms are running.')
    if (!SITES.test(request.headers.get('Origin') ?? '') || !/^[A-Z2-9]{5}$/.test(code)) return new Response('Not allowed', { status: 403 })
    return env.ROOMS.get(env.ROOMS.idFromName(code)).fetch(request)
  },
}

export class Room extends DurableObject {
  log = []; rate = new Map()
  constructor(ctx, env) { super(ctx, env); ctx.blockConcurrencyWhile(async () => { this.log = await ctx.storage.get('log') ?? []; this.open = await ctx.storage.get('open') ?? false; this.rules = await ctx.storage.get('rules') ?? 2 }) }

  async fetch(request) {
    const url = new URL(request.url), make = url.searchParams.has('make'), [client, ws] = Object.values(new WebSocketPair())
    this.ctx.acceptWebSocket(ws)
    const others = this.players(ws)
    const no = make && this.open ? 4009 : !make && !this.open ? 4004 : others.length >= MAX ? 4008 : 0 // taken, no such room, full
    if (no) { ws.send(JSON.stringify({ no })); ws.close(no) }
    else {
      if (make) { this.open = true; this.rules = url.searchParams.has('rules') ? url.searchParams.get('rules') & 63 : 2; await this.ctx.storage.put({ open: true, rules: this.rules }) } // 1 enemies, 2 PvP, 4 endless, and 8 times the season, see season.js
      const used = others.map(o => o.id), id = [1, 2, 3, 4, 5, 6, 7, 8].find(i => !used.includes(i))
      const name = (url.searchParams.get('name') ?? '').toUpperCase().replace(/[^A-Z0-9 ]/g, '').trim().slice(0, 10) || 'PILOT ' + id
      ws.serializeAttachment({ id, name })
      ws.send(JSON.stringify({ you: id, name, rules: this.rules, players: others.map(({ id, name }) => ({ id, name })), log: this.log }))
      this.tell(ws, { join: id, name })
      if (!others.length) await this.ctx.storage.deleteAlarm()
    }
    return new Response(null, { status: 101, webSocket: client })
  }

  players(but) { return this.ctx.getWebSockets().filter(w => w !== but && w.readyState === 1).map(ws => ({ ws, ...ws.deserializeAttachment() })).filter(p => p.id) }
  tell(from, data) { const s = JSON.stringify(data); for (const p of this.players(from)) try { p.ws.send(s) } catch {} }

  async webSocketMessage(ws, raw) {
    const me = ws.deserializeAttachment(); if (!me?.id) return
    const now = Date.now(), r = this.rate.get(me.id) ?? { t: now, n: 0 }; this.rate.set(me.id, r)
    if (now - r.t > 1000) { r.t = now; r.n = 0 }
    if (++r.n > FAST || typeof raw !== 'string' || raw.length > 8000) return
    let m; try { m = JSON.parse(raw) } catch { return }
    const nums = (a, n) => Array.isArray(a) && a.length <= n && a.every(Number.isFinite)
    const s = nums(m?.s, 26) ? m.s : undefined
    const e = Array.isArray(m?.e) ? m.e.slice(0, 60).filter(v => Array.isArray(v) && Object.hasOwn(KINDS, v[0]) && nums(v.slice(1), 14)) : undefined
    const n = nums(m?.n, 200) ? m.n : undefined, score = nums(m?.r, 16) ? m.r : undefined // computer enemies and the endless score, sent by the player whose game runs them
    if (!s && !e?.length && !n) return
    this.tell(ws, { i: me.id, s, e, n, r: score })
    if (this.rules & 4 && e?.some(v => v[0] === 'w')) { this.log = []; this.dirty = true; await this.ctx.storage.setAlarm(now + SAVE) } // everyone starts over with a whole city
    const lasting = e?.filter(v => KINDS[v[0]] && !(v[0] === 'x' && !v[5])) ?? []
    for (const u of lasting) if (u[0] === 'u') this.log = this.log.filter(v => v[0] !== 'u' || v[1] !== u[1] || v[2] !== u[2] || v[3] !== u[3]) // each says all that is missing from its building, so only the last one counts
    if (lasting.length) { this.log.push(...lasting); if (this.log.length > LOG) this.log.splice(0, this.log.length - LOG); if (!this.dirty) { this.dirty = true; await this.ctx.storage.setAlarm(now + SAVE) } }
  }

  async webSocketClose(ws, code) { try { ws.close(code === 1005 || code === 1006 ? 1000 : code) } catch {} await this.gone(ws) } // answer the goodbye, or the player's side waits for it
  async webSocketError(ws) { await this.gone(ws) }
  async gone(ws) {
    const me = ws.deserializeAttachment(); if (!me?.id) return
    ws.serializeAttachment({}); this.rate.delete(me.id); this.tell(ws, { left: me.id })
    if (!this.players(ws).length) { await this.flush(); await this.ctx.storage.setAlarm(Date.now() + KEEP) }
  }
  async flush() { if (this.dirty) { this.dirty = false; await this.ctx.storage.put('log', this.log) } }
  async alarm() { if (this.players().length) return this.flush(); this.log = []; this.open = false; await this.ctx.storage.deleteAll() }
}

// Accounts: one Durable Object per player, found by a scrambled form of the number Google gives them. No name, address or picture is ever kept, only the save, and a fingerprint of each device's key.
const CLIENT = '663002666394-i4slhehrfg1ndno796rr5pnk92e6bhe5.apps.googleusercontent.com' // public, it is in the page as well
const MOST = 600000, OLD = 30 * 864e5, SOON = 5 * 60e3, PARTS = ['career', 'war', 'paint', 'coat', 'trail', 'tally', 'best', 'race', 'rival', 'name', 'parts', 'yards', 'towns', 'names', 'marks', 'corvus', 'eras', 'games', 'cur'] // letters in a save, how long the other save is kept, how long a pairing code lasts, what a save may hold
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', b64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), text = b => new TextDecoder().decode(b)
const random = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => b.toString(16).padStart(2, '0')).join('')
const print = async s => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))), b => b.toString(16).padStart(2, '0')).join('')
async function google(token, env) { // the player's number, if Google really signed this for the game and it is still fresh
  try {
    const [h, p, s, more] = token.split('.'), head = JSON.parse(text(b64(h))), who = JSON.parse(text(b64(p))), now = Date.now() / 1000; if (more !== undefined || head.alg !== 'RS256') return
    if (who.aud !== CLIENT || !['accounts.google.com', 'https://accounts.google.com'].includes(who.iss) || !(who.exp > now) || !(who.iat < now + 300) || typeof who.sub !== 'string' || !/^\d{1,255}$/.test(who.sub)) return
    const { keys } = env.TEST_KEYS ? JSON.parse(env.TEST_KEYS) : await (await fetch('https://www.googleapis.com/oauth2/v3/certs', { cf: { cacheEverything: true, cacheTtl: 3600 } })).json() // TEST_KEYS is only ever set by accounts.mjs, on the machine it runs on
    const key = keys.find(k => k.kid === head.kid && k.kty === 'RSA'); if (!key) return
    const k = await crypto.subtle.importKey('jwk', { kty: 'RSA', n: key.n, e: key.e }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify'])
    if (await crypto.subtle.verify('RSASSA-PKCS1-v1_5', k, b64(s), new TextEncoder().encode(h + '.' + p))) return who.sub
  } catch {}
}
const fits = s => { if (typeof s !== 'string' || s.length > MOST) return false; try { const o = JSON.parse(s); return o !== null && typeof o === 'object' && !Array.isArray(o) && Object.keys(o).every(k => PARTS.includes(k)) } catch { return false } }
async function account(request, env) {
  const origin = request.headers.get('Origin') ?? '', say = (status, o = {}) => Response.json(o, { status, headers: { 'Access-Control-Allow-Origin': origin, Vary: 'Origin', 'Cache-Control': 'no-store' } })
  if (!SITES.test(origin) || request.method !== 'POST') return new Response('Not allowed', { status: 403 })
  const raw = await request.text(), A = env.ACCOUNTS; if (raw.length > MOST * 5) return say(413)
  let m; try { m = JSON.parse(raw) } catch {} if (m === null || typeof m !== 'object') return say(400)
  const what = new URL(request.url).pathname.slice(9), pair = async c => A.get(A.idFromName('code:' + c))
  if (what === 'in') { const sub = typeof m.credential === 'string' && await google(m.credential, env); if (!sub) return say(401); const id = A.idFromName('google:' + sub); return say(200, await A.get(id).enter(id.toString())) }
  if (what === 'use') { const c = String(m.code).toUpperCase().replace(/[^A-Z0-9]/g, ''), id = c.length === 8 && await (await pair(c)).take(); return id ? say(200, await A.get(A.idFromString(id)).enter(id)) : say(404) }
  const [, id, key] = /^([0-9a-f]{64})\.([0-9a-f]{64})$/.exec(m.token) ?? []; let box; try { box = A.get(A.idFromString(id)) } catch { return say(401) }
  if (what === 'put' && !(fits(m.data) && (m.old === undefined || fits(m.old)) && Number.isInteger(m.base))) return say(400)
  const [status, o] = await box.act(what, key, { data: m.data, old: m.old, base: m.base }); if (status !== 200 || what !== 'code') return say(status, o)
  const code = Array.from(crypto.getRandomValues(new Uint8Array(8)), b => LETTERS[b % LETTERS.length]).join(''); await (await pair(code)).lend(id); return say(200, { code })
}

export class Account extends DurableObject {
  busy = { t: 0, n: 0 }
  slow() { const now = Date.now(); if (now - this.busy.t > 60e3) this.busy = { t: now, n: 0 }; return ++this.busy.n > 40 } // calls a minute
  async state() { const s = this.ctx.storage, save = await s.get('save'), old = await s.get('old'); return { n: save?.n ?? 0, data: save?.data ?? null, at: save?.at ?? 0, old: old && old.at > Date.now() - OLD ? old : null } }
  async enter(id) { // a device comes in and gets a key of its own. The ten used last stay
    const key = random(32), all = [...await this.ctx.storage.list({ prefix: 'key:' })].sort((a, b) => b[1] - a[1]); await this.ctx.storage.delete(all.slice(9).map(([k]) => k)); await this.ctx.storage.put('key:' + await print(key), Date.now())
    return { token: id + '.' + key, ...await this.state() }
  }
  async act(what, key, m) {
    if (this.slow()) return [429, {}]
    const s = this.ctx.storage, k = 'key:' + await print(key), seen = await s.get(k); if (!seen) return [401, {}]
    if (Date.now() - seen > 864e5) await s.put(k, Date.now())
    if (what === 'get' || what === 'code') return [200, await this.state()]
    if (what === 'out') { await s.delete(k); return [200, {}] }
    if (what === 'gone') { await s.deleteAll(); await s.deleteAlarm(); return [200, {}] }
    if (what !== 'put') return [404, {}]
    const now = await this.state(); if (m.base !== now.n) return [409, now] // another device was first
    let { data } = m; if (now.data) { const had = JSON.parse(now.data), has = JSON.parse(data); if (had.games && !has.games) data = JSON.stringify({ ...has, games: had.games, cur: had.cur }) } // a page from before there were several games does not know about the others
    await s.put('save', { n: now.n + 1, data, at: Date.now() }); if (m.old !== undefined) { await s.put('old', { data: m.old, at: Date.now() }); await s.setAlarm(Date.now() + OLD) }
    return [200, { n: now.n + 1 }]
  }
  // The same kind of object under the name of a pairing code: it knows for a few minutes which account made it, once
  async lend(id) { await this.ctx.storage.put('for', { id, till: Date.now() + SOON }); await this.ctx.storage.setAlarm(Date.now() + SOON) }
  async take() { const f = await this.ctx.storage.get('for'); if (!f) return null; await this.ctx.storage.deleteAll(); return f.till > Date.now() ? f.id : null }
  async alarm() { if (await this.ctx.storage.get('for')) await this.ctx.storage.deleteAll(); else await this.ctx.storage.delete('old') }
}
