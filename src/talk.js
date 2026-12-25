// The people in career mode: their faces, what they say and when, and the phone they say it on. The drawing is career/ui.js of the mockups.
import { W, H } from './render.js'
import { hudParts, text, safe, OX, OY, scale } from './hud.js'
import { career, know, write } from './career.js'
import { quest } from './quests.js'
import { buzz } from './fx.js'
import * as sfx from './audio.js'

const INK = '#110f1c', PANEL = '#39395a', EDGE = '#6f6e84', DARK = '#242133', CREAM = '#f3e4cf', AMBER = '#e8b050', GREEN = '#86f0a8', RED = '#d9542f'
export const still = matchMedia('(prefers-reduced-motion: reduce)')
export const pen = g => (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h) }
export const type = (g, s, x, y, c, k = 1) => { const was = hudParts.swap(g); g.save(); g.translate(x, y); g.scale(k, k); text(s, 0, 0, c); g.restore(); hudParts.swap(was) }
export const lines = (s, n) => { const out = ['']; for (const w of s.split(' ')) { if ((out.at(-1) + ' ' + w).trim().length > n) out.push(''); out[out.length - 1] = (out.at(-1) + ' ' + w).trim() } return out }

// s: skin, d: its shadow, e: brows, m: lips, back: behind them, tape: the colour of their name label
export const fast = c => c.own.some(r => [0, 1, 4, 5, 6].includes(r)) // has a plane that people notice
export const CAST = {
  june: { name: 'JUNE', s: '#e0a987', d: '#b97d66', e: '#c9c4d4', m: '#8c4a44', back: ['#6f7f4a', '#8a9a55'], tape: '#e8b050',
    body(r) { r(7, 34, 26, 6, '#f3e4cf'); r(10, 32, 20, 2, '#f3e4cf'); r(28, 34, 5, 6, '#cdb79c'); r(11, 34, 4, 6, '#3f5f8a'); r(25, 34, 4, 6, '#34507a'); r(12, 37, 16, 3, '#3f5f8a'); r(14, 31, 12, 2, '#d9542f'); r(18, 33, 5, 2, '#b23a32') },
    top(r) { r(11, 11, 2, 12, '#dcd8e4'); r(27, 11, 2, 12, '#a5a3b8'); r(12, 10, 16, 2, '#dcd8e4'); r(13, 3, 14, 6, '#e9c47e'); r(23, 3, 4, 6, '#c79a58'); r(12, 5, 16, 4, '#e9c47e'); r(24, 5, 4, 4, '#c79a58'); r(12, 7, 16, 2, '#d9542f'); r(5, 9, 30, 2, '#f0d594'); r(7, 11, 26, 1, '#b98a4c'); r(14, 20, 1, 1, '#b97d66'); r(26, 20, 1, 1, '#96604f') } },
  otis: { name: 'OTIS', s: '#c98a68', d: '#9c6450', e: '#4a3a3c', m: '#6d3434', back: ['#4d5f84', '#6f7fa0'], tape: '#d9542f',
    body(r) { r(4, 34, 32, 6, '#d9702f'); r(8, 32, 24, 2, '#d9702f'); r(29, 34, 7, 6, '#a94f2a'); r(17, 32, 7, 8, '#e6dccb'); r(24, 35, 5, 3, '#f3e4cf') },
    top(r, talk) { r(11, 20, 3, 6, '#6b5450'); r(26, 20, 3, 6, '#4a3a3c'); r(12, 22, 16, 6, '#6b5450'); r(24, 22, 4, 6, '#4a3a3c'); r(14, 28, 12, 3, '#6b5450'); r(17, 31, 6, 1, '#4a3a3c'); r(14, 14, 5, 1, '#4a3a3c'); r(21, 14, 5, 1, '#4a3a3c'); r(12, 5, 16, 6, '#2f4a6b'); r(14, 4, 12, 1, '#2f4a6b'); r(24, 5, 4, 6, '#24374f'); r(8, 10, 20, 2, '#24374f'); r(16, 6, 6, 3, '#e8b050'); r(24, 20, 3, 1, '#3a3036') } },
  vale: { name: 'DR VALE', s: '#8a5a45', d: '#664033', e: '#2b2030', m: '#4a2428', back: ['#2f6a6e', '#4a8f8c'], tape: '#7cc7c4',
    body(r) { r(7, 34, 26, 6, '#f4f1e4'); r(10, 32, 20, 2, '#f4f1e4'); r(28, 34, 5, 6, '#b9b0c4'); r(16, 30, 9, 10, '#2f8a86'); r(22, 30, 3, 10, '#23696a'); r(14, 32, 2, 8, '#dbd2d0'); r(25, 32, 2, 8, '#a5a3b8') },
    under(r) { r(8, 5, 24, 19, '#2b2030'); r(11, 2, 18, 5, '#2b2030'); r(6, 9, 28, 12, '#2b2030'); r(12, 4, 6, 2, '#4a3850'); r(8, 9, 3, 4, '#4a3850'); r(20, 3, 4, 1, '#4a3850') },
    top(r) { r(13, 9, 14, 3, '#2b2030'); r(12, 11, 3, 2, '#2b2030'); r(25, 11, 3, 2, '#2b2030'); for (const x of [13, 21]) { r(x, 16, 6, 1, '#f0c860'); r(x, 21, 6, 1, '#f0c860'); r(x, 16, 1, 6, '#f0c860'); r(x + 5, 16, 1, 6, '#f0c860') } r(19, 18, 2, 1, '#f0c860') } },
  kestrel: { name: 'KESTREL', s: '#d6a079', d: '#a8705a', e: '#2b2438', m: '#7d3d3d', back: ['#7a2f3c', '#a04048'], tape: '#f08a70',
    body(r) { r(6, 34, 28, 6, '#3a3553'); r(10, 32, 20, 2, '#3a3553'); r(28, 34, 6, 6, '#2b2438'); r(13, 31, 14, 3, '#55597a'); r(9, 36, 6, 2, '#d9482f') },
    top(r) { r(11, 5, 18, 9, '#e6e9f2'); r(13, 3, 14, 2, '#e6e9f2'); r(25, 5, 4, 9, '#a5a3b8'); r(18, 3, 4, 6, '#d9482f'); r(9, 9, 4, 16, '#e6e9f2'); r(27, 9, 4, 16, '#a5a3b8'); r(8, 15, 3, 7, '#6a7092'); r(29, 15, 3, 7, '#4d5270'); r(12, 8, 16, 5, '#2b2438'); r(14, 9, 6, 1, '#f0a050'); r(14, 10, 3, 1, '#d9542f'); r(13, 25, 2, 3, '#4d5270'); r(25, 25, 2, 3, '#4d5270') } },
  magpie: { name: 'MAGPIE', s: '#f0cdb4', d: '#c99a8c', e: '#242133', m: '#a04a55', back: ['#55597a', '#7a7f9c'], tape: '#f4f1e4',
    body(r) { r(7, 34, 26, 6, '#f4f1e4'); r(10, 32, 20, 2, '#f4f1e4'); r(26, 34, 7, 6, '#242133'); r(7, 34, 5, 6, '#242133'); r(15, 31, 10, 2, '#4d7792') },
    under(r) { r(10, 6, 20, 22, '#242133'); r(12, 4, 16, 3, '#242133') },
    top(r) { r(12, 8, 16, 4, '#242133'); r(12, 11, 7, 2, '#242133'); r(20, 5, 4, 6, '#f4f1e4'); r(23, 10, 3, 4, '#f4f1e4'); r(26, 11, 2, 8, '#242133'); r(9, 4, 22, 1, '#6f6e84'); r(8, 5, 2, 10, '#6f6e84'); r(30, 5, 2, 10, '#6f6e84'); r(7, 14, 4, 8, '#4d7792'); r(29, 14, 4, 8, '#3b5a78'); r(9, 22, 1, 4, '#6f6e84'); r(10, 25, 5, 1, '#6f6e84'); r(14, 24, 2, 2, '#110f1c') } },
  finch: { name: 'FINCH', s: '#f2c4a0', d: '#cc8e72', e: '#a5522f', m: '#a04a44', back: ['#4d7792', '#6f9db4'], tape: '#ffd070',
    body(r) { r(7, 34, 26, 6, '#6f4c38'); r(10, 32, 20, 2, '#6f4c38'); r(28, 34, 5, 6, '#553828'); r(12, 30, 16, 4, '#f0b850'); r(23, 30, 5, 4, '#c98a34'); r(21, 34, 4, 6, '#f0b850') },
    under(r) { r(10, 6, 20, 14, '#c9622f'); r(13, 3, 14, 4, '#c9622f'); r(9, 9, 2, 8, '#c9622f'); r(29, 9, 2, 8, '#a5482a') },
    top(r) { r(12, 7, 16, 4, '#c9622f'); r(14, 4, 4, 2, '#e8864a'); r(21, 5, 3, 1, '#e8864a'); r(11, 9, 18, 5, '#4a3a3c'); r(13, 9, 6, 4, '#8fd0d8'); r(21, 9, 6, 4, '#8fd0d8'); r(14, 10, 2, 1, '#f4f1e4'); r(22, 10, 2, 1, '#f4f1e4'); for (const [x, y] of [[14, 21], [16, 22], [23, 22], [25, 21]]) r(x, y, 1, 1, '#c9785a') } },
  toby: { name: 'TOBY', s: '#dba27c', d: '#ad7359', e: '#6b5450', m: '#7d3d3d', back: ['#a5794c', '#c49a64'], tape: '#a8c070',
    body(r) { r(6, 34, 28, 6, '#a03c3c'); r(10, 32, 20, 2, '#a03c3c'); for (const x of [8, 14, 20, 26, 32]) r(x, 32, 1, 8, '#5a2838'); r(6, 36, 28, 1, '#5a2838'); r(15, 31, 10, 2, '#f3e4cf') },
    top(r) { r(12, 5, 16, 7, '#55784a'); r(14, 3, 12, 2, '#55784a'); r(24, 4, 4, 7, '#41603c'); r(11, 9, 18, 4, '#7a9c62'); for (let x = 12; x < 29; x += 3) r(x, 9, 1, 4, '#55784a'); r(18, 1, 4, 3, '#f3e4cf'); r(11, 13, 2, 7, '#8a7068'); r(27, 13, 2, 7, '#6b5450'); r(15, 22, 11, 2, '#8a7068'); r(14, 23, 3, 2, '#8a7068'); r(24, 23, 3, 2, '#6b5450') } },
}
const off = document.createElement('canvas'); off.width = off.height = 40; const o = off.getContext('2d', { willReadFrequently: true })
export function face(g, X, Y, id, mood = 'calm', t = 0, talk = false, dark = false) {
  const p = CAST[id], r = pen(o), { s, d, m } = p, go = !still.matches, blink = go && (t + id.length * .7) % 3.4 < .13, wide = talk && (!go || t % .26 < .14)
  o.clearRect(0, 0, 40, 40); p.under?.(r); r(16, 27, 9, 6, d); p.body(r)
  r(13, 10, 14, 15, s); r(12, 12, 16, 10, s); r(14, 25, 12, 2, s); r(24, 11, 3, 14, d); r(27, 13, 1, 9, d); r(22, 25, 4, 2, d); r(16, 27, 8, 1, d); r(11, 16, 1, 4, s); r(28, 16, 1, 4, d)
  r(20, 18, 1, 4, d); r(19, 21, 2, 1, d)
  for (const [x, q] of [[15, 1], [22, -1]]) { // q: which way the nose is
    const dx = k => q > 0 ? x + k : x + 2 - k
    if (blink) r(x, 19, 3, 1, INK); else if (mood === 'happy') { r(x, 19, 1, 1, INK); r(x + 1, 18, 1, 1, INK); r(x + 2, 19, 1, 1, INK) } else { r(x, 17, 3, 4, '#fffdf5'); r(x + (mood === 'smug' ? 1 : q > 0 ? 1 : 0), 17, 2, 4, INK); r(x + 1, 17, 1, 1, '#fffdf5'); if (mood === 'smug') r(x, 17, 3, 1, d) }
    const [a, b, c] = mood === 'worried' ? [15, 14, 13] : mood === 'smug' ? (q > 0 ? [13, 14, 15] : [13, 12, 13]) : mood === 'happy' ? [14, 13, 14] : [14, 14, 14]
    r(dx(0), a, 1, 1, p.e); r(dx(1), b, 1, 1, p.e); r(dx(2), c, 1, 1, p.e)
  }
  p.top(r)
  if (wide) { r(18, 24, 5, 3, m); r(18, 24, 5, 1, '#fffdf5') } else if (mood === 'happy') { r(17, 24, 7, 1, m); r(18, 25, 5, 1, '#fffdf5'); r(18, 26, 5, 1, m) } else if (mood === 'worried') { r(18, 24, 5, 1, m); r(17, 25, 1, 1, m); r(23, 25, 1, 1, m) } else if (mood === 'smug') { r(18, 25, 4, 1, m); r(22, 24, 2, 1, m) } else r(18, 25, 5, 1, m)
  const a = o.getImageData(0, 0, 40, 40).data, full = (x, y) => x >= 0 && y >= 0 && x < 40 && y < 40 && a[(y * 40 + x) * 4 + 3] > 0, q = pen(g)
  q(X, Y, 40, 40, p.back[0]); for (let y = 0; y < 40; y++) for (let x = y % 2; x < 40; x += 2) if (y > 24 || y > 14 && (x + y) % 4 === 0) q(X + x, Y + y, 1, 1, p.back[1])
  g.fillStyle = INK; for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) if (!full(x, y) ? full(x - 1, y) || full(x + 1, y) || full(x, y - 1) || full(x, y + 1) : dark) g.fillRect(X + x, Y + y, 1, 1)
  if (!dark) g.drawImage(off, X, Y)
}
export const tape = (g, x, y, id, k = 1) => { const { name, tape: c } = CAST[id], q = pen(g), w = (name.length * 4 + 5) * k; q(x, y, w, 9 * k, INK); q(x + k, y + k, w - 2 * k, 7 * k, c); q(x + k, y + 7 * k, w - 2 * k, k, '#110f1c40'); type(g, name, x + 3 * k, y + 2 * k, INK, k) }
const snow = (g, x, y, w, h) => { for (let j = 0; j < h; j += 2) for (let i = 0; i < w; i += 2) { g.fillStyle = [INK, PANEL, EDGE, '#a5a3b8'][Math.random() * 4 | 0]; g.fillRect(x + i, y + j, 2, 2) } }
export const screen = (g, x, y, w, h) => { const q = pen(g); q(x, y, w, h, INK); q(x + 1, y + 1, w - 2, 1, DARK) }
export const said = (g, s, x, y, n, shown, k = 1, gap = 7) => { let left = Math.floor(shown); for (const l of lines(s, n)) { type(g, l.slice(0, Math.max(0, left)), x, y, GREEN, k); y += gap * k; left -= l.length + 1 } }

// Story calls, first match that has not been heard wins. when(c): c is the save. say: [mood, line] one after another
const CALLS = [
  { id: 'toby-hello', who: 'toby', note: 'FERNWICK', when: c => c.flights >= 1, say: [['worried', 'IS THAT HARROW FIELD. TOBY REED. OUR WHEAT IS GOING GREY AGAIN'], ['calm', 'I NEED SEED FLOWN IN AND THE ROAD IS NO GOOD. MY TICKET IS ON YOUR BOARD']] },
  { id: 'otis-landing', who: 'otis', note: 'HANGAR', when: c => c.seen.includes('crash'), say: [['worried', 'I HEARD THAT LANDING FROM IN HERE'], ['smug', 'THE PAINT IS COMING OUT OF YOUR PAY']] },
  { id: 'kestrel-hello', who: 'kestrel', note: 'RIVAL', when: c => c.flights >= 2, say: [['smug', 'YOU FLY THAT CRATE FOR MONEY. HOW SWEET'], ['happy', 'I PUT A TICKET ON YOUR BOARD. TRY TO KEEP UP']] },
  { id: 'june-tidy', who: 'june', note: 'HOME', when: c => c.flights >= 4, say: [['happy', 'SIXTY YEARS OF BILLS ON THIS DESK. TODAY I PAID ONE'], ['calm', 'KEEP YOUR ROWS TIDY AND I WILL PUT THE KETTLE ON']] },
  { id: 'toby-grey', who: 'toby', note: 'FERNWICK', when: c => c.flights >= 7, say: [['worried', 'THE NEW SEED CAME UP. THEN IT WENT GREY. SAME AS LAST TIME'], ['calm', 'IT IS NOT THE SEED. IT IS THE GROUND']] },
  { id: 'magpie-hello', who: 'magpie', note: 'FOR HIRE', when: c => c.flights >= 10 && c.own.length > 2, say: [['smug', 'MAGPIE. I FLY ANYTHING. I HEAR YOU HAVE MORE PLANES THAN PILOTS'], ['happy', 'LEAVE ONE WITH ME. ASK OTIS IN THE HANGAR. I KEEP MY SHARE']] },
  { id: 'june-company', who: 'june', note: 'HOME', when: c => c.own.includes(12), say: [['happy', 'PEOPLE RING HERE NOW. PEOPLE I HAVE NEVER MET'], ['calm', 'I WROTE AIR COMPANY ON THE GATE. IN PENCIL']] },
  { id: 'finch-hello', who: 'finch', note: 'FOR HIRE', when: c => c.flights >= 18 && c.own.length > 3, say: [['worried', 'HELLO. FINCH. MAGPIE SAID YOU ARE NOT AS SCARY AS YOU SOUND'], ['happy', 'I DO DULL ROUTES. I LIKE DULL ROUTES. YOU CAN SEE THE COWS']] },
  { id: 'vale-first', who: 'vale', note: 'CONTROL', when: c => c.up > 0, say: [['happy', 'THERE IS SOMETHING UP THERE NOW THAT WE MADE. I KEEP GOING OUTSIDE TO LOOK'], ['calm', 'FIVE MORE LAUNCHES. THEN IT IS A PLACE AND NOT A TIN']] },
  { id: 'otis-booster', who: 'otis', note: 'HANGAR', when: c => c.own.includes(15), say: [['worried', 'IT COMES BACK. BY ITSELF. STANDING UP'], ['smug', 'I ASKED THE AG CAT TO DO THAT. SHE LAUGHED']] },
  { id: 'toby-sky', who: 'toby', note: 'FERNWICK', when: c => c.up > 2, say: [['happy', 'MY GRANDMOTHER WAVES AT IT EVERY NIGHT. SHE SAYS IT WAVES BACK'], ['calm', 'THE BEANS FAILED AGAIN. BUT IT IS A NICE LIGHT TO SIT UNDER']] },
  { id: 'kestrel-halo', who: 'kestrel', note: 'RIVAL', when: c => c.up > 5, say: [['smug', 'SO YOU BUILT A RUNWAY I CANNOT REACH. RUDE'], ['happy', 'SAVE ME A PARKING SPOT']] },
  { id: 'vale-soil', who: 'vale', note: 'HALO', when: c => c.up > 5 && c.own.includes(14), say: [['calm', 'FIRST PICTURES FROM HALO. THE BROWN PART IS BIGGER THAN I DREW IT'], ['worried', 'WE HAVE TIME. NOT A LOT. I WANT TO LOOK AT THE MOON']] },
  { id: 'vale-spot', who: 'vale', note: 'HALO', when: c => c.moon > 0, say: [['happy', 'ONE LANDER ON ALL THAT GREY. I CAN FIND IT WITH THE BIG TELESCOPE'], ['calm', 'THE DUST UP THERE NEVER GREW A THING. SO WE WILL HAVE TO BRING THE GROUND TOO']] },
  { id: 'otis-mule', who: 'otis', note: 'HANGAR', when: c => c.own.includes(18), say: [['worried', 'THE MULE HAS ARMS. PLANES SHOULD NOT HAVE ARMS'], ['smug', 'SHE PASSED ME A SPANNER THOUGH. SO SHE CAN STAY']] },
  { id: 'toby-moon', who: 'toby', note: 'FERNWICK', when: c => c.moon > 2, say: [['happy', 'THERE IS A LIGHT ON THE MOON. AN ACTUAL LIGHT'], ['calm', 'MY GRANDMOTHER WANTS TO KNOW WHO PAYS FOR THE ELECTRICITY']] },
  { id: 'kestrel-gun', who: 'kestrel', note: 'RIVAL', when: c => c.moon > 5, say: [['smug', 'MACH 100. I HEARD. EVERYBODY HEARD'], ['worried', 'WHERE DO YOU EVEN GO THAT FAST'], ['happy', 'ASK VALE. SHE HAS THAT LOOK AGAIN']] },
  { id: 'vale-red', who: 'vale', note: 'CONTROL', when: c => c.moon > 5, say: [['calm', 'THE BROWN PART GREW AGAIN. I STOPPED DRAWING IT'], ['happy', 'SO I LOOKED THE OTHER WAY. THERE IS A RED ONE. PRESS TWICE ON THE GUN AND IT POINTS THERE']] },
  { id: 'toby-red', who: 'toby', note: 'FERNWICK', when: c => c.worlds[1]?.beacon, say: [['happy', 'IS IT TRUE YOU LEFT A LIGHT ON. ON ANOTHER PLANET'], ['calm', 'MY GRANDMOTHER WANTS TO KNOW IF THE SOIL IS ANY GOOD. SO DO I']] },
  { id: 'june-name', who: 'june', note: 'HOME', when: c => c.worlds[1]?.name, say: [['happy', 'VALE SAYS YOU GOT TO NAME IT. A WHOLE WORLD'], ['calm', 'I NAMED A GOAT ONCE. IT IS A LOT OF RESPONSIBILITY']] },
  { id: 'otis-albatross', who: 'otis', note: 'HANGAR', when: c => c.own.includes(19), say: [['worried', 'THE ALBATROSS WILL NOT FIT IN THE BIG SHED EITHER. I LEAVE THE DOORS OPEN'], ['smug', 'SHE FLEW OFF ONCE WITH NOBODY IN HER. JUST A BREEZE']] },
  { id: 'otis-shelf', who: 'otis', note: 'HANGAR', when: c => c.finds.length > 0, say: [['worried', 'WHAT IS THAT THING YOU PUT ON MY SHELF. IT IS LOOKING AT ME'], ['happy', 'I DUSTED IT. BRING ANOTHER']] },
  { id: 'kestrel-red', who: 'kestrel', note: 'RIVAL', when: c => c.worlds[1]?.odd, say: [['smug', 'SO THE DUST FALLS UP. AND YOU LANDED ANYWAY'], ['calm', 'THAT IS EITHER BRAVE OR YOU WERE NOT LOOKING. RESPECT EITHER WAY']] },
  { id: 'toby-tents', who: 'toby', note: 'FERNWICK', when: c => c.worlds[1]?.col > 1, say: [['happy', 'THERE ARE TENTS ON THE PICTURE. WITH A FLAG. WHOSE FLAG IS IT'], ['calm', 'MY GRANDMOTHER SAYS OURS. SHE SEWED IT']] },
  { id: 'vale-ship', who: 'vale', note: 'CONTROL', when: c => c.worlds[1]?.col === 4, say: [['calm', 'THEY HAVE FOOD AND ROOFS AND LIGHTS AND WATER. THEY DO NOT HAVE THEM. THE PEOPLE'], ['happy', 'I DREW A SHIP. I HAD TO TAPE TWO DESKS TOGETHER']] },
  { id: 'june-hall', who: 'june', note: 'HOME', when: c => c.worlds[1]?.col === 5, say: [['worried', 'THERE IS A HALL ACROSS THE RUNWAY AND IT IS FULL OF SUITCASES'], ['calm', 'I GAVE EVERYBODY TEA. I DO NOT KNOW WHAT ELSE YOU GIVE PEOPLE']] },
  { id: 'kestrel-ship', who: 'kestrel', note: 'RIVAL', when: c => c.worlds[1]?.col === 6, say: [['worried', 'I HEARD THERE ARE OTHERS OUT THERE. NOT FARMERS'], ['calm', 'THEY GO FOR THE BIG ONE FIRST. SHOOT ONE AND IT GOES FOR YOU. JUST SO YOU KNOW']] },
  { id: 'toby-safe', who: 'toby', note: 'RUST', when: c => c.worlds[1]?.col > 6 && c.worlds[1].hurt === 0, say: [['happy', 'NOT ONE WINDOW. THE KIDS SLEPT THROUGH IT. I DID NOT'], ['calm', 'PEOPLE HERE SAY YOUR NAME LIKE IT IS A PLACE']] },
  { id: 'toby-sore', who: 'toby', note: 'RUST', when: c => c.worlds[1]?.col > 6 && c.worlds[1].hurt > 0, say: [['worried', 'WE ARE STILL SLEEPING IN THE CORRIDORS. SOME OF THE HOMES ARE DARK'], ['calm', 'NOBODY BLAMES YOU. ONE LADY DOES. SHE LOST A PIANO']] },
  { id: 'kestrel-corvus', who: 'kestrel', note: 'RIVAL', when: c => c.corvus.to || c.corvus.own.length, say: [['worried', 'THERE IS ANOTHER COMPANY OUT THERE. CORVUS. THEY OFFERED ME A JOB'], ['smug', 'I SAID NO. THEIR SHIPS ARE UGLY. LOOK AT YOUR STAR MAP. RUST IS THEM']] },
  { id: 'toby-corvus', who: 'toby', note: 'RUST', when: c => c.corvus.own.length > 0, say: [['worried', 'CORVUS HAS A WORLD NOW. THEY CHARGE PEOPLE FOR THE AIR'], ['calm', 'IF SOMEBODY WERE TO GO AND TAKE IT BACK I WOULD NOT ASK HOW']] },
  { id: 'vale-corvus', who: 'vale', note: 'CONTROL', when: c => c.corvus.back > 0, say: [['happy', 'THEIR FLAG CAME DOWN AND THEY SENT US A CARD. IT SAYS THANK YOU FOR THE AIR'], ['calm', 'CORVUS WILL TRY AGAIN SOMEWHERE ELSE. THEY ALWAYS DO']] },
  { id: 'finch-stays', who: 'finch', note: 'NEW FERNWICK', when: c => c.worlds[1]?.town > 2, say: [['happy', 'I HAVE A HOUSE. IT HAS A WINDOW. YOU CAN SEE THE OTHER HOUSES'], ['calm', 'BRING COWS NEXT TIME']] },
  { id: 'kestrel-second', who: 'kestrel', note: 'BIG SHIP', when: c => c.worlds[1]?.town > 5, say: [['smug', 'THIS THING TURNS LIKE A BARN. I LOVE IT'], ['happy', 'DO NOT TELL ANYONE I SAID THAT']] },
  { id: 'otis-wren', who: 'otis', note: 'HANGAR', when: c => c.own.includes(20), say: [['worried', 'THE WREN LEFT GOING SIDEWAYS. LOOKING AT ME THE WHOLE WAY'], ['smug', 'FOUR ENGINES ON FOUR STICKS. I HAVE SEEN BETTER CHAIRS']] },
  { id: 'vale-ice', who: 'vale', note: 'CONTROL', when: c => c.worlds[2]?.odd, say: [['happy', 'IT IS HOLLOW. THE WHOLE MOON. I DREW IT SOLID ON THREE CHARTS'], ['calm', 'I AM GOING TO NEED MORE CHARTS']] },
  { id: 'vale-lava', who: 'vale', note: 'CONTROL', when: c => c.worlds[3]?.odd, say: [['worried', 'DO NOT PUT IT DOWN ON ANYTHING THAT GLOWS'], ['calm', 'THAT IS MOST OF IT. I KNOW. I AM SORRY']] },
  { id: 'vale-gas', who: 'vale', note: 'CONTROL', when: c => c.worlds[4]?.odd, say: [['smug', 'THE GUN THREW THAT PLATFORM THERE YESTERDAY. IT IS HELD UP BY BALLOONS'], ['worried', 'PLEASE DO NOT MENTION THE BALLOONS TO TOBY']] },
  { id: 'toby-ring', who: 'toby', note: 'NEW FERNWICK', when: c => [2, 3, 4].every(i => c.worlds[i]?.col > 3), say: [['happy', 'WE SEND METAL. WE GET WATER. SOMEBODY SENT US A HAT'], ['calm', 'FOUR WORLDS. AND IT ALL BEGAN WITH A BAG OF SEED']] },
  { id: 'otis-heron', who: 'otis', note: 'HANGAR', when: c => c.own.includes(21), say: [['worried', 'THE HERON CREAKS. I DID NOT PUT A CREAK IN HER'], ['smug', 'WHEN SHE CREAKS, GO UP. THAT IS THE WHOLE MANUAL']] },
  { id: 'otis-peregrine', who: 'otis', note: 'HANGAR', when: c => c.own.includes(22), say: [['worried', 'I OPENED A PANEL ON THE PEREGRINE. MY OWN HANDWRITING IS IN THERE'], ['calm', 'IT SAYS: DO NOT TOUCH THIS ONE. SO I SHUT IT AGAIN']] },
  { id: 'otis-barn', who: 'otis', note: 'HANGAR', when: c => c.flights > 7 && !c.barn.p.some(n => n > 1), say: [['calm', 'MY UNCLE SOLD A PLANE TO A FARMER ONCE. FOR A PIG'], ['worried', 'NOBODY EVER SAW IT FLY AGAIN. IT MUST BE SOMEWHERE']] },
  { id: 'june-barn', who: 'june', note: 'HOME', when: c => c.flights > 16 && !c.barn.p.some(n => n > 1), say: [['calm', 'FARMERS NEVER THROW ANYTHING OUT. THEY PUT A SHEET OVER IT'], ['happy', 'I HAVE A PIANO SOMEWHERE LIKE THAT']] },
  { id: 'otis-found', who: 'otis', note: 'HANGAR', when: c => c.barn.p.some(n => n > 1), say: [['happy', 'YOU FLEW THAT HERE. THAT. THROUGH THE AIR'], ['calm', 'BRING ME THREE PARTS FROM THREE KINDS OF JOB AND I WILL MAKE HER SING']] },
  { id: 'finch-freight', who: 'finch', note: 'ON THE ROUTE', when: c => Object.values(c.hire).some(h => h.to), say: [['happy', 'I HAVE A ROUTE BETWEEN TWO PLANETS. MY MOTHER THINKS I DRIVE A VAN'], ['calm', 'I HAVE NOT CORRECTED HER']] },
  { id: 'vale-rings', who: 'vale', note: 'CONTROL', when: c => c.drive === 2, say: [['happy', 'I PUT THE TWO RINGS NEXT TO EACH OTHER AND THE CLOCK STOPPED'], ['calm', 'ONLY THAT ONE CLOCK. IT IS FINE. IT IS GOING AGAIN']] },
  { id: 'otis-rings', who: 'otis', note: 'HANGAR', when: c => c.drive === 3, say: [['worried', 'SHE WANTS ME TO CUT A SLOT IN THE STARLING. BOTH SIDES'], ['smug', 'I CUT IT. IT IS THE NICEST SLOT YOU EVER SAW']] },
  { id: 'june-stars', who: 'june', note: 'HOME', when: c => Object.keys(c.sys).some(k => +k), say: [['happy', 'A DIFFERENT SUN. DOES IT COME UP THE SAME WAY'], ['calm', 'SEND ME A PICTURE. I WILL PUT IT NEXT TO THE CHICKENS']] },
  { id: 'kestrel-stars', who: 'kestrel', note: 'RIVAL', when: c => Object.keys(c.sys).filter(k => +k).length > 3, say: [['smug', 'FOUR STARS. I COUNTED. I AM NOT JEALOUS'], ['worried', 'IS THERE ROOM IN THE BACK']] },
  { id: 'toby-stars', who: 'toby', note: 'NEW FERNWICK', when: c => Object.entries(c.sys).some(([k, s]) => +k && Object.values(s.worlds).some(w => w.col > 3)), say: [['happy', 'MY COUSIN MOVED TO ANOTHER STAR. SHE SAYS THE LIGHT IS ODD AND THE BREAD IS GOOD'], ['calm', 'I USED TO THINK THE NEXT TOWN WAS FAR']] },
  { id: 'vale-guests', who: 'vale', note: 'CONTROL', when: c => c.alien.m > 0, say: [['happy', 'YOU MET THEM. YOU STOOD THERE AND YOU MET THEM. I AM SITTING DOWN. I AM STANDING UP AGAIN'], ['calm', 'WRITE DOWN EVERY COLOUR. PLEASE. I WILL MAKE A BOOK']] },
  { id: 'otis-guests', who: 'otis', note: 'HANGAR', when: c => c.seen.includes('vale-guests'), say: [['worried', 'SO THERE IS SOMEBODY. NO WINGS. NO WINDOWS. NO RIVETS. I DO NOT TRUST A THING WITHOUT RIVETS']] },
  { id: 'june-guests', who: 'june', note: 'HOME', when: c => c.seen.includes('otis-guests'), say: [['worried', 'HAVE THEY EATEN'], ['happy', 'I PUT A CRATE OF APPLES BEHIND YOUR SEAT. TAKE IT TO THEM. NOBODY COMES ALL THAT WAY AND GOES HOME HUNGRY']] },
  { id: 'otis-tyre', who: 'otis', note: 'HANGAR', when: c => c.alien.gave > 0, say: [['worried', 'JUNE SAYS THEY LIKE PRESENTS. I LEFT YOU A TYRE. FOUR THOUSAND LANDINGS ON IT'], ['calm', 'IT IS NOT THAT I TRUST THEM. IT IS A GOOD TYRE']] },
  { id: 'june-moths', who: 'june', note: 'HOME', when: c => c.alien.moth > 0 && !c.alien.end, say: [['calm', 'WHEN MOTHS GET IN THE KITCHEN I DO NOT CHASE THEM. I TURN OFF THE LAMP'], ['happy', 'THEN I WALK OUTSIDE WITH A CANDLE']] },
  { id: 'vale-queen', who: 'vale', note: 'CONTROL', when: c => c.alien.moth > 2 && !c.alien.end, say: [['worried', 'THERE IS A BIG ONE. IT DOES NOT HATE US. IT IS HUNGRY AND WE ARE BRIGHT'], ['calm', 'A SMALL RED STAR BURNS FOR A TRILLION YEARS. I LOOKED IT UP. I AM ONLY SAYING']] },
  { id: 'otis-queen', who: 'otis', note: 'HANGAR', when: c => c.alien.end === 1, say: [['worried', 'YOU SHOT IT. IT WAS THE SIZE OF A TOWN AND YOU SHOT IT'], ['calm', 'I SWEPT UP. THERE IS A LOT OF WING']] },
  { id: 'vale-star', who: 'vale', note: 'CONTROL', when: c => c.alien.end === 2, say: [['happy', 'I CAN SEE HER THROUGH THE BIG TELESCOPE. SHE IS GOING ROUND IT WITH HER WINGS OPEN'], ['calm', 'THAT IS THE NICEST THING ANYBODY EVER DID FOR A MONSTER']] },
  { id: 'otis-shed', who: 'otis', note: 'HANGAR', when: c => c.own.includes(13), say: [['worried', 'I BUILT A BIGGER SHED. I HAD TO. YOUR ELEPHANT ATE THE OLD ONE'], ['smug', 'IT IS NORTH OF THE HANGAR. DO NOT SCRATCH IT EITHER']] },
  { id: 'toby-dust', who: 'toby', note: 'FERNWICK', when: c => c.flights >= 26, say: [['worried', 'THREE TOWNS ARE BUYING BREAD FROM US NOW. WE HAVE NO BREAD'], ['calm', 'MY GRANDMOTHER SAYS THE GROUND IS TIRED OF US. SHE MIGHT BE RIGHT']] },
  { id: 'kestrel-tickets', who: 'kestrel', note: 'RIVAL', when: c => c.flights >= 9 && c.own.includes(8), say: [['smug', 'NICE BOARD YOU HAVE THERE. I READ IT TOO'], ['happy', 'WHEN I WANT A TICKET I GO AND GET IT. BE QUICKER']] },
  { id: 'june-jet', who: 'june', note: 'HOME', when: c => fast(c), say: [['worried', 'THAT THING COST MORE THAN THE FIELD. TWICE'], ['happy', 'YOUR AG CAT IS STILL IN THE CORNER. SHE IS NOT JEALOUS. I ASKED']] },
]
// p: { who, title, note, mood, line, said, open, ring, noise, push: [green, red] }. 124 wide, 86 tall when open
const p = { dark: false, who: 'june', title: '', note: '', mood: 'calm', line: '', said: 0, open: 0, ring: false, noise: 0, push: [0, 0] }
let call = null, at = 0, rest = 8, age = 0, rise = 0 // rest: seconds until the next call may come. age: how long this one has rung, or its line has been finished
export const phone = p
const line = k => { at = k; [p.mood, p.line] = call.say[k]; p.said = still.matches ? 999 : 0; age = 0 }
export function strange(text) { if (call) return; call = { say: [['calm', text]] }; Object.assign(p, { who: 'june', title: '', note: '', dark: true, ring: true, said: 0, line: '' }); age = 0 } // no name, no face, and words the player has said themselves
const over = () => { if (call.id) { career.data.seen.push(call.id); know(call.who); write() } call = null; rest = 25 }
export function pick() { // the green key: answer, finish the line, hear the next one. False if there is no call of our own
  if (!call) return false
  p.push[0] = 1; sfx.clunk(); buzz(20)
  if (p.ring) { p.ring = false; p.noise = still.matches ? 0 : .35; line(0) } else if (p.said < p.line.length) p.said = 999; else if (at + 1 < call.say.length) line(at + 1); else over()
  return true
}
export function hang() { p.push[1] = 1; sfx.clunk(); buzz(20); if (call) p.ring ? (call = null, rest = 60) : over(); else quest.talk = Math.min(quest.talk, 0) } // not answered: they try again later
export function stepTalk(dt, t, free) { // free: in the air with nothing else going on
  const work = quest.stage && career.job, was = age; rest -= dt; age += dt
  p.push = p.push.map(v => Math.max(0, v - dt * 5)); p.noise = Math.max(0, p.noise - dt)
  if (!call && !work && free && rest <= 0) { call = CALLS.find(c => !career.data.seen.includes(c.id) && c.when(career.data)); if (call) { Object.assign(p, { dark: false, who: call.who, title: '', note: call.note, ring: true, said: 0, line: '' }); age = 0 } else rest = 5 }
  if (call && work) { if (p.ring) call = null; else over() } // work first
  if (call) {
    if (p.ring) { if (!age || Math.floor(was / 2) !== Math.floor(age / 2)) { for (let i = 0; i < 4; i++) setTimeout(sfx.beep, i * 75, i % 2 ? 1180 : 940, .05, .05); buzz(35, .2) } if (age > 25) { call = null; rest = 60 } }
    else if (!p.noise) { const n = Math.floor(p.said / 3); p.said += dt * 24; if (p.said < p.line.length) { age = 0; if (Math.floor(p.said / 3) > n) sfx.beep(210 + Math.random() * 130, .03, .035) } else if (age > 4) at + 1 < call.say.length ? line(at + 1) : over() } // hands full: it goes on by itself
  } else if (work) {
    const s = Math.max(0, Math.ceil(quest.left)), ring = quest.stage === 'ring'
    Object.assign(p, { dark: false, who: career.job.who, title: quest.mark.tag, line: quest.text, said: quest.said, ring, mood: quest.stage === 'bye' ? quest.won ? 'happy' : 'worried' : career.job.mood, note: quest.stage === 'bye' ? career.paid ? 'PAID ' + career.paid : 'NO PAY' : s > 3600 ? 'PAYS ' + career.job.pay : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}${quest.count ? ' X' + quest.count : ''}` })
  }
  const talking = call ? !p.ring : work && quest.talk > 0
  p.open += ((talking ? 1 : 0) - p.open) * (still.matches ? 1 : Math.min(1, dt * 12)); rise += ((call || work ? 1 : 0) - rise) * Math.min(1, dt * 9)
}

const button = document.getElementById('b-comms'); let was = ''
export const quiet = () => { call = null; rest = 8; rise = p.open = 0; was = ''; button.hidden = true }
export function drawPhone(inside, touch, key, t, shown) {
  let box = ''; quest.box = null
  if (shown && rise > .02) {
    const k = touch ? 2 : 1, up = W < H, w = 124 * k, h = 86 * k, away = (1 - rise) * (w + 60)
    const bottom = up ? Math.max(H * .46, (quest.under ?? 0) + 54) : touch ? safe.b - 146 / scale : inside ? OY + 297 : H - 9
    const x = Math.round(up ? safe.l + 6 - away : touch ? safe.r - w - 10 / scale + away : inside ? OX + 72 : 10), y = Math.round(bottom - h * (touch ? 1 : rise)), g = hudParts.g; quest.box = [x, y + (52 - 52 * p.open) * k, x + w, y + h]
    g.save(); g.beginPath(); g.rect(0, 0, W, bottom); g.clip(); g.translate(x, y); g.scale(k, k); phoneAt(g, p, t, key); g.restore()
    box = [x + 68 * k, y + 60 * k, 56 * k, 26 * k].map(v => Math.round(v * scale) + 'px').join()
  }
  if (box === was) return
  was = box; button.hidden = !box; if (box) [button.style.left, button.style.top, button.style.width, button.style.height] = box.split(',')
}
// key: what is printed on the green key, 'PAD' for a d-pad with its left arm lit, or nothing for a picture of a handset
function phoneAt(g, p, t, key) {
  const lid = Math.round(52 * p.open), b = 9 + lid, w = 124, lit = p.ring ? t % .5 < .25 : p.said < p.line.length, name = p.dark ? '...' : CAST[p.who].name
  g.save(); g.translate(p.ring && !still.matches && t % 2 < .45 ? Math.round(Math.sin(t * 95) * 1.4) : 0, 52 - lid); const q = pen(g)
  q(113, 1, 4, 12, INK); q(114, 2, 2, 11, EDGE); q(113, 0, 4, 4, INK); q(114, 1, 2, 2, lit ? '#ffe9a0' : RED)
  if (lid > 2) {
    q(0, 9, w, lid, INK); q(1, 10, w - 2, lid - 1, PANEL); q(1, 10, w - 2, 1, EDGE)
    g.save(); g.beginPath(); g.rect(0, 9, w, lid - 1); g.clip()
    q(4, 13, 44, 44, INK); if (p.noise > 0) snow(g, 6, 15, 40, 40); else { face(g, 6, 15, p.who, p.mood, t, p.said < p.line.length); for (let j = 15; j < 55; j += 3) q(6, j, 40, 1, '#110f1c18') }
    screen(g, 50, 13, 70, 44); said(g, p.line, 52, 16, 17, p.said); tape(g, 2, 52, p.who); g.restore()
  }
  q(0, b, w, 25, INK); q(1, b + 1, w - 2, 23, PANEL); q(1, b + 1, w - 2, 1, EDGE); for (const X of [6, 110]) q(X, b - 1, 8, 3, EDGE)
  q(4, b + 5, 66, 16, INK); q(5, b + 6, 64, 14, DARK); type(g, (p.title || name).slice(0, 15), 7, b + 7, CREAM); type(g, p.ring ? lit ? 'CALLING' : '' : p.note, 7, b + 14, AMBER)
  const plate = (X, c, hi, lo, low) => { q(X, b + 5, 23, 16, INK); q(X + 1, b + 6 + low, 21, 14 - low, c); if (low < 2) q(X + 1, b + 18, 21, 2, lo); q(X + 1, b + 6 + low, 21, 1, hi) }, [u, v] = p.push.map(n => Math.round(n * 2))
  plate(72, p.ring && lit || !p.ring && p.said >= p.line.length && t % .8 < .4 && call ? '#5fc987' : '#3f8a62', GREEN, '#2a5c48', u); plate(97, RED, '#ffb08a', '#8f3322', v)
  if (key === 'PAD') { const Y = b + 7 + u; q(81, Y, 3, 11, INK); q(77, Y + 4, 11, 3, INK); q(77, Y + 4, 4, 3, CREAM) } else if (key) type(g, key, 81, b + 10 + u, INK)
  else if (p.ring) { q(78, b + 9 + u, 10, 2, INK); q(77, b + 10 + u, 3, 4, INK); q(86, b + 10 + u, 3, 4, INK) } else for (let i = 0; i < 4; i++) q(81 + i, b + 8 + i + u, 1, 9 - i * 2, INK)
  for (let i = 0; i < 7; i++) { q(105 + i, b + 9 + i + v, 2, 1, INK); q(111 - i, b + 9 + i + v, 2, 1, INK) }
  g.restore()
}
