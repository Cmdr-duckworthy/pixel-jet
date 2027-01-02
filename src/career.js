// Career mode's books: money, planes, days and jobs. Only sums in here, no drawing and no page, so career.mjs can run it in Node.
// saved.career holds it all. Nothing in the rest of the game may lean on it unless career.on, and that is never true in a room.
import { hash } from './height.js'
import { HOMES as WORLDS } from './worlds.js'
import { system, isStar, star, isPlace, starOf, worldOf, habitable } from './stars.js'
import { start, tidy } from './saves.js'
import { ROSTER } from './roster.js'
import { KINDS, PLACES, TOP, build, balance, save } from './modules.js'

// The planes for sale, cheapest work first. says and mood: what Otis thinks of them. rate: what a flight in one usually brings in. extra: not on the way to anywhere, only nice to have
export const PLANES = [
  { ride: 7, name: 'Ag Cat', job: 'Crop dusting', cost: 0, rate: 500, says: "SHE'S SLOW AND SHE LEAKS A BIT, BUT SHE ALWAYS STARTS.", mood: 'calm' },
  { ride: 16, name: 'Beaver', job: 'Islands, ships', cost: 2500, rate: 650, extra: true, says: 'THOSE ARE FLOATS, SO YOU CAN PUT HER DOWN ON WATER. GENTLY.', mood: 'smug' },
  { ride: 8, name: 'P-51D', job: 'Racing, fast mail', cost: 4000, rate: 1000, says: "OH, LISTEN TO THAT ENGINE. PLEASE DON'T WRECK THIS ONE.", mood: 'happy' },
  { ride: 12, name: 'Jayhawk', job: 'Rescues', cost: 12000, rate: 2500, says: "HOVERING'S HARDER THAN IT LOOKS. GIVE IT A WEEK.", mood: 'smug' },
  { ride: 3, name: 'Light tank', job: 'Holding a line', cost: 16000, rate: 3000, extra: true, says: "IT'S A TANK. YOU KNOW IT'S A TANK, RIGHT?", mood: 'worried' },
  { ride: 9, name: 'B-25', job: 'Knocking down', cost: 20000, rate: 3500, extra: true, says: 'MY DAD WORKED ON THESE. NOISY AS HELL.', mood: 'happy' },
  { ride: 13, name: 'C-130', job: 'Cargo', cost: 30000, rate: 5000, says: "YEAH, THAT'S NOT GOING TO FIT IN HERE.", mood: 'worried' },
  { ride: 2, name: 'Heavy tank', job: 'Holding a line', cost: 36000, rate: 5500, extra: true, says: "STAY OFF JUNE'S GRASS WITH THIS, SHE'LL KILL US BOTH.", mood: 'worried' },
  { ride: 17, name: 'CL-415', job: 'Firefighting', cost: 45000, rate: 7000, extra: true, says: 'CARRIES SIX TONS OF WATER. CHECK THE LEVER BEFORE YOU PARK HER INSIDE.', mood: 'smug' },
  { ride: 10, name: 'A-10', job: 'Protection', cost: 60000, rate: 10000, says: 'THEY BUILT THE GUN FIRST, THEN WORKED OUT HOW TO FLY IT. TRUE STORY.', mood: 'smug' },
  { ride: 1, name: 'Gripen', job: 'Escort', cost: 120000, rate: 25000, says: 'I JUST FINISHED THE PAINT, SO HANDS OFF.', mood: 'worried' },
  { ride: 0, name: 'Su-27', job: 'Escort', cost: 120000, rate: 25000, says: "TWO ENGINES, SO THAT'S TWO LOTS OF BILLS. STILL, LOOK AT HER.", mood: 'happy' },
  { ride: 5, name: 'F-35B', job: 'Escort', cost: 160000, rate: 28000, extra: true, says: "SHE JUST STOPS, MID AIR. I STILL CAN'T GET USED TO IT.", mood: 'worried' },
  { ride: 4, name: 'F-22', job: 'Escort', cost: 200000, rate: 30000, extra: true, says: "DOESN'T SHOW UP ON RADAR AT ALL. I'VE CHECKED.", mood: 'smug' },
  { ride: 6, name: 'SR-72', job: 'Far and fast', cost: 260000, rate: 32000, extra: true, says: "DON'T TOUCH THE SKIN WHEN SHE'S JUST LANDED. I LEARNT THAT ONE MYSELF.", mood: 'smug' },
  { ride: 15, name: 'Rocket', job: 'Launches', cost: 400000, rate: 100000, open: c => c.met.vale !== undefined, says: "I DON'T REALLY DO ROCKETS, BUT VALE SAYS IT'S SAFE.", mood: 'worried' },
  { ride: 14, name: 'Starling', job: 'Space', space: true, cost: 1000000, rate: 120000, open: c => c.up > 5, says: 'GOES ALL THE WAY TO SPACE, THAT ONE. WE USED TO DO TRACTORS IN HERE.', mood: 'happy' },
  { ride: 18, name: 'Mule', job: 'Heavy loads', space: true, cost: 300000, rate: 125000, extra: true, open: c => c.up > 5, says: "HANDY THING, IF YOU'VE GOT SOMETHING HEAVY TO SHIFT.", mood: 'smug' },
  { ride: 19, name: 'Albatross', job: 'Thin air', cost: 500000, rate: 150000, open: c => !!c.worlds[1]?.beacon, says: "CAREFUL, SHE WEIGHS NEXT TO NOTHING. A GOOD GUST'LL HAVE HER.", mood: 'worried' },
  { ride: 20, name: 'Wren', job: 'Space fights', cost: 700000, rate: 160000, extra: true, open: c => c.worlds[1]?.col > 4, says: 'YOU CAN POINT HER ONE WAY AND GO ANOTHER. MAKES ME FEEL SICK.', mood: 'smug' },
  { ride: 21, name: 'Heron', job: 'Cloud skimming', space: true, cost: 1200000, rate: 220000, open: c => !!c.worlds[4]?.beacon, says: 'SHE SCOOPS UP GAS AS SHE GOES. THE WHOLE SHED STINKS OF EGGS NOW.', mood: 'worried' },
  { ride: 29, name: 'Cricket', job: 'Leaps, any slope', space: true, cost: 400000, rate: 110000, extra: true, open: c => c.moon > 5, says: "IT'S GOT LEGS. I'M A MECHANIC, WHAT AM I SUPPOSED TO DO WITH LEGS?", mood: 'worried' },
  { ride: 30, name: 'Lantern', job: 'Swims', space: true, cost: 900000, rate: 170000, extra: true, open: c => !!c.worlds[2]?.beacon, says: "IT GOES UNDERWATER. I'VE DONE THE SEALS TWICE, JUST IN CASE.", mood: 'smug' },
  { ride: 31, name: 'Salamander', job: 'Lives off heat', space: true, cost: 1500000, rate: 240000, extra: true, open: c => !!c.worlds[3]?.beacon, says: "MADE FOR LAVA, THIS. DON'T LEAN ON HER AFTERWARDS.", mood: 'happy' },
  { ride: 11, name: 'Battleship', job: 'Sea battles', cost: 320000, rate: 35000, extra: true, says: "THAT'S A BATTLESHIP. WHERE AM I MEANT TO KEEP A BATTLESHIP?", mood: 'worried' },
  { ride: 22, name: 'Peregrine', job: 'Everything', space: true, cost: 3000000, rate: 300000, open: c => c.drive > 3 && Object.keys(c.sys).filter(k => +k).length > 2, says: "DID YOU ORDER THIS? THE RECEIPT'S GOT NEXT YEAR'S DATE ON IT.", mood: 'worried' }, // after three other stars
  { ride: 34, name: 'Shrike', job: 'Too much', space: true, cost: 20000000, rate: 900000, open: c => c.own.includes(22), says: 'I ASKED ROUND AND NOBODY WILL TELL ME WHERE THIS CAME FROM.', mood: 'worried' }, // the last one of all
  { ride: 35, name: 'Tu-95V', job: 'One very big bomb', cost: 2500000, rate: 90000, extra: true, says: "THERE'S A BOMB IN THERE. CAN YOU PARK IT SOMEWHERE ELSE?", mood: 'worried' },
  { ride: 32, name: 'Guest', job: 'Any way up', space: true, cost: 0, rate: 250000, extra: true, open: () => false, says: "I CAN'T FIND A SINGLE SCREW ON IT. HOW DO I EVEN SERVICE THAT?", mood: 'worried' }, // a present, see visitors.js
  { ride: 33, name: 'Stray', job: 'Only one ever built', space: true, cost: 400000, rate: 200000, extra: true, stray: true, open: c => c.strays.l.length > 0, says: 'NO IDEA WHO BUILT HER. SOMEONE TOOK GOOD CARE OF HER THOUGH.', mood: 'smug' }, // any of them, see strays.js
]
// Old planes out of a barn, see barns.js. Three parts from three kinds of job, and then the price for the rest. Not in the hangar until one stands at home
export const OLD = [
  { name: 'Camel', job: 'Biplane, snaps right', cost: 6000, rate: 900, says: "SHE WHIPS ROUND TO THE RIGHT. GOING LEFT, YOU'VE GOT TO PUSH HER.", mood: 'smug' },
  { name: 'Gee Bee', job: 'Very fast, bites', cost: 15000, rate: 1400, says: "THESE KILLED A LOT OF GOOD PILOTS. DON'T PULL HARD WHEN SHE'S SLOW.", mood: 'worried' },
  { name: 'Spitfire', job: 'Smoothest turns', cost: 24000, rate: 2600, says: 'GIVE ME A MINUTE. MY GRANDAD FLEW ONE OF THESE.', mood: 'happy' },
  { name: 'P-38', job: 'Guns in the nose', cost: 40000, rate: 6500, says: 'ALL THE GUNS ARE IN THE NOSE, SO SHE SHOOTS DEAD STRAIGHT.', mood: 'happy' },
  { name: 'Vampire', job: 'Light jet, quick roll', cost: 70000, rate: 14000, says: "THAT'S PLYWOOD, THAT FRONT BIT. ON A JET! YOU'RE WELCOME TO IT.", mood: 'smug' },
  { name: 'Ho 229', job: 'Hard to spot, spins', cost: 140000, rate: 26000, says: "THERE'S NO TAIL ON THIS. KEEP YOUR SPEED UP OR SHE'LL DROP YOU.", mood: 'worried' },
].map((p, i) => ({ ...p, ride: 23 + i })).concat(ROSTER.filter(p => p.barn)).map((p, i) => ({ ...p, old: i, extra: true, open: c => c.barn.p[i] > 1 })) // only ever grows at the end
PLANES.push(...ROSTER.filter(p => !p.barn && !p.secret), ...OLD)
function part(kind) { // whoever paid throws in a part for the first old plane that has none from that kind of job yet
  const { p, k } = career.data.barn, n = Object.keys(JOBS).indexOf(kind), i = p.findIndex((v, i) => v > 1 && v < 5 && !k[i].includes(n)); career.part = i < 0 ? '' : OLD[i].name; if (i >= 0) { k[i].push(n); p[i]++; return }
  const s = career.data.strays.l.find(s => s.k.length < 3 && !s.k.includes(n)); if (s) { s.k.push(n); career.part = 'Stray' }
}
export const CHAPTERS = ['Harrow Field', 'Air company', 'First station', 'Moon railgun', 'Second planet', 'Colony ships', 'The far worlds', 'Other suns']
export const DRIVE = ['Front ring', 'Back ring', 'Core', 'Fuel'] // of the hyperdrive, one from each world at home. drive: how many are at Halo
export const PIECES = ['A small station', 'Halo: the hull', 'Halo: the strip', 'Halo: solar wings', 'Halo: inner ring', 'Halo: outer ring'] // what the rocket carries up for the player's own, in this order. up: how many are there
export const LOADS = ['The lander', 'Rovers and homes', 'The diggers', 'The rails', 'The coils', 'The power'] // for the moon, in this order. moon: how many are there. spot: where on it
export const GOODS = ['Food', 'Shelter', 'Power', 'Water'] // for the colony, in this order. col in worlds[1]: how many steps are done, see colony.js
export const MAKES = ['', 'metal', 'water', 'core parts', 'fuel'], FROM = [0, 2, 4, 1, 3] // what each settled world sends out, and which one has what it wants: a ring, so each needs the next
export const PLAIN = ['', 'the red world', 'the ice moon', 'the lava world', 'the gas giant'], cap = s => s[0].toUpperCase() + s.slice(1)
export const lit = i => !!career.data?.worlds[i]?.beacon, settled = i => (career.data?.worlds[i]?.col ?? 0) >= (i === 1 ? 8 : 4) // the first got its people by ship, the others come by themselves once there is water
export const called = i => { const n = career.data?.worlds[i]?.name; return n ? n.split(' ').map(s => s && cap(s.toLowerCase())).join(' ') : PLAIN[i] }
export const waiting = () => Object.entries(career.data?.sys ?? {}).flatMap(([id, s]) => +id ? Object.entries(s.worlds).filter(([k, w]) => w.beacon && !w.col && habitable(+id, +k)).map(([w]) => ({ star: +id, w: +w })) : []) // lights at other stars where people could live, with nobody beside them yet
const where2 = p => (career.data.sys[p.star]?.worlds[p.w]?.name || star(p.star).name).split(' ').map(s => s && cap(s.toLowerCase())).join(' ')
export const nextWorld = () => [1, 2, 3, 4].find(i => !settled(i) && (i < 2 || settled(i - 1))) // the one there is work on
export const forSale = p => !p.open || !!career.data && p.open(career.data)
export const planeOf = ride => PLANES.find(p => p.ride === ride)
const WINGS = [7, 16, 8, 9, 13, 17, 10, 1, 0, 5, 4, 6, 23, 24, 25, 26, 27, 28], ARMED = [8, 10, 1, 0, 5, 4, 25, 26, 27, 28, 23], BIG = [10, 1, 0, 5, 4, 26, 27, 28]
// rides: what can fly it, and what: how the ticket puts that. place: it needs somewhere to go, found by whoever asks for the board. knows: they only pin it up once you have met
// pay: a price of its own. k: or so much of what the plane usually brings in. as: which of the calls in quests.js it is, if that has another name. town: somebody else can get there first
export const JOBS = { // only ever grows at the end: the parts of old planes count along it
  dust: { who: 'june', mood: 'calm', pay: 500, rides: [7], what: 'Ag Cat', title: p => `Dust the ${p.name}`, more: 'Straight, level rows pay more.', place: true },
  parcel: { who: 'toby', mood: 'worried', pay: 450, rides: [...WINGS, 12], what: 'Any plane', title: p => `Seed for ${p.name}`, more: 'Hook it, drop it, gently.', place: true, knows: true, town: true },
  isle: { who: 'toby', mood: 'calm', pay: 650, rides: [16], what: 'Beaver', title: p => `Post for ${p.name}`, more: 'Land on the water beside it.', place: true, knows: true },
  race: { who: 'kestrel', mood: 'smug', pay: 800, k: .8, rides: WINGS, what: 'Any plane', title: () => 'Race me', more: 'Second place pays nothing.', from: 2 },
  duel: { who: 'kestrel', mood: 'smug', pay: 700, k: .9, rides: ARMED, what: 'P-51D', title: () => 'Settle this', more: 'Bring something with guns.', from: 4 },
  mail: { as: 'parcel', who: 'toby', mood: 'happy', k: 1, rides: [8, 25, 24], title: p => `Fast mail for ${p.name}`, more: 'Half the time, twice the pay.', place: true, town: true },
  runaway: { who: 'june', mood: 'worried', k: 1, rides: [8, ...BIG], title: () => 'Stop that train', more: 'Guns only. It has people on it.' },
  attack: { who: 'toby', mood: 'worried', k: 1, rides: [8, ...BIG], title: p => `Defend ${p.name}`, more: 'Raiders from the air.', place: true, town: true },
  rescue: { as: ['rooftop', 'flood', 'overboard'], who: 'june', mood: 'worried', k: 1, rides: [12], title: () => 'Rescue call', more: 'Winch them up. Set them down safe.' },
  wreck: { who: 'otis', mood: 'happy', k: 1, rides: [9, 2, 3], title: p => `Knock down ${p.name}`, more: 'Nobody lives there now.', place: true, town: true },
  front: { as: 'attack', who: 'june', mood: 'worried', k: 1, rides: [3, 2, 10], title: p => `Hold the line at ${p.name}`, more: 'Five tanks on the road.', place: true, town: true },
  supply: { who: 'toby', mood: 'worried', k: 1, rides: [13], title: p => `Supplies for ${p.name}`, more: 'Three crates on the town.', place: true, town: true },
  jump: { who: 'june', mood: 'calm', k: .9, rides: [13], title: p => `Jump over ${p.name}`, more: 'Six divers. Keep them dry.', place: true },
  haul: { who: 'otis', mood: 'calm', k: 1.1, rides: [13, 6], title: () => 'A load for the north', more: 'Land at the next airstrip.', place: true },
  fire: { as: 'blaze', who: 'june', mood: 'worried', k: 1, rides: [17], title: p => `Put out the ${p.name}`, more: 'Skim water. Drop it low.', place: true },
  escort: { who: 'june', mood: 'worried', k: 1, rides: BIG, title: () => 'Escort flight 27', more: '200 people on board.' },
  ship: { who: 'kestrel', mood: 'smug', k: 1.2, rides: [...BIG, 11], title: () => 'Sink a warship', more: 'It shoots back. A lot.' },
  airship: { who: 'kestrel', mood: 'smug', k: 1.2, rides: [1, 0, 5, 4, 6], title: () => 'Bring down the airship', more: 'Engines first. Then the rest.' },
  sat: { who: 'vale', mood: 'calm', k: 1, rides: [15], title: () => 'Launch a satellite', more: 'Bring the booster home.' },
  build: { who: 'vale', mood: 'happy', pay: 25000, rides: [15], title: () => PIECES[career.data.up], more: 'This one is ours.' },
  moon: { who: 'vale', mood: 'happy', pay: 150000, rides: [18, 14], title: () => `Moon: ${LOADS[career.data.moon].toLowerCase()}`, more: 'Straight up. Then keep going.' },
  dock: { who: 'vale', mood: 'calm', k: 1, rides: [14, 18, 20, 21, 34, 22, 29, 30, 31, 32, 33], title: () => 'Supplies for Halo', more: 'Land on the strip up there.' },
  far: { who: 'vale', mood: 'happy', pay: 250000, rides: [14, 18], title: p => cap(called(p.w)), more: 'By railgun, from the moon. Leave a light on.' },
  survey: { who: 'vale', mood: 'calm', k: 1, rides: [19], title: () => `Survey ${career.data.worlds[1]?.name ? career.data.worlds[1].name[0] + career.data.worlds[1].name.slice(1).toLowerCase() : 'the red world'}`, more: 'Three pictures. Then land by the light.' },
  goods: { who: 'vale', mood: 'calm', pay: 120000, rides: [18, 14], title: p => `${GOODS[career.data.worlds[p.w].col ?? 0]} for ${p.w === 1 ? 'the colony' : called(p.w)}`, more: 'From the moon base. Drop it beside the light.' },
  hull: { who: 'vale', mood: 'happy', pay: 200000, rides: [15], title: () => 'The colony ship', more: 'The last big launch. This one is for people.' },
  board: { who: 'toby', mood: 'worried', pay: 150000, rides: [14, 18], title: () => 'Families for the ship', more: 'They are at the hall. Take them to Halo.' },
  convoy: { who: 'toby', mood: 'worried', pay: 300000, rides: [34, 22, 20, 14], title: () => 'Bring them all there', more: 'Fly with the ship. Keep everything off it.' },
  field: { as: 'dust', place: true, who: 'toby', mood: 'happy', pay: 100000, rides: [7], title: () => 'The first field', more: 'Low and level. You know how.' },
  trade: { as: 'goods', who: 'finch', mood: 'happy', k: 1.2, rides: [18, 14, 21], title: p => p.what ? `${cap(p.what)} for ${called(p.w)}` : 'Trade with New Fernwick', more: 'From the moon base. Drop it beside the light.' },
  part: { who: 'vale', mood: 'happy', pay: 300000, rides: [14], title: p => `Hyperdrive: ${DRIVE[p.w - 1].toLowerCase()}`, more: 'By railgun. Fetch it, then land on Halo.' },
  settle: { who: 'toby', mood: 'happy', pay: 500000, rides: [14], title: p => `People for ${where2(p)}`, more: 'Another star. Fly with the ship all the way down.' },
  scoop: { who: 'vale', mood: 'worried', k: 1, rides: [21], title: () => 'Drink a cloud', more: 'Dive, fill the tanks, come back up.' },
  second: { as: 'convoy', who: 'kestrel', mood: 'smug', k: 1.3, rides: [34, 22, 20, 14], title: () => 'Fly with my ship', more: 'More people. More raiders. Me.' },
  warTrain: { who: 'kestrel', mood: 'smug', k: 1.2, rides: BIG, title: () => 'Break the war train', more: 'Hit the engine or every wagon.' },
  join: { who: 'vale', mood: 'happy', pay: 0, rides: [18], title: p => `Dock the ${KINDS[p.kind].name.toLowerCase()}`, more: 'By hand. Mind the paint.' },
}
// drive: how many parts of the hyperdrive are at Halo, 4 is all of it. sys: other stars by number, see trip() in scan.js. worlds: what is known about each far world at home, see scan.js. finds: what is on the shelf, see finds.js
// barn: s: which barns, 0 until it is drawn. p for each old plane: 0 under its sheet, 1 without it, 2 at home, up to 5 with each part, 6 done. k: which kinds of job the parts came from
// What has come of the visitors, see visitors.js: m meetings, w words known, parts, cross, signs seen, danced with, gave: things given, to: the star they drew, moth: how many attacks are over, end: 1 the Queen is dead, 2 she has a star of her own. Null if it cannot be
export const visitor = o => { const c = { m: 0, w: 0, parts: 0, cross: 0, signs: 0, danced: 0, gave: 0, to: 0, moth: 0, end: 0, ...plain(o) ? o : {} }; return num(c.m, 0, 9999) && num(c.w, 0, 511) && num(c.parts, 0, 999) && num(c.cross, 0, 9) && num(c.signs, 0, 7) && num(c.danced, 0, 3) && num(c.gave, 0, 9999) && num(c.to, -5e5, 5e5) && isStar(c.to) && num(c.moth, 0, 3) && num(c.end, 0, 2) ? { m: c.m, w: c.w, parts: c.parts, cross: c.cross, signs: c.signs, danced: c.danced, gave: c.gave, to: c.to, moth: c.moth, end: c.end } : null }
// What the other company has, see corvus.js. own: its worlds by place, to: the one it is after, left: jobs until it lands there, wait: jobs until it looks again, back: how many the player took from it
export const rivals = o => { const { own = [], to = 0, left = 0, wait = 2, back = 0 } = plain(o) ? o : {}; return Array.isArray(own) && own.length <= 24 && new Set(own).size === own.length && own.every(isPlace) && (to === 0 || isPlace(to)) && num(left, 0, 9) && num(wait, -99, 99) && num(back, 0, 9999) ? { own: [...own], to, left, wait, back } : null }
const goodStrays = (s, own) => plain(s) && Array.isArray(s.l) && s.l.length <= 90 && num(s.at, 0, Math.max(0, s.l.length - 1)) && new Set(s.l.map(e => e?.id)).size === s.l.length && s.l.every(e => plain(e) && num(e.id, -5e5, 5e5) && e.id && isStar(e.id) && num(e.done, 0, 1) && Array.isArray(e.k) && e.k.length < 4 && e.k.every(n => num(n, 0, 63))) && own === !!s.l[s.at]?.done && { at: s.at, l: s.l.map(e => ({ id: e.id, k: [...e.k], done: e.done })) }
// The thirty of roster.js and the Tu-95V do what the plane they are like does, and those for space what the Peregrine does
for (const l of new Set(Object.values(JOBS).map(j => j.rides))) for (const p of [...ROSTER.filter(p => !p.secret), { ride: 35, like: 9 }]) if (l.includes(p.space ? 22 : p.like)) l.push(p.ride)
export const fresh = () => ({ v: 5, barn: { s: 0, p: OLD.map(() => 0), k: OLD.map(() => []) }, yards: {}, alien: visitor({}), strays: { at: 0, l: [] }, corvus: rivals({}), sys: {}, drive: 0, worlds: {}, finds: [], up: 0, moon: 0, spot: [0, 0], cash: 0, ch: 1, day: 1, flights: 0, at: 7, own: [7], log: {}, met: {}, seen: [], hire: {} })
let store = {}, keep = () => {}
// on: flying in career. job: the ticket being flown, over: it is settled and only the last words are left. data: the save, or null before the first career. paid: what the last job brought in
export const career = { part: '', on: false, job: null, sent: null, over: false, data: null, paid: 0, wages: 0, bill: 0 }
export const task = () => career.on ? career.job : career.sent // sent: in free flight, the colony ship they are flying with, written like a job
export function bind(saved, save) { store = saved; keep = save; if (saved.yards) saved.yards = goodYards(saved.yards) ?? {}; if (saved.towns) saved.towns = goodTowns(saved.towns); if (saved.names) saved.names = goodNames(saved.names); if (saved.marks && !(saved.marks = goodMarks(saved.marks))) delete saved.marks; if (saved.corvus) saved.corvus = rivals(saved.corvus) ?? rivals({}); career.data = saved.career === undefined ? null : clean(saved.career); tidy(saved); return career.data }
export const yards = () => career.on ? career.data.yards : store.yards ?? {} // the stations they build, see modules.js. In free flight they are kept beside the career
export function setYard(i, list) { const y = { ...yards(), [i]: list }; if (!list.length) delete y[i]; if (career.on) { career.data.yards = y; write() } else { store.yards = y; keep() } }
const NOWHERE = Object.freeze([]), NONE = Object.freeze({}); export const towns = () => store.towns ?? NONE // the colonies of free flight, by place: each is what known() gives for that world
export function setTown(p, w) { (store.towns ??= {})[p] = w; keep() }
export const names = () => store.names ?? NONE // what the worlds of free flight are called, by place
export function setName(p, n) { (store.names ??= {})[p] = n; keep() }
export const FULL = 20, marksAt = p => (career.on ? career.data : store).marks?.[p] ?? NOWHERE // the player's own markers on the planet map, by place: [x, z] each. FULL: this many to a world
export function setMarks(p, l) { const o = career.on ? career.data : store; o.marks = { ...o.marks, [p]: l }; if (!l.length) delete o.marks[p]; if (!Object.keys(o.marks).length) delete o.marks; keep() }
export const keepTowns = () => { if (store.towns) keep() }
export const write = () => { if (career.data) { store.career = career.data; keep() } }
export function begin(c = fresh()) { start(store, 'career'); career.data = c; write() } // the one before it stays under Load game

export function pay(n) { career.data.cash += Math.round(n); write() }
export function spend(n) { if (n > career.data.cash) return false; career.data.cash -= n; write(); return true }
export function takeStray(i) { const c = career.data, s = c.strays.l[i]; if (!s || s.k.length < 3 || !s.done && !spend(planeOf(33).cost)) return false; s.done = 1; c.strays.at = i; if (!c.own.includes(33)) c.own.push(33); write(); return true } // a Stray finished, or taken out instead of the last one
export function buy(ride) { const p = planeOf(ride), c = career.data; if (!p || c.own.includes(ride) || p.old !== undefined && c.barn.p[p.old] < 5 || !spend(p.cost)) return false; c.own.push(ride); if (p.old !== undefined) c.barn.p[p.old] = 6; c.at = ride; if (ride !== 16) c.ch = Math.max(c.ch, 2); write(); return true }
export const next = c => PLANES.filter(p => !c.own.includes(p.ride) && !p.extra && (!p.open || p.open(c)) && !(p.ride < 2 && c.own.some(r => r < 2)))[0]
export const know = (who, by = 0) => { const m = career.data.met; m[who] = Math.max(-9, Math.min(9, (m[who] ?? 0) + by)) }

// What each plane has been through. Only ever looks: it never changes how one flies
const book = ride => career.data.log[ride] ??= { h: 0, land: 0, kill: 0, patch: [] }
export function did(kind, n = 1) { if (career.on && (kind === 'land' || kind === 'kill')) book(career.data.at)[kind] += n }
export const flown = dt => { book(career.data.at).h += dt }
export const patched = (x, z) => { const { patch } = book(career.data.at); patch.push([+x.toFixed(2), +z.toFixed(2)]); if (patch.length > 8) patch.shift() }

// The board: up to four tickets, the same all day. where(kind, seed, day, ride) says where a job is, or nothing if there is no place for it.
// With only the first planes it is Harrow Field's own small work. After that the best two you have get something worth their while
export const away = ride => Object.values(career.data.hire).some(h => h.ride === ride)
export function board(where) {
  const c = career.data, d = c.day, out = [], mine = c.own.filter(r => !away(r)), rate = r => planeOf(r).rate, r = n => hash(d, n, 600)
  const pin = (kind, seed = 0, ride = mine.includes(c.at) && JOBS[kind].rides.includes(c.at) ? c.at : JOBS[kind].rides.find(r => mine.includes(r)), need = '', to = {}) => {
    const j = JOBS[kind], at = j.place ? where(kind, seed, d, ride) : to; if (!at || j.knows && c.met[j.who] === undefined || c.flights < (j.from ?? 0)) return
    const pay = Math.max(j.pay ?? 0, Math.round((j.k ?? 0) * rate(ride ?? JOBS[kind].rides[0]) / 50 * (1 + ((to.w ?? 1) - 1) * .2)) * 50)
    out.push({ kind, at, who: j.who, mood: j.mood, pay, title: j.title(at), what: need || j.what || planeOf(ride).name, more: j.more, ride: need ? undefined : ride, rival: false })
  }
  const best = mine.filter(r => rate(r) >= 1000).sort((a, b) => rate(b) - rate(a)), little = () => { pin('dust'); if (c.flights < 2) pin('dust', 1); pin('parcel') }
  const work = (ride, n, not) => { const l = Object.keys(JOBS).filter(k => JOBS[k].k && JOBS[k].rides.includes(ride) && !['race', 'duel', 'trade', 'second', ...not].includes(k)); return l[Math.floor(r(n) * l.length)] }
  const rival = () => pin(best.length && r(5) < .4 ? 'duel' : 'race')
  if (!best.length) { little(); rival(); pin('isle'); return out.slice(0, 4) }
  if (c.up < PIECES.length && mine.includes(15)) pin('build', 0, 15)
  if (c.up === PIECES.length && c.moon < LOADS.length && (mine.includes(14) || mine.includes(18))) pin('moon', 0, mine.includes(c.at) && JOBS.moon.rides.includes(c.at) ? c.at : mine.includes(18) ? 18 : 14)
  const go = nextWorld(); if (c.moon === LOADS.length && go && !lit(go) && (mine.includes(14) || mine.includes(18))) pin('far', 0, mine.includes(c.at) && JOBS.far.rides.includes(c.at) ? c.at : mine.includes(14) ? 14 : 18, '', { w: go })
  const w = c.worlds[1], some = (kind, to) => pin(kind, 0, undefined, JOBS[kind].rides.some(r => mine.includes(r)) ? '' : planeOf(JOBS[kind].rides[0]).name, to) // a ticket nobody has the plane for yet still shows what is next
  if (go > 1 && lit(go)) some('goods', { w: go })
  if (w?.beacon) {
    const kind = ['goods', 'goods', 'goods', 'goods', 'hull', 'board', 'convoy', 'field', d % 3 === 2 ? 'second' : 'trade'][w.col ?? 0], ring = [1, 2, 3, 4].filter(i => settled(i) && settled(FROM[i])), i = ring[d % ring.length]
    some(kind, kind === 'trade' && i ? { w: i, what: MAKES[FROM[i]] } : { w: 1 })
  }
  if (c.moon === LOADS.length && !go && c.drive < 4 && mine.includes(14)) pin('part', 0, 14, '', { w: c.drive + 1 })
  const empty = c.drive > 3 && d % 2 === 0 && mine.includes(14) && waiting()[0]; if (empty) pin('settle', 0, 14, '', empty)
  const one = work(best[0], 21, []), two = best[1] ?? best[0], other = work(two, 22, [one]); if (one) pin(one, 0, best[0]); if (other) pin(other, 1, two)
  if (d % 3 === 1 && mine.includes(16)) pin('isle'); else if (d % 2) pin('parcel'); else pin('dust')
  const p = next(c); if (d % 3 === 0 && p) { const k = work(p.ride, 23, [one, other]); if (k) pin(k, 2, p.ride, p.name) } else rival()
  if (c.flights > 7 && r(24) < .3) { const k = out.find(k => JOBS[k.kind].town && k.ride !== undefined); if (k) { k.rival = true; k.more = 'Kestrel wants it too. Be first.' } } // now and then somebody else is after the same ticket
  return out.slice(0, 4)
}
// Magpie and Finch fly planes you can spare on dull routes. Each flight you finish brings in a fifth of what theirs would. hire: { who: { ride, back } }, back: on the way home, free again tomorrow
export const ROUTES = { 16: 'Island post', 8: 'Parcels', 12: 'Coast watch', 3: 'Guard duty', 9: 'Museum tours', 13: 'Cargo run', 2: 'Guard duty', 17: 'Fire watch', 10: 'Patrol', 1: 'Patrol', 0: 'Patrol', 5: 'Patrol', 4: 'Patrol', 6: 'Survey run', 11: 'Harbour watch', 14: 'Trade route', 18: 'Heavy freight', 21: 'Fuel run', 29: 'Moon rounds', 30: 'Sea survey', 31: 'Lava samples', 23: 'Air shows', 24: 'Air shows', 25: 'Air shows', 26: 'Air shows', 27: 'Air shows', 28: 'Air shows' } // the last three go to another world and back. hire then has to: which one
export const spare = () => { const c = career.data; return c.own.filter(r => ROUTES[r] && r !== c.at && !away(r) && (!planeOf(r).space || settled(1))) }
export function hire(who, ride, to = [4, 3, 2, 1].find(settled)) { if (career.data.hire[who] || !spare().includes(ride)) return false; career.data.hire[who] = planeOf(ride).space ? { ride, to } : { ride }; write(); return true }
export function recall(who) { const h = career.data.hire[who]; if (h) { h.back = true; write() } }
// A job is over. share: how much of it was done, extra: on top for doing it well. A day goes by either way
export function settle(won, share = 1, extra = 0) {
  const c = career.data, j = career.job; if (!j || career.over) return 0
  career.over = true; c.day++; career.wages = 0; career.part = career.news = ''; if (won) part(j.kind)
  for (const [who, h] of Object.entries(c.hire)) { if (won && !h.back) career.wages += Math.round(planeOf(h.ride).rate / 50) * 10; if (h.back) delete c.hire[who] }
  if (won) lift(c); const tell = career.passed?.(); if (tell) career.news ||= tell
  career.paid = won ? Math.round(j.pay * share * (1 + extra) / 10) * 10 : 0; if (won) c.flights++; pay(career.paid + career.wages); return career.paid
}
// What the player's own stations do for every flight that ends well: they pay, one module that waits on the ground goes up, telescopes look at the least known world. Returns nothing: wages has the money, news the words
export const pays = all => { const { on } = balance(all); return all.reduce((n, m, i) => n + (on[i] ? KINDS[m.kind].pay : 0), 0) }
export const made = () => career.on ? [1, 2, 3, 4].filter(settled).map(i => MAKES[i]) : []
function lift(c) {
  career.news = ''; let sent = career.job?.kind === 'join'
  for (const i of [...PLACES, ...farYards(c.yards)]) { const all = c.yards[i] && build(c.yards[i]); if (!all) continue
    career.wages += pays(all); const on = balance(all).on, eyes = all.filter((m, k) => m.kind === 8 && on[k]).length; if (eyes) look(c, eyes * 2)
    const w = starOf(i) ? c.sys[starOf(i)]?.worlds[worldOf(i)] : c.worlds[i in c.worlds ? i : 1]; if (all.some((m, k) => m.kind === 7 && on[k]) && w?.town !== undefined && w.town < 60) w.town++ // above home and the moon it feeds the first colony
    const next = all.find(m => !m.state); if (next && !sent) { sent = true; next.state = 1; c.yards[i] = save(all); career.news = `${KINDS[next.kind].name} up at your station` } }
}
export function look(c, n) { const l = [1, 2, 3, 4].map(i => c.worlds[i] ??= { name: '', scan: 0, odd: false, beacon: null }).filter(w => w.scan < 6).sort((a, b) => b.scan - a.scan)[0]; if (l) l.scan = Math.min(6, l.scan + n) }
export const done = () => { career.job = null; career.over = false }
export function wreck() { // a tenth of what the job would have brought for repairs, as long as there is money for it. The job is still on: try again
  const c = career.data, n = Math.min(c.cash, Math.round((career.job?.pay ?? 500) / 10)); c.cash -= n; career.bill = n; write(); return n
}

// Crop dusting: 16 by 12 squares of 8, each counts once. Returns how many are new
export const ACROSS = 16, DOWN = 12
export function mist(done, dx, dz, r = 11) { // dx, dz: where the plane is, from the field's corner
  let n = 0
  for (let k = Math.max(0, Math.floor((dz - r) / 8)); k <= Math.min(DOWN - 1, (dz + r) / 8); k++) for (let i = Math.max(0, Math.floor((dx - r) / 8)); i <= Math.min(ACROSS - 1, (dx + r) / 8); i++) if (!done[k * ACROSS + i] && Math.hypot(i * 8 + 4 - dx, k * 8 + 4 - dz) < r) { done[k * ACROSS + i] = 1; n++ }
  return n
}

// Nothing gets in unless it is the right kind of thing and of a sensible size: a save can come out of a text field. Returns a copy with only what belongs there, or null
export const MOST = 120 // stars a save can hold
const num = (v, a, b, whole = true) => typeof v === 'number' && Number.isFinite(v) && v >= a && v <= b && (!whole || Number.isInteger(v))
const plain = o => o !== null && typeof o === 'object' && !Array.isArray(o)
export function goodYards(o) { const out = {}; if (!plain(o)) return null; for (const [i, l] of Object.entries(o)) { if (!PLACES.includes(+i) && !isPlace(+i) || !build(l)) return null; if (l.length) out[+i] = [...l] } return out } // stations by place, or null if nobody could have built one of them
export const farYards = o => Object.keys(o).map(Number).filter(i => i > 5) // the ones at other stars
export function goodMarks(o) { const out = {}; if (plain(o)) for (const [p, l] of Object.entries(o).slice(0, 200)) if ((+p >= 0 && +p < 6 && Number.isInteger(+p) || isPlace(+p)) && Array.isArray(l) && l.length && l.length <= FULL && l.every(m => Array.isArray(m) && m.length === 2 && m.every(n => num(n, -1e9, 1e9)))) out[+p] = l.map(m => [...m]); return Object.keys(out).length ? out : undefined }
export const goodNames = o => Object.fromEntries((plain(o) ? Object.entries(o) : []).filter(([p, n]) => (+p > 0 && +p < 5 || isPlace(+p)) && typeof n === 'string' && /^[A-Z0-9 ]{1,12}$/.test(n)))
export function goodTowns(o) { const out = {}, l = {}; if (plain(o)) for (const [p, w] of Object.entries(o)) if ((+p > 0 && +p < 5 || isPlace(+p)) && one(String(worldOf(+p)), w, l)) out[+p] = l[worldOf(+p)]; return out } // whatever cannot be is left out
const one = (k, w, worlds) => { if (!/^[1-9][0-9]?$/.test(k) || !plain(w) || typeof w.name !== 'string' || !/^[A-Z0-9 ]{0,12}$/.test(w.name) || !num(w.scan, 0, 7) || w.beacon !== null && !(Array.isArray(w.beacon) && w.beacon.length === 2 && w.beacon.every(n => num(n, -2e6, 2e6))) || !num(w.col ?? 0, 0, 8) || !num(w.hurt ?? 0, 0, 63) || !num(w.town ?? 0, 0, 1e4) || w.col && !w.beacon) return false; worlds[k] = { name: w.name, scan: w.scan, odd: !!w.odd, beacon: w.beacon && [...w.beacon] }; if (w.col) Object.assign(worlds[k], { col: w.col, hurt: w.hurt ?? 0, town: w.town ?? 0 }); return true } // col, hurt, town: see colony.js
export function clean(c) {
  try {
    if (!plain(c) || ![1, 2, 3, 4, 5].includes(c.v) || !num(c.moon ?? 0, 0, LOADS.length) || !(Array.isArray(c.spot ?? [0, 0]) && (c.spot ?? [0, 0]).length === 2 && (c.spot ?? [0, 0]).every(n => num(n, -2e6, 2e6))) || !(Number.isInteger(c.up ?? 0) && (c.up ?? 0) >= 0 && (c.up ?? 0) <= PIECES.length) || !plain(c.hire ?? {}) || !num(c.cash, 0, 1e9) || !num(c.ch, 1, 8) || !num(c.day, 1, 1e6) || !num(c.flights, 0, 1e6) || !Array.isArray(c.own) || !plain(c.log) || !plain(c.met) || !Array.isArray(c.seen)) return null
    if (!c.own.includes(7) || new Set(c.own).size !== c.own.length || !c.own.every(planeOf) || !c.own.includes(c.at)) return null
    if (c.seen.length > 500 || !c.seen.every(s => typeof s === 'string' && /^[a-z0-9-]{1,24}$/.test(s))) return null
    const log = {}, met = {}, hire = {}
    for (const [who, h] of Object.entries(c.hire ?? {})) { if (!['magpie', 'finch'].includes(who) || !plain(h) || h.ride === 7 || h.ride === c.at || !c.own.includes(h.ride) || Object.values(hire).some(o => o.ride === h.ride)) return null; if (h.to !== undefined && !num(h.to, 1, 99)) return null; hire[who] = { ride: h.ride }; if (h.back) hire[who].back = true; if (planeOf(h.ride).space) hire[who].to = h.to ?? 1 }
    for (const [k, l] of Object.entries(c.log)) { if (!planeOf(+k) || !plain(l) || !num(l.h, 0, 1e9, false) || !num(l.land, 0, 1e7) || !num(l.kill, 0, 1e7) || !Array.isArray(l.patch) || l.patch.length > 8 || !l.patch.every(p => Array.isArray(p) && p.length === 2 && p.every(v => num(v, -20, 20, false)))) return null; log[+k] = { h: l.h, land: l.land, kill: l.kill, patch: l.patch.map(p => [...p]) } }
    for (const [k, v] of Object.entries(c.met)) { if (!/^[a-z]{1,12}$/.test(k) || !num(v, -9, 9)) return null; met[k] = v }
    const worlds = {}, finds = c.finds ?? []; if (!plain(c.worlds ?? {}) || Object.keys(c.worlds ?? {}).length > 60 || !Array.isArray(finds) || finds.length > 90 || new Set(finds).size !== finds.length || !finds.every(s => typeof s === 'string' && /^[a-z0-9-]{1,16}$/.test(s))) return null
    for (const [k, w] of Object.entries(c.worlds ?? {})) if (!one(k, w, worlds)) return null
    const sys = {}; if (!plain(c.sys ?? {}) || Object.keys(c.sys ?? {}).length > MOST || !num(c.drive ?? 0, 0, 4)) return null
    for (const [id, s] of Object.entries(c.sys ?? {})) { if (!/^-?[0-9]{1,6}$/.test(id) || !isStar(+id) || !plain(s) || !num(s.n, 0, 1e6) || !num(s.left, 0, 1e6) || !plain(s.worlds)) return null; sys[+id] = { n: s.n, left: s.left, worlds: {} }; for (const [k, w] of Object.entries(s.worlds)) if (!(+id && +k < system(+id).length) || !one(k, w, sys[+id].worlds)) return null }
    let { s = 0, p = OLD.map(() => 0), k = OLD.map(() => []) } = c.barn ?? {}; if (p.length === 6 && k.length === 6) { p = [...p, 0, 0, 0, 0]; k = [...k, [], [], [], []] } if (!num(s, 0, 65535) || !Array.isArray(p) || p.length !== OLD.length || !p.every(n => num(n, 0, 6)) || !Array.isArray(k) || k.length !== OLD.length || !k.every(l => Array.isArray(l) && l.length < 4 && l.every(n => num(n, 0, 63)))) return null
    const yards = goodYards(c.yards ?? {}); if (!yards) return null; const alien = visitor(c.alien ?? {}); if (!alien) return null; const strays = goodStrays(c.strays ?? { at: 0, l: [] }, c.own.includes(33)); if (!strays) return null; const corvus = rivals(c.corvus ?? {}); if (!corvus) return null
    return { v: 5, barn: { s, p: [...p], k: k.map(l => [...l]) }, yards, alien, strays, corvus, sys, drive: c.drive ?? 0, worlds, finds: [...finds], up: c.up ?? 0, moon: c.moon ?? 0, spot: [...c.spot ?? [0, 0]], cash: c.cash, ch: c.ch, day: c.day, flights: c.flights, at: c.at, own: [...c.own], log, met, seen: [...c.seen], hire, ...c.marks && { marks: goodMarks(c.marks) } }
  } catch { return null }
}
// The save as a short code to keep somewhere else, with a few letters in it that give a typing mistake away
const sum = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36) }
// Everything worth keeping, as few letters as it takes: every value is a digit of one big number, each with its own radix. What only looks nice stays behind: landings, wins and patches in the logbook, and hours are kept roughly.
// The lists only ever grow at the end, or old codes come back wrong
export const TOLD = 'arrival bought vale rival crash toby-hello otis-landing kestrel-hello june-tidy toby-grey magpie-hello june-company finch-hello vale-first otis-booster toby-sky kestrel-halo vale-soil vale-spot otis-mule toby-moon kestrel-gun vale-red toby-red june-name otis-albatross otis-shelf kestrel-red otis-shed toby-dust kestrel-tickets june-jet field toby-tents vale-ship june-hall kestrel-ship toby-safe toby-sore finch-stays otis-wren kestrel-second vale-ice vale-lava vale-gas toby-ring otis-heron finch-freight drive vale-rings otis-rings june-stars kestrel-stars toby-stars otis-peregrine otis-barn june-barn otis-found vale-guests otis-guests june-guests otis-tyre june-moths vale-queen otis-queen vale-star kestrel-corvus toby-corvus vale-corvus'.split(' ')
export const MET = ['june', 'otis', 'toby', 'kestrel', 'magpie', 'finch', 'vale'], ABC = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', LETTERS = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'
// The one description of a code, for both ways: d(value, radix) writes the value down, or hands back the one that was there
const max0 = n => Math.max(0, n)
function layout(d, c, more = () => true) { // more: whether an old code has already come to its end
  const int = v => { const l = d(v ? 32 - Math.clz32(v) : 0, 32); return l && 2 ** (l - 1) + d(v - 2 ** (l - 1), 2 ** (l - 1)) }, far = v => { const s = d(+(v < 0), 2); return int(Math.round(Math.abs(v) / 4)) * (s ? -4 : 4) }
  const list = (l, one) => { const n = d(l.length, 128), out = []; for (let i = 0; i < n; i++) out.push(one(l[i])); return out }
  const some = (all, has) => { const n = d(all.findLastIndex(has) + 1, 128); return Array.from({ length: n }, (_, i) => d(+has(all[i]), 2) ? all[i] : 0).filter(Boolean) }
  const o = { v: 5, yards: {}, alien: visitor({}), strays: { at: 0, l: [] }, corvus: rivals({}), sys: {}, drive: 0, cash: int(c.cash), ch: d(c.ch - 1, 8) + 1, day: int(c.day), flights: int(c.flights), up: d(c.up, 16), moon: d(c.moon, 16), at: d(c.at < 32 ? c.at : 7, 32) }
  o.spot = d(+c.spot.some(Boolean), 2) ? c.spot.map(far) : [0, 0]
  o.own = list(c.own.filter(r => r < 32), r => d(r, 32)); o.log = {}; for (const r of o.own) { const k = d(c.log[r]?.h >= 60 ? Math.min(63, 1 + Math.round(Math.log(c.log[r].h / 60) / .15)) : 0, 64); if (k) o.log[r] = { h: Math.round(60 * Math.exp((k - 1) * .15)), land: 0, kill: 0, patch: [] } }
  o.met = {}; for (const w of some(MET, w => c.met[w] !== undefined)) o.met[w] = d((c.met[w] ?? 0) + 9, 19) - 9
  o.seen = some(TOLD, w => c.seen.includes(w)); o.hire = {}
  for (const w of ['magpie', 'finch']) { const r = d((c.hire[w]?.ride ?? -1) + 1, 33); if (r) o.hire[w] = d(+!!c.hire[w]?.back, 2) ? { ride: r - 1, back: true } : { ride: r - 1 } }
  o.worlds = {}; for (const [k, w] of list(Object.entries(c.worlds), (e = [0, {}]) => { const [k, w] = e, i = d(+k, 100), given = WORLDS[i]?.names ?? [], n = d(w.name ? given.indexOf(w.name) + 1 || 15 : 0, 16); return [i, { name: n === 15 ? list([...w.name ?? ''], x => ABC[d(ABC.indexOf(x), 37)]).join('') : given[n - 1] ?? '', scan: d(w.scan, 8), odd: !!d(+!!w.odd, 2), beacon: d(+!!w.beacon, 2) ? [far(w.beacon?.[0]), far(w.beacon?.[1])] : null }] })) o.worlds[k] = w
  o.finds = list(c.finds, (id = '0-') => { const [i, kind] = id.split('-'), k = d(+i, 100); return `${k}-${WORLDS[k]?.finds?.[d(WORLDS[k]?.finds?.findIndex(f => f[0] === kind) ?? 0, 8)]?.[0]}` })
  o.barn = { s: 0, p: OLD.map(() => 0), k: OLD.map(() => []) }
  if (!more()) return o
  for (const [k, w] of Object.entries(o.worlds)) { const was = c.worlds[k] ?? {}, n = d(was.col ?? 0, 16); if (n) Object.assign(w, { col: n, hurt: d(was.hurt ?? 0, 64), town: int(was.town ?? 0) }) }
  if (Object.values(o.hire).some(h => planeOf(h.ride)?.space) && more()) for (const [who, h] of Object.entries(o.hire)) if (planeOf(h.ride)?.space) h.to = d(c.hire[who]?.to ?? 1, 100)
  if (d(+!!(more() && (c.drive || Object.keys(c.sys).length)), 2)) {
    o.drive = d(c.drive, 5)
    for (const [id, s] of list(Object.entries(c.sys), (e = [0, { n: 0, left: 0, worlds: {} }]) => { // the same again for every other star
      const [k, s] = e, id = int(Math.abs(+k)) * (d(+(+k < 0), 2) ? -1 : 1), near = system(isStar(id) ? id : 0)
      return [id, { n: int(s.n), left: int(s.left), worlds: Object.fromEntries(list(Object.entries(s.worlds), (e = [0, {}]) => { const [k, w] = e, i = d(+k, 8), given = near[i]?.names ?? [], n = d(w.name ? given.indexOf(w.name) + 1 || 15 : 0, 16), r = { name: n === 15 ? list([...w.name ?? ''], x => ABC[d(ABC.indexOf(x), 37)]).join('') : given[n - 1] ?? '', scan: d(w.scan, 8), odd: !!d(+!!w.odd, 2), beacon: d(+!!w.beacon, 2) ? [far(w.beacon?.[0]), far(w.beacon?.[1])] : null }, col = d(w.col ?? 0, 16); if (col) Object.assign(r, { col, hurt: d(w.hurt ?? 0, 64), town: int(w.town ?? 0) }); return [i, r] })) }]
    })) o.sys[id] = s
  }
  if (!more()) return o // a code from before the barns
  if (d(+!!c.barn.s, 2)) { o.barn.s = d(c.barn.s, 65536); o.barn.p = OLD.map((_, i) => i < 6 ? d(c.barn.p[i], 7) : 0); o.barn.k = o.barn.p.map((n, i) => n > 2 ? list(c.barn.k[i], v => d(v, 64)) : []) }
  if (!more()) return o // a code from before the station yard
  for (const i of PLACES) { const l = c.yards[i] ?? []; const n = list(l, v => d(v, TOP)); if (n.length) o.yards[i] = n }
  if (!more()) return o // a code from before the visitors
  if (d(+!!(c.alien.signs || c.alien.m), 2)) { const a = c.alien; o.alien = { m: int(a.m), w: d(a.w, 512), parts: int(a.parts), cross: d(a.cross, 10), signs: d(a.signs, 8), danced: d(a.danced, 4), gave: int(a.gave), to: int(Math.abs(a.to)) * (d(+(a.to < 0), 2) ? -1 : 1), moth: 0, end: 0 } }
  if (!more()) return o // a code from before the moths
  if (d(+!!(c.alien.moth || c.alien.end), 2)) { o.alien.moth = d(c.alien.moth, 4); o.alien.end = d(c.alien.end, 3) }
  if (!more()) return o // a code from before the Guest and the Strays
  const kept = d(+c.own.includes(32) + 2 * c.own.includes(33), 4); if (kept & 1) o.own.push(32); if (kept & 2) o.own.push(33); if (kept) { const n = d(c.at === 32 || c.at === 33 ? c.at - 31 : 0, 3); if (n) o.at = 31 + n }
  o.strays.l = list(c.strays.l, (s = { id: 0, k: [], done: 0 }) => ({ id: int(Math.abs(s.id)) * (d(+(s.id < 0), 2) ? -1 : 1), k: list(s.k, v => d(v, 64)), done: d(s.done, 2) })); if (o.strays.l.length) o.strays.at = d(c.strays.at, 128)
  if (!more()) return o // a code from before stations at other stars
  const far_ = farYards(c.yards), n = int(far_.length); for (let i = 0; i < n; i++) { const p = far_[i] ?? 0, x = int(Math.floor(p / 8)), w = d(p % 8, 8); o.yards[x * 8 + w] = list(c.yards[p] ?? [], v => d(v, TOP)) }
  if (!more()) return o // a code from before the Shrike
  const last = d(c.own.includes(34) ? c.at === 34 ? 2 : 1 : 0, 3); if (last) o.own.push(34); if (last > 1) o.at = 34
  if (!more()) return o // a code from before the Tu-95V
  const bear = d(c.own.includes(35) ? c.at === 35 ? 2 : 1 : 0, 3); if (bear) o.own.push(35); if (bear > 1) o.at = 35
  if (!more()) return o // a code from before the thirty
  if (d(+(c.own.some(r => r > 35) || c.barn.p.slice(6).some(Boolean)), 2)) {
    o.own.push(...some(ROSTER.slice(0, 30).map(p => p.ride), r => c.own.includes(r))); const n = d(c.at > 35 ? c.at - 35 : 0, 64); if (n) o.at = 35 + n
    for (const { old: i } of OLD.slice(6)) { o.barn.p[i] = d(c.barn.p[i], 7); if (o.barn.p[i] > 2) o.barn.k[i] = list(c.barn.k[i], v => d(v, 64)) }
  }
  if (!more()) return o // a code from before Corvus
  if (d(+!!(c.corvus.own.length || c.corvus.to || c.corvus.back), 2)) { const r = c.corvus; o.corvus = { own: list(r.own, (v = 0) => int(v)), to: int(r.to), left: d(r.left, 10), wait: d(max0(r.wait), 100), back: int(r.back) } }
  if (!more()) return o // a code from before the Halcyon
  if (d(+c.own.includes(66), 2)) o.own.push(66)
  return o
}
const check = n => { let h = 7n; for (; n; n /= 256n) h = (h * 31n + n % 256n) % 4093n; return h }
export function pack(c) {
  const said = []; layout((v, r) => (said.push([v, r]), v), c); let n = 1n; for (const [v, r] of said.reverse()) n = n * BigInt(r) + BigInt(v)
  n = n * 4093n + check(n); let s = ''; for (; n; n /= 58n) s = LETTERS[n % 58n] + s; return s
}
export function unpack(text) {
  const t = String(text).replace(/\s+/g, '')
  try {
    const [, s, end] = /^PJ1\.([A-Za-z0-9+/=]+)\.([a-z0-9]+)$/.exec(t) ?? []; if (s) return sum(s) === end ? clean(JSON.parse(atob(s))) : null // the long kind from before
    if (!/^[1-9A-HJ-NP-Za-km-z]{8,9000}$/.test(t)) return null
    let n = 0n; for (const x of t) n = n * 58n + BigInt(LETTERS.indexOf(x)); const last = n % 4093n; n /= 4093n; if (check(n) !== last) return null
    const none = { ...fresh(), log: {}, own: [], finds: [], seen: [] }, c = layout((_, r) => { const v = Number(n % BigInt(r)); n /= BigInt(r); return v }, none, () => n > 1n); return n === 1n ? clean(c) : null
  } catch { return null }
}
export const restore = c => begin(c)
