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
  { id: 'toby-hello', who: 'toby', note: 'FERNWICK', when: c => c.flights >= 1, say: [['worried', "HI, IS THIS HARROW FIELD? IT'S TOBY REED, OVER IN FERNWICK. OUR WHEAT'S GONE GREY AGAIN"], ['calm', "I NEED SEED FLOWN IN, THE ROAD'S WASHED OUT. JUNE SAID SHE'D STICK IT ON YOUR BOARD"]] },
  { id: 'otis-landing', who: 'otis', note: 'HANGAR', when: c => c.seen.includes('crash'), say: [['worried', 'WAS THAT YOU? I HEARD THAT FROM INSIDE THE HANGAR WITH THE GRINDER GOING'], ['smug', "WELL, YOU'RE PAYING FOR THE PAINT"]] },
  { id: 'kestrel-hello', who: 'kestrel', note: 'RIVAL', when: c => c.flights >= 2, say: [['smug', "WAIT, YOU ACTUALLY FLY THAT THING FOR A LIVING? THAT'S ADORABLE"], ['happy', "I STUCK A JOB ON YOUR BOARD. RACE ME, IF IT'LL GO THAT FAST"]] },
  { id: 'june-tidy', who: 'june', note: 'HOME', when: c => c.flights >= 4, say: [['happy', "I PAID A BILL TODAY. A WHOLE ONE! I'VE STILL GOT THE REST BUT DON'T SPOIL IT"], ['calm', "YOUR ROWS ARE LOOKING GOOD, LOVE. COME IN FOR A TEA WHEN YOU'RE DONE"]] },
  { id: 'toby-grey', who: 'toby', note: 'FERNWICK', when: c => c.flights >= 7, say: [['worried', 'SO THE NEW SEED CAME UP FINE, AND THEN IT WENT GREY. SAME AS THE LAST LOT'], ['calm', "I DON'T THINK IT'S THE SEED, YOU KNOW. I THINK IT'S THE SOIL"]] },
  { id: 'magpie-hello', who: 'magpie', note: 'FOR HIRE', when: c => c.flights >= 10 && c.own.length > 2, say: [['smug', "HEY, IT'S MAGPIE. I HEAR YOU'VE GOT PLANES JUST SITTING THERE WITH NOBODY IN THEM"], ['happy', "GIVE ME ONE AND I'LL WORK IT FOR YOU. I TAKE A CUT, OBVIOUSLY. TALK TO OTIS"]] },
  { id: 'june-company', who: 'june', note: 'HOME', when: c => c.own.includes(12), say: [['happy', "THE PHONE WON'T STOP! I DON'T EVEN KNOW HALF THESE PEOPLE"], ['calm', 'I PUT AIR COMPANY ON THE GATE. ONLY IN PENCIL, IN CASE WE GO BROKE']] },
  { id: 'finch-hello', who: 'finch', note: 'FOR HIRE', when: c => c.flights >= 18 && c.own.length > 3, say: [['worried', "UM, HI, I'M FINCH. MAGPIE SAID TO CALL. SORRY, IS THIS A BAD TIME?"], ['happy', "I'LL DO THE BORING ROUTES IF NOBODY WANTS THEM. I LIKE THEM, YOU GET TO SEE COWS"]] },
  { id: 'vale-first', who: 'vale', note: 'CONTROL', when: c => c.up > 0, say: [['happy', "IT'S REALLY UP THERE! I KEEP GOING OUTSIDE TO CHECK, MY NEIGHBOURS THINK I'VE LOST IT"], ['calm', 'OKAY, SO, FIVE MORE LAUNCHES AND PEOPLE CAN ACTUALLY LIVE IN IT']] },
  { id: 'otis-booster', who: 'otis', note: 'HANGAR', when: c => c.own.includes(15), say: [['worried', "SO IT JUST COMES BACK DOWN AND LANDS ON ITS OWN? NO, I DON'T LIKE THAT"], ['smug', "FORTY YEARS I'VE BEEN FIXING THINGS PEOPLE LANDED. NOW THEY DON'T EVEN NEED YOU"]] },
  { id: 'toby-sky', who: 'toby', note: 'FERNWICK', when: c => c.up > 2, say: [['happy', 'MY NAN GOES OUT AND WAVES AT YOUR STATION EVERY NIGHT. SHE SWEARS SOMEONE WAVES BACK'], ['calm', "WE LOST THE BEANS AS WELL, BY THE WAY. STILL, IT'S NICE HAVING SOMETHING TO LOOK AT"]] },
  { id: 'kestrel-halo', who: 'kestrel', note: 'RIVAL', when: c => c.up > 5, say: [['smug', "YOU BUILT A RUNWAY IN SPACE AND I CAN'T GET UP THERE. THAT'S JUST RUDE"], ['happy', "I'M GETTING UP THERE SOMEHOW, SO SAVE ME A SPOT"]] },
  { id: 'vale-soil', who: 'vale', note: 'HALO', when: c => c.up > 5 && c.own.includes(14), say: [['calm', "I'VE GOT THE FIRST PHOTOS FROM HALO. THE DEAD PATCH IS A LOT BIGGER THAN I THOUGHT"], ['worried', "WE'VE GOT SOME TIME, JUST NOT LOADS. CAN WE TALK ABOUT THE MOON?"]] },
  { id: 'vale-spot', who: 'vale', note: 'HALO', when: c => c.moon > 0, say: [['happy', "I FOUND YOUR LANDER WITH THE BIG TELESCOPE! IT TOOK ME TWO HOURS, IT'S TINY"], ['calm', "NOTHING GROWS IN MOON DUST THOUGH, I'VE TRIED. WE'LL HAVE TO BRING SOIL UP WITH US"]] },
  { id: 'otis-mule', who: 'otis', note: 'HANGAR', when: c => c.own.includes(18), say: [['worried', "WHY'S IT GOT ARMS? NOBODY TOLD ME IT'D HAVE ARMS"], ['smug', 'ALRIGHT, IT HELD THE TORCH FOR ME WHILE I DID THE BRAKES. IT CAN STAY']] },
  { id: 'toby-moon', who: 'toby', note: 'FERNWICK', when: c => c.moon > 2, say: [['happy', 'YOU CAN SEE A LIGHT ON THE MOON FROM OUR YARD! WE ALL CAME OUT TO LOOK'], ['calm', "NAN WANTS TO KNOW WHO'S PAYING FOR THE POWER UP THERE"]] },
  { id: 'kestrel-gun', who: 'kestrel', note: 'RIVAL', when: c => c.moon > 5, say: [['smug', "MACH 100? SERIOUSLY? EVERYONE AT THE BAR'S TALKING ABOUT IT"], ['worried', 'WHAT WOULD YOU EVEN NEED TO GO THAT FAST FOR?'], ['happy', "VALE'S PLANNING SOMETHING, ISN'T SHE? SHE WOULDN'T LOOK ME IN THE EYE"]] },
  { id: 'vale-red', who: 'vale', note: 'CONTROL', when: c => c.moon > 5, say: [['calm', "THE DEAD PATCH HAS GROWN AGAIN. I'VE STOPPED MEASURING IT EVERY DAY, IT WASN'T HELPING"], ['happy', "SO, THERE'S THIS RED PLANET. PRESS TWICE ON THE GUN AND IT'LL POINT THERE. JUST SAYING"]] },
  { id: 'toby-red', who: 'toby', note: 'FERNWICK', when: c => c.worlds[1]?.beacon, say: [['happy', 'IS IT TRUE? YOU LEFT A LIGHT ON ANOTHER PLANET?'], ['calm', "DID YOU GET A LOOK AT THE SOIL? NAN'S ASKING. ALRIGHT, IT'S ME, I'M ASKING"]] },
  { id: 'june-name', who: 'june', note: 'HOME', when: c => c.worlds[1]?.name, say: [['happy', 'VALE TELLS ME YOU GOT TO NAME IT. A WHOLE PLANET, LOVE!'], ['calm', 'I ONLY EVER GOT TO NAME THE GOAT, AND BILL CHANGED IT ON ME']] },
  { id: 'otis-albatross', who: 'otis', note: 'HANGAR', when: c => c.own.includes(19), say: [['worried', "I CAN'T GET THE ALBATROSS IN THE BIG SHED EITHER. HER WINGS STICK OUT BOTH DOORS"], ['smug', 'TIE HER DOWN WHEN YOU PARK. THE WIND GOT UNDER HER AND I HAD TO CHASE HER']] },
  { id: 'otis-shelf', who: 'otis', note: 'HANGAR', when: c => c.finds.length > 0, say: [['worried', "WHAT'S THIS THING ON MY SHELF? IS IT ALIVE?"], ['happy', "NO, LEAVE IT, IT'S FINE. BRING ME ANOTHER ONE IF YOU SEE ONE"]] },
  { id: 'kestrel-red', who: 'kestrel', note: 'RIVAL', when: c => c.worlds[1]?.odd, say: [['smug', 'HANG ON, THE DUST FALLS UPWARDS AND YOU STILL LANDED?'], ['calm', "I WOULD'VE TURNED ROUND. DON'T TELL ANYONE I SAID THAT"]] },
  { id: 'toby-tents', who: 'toby', note: 'FERNWICK', when: c => c.worlds[1]?.col > 1, say: [['happy', 'I SAW THE PHOTO WITH THE TENTS! WHO PUT THE FLAG UP?'], ['calm', 'TURNS OUT NAN SEWED IT. SHE NEVER SAID A WORD TO ANY OF US']] },
  { id: 'vale-ship', who: 'vale', note: 'CONTROL', when: c => c.worlds[1]?.col === 4, say: [['calm', "FOOD, ROOFS, POWER, WATER. THAT'S EVERYTHING, SO... I SUPPOSE WE SEND PEOPLE NOW"], ['happy', "I'VE DRAWN UP A SHIP. IT'S BIG, SORRY. I RAN OUT OF DESK"]] },
  { id: 'june-hall', who: 'june', note: 'HOME', when: c => c.worlds[1]?.col === 5, say: [['worried', "THE HALL'S PACKED. THERE'S SUITCASES RIGHT OUT THE DOOR AND KIDS ASLEEP ON THEM"], ['calm', "I'VE JUST BEEN MAKING TEA. I DON'T KNOW WHAT ELSE TO DO FOR THEM"]] },
  { id: 'kestrel-ship', who: 'kestrel', note: 'RIVAL', when: c => c.worlds[1]?.col === 6, say: [['worried', "LISTEN, THERE'S RAIDERS OUT THERE. I'M NOT JOKING AROUND THIS TIME"], ['calm', "THEY'LL GO STRAIGHT FOR THE BIG SHIP. HIT ONE AND IT'LL COME AFTER YOU INSTEAD"]] },
  { id: 'toby-safe', who: 'toby', note: 'RUST', when: c => c.worlds[1]?.col > 6 && c.worlds[1].hurt === 0, say: [['happy', "WE MADE IT, NOT EVEN A BROKEN WINDOW! THE KIDS SLEPT THE WHOLE WAY. I DIDN'T"], ['calm', "EVERYONE HERE KEEPS ASKING ME WHAT YOU'RE LIKE"]] },
  { id: 'toby-sore', who: 'toby', note: 'RUST', when: c => c.worlds[1]?.col > 6 && c.worlds[1].hurt > 0, say: [['worried', 'A LOT OF US ARE STILL SLEEPING IN THE CORRIDORS. SOME HOMES HAVE GOT NO POWER'], ['calm', "NOBODY BLAMES YOU. WELL, MRS DOYLE DOES, BUT THAT'S ABOUT HER PIANO"]] },
  { id: 'kestrel-corvus', who: 'kestrel', note: 'RIVAL', when: c => c.corvus.to || c.corvus.own.length, say: [['worried', 'YOU KNOW CORVUS? BIG OUTFIT, LOTS OF MONEY. THEY JUST OFFERED ME A JOB'], ['smug', 'I TOLD THEM NO. ANYTHING RUST COLOURED ON YOUR STAR MAP IS THEIRS, SO WATCH IT']] },
  { id: 'toby-corvus', who: 'toby', note: 'RUST', when: c => c.corvus.own.length > 0, say: [['worried', "CORVUS TOOK A PLANET AND NOW THEY'RE CHARGING PEOPLE FOR AIR. FOR AIR!"], ['calm', "SO IF YOU WENT AND TOOK IT BACK, NOBODY HERE'D BE UPSET ABOUT IT"]] },
  { id: 'vale-corvus', who: 'vale', note: 'CONTROL', when: c => c.corvus.back > 0, say: [['happy', 'CORVUS IS OUT! THE PEOPLE THERE SENT US A THANK YOU CARD, THEY ALL SIGNED IT'], ['calm', "THEY'LL PROBABLY HAVE A GO AT SOMEWHERE ELSE, SO KEEP AN EYE ON THE MAP"]] },
  { id: 'finch-stays', who: 'finch', note: 'NEW FERNWICK', when: c => c.worlds[1]?.town > 2, say: [['happy', "I'VE GOT MY OWN HOUSE! IT'S GOT A WINDOW AND EVERYTHING"], ['calm', "COULD YOU MAYBE BRING SOME COWS NEXT TIME? IF THERE'S ROOM. NO WORRIES IF NOT"]] },
  { id: 'kestrel-second', who: 'kestrel', note: 'BIG SHIP', when: c => c.worlds[1]?.town > 5, say: [['smug', 'IT TAKES ABOUT A WEEK TO TURN THIS THING. I KIND OF LOVE IT'], ['happy', "DON'T REPEAT THAT, I'VE GOT A REPUTATION"]] },
  { id: 'otis-wren', who: 'otis', note: 'HANGAR', when: c => c.own.includes(20), say: [['worried', 'SHE WENT OUT OF HERE SIDEWAYS. ACTUALLY SIDEWAYS, I HAD TO GET DOWN ON THE FLOOR'], ['smug', "IT'S FOUR ENGINES ON STICKS. I'D NEVER HAVE SIGNED OFF ON THAT"]] },
  { id: 'vale-ice', who: 'vale', note: 'CONTROL', when: c => c.worlds[2]?.odd, say: [['happy', "IT'S HOLLOW! THE WHOLE MOON'S HOLLOW! I HAD IT DOWN AS SOLID ROCK"], ['calm', "I'VE GOT TO REDO ALL MY CHARTS NOW. I DON'T EVEN MIND"]] },
  { id: 'vale-lava', who: 'vale', note: 'CONTROL', when: c => c.worlds[3]?.odd, say: [['worried', "PLEASE DON'T LAND ON ANYTHING THAT'S GLOWING"], ['calm', "I KNOW THAT'S NEARLY ALL OF IT. SORRY. THERE ARE SOME DARK BITS"]] },
  { id: 'vale-gas', who: 'vale', note: 'CONTROL', when: c => c.worlds[4]?.odd, say: [['smug', "SO THE PLATFORM YOU'RE LANDING ON IS HANGING OFF BALLOONS. BIG ONES. IT'S FINE"], ['worried', "MAYBE DON'T TELL TOBY IT'S BALLOONS"]] },
  { id: 'toby-ring', who: 'toby', note: 'NEW FERNWICK', when: c => [2, 3, 4].every(i => c.worlds[i]?.col > 3), say: [['happy', 'WE SEND THEM METAL, THEY SEND US WATER. LAST WEEK SOMEONE PUT A HAT IN AS WELL'], ['calm', 'FOUR PLANETS. AND I ONLY RANG YOU ABOUT SOME SEED']] },
  { id: 'otis-heron', who: 'otis', note: 'HANGAR', when: c => c.own.includes(21), say: [['worried', "YOU HEAR THAT CREAK IN THE HERON? THAT'S NOT ME, I'VE BEEN OVER EVERY BOLT"], ['smug', "IF IT GETS LOUDER YOU'RE TOO DEEP, SO PULL UP. DON'T WAIT AND SEE"]] },
  { id: 'otis-peregrine', who: 'otis', note: 'HANGAR', when: c => c.own.includes(22), say: [['worried', "I TOOK A PANEL OFF THE PEREGRINE AND THERE'S A NOTE IN THERE IN MY HANDWRITING"], ['calm', "IT SAYS LEAVE THIS ONE ALONE. I DON'T REMEMBER WRITING IT. I PUT THE PANEL BACK"]] },
  { id: 'otis-barn', who: 'otis', note: 'HANGAR', when: c => c.flights > 7 && !c.barn.p.some(n => n > 1), say: [['calm', 'DID I TELL YOU MY UNCLE SWAPPED A PLANE FOR A PIG? SOME FARMER ROUND HERE'], ['worried', "NEVER SAW IT FLY AGAIN. I BET IT'S STILL SITTING IN A BARN SOMEWHERE"]] },
  { id: 'june-barn', who: 'june', note: 'HOME', when: c => c.flights > 16 && !c.barn.p.some(n => n > 1), say: [['calm', "YOU'D BE AMAZED WHAT'S IN THE BARNS ROUND HERE. NOBODY THROWS ANYTHING OUT"], ['happy', "I'VE GOT A PIANO UNDER A SHEET SOMEWHERE MYSELF. COULDN'T TELL YOU WHERE"]] },
  { id: 'otis-found', who: 'otis', note: 'HANGAR', when: c => c.barn.p.some(n => n > 1), say: [['happy', 'YOU FLEW THAT HERE? IN THE AIR? WITH THE WING LIKE THAT?'], ['calm', "GET ME THREE PARTS, ONE EACH FROM THREE DIFFERENT KINDS OF JOB, AND I'LL FIX HER"]] },
  { id: 'finch-freight', who: 'finch', note: 'ON THE ROUTE', when: c => Object.values(c.hire).some(h => h.to), say: [['happy', 'I FLY BETWEEN TWO PLANETS NOW! MUM STILL THINKS I DRIVE A VAN'], ['calm', 'I SHOULD PROBABLY TELL HER. I WILL. AT CHRISTMAS']] },
  { id: 'vale-rings', who: 'vale', note: 'CONTROL', when: c => c.drive === 2, say: [['happy', 'SO I PUT THE TWO RINGS SIDE BY SIDE AND THE CLOCK ON THE WALL STOPPED'], ['calm', "IT'S GOING AGAIN NOW! IT'S PROBABLY FINE. I MOVED THE CLOCK"]] },
  { id: 'otis-rings', who: 'otis', note: 'HANGAR', when: c => c.drive === 3, say: [['worried', 'VALE WANTS ME TO CUT BIG HOLES IN THE SIDES OF THE STARLING. BRAND NEW SHIP!'], ['smug', 'ANYWAY I DID IT. TOOK ME ALL NIGHT, AND IT LOOKS BLOODY GOOD TOO']] },
  { id: 'june-stars', who: 'june', note: 'HOME', when: c => Object.keys(c.sys).some(k => +k), say: [['happy', "SO IT'S A WHOLE DIFFERENT SUN? WHAT'S IT LIKE IN THE MORNING?"], ['calm', "TAKE ME A PICTURE, WOULD YOU? THERE'S ROOM ON THE FRIDGE"]] },
  { id: 'kestrel-stars', who: 'kestrel', note: 'RIVAL', when: c => Object.keys(c.sys).filter(k => +k).length > 3, say: [['smug', "FOUR STARS NOW, IS IT? NOT THAT I'M COUNTING"], ['worried', "YOU HAVEN'T GOT A SPARE SEAT, HAVE YOU?"]] },
  { id: 'toby-stars', who: 'toby', note: 'NEW FERNWICK', when: c => Object.entries(c.sys).some(([k, s]) => +k && Object.values(s.worlds).some(w => w.col > 3)), say: [['happy', "MY COUSIN'S MOVED OUT TO ANOTHER STAR. SAYS THE LIGHT'S WEIRD BUT THE BREAD'S GOOD"], ['calm', 'WE USED TO MOAN ABOUT DRIVING TO THE NEXT TOWN']] },
  { id: 'vale-guests', who: 'vale', note: 'CONTROL', when: c => c.alien.m > 0, say: [['happy', 'YOU MET THEM? ACTUAL ALIENS? OH MY GOD. SORRY. I NEED TO SIT DOWN'], ['calm', 'WHAT COLOUR WERE THEY? WRITE IT ALL DOWN, PLEASE, EVERYTHING, BEFORE YOU FORGET']] },
  { id: 'otis-guests', who: 'otis', note: 'HANGAR', when: c => c.seen.includes('vale-guests'), say: [['worried', "VALE SAYS THEIR SHIP'S GOT NO WINGS AND NO RIVETS. SO WHAT'S HOLDING IT TOGETHER?"]] },
  { id: 'june-guests', who: 'june', note: 'HOME', when: c => c.seen.includes('otis-guests'), say: [['worried', "ALIENS! HAS ANYONE ASKED IF THEY'RE HUNGRY?"], ['happy', "I'VE PUT A CRATE OF APPLES BEHIND YOUR SEAT. TAKE IT OVER TO THEM, WOULD YOU?"]] },
  { id: 'otis-tyre', who: 'otis', note: 'HANGAR', when: c => c.alien.gave > 0, say: [['worried', "JUNE SAYS THEY LIKE PRESENTS, SO I LEFT YOU A TYRE. IT'S DONE A FEW LANDINGS"], ['calm', "DON'T GO TELLING THEM IT'S FROM ME. IT'S A GOOD TYRE THOUGH"]] },
  { id: 'june-moths', who: 'june', note: 'HOME', when: c => c.alien.moth > 0 && !c.alien.end, say: [['calm', 'YOU KNOW WHEN A MOTH GETS IN THE KITCHEN? NO USE CHASING IT. I TURN THE LIGHT OFF'], ['happy', 'THEN I TAKE A CANDLE OUTSIDE AND IT FOLLOWS ME RIGHT OUT THE DOOR']] },
  { id: 'vale-queen', who: 'vale', note: 'CONTROL', when: c => c.alien.moth > 2 && !c.alien.end, say: [['worried', "THERE'S A REALLY BIG ONE. I DON'T THINK IT HATES US, I THINK IT'S JUST HUNGRY"], ['calm', 'A SMALL RED STAR WOULD FEED IT PRETTY MUCH FOREVER. IF IT FOLLOWED SOMEONE THERE...']] },
  { id: 'otis-queen', who: 'otis', note: 'HANGAR', when: c => c.alien.end === 1, say: [['worried', 'SO YOU SHOT IT. THING WAS AS BIG AS A TOWN AND YOU SHOT IT'], ['calm', "I'VE BEEN SWEEPING UP BITS OF WING ALL DAY. FOUND SOME IN MY SANDWICH"]] },
  { id: 'vale-star', who: 'vale', note: 'CONTROL', when: c => c.alien.end === 2, say: [['happy', "I'VE GOT HER IN THE TELESCOPE! SHE'S GOING ROUND AND ROUND IT WITH HER WINGS OUT"], ['calm', "MOST PEOPLE WOULD'VE JUST SHOT HER, YOU KNOW"]] },
  { id: 'otis-shed', who: 'otis', note: 'HANGAR', when: c => c.own.includes(13), say: [['worried', "I HAD TO BUILD ANOTHER SHED. YOUR HERCULES WOULDN'T GO IN THE OLD ONE"], ['smug', "IT'S NORTH OF THE HANGAR. TRY NOT TO HIT IT, I ONLY JUST PAINTED IT"]] },
  { id: 'toby-dust', who: 'toby', note: 'FERNWICK', when: c => c.flights >= 26, say: [['worried', "THREE TOWNS HAVE RUNG ME WANTING BREAD. WE HAVEN'T GOT ANY FOR OURSELVES"], ['calm', "NAN SAYS THE GROUND'S WORN OUT. I USED TO THINK THAT WAS JUST NAN BEING NAN"]] },
  { id: 'kestrel-tickets', who: 'kestrel', note: 'RIVAL', when: c => c.flights >= 9 && c.own.includes(8), say: [['smug', 'NICE JOB BOARD. YOU KNOW I CAN READ IT TOO, RIGHT?'], ['happy', "SO IF I SEE ONE I LIKE I'M TAKING IT. YOU'LL JUST HAVE TO BEAT ME THERE"]] },
  { id: 'june-jet', who: 'june', note: 'HOME', when: c => fast(c), say: [['worried', 'YOU KNOW THAT COST MORE THAN THE FARM? I HAD TO READ IT TWICE'], ['happy', "I'VE KEPT YOUR OLD AG CAT IN THE CORNER. DON'T YOU DARE SELL HER"]] },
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
