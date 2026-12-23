// Rooms for Pixel jet. One Durable Object per join code passes messages between up to eight players and
// remembers the damage to the world, so someone who joins late sees the same ruins.
import { DurableObject } from 'cloudflare:workers'

const MAX = 8, KEEP = 10 * 60e3, LOG = 4000, FAST = 30, SAVE = 6e3 // players, how long an empty room stays open, damage remembered, messages a second, how often damage is saved
const SITES = /^(https:\/\/cmdr-duckworthy\.github\.io|https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?)$/
const KINDS = { x: 1, b: 1, t: 1, u: 1, v: 1, f: 0, h: 0, k: 0, d: 0, g: 0, c: 0, l: 0, m: 0, s: 0, p: 0, w: 0, e: 0, q: 0, j: 0 } // events, and whether they change the world for good

export default {
  async fetch(request, env) {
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
