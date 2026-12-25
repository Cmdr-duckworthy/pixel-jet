// The worlds past the moon. One at a time takes the moon's place in the far slot (lunar.js): same heights, same way there. Pure sums, so node can run them.
// A world is a card: a few numbers, read by the ground (planet.js), the sky (render.js), the way a plane flies (flight.js) and the scan (scan.js)
import { hash, noise, ss } from './height.js'

// What the ground can be. Each: how high it is at a place, and the same again for the shader. s: the seed. Colours are in GROUND below, by the same number
const LANDS = {
  1: { name: 'TABLE ROCKS', js(x, z, s) { const t = noise(x / 1700, z / 1700, s + 3) * .7 + noise(x / 560, z / 560, s + 4) * .3, low = 1 - ss(.5, .53, t) // steps of rock, and canyons cut between them
    return (1 - low) * 140 + ss(.58, .605, t) * 110 + ss(.67, .69, t) * 90 - low * ss(.05, .018, Math.abs(noise(x / 4200, z / 4200, s + 5) - .5)) * 320 },
  glsl: 'float t=en(p/1700.,s+3)*.7+en(p/560.,s+4)*.3,low=1.-ss(.5,.53,t);return (1.-low)*140.+ss(.58,.605,t)*110.+ss(.67,.69,t)*90.-low*ss(.05,.018,abs(en(p/4200.,s+5)-.5))*320.;' },
  2: { name: 'DUNES', js(x, z, s) { let u = (x * .8 + z * .6) / 330 + noise(x / 800, z / 800, s + 6) * 1.6; u -= Math.floor(u); const w = u < .7 ? u / .7 : (1 - u) / .3; return 54 * w * w * (3 - 2 * w) * (.35 + noise(x / 1100, z / 1100, s + 7)) },
  glsl: 'float u=fract((p.x*.8+p.y*.6)/330.+en(p/800.,s+6)*1.6),w=u<.7?u/.7:(1.-u)/.3;return 54.*w*w*(3.-2.*w)*(.35+en(p/1100.,s+7));' },
  3: { name: 'SALT FLATS', flat: 1, js: () => 0, glsl: 'return 0.;' },
  4: { name: 'FROST FIELDS', js: (x, z, s) => ss(.6, .64, noise(x / 300, z / 300, s + 8)) * 30 + ss(.72, .75, noise(x / 640, z / 640, s + 9)) * 60, glsl: 'return ss(.6,.64,en(p/300.,s+8))*30.+ss(.72,.75,en(p/640.,s+9))*60.;' },
  5: { name: 'ICE SHEETS', js: (x, z, s) => noise(x / 700, z / 700, s + 13) * 40 - ss(.02, .004, Math.abs(noise(x / 1500, z / 1500, s + 14) - .5)) * 46, glsl: 'return en(p/700.,s+13)*40.-ss(.02,.004,abs(en(p/1500.,s+14)-.5))*46.;' }, // cracks, blue all the way down
  6: { name: 'BLUE TERRACES', js(x, z, s) { const t = noise(x / 900, z / 900, s + 15) * 5, f = Math.floor(t); return (f + ss(.8, 1, t - f)) * 34 }, glsl: 'float t=en(p/900.,s+15)*5.,f=floor(t);return (f+ss(.8,1.,t-f))*34.;' },
  7: { name: 'BASALT STEPS', js(x, z, s) { const t = noise(x / 620, z / 620, s + 16) * 7, f = Math.floor(t); return (f + ss(.86, 1, t - f)) * 24 + ss(.02, .004, Math.abs(noise(x / 2600, z / 2600, s + 17) - .5)) * 60 }, glsl: 'float t=en(p/620.,s+16)*7.,f=floor(t);return (f+ss(.86,1.,t-f))*24.+ss(.02,.004,abs(en(p/2600.,s+17)-.5))*60.;' },
  8: { name: 'ASH DRIFTS', js: (x, z, s) => (1 - Math.abs(noise(x / 520, z / 260, s + 18) * 2 - 1)) * 34 + 10, glsl: 'return (1.-abs(en(p/vec2(520.,260.),s+18)*2.-1.))*34.+10.;' },
  9: { name: 'FIRE CONES', js(x, z, s) { const d = cone(x, z, s); return d < 1 ? 420 * (d < .17 ? .72 : (1 - d) ** 1.7 * 1.37) : 0 }, glsl: 'float d=cone(p,s);return d<1.?420.*(d<.17?.72:pow(1.-d,1.7)*1.37):0.;' },
  10: { name: 'CLOUD TOPS', js: () => ABYSS, glsl: 'float a=en(p/1100.,s+19),b=en(p/380.,s+20);float c=en(p/150.,s+21);return (a-.5)*380.+(1.-abs(b*2.-1.))*120.*a+c*26.-90.;' }, // nothing to stand on: only the shader has a height for them
  // From here on only worlds made from a number have them, see stars.js
  12: { name: 'GLASS PLAINS', flat: 1, js: () => 0, glsl: 'return 0.;' },
  13: { name: 'CRYSTAL FOREST', js: (x, z, s) => noise(x / 420, z / 420, s + 26) * 26, glsl: 'return en(p/420.,s+26)*26.;' },
  14: { name: 'GIANT MUSHROOMS', js: (x, z, s) => noise(x / 560, z / 560, s + 27) * 62, glsl: 'return en(p/560.,s+27)*62.;' },
  15: { name: 'STONE ARCHES', js: (x, z, s) => noise(x / 900, z / 900, s + 28) * 40, glsl: 'return en(p/900.,s+28)*40.;' },
}
// A hollow world is a shell with round openings in it. What is inside is its ground: DEEP below, and the shell's underside at ROOF. Everything not told how high it is means the inside
export const ABYSS = -9000, DECK = { x: 0, z: 0, w: 96, l: 700, y: 430 } // DECK: the platform over a gas giant, half as wide and long
// Cinder cones: one in most cells. 0 in the middle, 1 at the foot
export function cone(x, z, s = world.card.seed) { const i = Math.floor(x / 2600), k = Math.floor(z / 2600); return hash(i, k, s + 23) > .7 ? 9 : Math.hypot(x - (i + .35 + hash(i, k, s + 24) * .3) * 2600, z - (k + .35 + hash(i, k, s + 25) * .3) * 2600) / 760 }
export const DEEP = -2200, ROOF = -400, GAP = 14000, PILLAR = 3400, ISLE = 4200
// Hand made. ground: which lands lie where one slow noise is high, where it is low, and the same for a second one in between. air: how thick, against home. g: how heavy things are
// far: how many moon trips away it is. map: its colours on the round map, low to high
// mist: what the air does over each of them: colour, how fast it swallows what is far off, dust blowing. rows: what a scan says, in the order it finds out
export const WORLDS = [null, {
  id: 1, far: 4, seed: 500, ground: [1, 2, 3, 4], air: .4, g: .4, low: 0xd9a07a, high: 0x906752, halo: 0xe8b48c, rim: 0xd18f67,
  mist: [[0xcf9478, 5.2, .3], [0xe0a468, 11, 1], [0xecd6bc, 3.2, .1], [0xb0b4bc, 6.5, .45]],
  odd: 'THE DUST FALLS UP', rows: [['SHAPE', 'SOLID, SMALL'], ['GROUND', 'DUNES, SALT, ROCKS'], ['AIR', 'THIN. LONG WINGS ONLY'], ['GRAVITY', 'UNDER HALF OF HOME'], ['LIGHT', 'PALE SUN, RED HAZE'], ['LIFE', 'GLOWS IN DEEP CANYONS']],
  map: [[70, 44, 46], [176, 96, 70], [204, 132, 92], [150, 84, 70]],
  finds: [['wreck', 'Wing with no name'], ['lamp', 'Lamp, still warm'], ['stone', 'Stone that hums']], // left about by somebody, see finds.js. Nobody is told
  names: ['EMBER', 'RUST', 'TERRACOTTA', 'NEW HARROW', 'BISCUIT', 'JUNE'],
}, {
  id: 2, far: 9, seed: 612, ground: [6, 4, 5, 6], air: .8, g: .35, low: 0xaec6d8, high: 0x2f4566, halo: 0xc5e4f0, rim: 0x7fa6c0, hollow: true, sea: [0x2fb0b0, 34, .95], cap: .3, // sea: colour, how high it stands, how much it glows
  mist: [[0x2c5f74, 5, .05], [0x3a5f80, 6, .1], [0x2a6a70, 4.4, .05], [0x3a5578, 5, .1]],
  odd: 'IT IS BIGGER INSIDE', rows: [['SHAPE', 'ROUND. SOUNDS EMPTY'], ['GROUND', 'ICE, A FEW HUGE HOLES'], ['AIR', 'BETTER INSIDE'], ['GRAVITY', 'A THIRD OF HOME'], ['LIGHT', 'PALE. MORE BELOW'], ['LIFE', 'THE SEA IS LIT']],
  map: [[24, 92, 104], [40, 84, 116], [88, 136, 164], [168, 196, 212]],
  finds: [['wreck', 'Hull with frost inside']],
  names: ['HUSH', 'BELL', 'LANTERN', 'EGGSHELL', 'UNDERHILL', 'TOBY'],
}, {
  id: 3, far: 16, seed: 733, ground: [7, 8, 9, 7], air: 1.1, g: .8, low: 0x8a4a3a, high: 0x3a2b3c, halo: 0xd9643c, rim: 0x6a3a3a, sea: [0xf0702a, 16, 1.5], cap: 0,
  mist: [[0x7a4a44, 6.5, .2], [0x6a5a5c, 10, .6], [0x9a4e38, 8, .3], [0x74484a, 6, .2]],
  odd: 'THE GROUND PURRS', rows: [['SHAPE', 'SOLID, FOR NOW'], ['GROUND', 'LAVA, ASH, CONES'], ['AIR', 'THICK. WINDOWS SHUT'], ['GRAVITY', 'NEARLY HOME'], ['LIGHT', 'RED, FROM BELOW'], ['LIFE', 'NOTHING THAT COMPLAINS']],
  map: [[232, 110, 44], [58, 46, 56], [84, 66, 70], [124, 92, 84]],
  finds: [['wreck', 'Wing, melted at one end']],
  names: ['CINDER', 'KETTLE', 'GRUMBLE', 'STOVE', 'OLD FLAME', 'OTIS'],
}, {
  id: 4, far: 25, seed: 844, ground: [10, 10, 10, 10], air: 1.2, g: .9, low: 0xe8c49a, high: 0x7a6a8a, halo: 0xf0d8b0, rim: 0xc89a78, gas: true, cap: 0,
  mist: [[0xd8b48c, 4.5, .1], [0xd8b48c, 4.5, .1], [0xd8b48c, 4.5, .1], [0xd8b48c, 4.5, .1]],
  odd: 'IT HAS NO FLOOR', rows: [['SHAPE', 'ENORMOUS. ALL CLOUD'], ['GROUND', 'NONE. REALLY'], ['AIR', 'THICKER AND THICKER'], ['GRAVITY', 'ABOUT HOME'], ['LIGHT', 'GOLD, THEN BROWN'], ['LIFE', 'OUR PLATFORM']],
  map: [[216, 180, 140], [216, 180, 140], [216, 180, 140], [216, 180, 140]],
  names: ['BIG TOP', 'BUTTERSCOTCH', 'SOUFFLE', 'NIMBUS', 'GREAT HERON', 'FINCH'],
}]
export const HOMES = WORLDS.slice() // the ones round our own sun. WORLDS holds those of whichever star the player is at
export const seaOf = c => c.sea ? c.sea[1] : -1e6
export function gap(x, z, c = world.card) { // how far to the edge of the nearest opening, below 0 over the opening itself. Floating islands are the same thing the other way round: nearly all of it is open
  if (c.isles) { const i = Math.floor(x / ISLE), k = Math.floor(z / ISLE), s = c.seed + 71; return hash(i, k, s + 3) > .62 ? -999 : 550 + 850 * hash(i, k, s + 2) + (noise(x / 260, z / 260, s + 4) - .5) * 240 - Math.hypot(x - (i + .5 + (hash(i, k, s) - .5) * .16) * ISLE, z - (k + .5 + (hash(i, k, s + 1) - .5) * .16) * ISLE) }
  const i = Math.floor(x / GAP), k = Math.floor(z / GAP), s = c.seed + 71; return Math.hypot(x - (i + .5 + (hash(i, k, s) - .5) * .4) * GAP, z - (k + .5 + (hash(i, k, s + 1) - .5) * .4) * GAP) - 1500 - 900 * hash(i, k, s + 2)
}
export const crust = (x, z, c = world.card) => { const k = ss(0, c.isles ? 240 : 800, gap(x, z, c)); return ROOF * (1 - k) + k * (LANDS[c.isles ? c.ground[1] : 5].js(x, z, c.seed) + (noise(x / 5200, z / 5200, c.seed + 1) - .5) * 160) } // the outside, which bends in at the openings
// The two everybody knows already. They have cards too
export const HOMECARD = { name: 'HOME', odd: 'PEOPLE WAVE BACK', map: ['#2f5f8f', '#4f8cb8', '#7fae5a'], rows: [['SHAPE', 'ROUND, MOSTLY WET'], ['GROUND', 'SEA, FARMS, CITIES'], ['AIR', 'JUST RIGHT'], ['GRAVITY', 'NORMAL'], ['LIGHT', 'GOLDEN'], ['LIFE', 'JUNE, MOSTLY']] }
export const MOONCARD = { name: 'THE MOON', odd: 'NO WEATHER, EVER', map: ['#686077', '#a8a9b8', '#c5cad6'], rows: [['SHAPE', 'SOLID, GREY'], ['GROUND', 'DUST, CRATERS'], ['AIR', 'NONE'], ['GRAVITY', 'A SIXTH OF HOME'], ['LIGHT', 'HARSH, BLACK SKY'], ['LIFE', 'YOUR BASE']] }
export const world = { i: 0, get card() { return WORLDS[world.i] } } // which one is in the far slot. 0: the moon
// How much of each of its lands there is at a place, 0 to 1. What is left over is plain gravel
export function lands(x, z, c = world.card) {
  const a = noise(x / 11000, z / 11000, c.seed + 11), b = noise(x / 9000, z / 9000, c.seed + 12), hi = ss(.56, .64, a), lo = ss(.44, .36, a), k = (1 - hi) * (1 - lo)
  return [hi, lo, k * ss(.5, .58, b), k * ss(.42, .34, b)]
}
const bed = d => d * 3 + 90 * d / (d + 8) + 1 // how deep it is where the bare land would lie d under the sea. The same in the shader below
export const dive = { on: false }, seaTop = (c = world.card) => c?.sea ? (c.hollow ? DEEP : 0) + c.sea[1] : -1e6 // dive.on: whoever flies can go under the sea. seaTop: how high it stands, from MOON
export function terrain(x, z, c = world.card, deep) { // deep: the bed under the sea, for a swimmer. // height of the bare ground, from MOON
  if (c.gas) return ABYSS
  const w = lands(x, z, c); let level = 1, h = 0; c.ground.forEach((g, i) => { if (!w[i]) return; if (LANDS[g].flat) level -= w[i]; else h += w[i] * LANDS[g].js(x, z, c.seed) })
  h += level * ((noise(x / 5200, z / 5200, c.seed + 1) - .5) * 150 + (noise(x / 900, z / 900, c.seed + 2) - .5) * 22)
  if (c.rift) h -= ss(.05, .026, Math.abs(noise(x / 11000, z / 11000, c.seed + 9) - .5)) * 1150 // a crack three thousand feet deep
  if (c.sea) h = deep && h < c.sea[1] ? c.sea[1] - bed(c.sea[1] - h) : Math.max(h, c.sea[1]); if (!c.hollow) return h; if (c.isles) return DEEP + h
  const i = Math.floor(x / PILLAR), k = Math.floor(z / PILLAR), s = c.seed + 81; if (hash(i, k, s) < .6 && gap(x, z, c) > 300) { const r = 170 + 170 * hash(i, k, s + 3), l = Math.hypot(x - (i + .25 + hash(i, k, s + 1) * .5) * PILLAR, z - (k + .25 + hash(i, k, s + 2) * .5) * PILLAR), u = ss(r + 110, r, l); h += u * u * (ROOF - DEEP + 60 - h) }
  return DEEP + h
}
export const landsAt = (x, z) => { const w = lands(x, z), i = w.indexOf(Math.max(...w)); return w[i] > .5 ? world.card.ground[i] : 0 }
export const calm = (x, z, c) => { const h = terrain(x, z, c); return !wet(h, c) && [[60, 0], [-60, 0], [0, 60], [0, -60]].every(([a, b]) => Math.abs(terrain(x + a, z + b, c) - h) < 7) }
export const wet = (h, c = world.card) => !!c.sea && h < (c.hollow ? DEEP : 0) + c.sea[1] + .5 // is that the sea? h: from terrain()
// Places that are always the same for one world: the n-th level spot. far: how far out they lie
export function site(n, c = world.card, far = 9000) {
  if (c.gas) return [DECK.x + 40, DECK.z - 60]
  for (let i = 0; ; i++) { const a = hash(n, i, c.seed + 21) * Math.PI * 2, r = far * (.35 + .65 * hash(n, i, c.seed + 22)), x = Math.round(Math.cos(a) * r), z = Math.round(Math.sin(a) * r); if (calm(x, z, c) || i > 300) return [x, z] }
}
// The shader half: en() is noise(), from space.js. seed, slots and air come from the card
export const TERRAIN = /* glsl */`
uniform float dive;uniform int seed,four; // four: 4. A loop that ends at a uniform stays a loop: with a plain number Windows writes its body out again and again, and building the ground took it minutes
uniform ivec4 slots;uniform vec4 sea;uniform vec3 seaTone;uniform vec4 light,dye;
#ifndef STATE
#define STATE
uniform vec2 state;
#endif
float ss(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}
vec4 lands(vec2 p){float a=en(p/11000.,seed+11),b=en(p/9000.,seed+12),hi=ss(.56,.64,a),lo=ss(.44,.36,a),k=(1.-hi)*(1.-lo);return vec4(hi,lo,k*ss(.5,.58,b),k*ss(.42,.34,b));}
float cone(vec2 p,int s){vec2 c=floor(p/2600.);int i=int(c.x),k=int(c.y);return eh(i,k,s+23)>.7?9.:length(p-(c+.35+vec2(eh(i,k,s+24),eh(i,k,s+25))*.3)*2600.)/760.;}
${Object.entries(LANDS).map(([i, l]) => `float land${i}(vec2 p,int s){${l.glsl}}`).join('\n')}
float land(int i,vec2 p){${Object.keys(LANDS).map(i => `if(i==${i})return land${i}(p,seed);`).join('')}return 0.;}
float flat_(int i){return ${Object.entries(LANDS).filter(([, l]) => l.flat).map(([i]) => `i==${i}`).join('||')}?1.:0.;}
float gap(vec2 p){if(state.x>1.5){vec2 c=floor(p/${ISLE}.);int i=int(c.x),k=int(c.y),s=seed+71;return eh(i,k,s+3)>.62?-999.:550.+850.*eh(i,k,s+2)+(en(p/260.,s+4)-.5)*240.-length(p-(c+.5+(vec2(eh(i,k,s),eh(i,k,s+1))-.5)*.16)*${ISLE}.);}vec2 c=floor(p/${GAP}.);int i=int(c.x),k=int(c.y),s=seed+71;return length(p-(c+.5+(vec2(eh(i,k,s),eh(i,k,s+1))-.5)*.4)*${GAP}.)-1500.-900.*eh(i,k,s+2);}
float crust(vec2 p){bool l=state.x>1.5;float k=ss(0.,l?240.:800.,gap(p));return ${ROOF}.*(1.-k)+k*((l?land(slots.y,p):land5(p,seed))+(en(p/5200.,seed+1)-.5)*160.);}
float terrain(vec2 p){if(slots.x==10)return land10(p,seed);vec4 w=lands(p);float level=1.,h=0.;for(int i=0;i<four;i++)if(w[i]>0.){float f=flat_(slots[i]);level-=w[i]*f;if(f<.5)h+=w[i]*land(slots[i],p);}h+=level*((en(p/5200.,seed+1)-.5)*150.+(en(p/900.,seed+2)-.5)*22.);if(light.w>0.)h-=ss(.05,.026,abs(en(p/11000.,seed+9)-.5))*1150.;h=dive>.5&&h<sea.x?sea.x-(sea.x-h)*3.-90.*(sea.x-h)/(sea.x-h+8.)-1.:max(h,sea.x);if(state.x<.5)return h;if(state.x>1.5)return ${DEEP}.+h;
  vec2 c=floor(p/${PILLAR}.);int i=int(c.x),k=int(c.y),s=seed+81;if(eh(i,k,s)<.6&&gap(p)>300.){float r=170.+170.*eh(i,k,s+3),u=ss(r+110.,r,length(p-(c+.25+vec2(eh(i,k,s+1),eh(i,k,s+2))*.5)*${PILLAR}.));h+=u*u*(${ROOF - DEEP + 60}.-h);}
  return ${DEEP}.+h;}
`
// Colours of the ground, lit later. h: height, steep: 0 level to 1 a wall, fine: 0 where a pixel covers too much for small things
export const GROUND = /* glsl */`
vec3 tone(int i,vec2 p,float h,float steep,float fine){
  if(i==1){float b=fract(h/46.+en(p/900.,seed+31)*.8);vec3 r=b<.22?hex(0x834c4c):b<.5?hex(0xb36852):b<.62?hex(0xcfada1):hex(0x9a553f);return mix(mix(hex(0xb36852),hex(0xc47a58),en(p/240.,seed+32)),r,smoothstep(.25,.5,steep));}
  if(i==2){float r=fine*(step(.55,fract((p.x*.8+p.y*.6)/9.+en(p/60.,seed+33)*2.)))*.35;return mix(mix(hex(0xd18f67),hex(0xe9b684),en(p/420.,seed+34)),hex(0xb87550),r);}
  if(i==3){vec3 k=mix(hex(0xf3e4e0),hex(0xe3cdbb),en(p/1300.,seed+36));if(fine<=0.)return k;vec2 c=p/46.,f=floor(c);float a=9.,b=9.;for(int i=0;i<2*four+1;i++){vec2 g=f+vec2(i%3-1,i/3-1);float l=length(g+vec2(hs(g),hs(g+7.))-c);if(l<a){b=a;a=l;}else b=min(b,l);}return mix(k,hex(0xc49f8a),fine*step(b-a,.07));}
  if(i==4&&state.x>.5&&steep>.32)return mix(hex(0x5a86a4),hex(0x86aec2),step(.5,en(vec2(h/16.,(p.x+p.y)/80.),seed+35)));if(i==4){float n=en(p/300.,seed+8),v=en(p/70.,seed+37),k=v*.4+n*.6+(en(p/16.,seed+38)-.5)*.12*fine;return steep>.32?mix(hex(0x6e9eab),hex(0xa1c0c6),step(.5,fract(h/13.))):k>.52?hex(0xd8dde2):k>.47?hex(0xa8a9b8):state.x>.5?mix(hex(0x4d6a8c),hex(0x3a5478),step(.4,k)):mix(hex(0x906752),hex(0x7a5648),step(.4,k));}
  if(i==5){float k=abs(en(p/1500.,seed+14)-.5);vec3 c=mix(hex(0xc5cad6),hex(0xe4ecf0),step(.5,en(p/260.,seed+37)));c=mix(c,hex(0x9fb8cc),step(.62,en(p/2600.,seed+38))*.6);return mix(c,hex(0x3f7f9c),smoothstep(.02,.008,k));}
  if(i==6){float b=step(.5,en(vec2(h/14.,p.x/90.+p.y/70.),seed+35));return steep>.3?mix(hex(0x3a6a94),hex(0x5a9ab8),b):mix(hex(0x6f8fb0),hex(0x8fb4c8),step(.5,en(p/120.,seed+37)));}
  if(i==7){float k=abs(en(p/2600.,seed+17)-.5),b=step(.5,fract((p.x+p.y)/7.));vec3 c=steep>.3?mix(hex(0x242133),hex(0x3a3553),b*fine+.5*(1.-fine)):mix(hex(0x39303c),hex(0x4a3e48),step(.5,en(p/110.,seed+37)));float v=abs(en(p/420.,seed+39)-.5);return c+hex(0xf0702a)*smoothstep(.012,.0,v)*step(.55,en(p/1700.,seed+40))*1.6;}
  if(i==8){float r=fine*step(.6,fract(p.y/11.+en(p/50.,seed+33)*2.))*.25;return mix(mix(hex(0x6a5e66),hex(0x857880),en(p/360.,seed+34)),hex(0x4a4048),r);}
  if(i==9){float d=cone(p,seed),a=en(p/60.,seed+35);vec3 c=mix(hex(0x4a2e34),hex(0x6e3e38),a);if(d<.17)return hex(0xffa040)*(1.4+.6*step(.5,en(p/24.+sea.z*.2,seed+36)));return c+hex(0xf0702a)*step(.93,en(vec2(d*4.,a*3.)+p/200.,seed+36))*step(d,.8)+hex(0xf0702a)*smoothstep(.3,.17,d)*.8;}
  if(i==10){float w=en(p/vec2(9000.,2600.),seed+46),y=p.y/5200.+w*1.6+en(p/vec2(2600.,900.),seed+47)*.35*fine,k=fract(y),m=step(.5,fract(floor(y)*.5+.25));vec3 c=mix(mix(hex(0xe8c49a),hex(0xf3e4cf),smoothstep(0.,.3,k)),mix(hex(0xc08a62),hex(0xd8a878),smoothstep(.2,.8,k)),m);float e=en(p/vec2(21000.,9000.),seed+48);c=mix(c,hex(0xb3604a),smoothstep(.72,.78,e));return c*(.9+.2*en(p/300.,seed+49));}
  if(i==12){float a=en(p/190.,seed+53),f=step(.5,fract(a*9.));return mix(mix(hex(0x1c3a4c),hex(0x2f6478),f),hex(0xbfeef0),step(.93,en(p/vec2(420.,60.),seed+54))*.7);}
  if(i==13){float f=step(.55,en(p/70.,seed+53));return mix(mix(hex(0x3a3560),hex(0x524a80),f),hex(0x9fd8e8),fine*step(.86,en(p/9.,seed+54)));}
  if(i==14){float a=en(p/210.,seed+53);return mix(mix(hex(0x4a6a4a),hex(0x6f8a52),step(.5,a)),hex(0x8a5a7a),step(.72,en(p/60.,seed+54)));}
  if(i==15){float b=step(.5,fract(h/9.+en(p/300.,seed+53)));return mix(mix(hex(0xb8785a),hex(0xcf9468),step(.5,en(p/240.,seed+54))),hex(0x8a5a50),b*smoothstep(.1,.3,steep));}
  return slots.x==7?mix(hex(0x33293a),hex(0x55444c),step(.5,en(p/260.,seed+38))):state.x>.5?mix(hex(0x4d6a8c),hex(0x7a96b0),en(p/700.,seed+38)):mix(hex(0x9f5f48),hex(0xb87552),en(p/700.,seed+38));
}
vec3 sea_(vec2 p,float fine){float w=en(p/70.+vec2(sea.z*.05,sea.z*.03),seed+61)*.6+en(p/23.-vec2(sea.z*.09,0.),seed+62)*.4*fine+.2*(1.-fine);return seaTone*(.7+.5*step(.52,w)+.9*step(.66,w));}
vec3 soil(vec2 p,float h,float steep,float fine){ // hi and lo never meet, and neither do the other two, so there are three grounds at most in one place. Each tone() written here is a whole copy of it for the browser to build, so there is one, in a loop
  bool gas=slots.x==10;vec4 w=gas?vec4(1.,0.,0.,0.):lands(p);vec3 c=vec3(0.),k=vec3(max(w.x,w.y),max(w.z,w.w),0.);k.z=1.-k.x-k.y;ivec3 g=ivec3(w.x>0.?slots.x:slots.y,w.z>0.?slots.z:slots.w,0);
  for(int i=0;i<four-1;i++)if(k[i]>(i==2?.01:0.))c+=tone(g[i],p,h,steep,fine)*k[i];
  return gas?c:c*dye.rgb*(.88+.24*mix(.5,en(p/26.,seed+39),fine));}
vec3 glows(vec2 p){return light.x*mix(hex(0x2fd8b0),hex(0x9a6aff),step(.5,en(p/1700.,seed+56)))*smoothstep(.62,.8,en(p/90.,seed+55));} // ground that shines by itself
`
// The air, and the world as a ball from far away. mist: colour here and how thick, by[4]: low, high, halo and rim of the card
export const AIRY = /* glsl */`
#ifndef STATE
#define STATE
uniform vec2 state;
#endif
uniform vec4 mist,sunTone,twin;uniform vec3 tint[4];uniform float thick;const vec3 LAMP2=vec3(.36,.3,-.883);
const float ROOF=400000.+(${ROOF}.);
vec3 airy(vec3 v){if(state.y>.5&&state.x<1.5)return mist.rgb; // looking up from the ground
  float e=max(v.y,0.),s=max(dot(v,LAMP),0.);vec3 c=mix(mist.rgb,tint[1],smoothstep(0.,.55,e));c=mix(c,vec3(.91,.66,.42)*sunTone.rgb,pow(s,6.)*.5);return mix(c,vec3(.97,.94,.86)*sunTone.rgb,pow(s,60.)*.6);
}
float upTo(float y){return y-400000.+(state.x>1.5&&state.y>.5?2200.:0.);} // how high the eye is over the ground it looks at
float veil(float up,float down){float k=mist.a*.09;return 1.-exp(-(down<0.?k*(1.-exp(-up/900.))/-down:k*exp(-up/900.)/max(down,.004)+thick*6.*exp(-up/2600.)));} // how much air there is between a height and what lies that way: thickest near the ground
float veil(float up,vec3 v,float d){if(state.y>.5&&state.x<1.5)return 1.-exp(-d*mist.a*.00005);float k=mist.a*.0001,y=v.y*d/900.;return 1.-exp(-k*d*exp(-up/900.)*(abs(y)<.01?1.:(1.-exp(-y))/y));} // the same to something that far away
`
export const GLOBE = /* glsl */`
uniform float folk;
// The towns of settled.js as lights on the dark side, from the same numbers. shortcut: a town that had to look for level ground is lit a little off its place, and worlds with an inside have none
vec3 lamps(vec2 p,float wide){
  vec2 c=floor(p/2400.);int i=int(c.x),k=int(c.y),s=seed+90;float h=eh(i,k,s),r=h<.1?420.:110.+h*260.;if(h>=.75)return vec3(0.);
  float l=length(p-(c+.5)*2400.-(vec2(eh(i,k,s+1),eh(i,k,s+11))-.5)*2.*(1140.-r))/max(r,wide*1.5);if(l>1.3)return vec3(0.);vec2 g=floor(p/max(36.,wide));
  return mix(hex(0xffe9a0),hex(0xffb070),step(.6,eh(int(g.x),int(g.y),s+5)))*step(.25+l*.55,eh(int(g.x),int(g.y),s+6))*(1.3-l);
}
vec3 globe(vec3 c,vec3 d,vec3 at){ // like moonball(): straight below at, which is its height over the ground
  if(at.y<0.&&slots.x==10)return mist.rgb;
  float R=60000.,b=(R+at.y)*d.y,rr=(R+at.y)*(R+at.y),miss=rr-b*b,q=b*b-at.y*(2.*R+at.y);
  if(b<0.&&miss>R*R&&at.y>2900.){float e=(sqrt(miss)-R)/R;return c+tint[2]*exp(-e*34.)*.55*smoothstep(-.7,.5,dot(normalize(vec3(d.x,at.y/R*.2,d.z)),LAMP));} // a thin bright skin of air
  if(q<=0.||b>=0.)return c;float t=-b-sqrt(q);
  vec3 n=vec3(d.x*t,R+at.y+d.y*t,d.z*t)/R;float l=length(n.xz),wide=t*.0024/max(-dot(n,d),.06);vec2 p=at.xz+n.xz/max(l,1e-5)*asin(min(l,1.))*R;
  float cap=smoothstep(.72,.8,abs(n.z)+(en(p/5000.,seed+41)-.5)*.16),dark=smoothstep(.46,.6,en(p/26000.,seed+42)*.7+en(p/7000.,seed+43)*.3),near=smoothstep(3000.,300.,wide);
  bool isles=state.x>1.5,shell=state.x>.5;vec3 g,u;if(isles||!shell)u=soil(p,isles?60.:120.*en(p/1700.,seed+3),0.,isles?0.:smoothstep(8.,2.,wide));g=shell?tone(isles?slots.y:5,p,0.,0.,smoothstep(8.,2.,wide))*dye.rgb:u;if(state.x<.5&&sea.x>-1e5)g=mix(g,seaTone*1.3,smoothstep(.475,.455,en(p/5200.,seed+1)));g=mix(g,g*vec3(.55,.45,.5),(slots.x==10?.0:1.)*dark*smoothstep(4000.,20000.,at.y));g=mix(g,hex(0xf3e4e0),cap*sea.w*smoothstep(6000.,30000.,at.y));
  float cloud=smoothstep(.6,.78,en(vec2(p.x/9000.+en(p/14000.,seed+44)*3.,p.y/3800.),seed+45))*smoothstep(5000.,16000.,at.y)*(slots.x==10?.2:.5);g=mix(g,tint[2],cloud);
  g*=(max(dot(n,LAMP),0.)*1.25+.05)*sunTone.rgb;g+=glows(p)*.5+hex(0xff8a50)*sunTone.a*max(dot(n,LAMP2),0.)*.18;if(state.x>.5){float e=gap(p);g=mix(isles?u*.5+mist.rgb*.12:seaTone*(.5+.35*en(p/400.,seed+62)),g*smoothstep(-300.,900.,e),smoothstep(-160.,0.,e));}if(folk>.5&&state.x<.5&&sea.x<=-1e5||folk>.5&&state.x<.5&&en(p/5200.,seed+1)>.47){float dusk=smoothstep(.3,.06,dot(n,LAMP));if(dusk>0.)g+=lamps(p,wide)*dusk*1.6;}float rim=1.-max(-dot(n,d),0.);
  return mix(mix(g,tint[3]*(max(dot(n,LAMP),0.)+.08),rim*rim*rim*.7),airy(vec3(d.x,0.,d.z)),veil(at.y,dot(n,d))*smoothstep(9000.,2900.,at.y));
}
`
// What else hangs in the sky of a world made from a number: a second sun, a ring, a sister so close it nearly touches, and lights over the poles. far_: how far the ground is that way, or a lot
export const HEAVENS = /* glsl */`
vec3 heavens(vec3 c,vec3 v,vec3 at,float time){
  float R=60000.,b=(R+at.y)*v.y,q=b*b-at.y*(2.*R+at.y),hit=b<0.&&q>0.?-b-sqrt(q):1e9;
  if(hit>1e8){
    if(sunTone.a>0.){float s=dot(v,LAMP2);c+=vec3(1.,.5,.25)*sunTone.a*pow(max(s,0.),90.)*.5;if(s>.9972)c=hex(0xffb070);}
    if(light.y>0.&&v.y>.02){float az=atan(v.x,v.z);for(int i=0;i<four-1;i++){float k=float(i),w=az*(1.6+k*.5)+k*2.1,y=v.y-(.12+.1*k+.05*sin(w*2.+time*.06+k));c+=mix(hex(0x5fd8a0),hex(0x8a5ad0),smoothstep(.03,.3,y))*light.y*smoothstep(-.012,.02,y)*exp(-max(y,0.)*(6.-k))*(.25+.75*en(vec2(w*30.-time*.3,k*5.+time*.15),seed+57))*.8;}}
    if(twin.a>0.){vec3 d=normalize(vec3(.55,.42,.72));float s=dot(v,d),r=sin(twin.a);float o=sqrt(max(0.,1.-s*s));if(s>0.&&o<r){vec3 n=normalize(v*(s-sqrt(r*r-o*o))-d);float l=max(dot(n,LAMP),0.),k=en(n.xy*9.+n.z*5.,seed+58)*.6+en(n.xy*31.,seed+59)*.4;c=mix(c,twin.rgb*(.55+.6*step(.5,k))*(l*1.3+.12)*sunTone.rgb,.94);}else if(s>0.)c+=twin.rgb*.35*exp(-(o-r)*26.);}
  }
  if(dye.a>0.){vec3 n=vec3(.32,.55,.77);float d=dot(n,v),t=-dot(n,vec3(0.,R+at.y,0.))/(abs(d)<1e-4?1e-4:d);if(t>0.&&t<hit){float r=length(vec3(0.,R+at.y,0.)+v*t)/R;if(r>1.35&&r<2.4){float k=en(vec2(r*34.,1.),seed+60),g=smoothstep(1.35,1.42,r)*smoothstep(2.4,2.25,r)*step(.3,k)*(abs(r-1.93)<.035?.1:1.);c=mix(c,mix(tint[2],tint[3],k)*sunTone.rgb*.9,g*(.45+.4*k)*dye.a);}}}
  return c;
}
`
// Inside a hollow world the sky is a roof, and beyond the ground that stands there (planet.js) the floor goes on. at: from MOON
export const LAMPAT = -1150 // the small sun hangs this deep, over the corners of the openings' grid
export const INSIDE = /* glsl */`
vec3 inside(vec3 c,vec3 v,vec3 at,float time){
  float up=step(0.,v.y),t=(mix(${DEEP}.,${ROOF}.,up)-at.y)/(abs(v.y)<.002?.002*(up*2.-1.):v.y);vec2 p=at.xz+v.xz*t;vec3 g,l=vec3(floor(at.x/${GAP}.+.5)*${GAP}.,${LAMPAT}.,floor(at.z/${GAP}.+.5)*${GAP}.),m=l-at;float e=gap(p),far_=1.-exp(-t*mist.a*.00005),fine=smoothstep(3000.,600.,t);
  float ball=step(state.x,1.5),near=exp(-length(p-l.xz)/2600.)*ball;
  if(up>.5){float a=en(p/420.,seed+91),b=en(p/90.,seed+92),k=en(p/1500.,seed+93);
    g=mix(hex(0x27405e),hex(0x4a7090),step(.5,a*.6+b*.4*fine+.2*(1.-fine)))*(.45+.5*k);g+=hex(0x7fe8ff)*step(.8,b)*step(.55,a)*fine*.7;g*=.6+1.6*near;
    vec2 q=at.xz+v.xz*(-620.-at.y)/max(v.y,.002)+time*9.;if(at.y<-620.){float w=smoothstep(.56,.7,en(q/900.,seed+94)*.7+en(q/240.,seed+95)*.3);float flash=step(.985,fract(sin(floor(time*7.))*91.7))*step(.62,en(q/2600.,seed+96));g=mix(g,mix(vec3(.16,.26,.34),vec3(.8,.9,1.),flash)*(1.+near),w*.8);}
    if(state.x>1.5){if(e<0.)return c;return mix(mix(hex(0x4a3a40),hex(0x6e5a58),step(.5,a*.6+b*.4*fine))*dye.rgb*(.5+.4*k)+hex(0x9fc8dc)*exp(-e/60.)*.2,airy(vec3(v.x,0.,v.z)),veil(at.y+2200.,v,t));}
    if(e<0.)return mix(mix(vec3(.62,.78,.9),c,.4),mist.rgb,far_*.7);g+=hex(0x9fc8dc)*exp(-e/160.)*.5; // out through an opening, and its bright edge
  }else{g=soil(p,120.*en(p/900.,seed+15),0.,0.);float w=en(p/5200.,seed+1);g=mix(g,sea_(p,0.),sea.x>-1e5?smoothstep(.55,.45,w):0.)*(.35+.9*near)+glows(p);if(state.x>1.5)return mix(g*1.6*sunTone.rgb,airy(vec3(v.x,0.,v.z)),veil(at.y+2200.,v,t));}
  g=mix(g,mist.rgb,far_);
  float d=length(m),s=dot(v,m/d),r=150./d;if(s>0.&&ball>.5){float o=sqrt(max(0.,1.-s*s));g+=vec3(1.,.75,.4)*exp(-max(o-r,0.)*9.)*.35*exp(-d/9000.);if(o<r)g=mix(vec3(1.,.86,.55),vec3(1.,.97,.85),smoothstep(r,r*.6,o));}
  return g;
}
`
