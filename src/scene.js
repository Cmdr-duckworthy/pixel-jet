// Story scenes: the large set with a face, a line and two answers, over whatever picture is behind it. The game stands still meanwhile.
import { CAST, face, tape, screen, said, pen, type, still } from './talk.js'
import { know, write, career } from './career.js'
import { saved, save } from './touch.js'
import { WORDS } from './words.js'
import * as sfx from './audio.js'

// Each: [who, mood, line, [answer, where it leads or null for the end, how they take it], [the other answer]]
const TALKS = {
  arrival: {
    start: ['june', 'worried', "THIS FARM'S BEEN IN MY FAMILY SIXTY YEARS, AND I THINK WE'VE GOT ABOUT A MONTH LEFT", ['I CAN FLY', 'fly', 1], ['HOW BAD IS IT?', 'bad']],
    bad: ['june', 'calm', "THE SOIL'S HAD IT AND THE BANK KEEPS RINGING. WE TAKE ANY JOB WE CAN GET", ['I CAN FLY', 'fly', 1], ['WHO FIXES IT?', 'otis']],
    fly: ['june', 'happy', 'OH, THANK GOODNESS. THE KEYS ARE ON THE HOOK. SHE PULLS TO THE LEFT A BIT, WATCH THAT', ['MEET OTIS', 'otis'], ['ON MY WAY', 'otis']],
    otis: ['otis', 'smug', "SO YOU'RE THE NEW PILOT. I'M THE ONE WHO HAS TO FIX WHATEVER YOU DO TO HER", ['YES, BOSS', 'laugh', 1], ['NO PROMISES', 'cross', -1]],
    laugh: ['otis', 'happy', "HA! YEAH, JUNE SAID YOU WERE ALRIGHT. GO ON, SHE'S ALL FUELLED UP", ['TO WORK', null], ['THANKS OTIS', null, 1]],
    cross: ['otis', 'worried', "THE LAST BLOKE SAID THAT. HE'S GOT AN OFFICE JOB NOW", ['TO WORK', null], ['I LIKE DESKS', 'laugh']],
  },
  bought: {
    start: ['otis', 'happy', "YOU WENT AND BOUGHT ONE? WITH ACTUAL MONEY? WE HAVEN'T HAD A NEW PLANE HERE SINCE 91", ['FOR ALL OF US', 'us', 1], ["SHE'S MINE", 'mine']],
    us: ['june', 'happy', "OH, THAT'S LOVELY. OTIS, PAINT HARROW FIELD ON THE DOOR, WOULD YOU? NICE AND BIG", ['BIG LETTERS', null, 1], ['SMALL ONES', null]],
    mine: ['otis', 'smug', "FINE, SHE'S YOURS. I'M STILL THE ONE CLEANING UP THE OIL THOUGH, AREN'T I?", ['DEAL', null, 1], ["WE'LL SEE", null, -1]],
  },
  vale: {
    start: ['vale', 'calm', "HI, SORRY, I'M DR VALE. IMANI. I STUDY SOIL, AND THIS'LL SOUND ODD, BUT I NEED A JET", ['FOR SOIL?', 'soil'], ['HAVE A SEAT, DOC', 'soil', 1]],
    soil: ['vale', 'worried', "IT'S NOT JUST YOURS, IT'S EVERYWHERE. AND FROM DOWN HERE I CAN'T TELL HOW FAST", ['AND FROM UP THERE?', 'up', 1], ['HOW FAST?', 'fast']],
    fast: ['vale', 'calm', "IN YOUR LIFETIME. MAYBE NOT MINE. I REALLY HOPE I'M WRONG, BUT I HAVE TO SEE IT FROM ABOVE", ['HOW HIGH?', 'up'], ["WE'LL HELP", 'up', 1]],
    up: ['vale', 'happy', 'SO I BOUGHT A USED ROCKET. WE FLY SATELLITES FOR PEOPLE AND THAT PAYS FOR OUR STATION', ['OUR OWN STATION?', 'june', 1], ['USED?', 'june']],
    june: ['june', 'happy', 'YOU CAN HAVE THE SPOT BY THE RUNWAY. JUST WATCH OUT FOR MY CHICKENS', ["LET'S BUILD IT", null, 1], ['WE HAVE CHICKENS?', null]],
  },
  field: { // the first harvest on another world is over, and everybody has crowded into the porch, or onto the screen
    start: ['toby', 'happy', "IT CAME UP GREEN! PROPER GREEN! NAN'S SAT DOWN IN THE MIDDLE OF IT AND SHE WON'T MOVE", ['GET HER A CHAIR', 'name', 1], ["HOW'S IT TASTE?", 'taste']],
    taste: ['toby', 'calm', "LIKE HOME USED TO. I WASN'T READY FOR THAT, TO BE HONEST", ['ME NEITHER', 'name', 1], ['SO WHAT NOW?', 'name']],
    name: ['toby', 'happy', "WE VOTED ON A NAME. IT'S NEW FERNWICK. NOBODY COULD THINK OF ANYTHING BETTER", ['GOOD NAME', 'finch', 1], ['VERY ORIGINAL', 'finch', 1]],
    finch: ['finch', 'worried', "I ONLY CAME TO DROP OFF THE POST. BUT IT'S SO QUIET UP THERE, AND... I THINK I'LL STAY", ["WE'LL MISS YOU", 'kes', 1], ['AND YOUR ROUTE?', 'kes']],
    kes: ['kestrel', 'smug', "SO WHO'S FLYING THE BIG SHIP NOW? THERE'S ANOTHER FOUR HUNDRED WAITING. DON'T MAKE ME ASK", ["SHE'S YOURS", 'yes', 1], ['ASK', 'ask']],
    ask: ['kestrel', 'worried', 'FINE. PLEASE CAN I FLY THE BIG SHIP? HAPPY?', ["SHE'S YOURS", 'yes', 1], ['WELCOME ABOARD', 'yes', 1]],
    yes: ['kestrel', 'happy', "COME WITH ME THEN. NEXT TO ME THIS TIME, I'M SICK OF LOOKING AT THE BACK OF YOUR PLANE", ['SEE YOU THERE', null, 1], ["WE'LL SEE", null]],
  },
  drive: { // the last part is in, and the Starling stands on the strip at Halo with something new inside her
    start: ['vale', 'happy', "SO IT'S ALL IN THE BELLY. THE RINGS ARE FOLDED UP, SORT OF LIKE AN UMBRELLA. IT NEEDS SPACE TO OPEN", ['AND THEN?', 'then'], ['AN UMBRELLA?', 'umb', 1]],
    umb: ['vale', 'smug', "OKAY, IT MADE MORE SENSE IN MY HEAD. JUST DON'T OPEN IT NEAR ANYTHING YOU LIKE", ['AND THEN?', 'then', 1], ['NO PROMISES', 'then']],
    then: ['vale', 'calm', "POINT HER AT A STAR, HOLD THE THROTTLE OPEN. YOU DON'T MOVE, TECHNICALLY, SPACE DOES", ['WHICH STAR?', 'which'], ['IS IT SAFE?', 'safe']],
    safe: ['otis', 'worried', "I'VE BEEN OVER EVERY BOLT TWICE. IF SOMETHING RATTLES, IT'S ONE OF VALE'S BITS", ['THANKS OTIS', 'which', 1], ['IT RATTLES', 'which']],
    which: ['vale', 'happy', "I MADE YOU A MAP! IT'S MOSTLY QUESTION MARKS. NOBODY'S BEEN TO ANY OF THESE, ISN'T THAT GREAT?", ["LET'S FILL IT IN", 'june', 1], ['GOOD MAP', 'june', 1]],
    june: ['june', 'calm', "AND YOU COME BACK, ALRIGHT? I'LL LEAVE THE PORCH LIGHT ON", ['LEAVE IT ON', null, 1], ['I WILL', null, 1]],
  },
  rival: {
    start: ['kestrel', 'smug', "FIRST THROUGH THE LAST RING GETS THE MONEY. THAT'S GOING TO BE ME, BUT THANKS FOR COMING", ['YOU TALK A LOT', 'talk', 1], ['WHY ME?', 'why']],
    why: ['kestrel', 'calm', "THERE'S NOBODY ELSE LEFT ROUND HERE WHO'S ANY GOOD. SO DON'T GO AND QUIT ON ME", ["I WON'T", null, 1], ['EAT MY SMOKE', null]],
    talk: ['kestrel', 'happy', "YEAH, WELL, IT'S A LONG COURSE AND I GET BORED. TRY TO KEEP UP SO I'VE GOT SOMEONE TO TALK TO", ['SEE YOU THERE', null], ['EAT MY SMOKE', null, 1]],
  },
}
const box = document.getElementById('scene'), cv = document.getElementById('c-set'), keys = [document.getElementById('c-a'), document.getElementById('c-b'), document.getElementById('c-c')]
const p = { who: 'june', mood: 'calm', line: '', said: 0, push: [0, 0, 0], keys: ['', ''] }
let talk = null, node = null, done = null, k = 2, up = false, t = 0, out = -9, left = 0
export const scene = { get open() { return box.open }, get line() { return p.line }, seen: name => career.data.seen.includes(name) }
function show(at) { guest = null; node = talk[at]; const [who, mood, line, a, b] = node; Object.assign(p, { who, mood, line, said: still.matches ? 999 : 0, keys: [a[0], b[0]] }); know(who); document.getElementById('c-line').textContent = `${CAST[who].name}: ${line}`; keys.forEach((b, i) => { b.hidden = i > 1; b.ariaLabel = p.keys[i] ?? '' }) }
// Somebody who does not talk in words: nodes from tongue.js, one to three keys. more(): the next node. ended: however it stops
let guest = null, more = null
export function converse(next, ended) { more = next; done = ended; box.showModal(); hear(next()); keys[0].focus({ focusVisible: false }) }
const heard = w => guest.known >> w & 1 ? WORDS[w].m : WORDS[w].n
function hear(n) {
  if (!n) return end(); const again = guest && guest.tones === n.tones; guest = n; Object.assign(p, { who: 'guest', mood: n.mood, line: n.line, said: again || still.matches ? 999 : 0, keys: n.keys.map(k => k.say ?? '') }); tone = again ? 99 : 0
  document.getElementById('c-line').textContent = 'They say: ' + (n.line || n.tones.map(heard).join(', ')) + (n.show ? ', and show you ' + n.show : ''); keys.forEach((b, i) => { const k = n.keys[i]; b.hidden = !k; b.ariaLabel = k ? k.say ?? (k.means || WORDS[k.word].n) : '' }); fit()
}
let tone = 0 // how many of their notes have been played
function reply(i) { // to them
  const k = guest.keys[i]; if (!k || k.off) return; left = 1
  if (k.next) return void setTimeout(() => { left = 0; if (box.open) hear(k.next()) }, 160)
  sfx.chime(WORDS[k.word].f, .4); const good = k.go(); if (good) p.mood = 'happy'; else [0, 1, 2].forEach(n => setTimeout(sfx.chime, 320 + n * 110, 520 + n * 120, .12)) // they think it is funny
  setTimeout(() => { left = 0; if (box.open) hear(more()) }, good ? 620 : 700)
}
export function play(name, then) { talk = TALKS[name]; done = () => { if (!scene.seen(name)) career.data.seen.push(name); write(); then?.() }; show('start'); box.showModal(); keys[0].focus({ focusVisible: false }); fit() }
const end = () => { const f = done; done = null; box.close(); f?.() }
function press(i) {
  p.push[i] = 1; if (left) return
  if (p.said < p.line.length) { p.said = 999; return }
  if (guest) return reply(i)
  const [label, to, by] = node[3 + i]; saved.said = [...saved.said ?? [], label].slice(-8); save(); if (by) know(p.who, by); left = 1; setTimeout(() => { left = 0; if (box.open) to ? show(to) : end() }, 160) // long enough to see the key go down
}
keys.forEach((b, i) => { b.onclick = () => press(i) })
box.addEventListener('pointerdown', e => { if (e.target === box || e.target === cv) p.said = 999 })
export function skip() { if (t - out < 1.5) end(); else { out = t; p.said = 999 } } // twice, so nobody loses a scene by accident
box.oncancel = e => { e.preventDefault(); skip() }
// Wide: the face beside the words and the keys below. Upright: all of it one below the other
const WIDE = [421, 98], TALL = [188, 246]
const size = () => up ? [TALL[0], TALL[1] + Math.max(0, p.keys.length - 2) * 31] : WIDE, key = (i, n) => up ? [8, 180 + i * 31, 172, 29] : n > 2 ? [104 + i * 104, 62, 100, 29] : [104 + i * 157, 62, 151, 29]
function fit() {
  if (!box.open) return; up = innerWidth < innerHeight; const n = p.keys.length, [w, h] = size(); k = Math.max(1, Math.floor(Math.min((innerWidth - 8) / w, (innerHeight - 8) / h, 3) * (up ? 2 : 1)) / (up ? 2 : 1)); // half steps on an upright phone, or the keys are too small for a thumb if (w * k > innerWidth) k = innerWidth / w
  cv.width = w; cv.height = h; cv.style.width = w * k + 'px'; cv.style.height = h * k + 'px'
  keys.forEach((b, i) => { const [x, y, a, c] = key(i, n); Object.assign(b.style, { left: x * k + 'px', top: y * k + 'px', width: a * k + 'px', height: c * k + 'px' }) })
}
addEventListener('resize', fit)
export function stepScene(dt) {
  t += dt; p.said += dt * 26; p.push = p.push.map(v => Math.max(0, v - dt * 5)); if (p.said < p.line.length && Math.floor(p.said / 3) > Math.floor((p.said - dt * 26) / 3)) sfx.beep((p.who === 'otis' ? 130 : 210) + Math.random() * 110, .03, .035)
  const g = cv.getContext('2d'), q = pen(g), [W, H] = size(), busy = p.said < p.line.length, fx = up ? 50 : 10, fy = up ? 8 : 5
  q(0, 0, W, H, '#110f1c'); q(1, 1, W - 2, H - 2, '#39395a'); q(1, 1, W - 2, 1, '#6f6e84'); q(3, 3, W - 6, 1, '#55597a'); for (const [x, y] of [[4, 5], [W - 7, 5], [4, H - 7], [W - 7, H - 7]]) q(x, y, 3, 3, '#a5a3b8')
  q(fx, fy, 88, 88, '#110f1c'); g.save(); g.imageSmoothingEnabled = false; g.translate(fx + 4, fy + 4); g.scale(2, 2); guest ? mask(g, t, busy) : face(g, 0, 0, p.who, p.mood, t, busy); g.restore(); for (let j = fy + 4; j < fy + 84; j += 3) q(fx + 4, j, 80, 1, '#110f1c14'); if (!guest) tape(g, fx - 4, fy + 77, p.who, 2)
  if (up) { screen(g, 8, 102, 172, 74); said(g, p.line, 14, 107, 20, p.said, 2, 6.6) } else { screen(g, 104, 7, 308, 50); said(g, p.line, 110, 13, 37, p.said, 2) } q(W - 16, up ? 105 : 11, 3, 3, busy ? '#ffe9a0' : '#4c495d')
  p.keys.forEach((s, i) => { const [X, Y, w] = key(i, p.keys.length), n = guest?.keys[i], low = Math.round(p.push[i] * 3), a = n?.word !== undefined ? n.off ? ['#2b2748', '#39395a', '#1b1830'] : ['#4c495d', '#6f6e84', '#2b2748'] : i ? ['#dbd2d0', '#fffdf5', '#8b8396'] : ['#e8b050', '#ffe9a0', '#a87a34']; q(X, Y, w, 29, '#110f1c'); q(X + 2, Y + 2 + low, w - 4, 25 - low, busy ? '#6f6e84' : a[0]); q(X + 2, Y + 2 + low, w - 4, 1, busy ? '#8b8396' : a[1]); if (low < 3) q(X + 2, Y + 24, w - 4, 3, busy ? '#4c495d' : a[2]); if (n?.word !== undefined) { const m = n.means, x = X + Math.round(w / 2) - (m ? 10 + m.length * 4 : 7); if (!n.off) { shape(q, n.word, x, Y + 7 + low, 2); type(g, m, x + 20, Y + 8 + low, '#fffdf5', 2) } } else type(g, s, X + Math.round(w / 2) - s.length * 4, Y + 8 + low, '#110f1c', 2) })
  if (guest) speech(g, q)
}
const hex = n => '#' + n.toString(16).padStart(6, '0'), shape = (q, w, x, y, k) => WORDS[w].s.forEach((r, j) => { for (let i = 0; i < 7; i++) if (r >> 6 - i & 1) q(x + i * k, y + j * k, k, k, hex(WORDS[w].c)) })
const PICS = { apples: ['.....b...', '...gb....', '..rrbrr..', '.rRrrrrr.', '.rRrrrrr.', '.rrrrrrr.', '..rrrrr..', '...r.r...'], tyre: ['..kkkkk..', '.kkgggkk.', 'kkg...gkk', 'kg.....gk', 'kg.....gk', 'kkg...gkk', '.kkgggkk.', '..kkkkk..'], photo: ['wwwwwwwww', 'wsssssyyw', 'wssssssyw', 'wsswwsssw', 'wGGsssGGw', 'wGGGGGGGw', 'wwwwwwwww', 'wwwwwwwww'] }, INKS = { b: '#7d5840', g: '#8a9a55', r: '#d9482f', R: '#ffb8a0', k: '#55597a', w: '#fffdf5', s: '#8fd0d8', y: '#ffd070', G: '#7a9c62' }
// What they say: a shape for every note, with its meaning under it once it is known, and maybe a picture of something they would like
function speech(g, q) {
  const [x, y, w] = up ? [8, 102, 172] : [104, 7, 308], l = guest.tones, S = 4, gap = 62, all = l.length + !!guest.show; const want = Math.min(l.length, Math.floor(p.said / 11) + 1); while (tone < want) sfx.chime(WORDS[l[tone++]].f, .3)
  if (guest.line) return; const x0 = x + Math.round(w / 2) - Math.round((all * gap - gap + 28) / 2), y0 = y + (up ? 14 : 6)
  l.slice(0, want).forEach((n, i) => { shape(q, n, x0 + i * gap, y0, S); if (guest.known >> n & 1) { const m = WORDS[n].m; type(g, m, x0 + i * gap + 14 - m.length * 2, y0 + 33, '#a8f0c0', 1) } })
  if (guest.show && want === l.length) PICS[guest.show].forEach((r, j) => { [...r].forEach((c, i) => { if (c !== '.') q(x0 + l.length * gap + i * 4, y0 - 2 + j * 4, 4, 4, INKS[c]) }) })
}
function mask(g, t, busy) { // a soft light on a long neck, in the colour of what is being said
  const q = pen(g), c = p.mood === 'happy' && !busy ? WORDS[Math.floor(t * 4) % WORDS.length].c : WORDS[guest.tones[Math.max(0, Math.min(tone, guest.tones.length) - 1)] ?? 0].c, r = 8 + Math.round(Math.sin(t * 2.4) + (busy ? 1 : 0))
  q(0, 0, 40, 40, '#1b1830'); for (const [x, y] of [[4, 6], [33, 4], [29, 17], [7, 21], [36, 27]]) q(x, y, 1, 1, '#8b8396'); q(18, 22, 4, 10, '#8b8396'); q(18, 22, 2, 10, '#b9b0c4'); q(12, 31, 16, 9, '#b9b0c4'); q(10, 33, 20, 7, '#b9b0c4'); q(24, 32, 6, 8, '#8b8396')
  for (let y = -r - 4; y <= r + 4; y++) for (let x = -r - 4; x <= r + 4; x++) { const d = Math.hypot(x, y); if (d < r - 3) q(20 + x, 14 + y, 1, 1, '#fffdf5'); else if (d < r) q(20 + x, 14 + y, 1, 1, hex(c)); else if (d < r + 4 && (x + y) % 2 === 0) q(20 + x, 14 + y, 1, 1, hex(c) + '70') }
}
box.addEventListener('keydown', e => { const i = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code); if (i >= 0 && !keys[i].hidden) { e.preventDefault(); press(i) } })
