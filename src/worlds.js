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
}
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
}]
// The two everybody knows already. They have cards too
export const HOMECARD = { name: 'HOME', odd: 'PEOPLE WAVE BACK', map: ['#2f5f8f', '#4f8cb8', '#7fae5a'], rows: [['SHAPE', 'ROUND, MOSTLY WET'], ['GROUND', 'SEA, FARMS, CITIES'], ['AIR', 'JUST RIGHT'], ['GRAVITY', 'NORMAL'], ['LIGHT', 'GOLDEN'], ['LIFE', 'JUNE, MOSTLY']] }
export const MOONCARD = { name: 'THE MOON', odd: 'NO WEATHER, EVER', map: ['#686077', '#a8a9b8', '#c5cad6'], rows: [['SHAPE', 'SOLID, GREY'], ['GROUND', 'DUST, CRATERS'], ['AIR', 'NONE'], ['GRAVITY', 'A SIXTH OF HOME'], ['LIGHT', 'HARSH, BLACK SKY'], ['LIFE', 'YOUR BASE']] }
export const world = { i: 0, get card() { return WORLDS[world.i] } } // which one is in the far slot. 0: the moon
// How much of each of its lands there is at a place, 0 to 1. What is left over is plain gravel
export function lands(x, z, c = world.card) {
  const a = noise(x / 11000, z / 11000, c.seed + 11), b = noise(x / 9000, z / 9000, c.seed + 12), hi = ss(.56, .64, a), lo = ss(.44, .36, a), k = (1 - hi) * (1 - lo)
  return [hi, lo, k * ss(.5, .58, b), k * ss(.42, .34, b)]
}
export function terrain(x, z, c = world.card) { // height of the bare ground, from MOON
  const w = lands(x, z, c); let level = 1, h = 0; c.ground.forEach((g, i) => { if (!w[i]) return; if (LANDS[g].flat) level -= w[i]; else h += w[i] * LANDS[g].js(x, z, c.seed) })
  return h + level * ((noise(x / 5200, z / 5200, c.seed + 1) - .5) * 150 + (noise(x / 900, z / 900, c.seed + 2) - .5) * 22)
}
export const landsAt = (x, z) => { const w = lands(x, z), i = w.indexOf(Math.max(...w)); return w[i] > .5 ? world.card.ground[i] : 0 }
const calm = (x, z, c) => { const h = terrain(x, z, c); return [[60, 0], [-60, 0], [0, 60], [0, -60]].every(([a, b]) => Math.abs(terrain(x + a, z + b, c) - h) < 7) }
// Places that are always the same for one world: the n-th level spot. far: how far out they lie
export function site(n, c = world.card, far = 9000) {
  for (let i = 0; ; i++) { const a = hash(n, i, c.seed + 21) * Math.PI * 2, r = far * (.35 + .65 * hash(n, i, c.seed + 22)), x = Math.round(Math.cos(a) * r), z = Math.round(Math.sin(a) * r); if (calm(x, z, c) || i > 300) return [x, z] }
}
// The shader half: en() is noise(), from space.js. seed, slots and air come from the card
export const TERRAIN = /* glsl */`
uniform int seed;uniform ivec4 slots;
float ss(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}
vec4 lands(vec2 p){float a=en(p/11000.,seed+11),b=en(p/9000.,seed+12),hi=ss(.56,.64,a),lo=ss(.44,.36,a),k=(1.-hi)*(1.-lo);return vec4(hi,lo,k*ss(.5,.58,b),k*ss(.42,.34,b));}
${Object.entries(LANDS).map(([i, l]) => `float land${i}(vec2 p,int s){${l.glsl}}`).join('\n')}
float land(int i,vec2 p){${Object.keys(LANDS).map(i => `if(i==${i})return land${i}(p,seed);`).join('')}return 0.;}
float flat_(int i){return ${Object.entries(LANDS).filter(([, l]) => l.flat).map(([i]) => `i==${i}`).join('||')}?1.:0.;}
float terrain(vec2 p){vec4 w=lands(p);float level=1.,h=0.;for(int i=0;i<4;i++)if(w[i]>0.){float f=flat_(slots[i]);level-=w[i]*f;if(f<.5)h+=w[i]*land(slots[i],p);}return h+level*((en(p/5200.,seed+1)-.5)*150.+(en(p/900.,seed+2)-.5)*22.);}
`
// Colours of the ground, lit later. h: height, steep: 0 level to 1 a wall, fine: 0 where a pixel covers too much for small things
export const GROUND = /* glsl */`
vec3 tone(int i,vec2 p,float h,float steep,float fine){
  if(i==1){float b=fract(h/46.+en(p/900.,seed+31)*.8);vec3 r=b<.22?hex(0x834c4c):b<.5?hex(0xb36852):b<.62?hex(0xcfada1):hex(0x9a553f);return mix(mix(hex(0xb36852),hex(0xc47a58),en(p/240.,seed+32)),r,smoothstep(.25,.5,steep));}
  if(i==2){float r=fine*(step(.55,fract((p.x*.8+p.y*.6)/9.+en(p/60.,seed+33)*2.)))*.35;return mix(mix(hex(0xd18f67),hex(0xe9b684),en(p/420.,seed+34)),hex(0xb87550),r);}
  if(i==3){vec3 k=mix(hex(0xf3e4e0),hex(0xe3cdbb),en(p/1300.,seed+36));if(fine<=0.)return k;vec2 c=p/46.,f=floor(c);float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=f+vec2(x,y);float l=length(g+vec2(hs(g),hs(g+7.))-c);if(l<a){b=a;a=l;}else b=min(b,l);}return mix(k,hex(0xc49f8a),fine*step(b-a,.07));}
  if(i==4){float n=en(p/300.,seed+8),v=en(p/70.,seed+37),k=v*.4+n*.6+(en(p/16.,seed+38)-.5)*.12*fine;return steep>.32?mix(hex(0x6e9eab),hex(0xa1c0c6),step(.5,fract(h/13.))):k>.52?hex(0xd8dde2):k>.47?hex(0xa8a9b8):mix(hex(0x906752),hex(0x7a5648),step(.4,k));}
  return mix(hex(0x9f5f48),hex(0xb87552),en(p/700.,seed+38));
}
vec3 soil(vec2 p,float h,float steep,float fine){vec4 w=lands(p);float rest=1.;vec3 c=vec3(0.);for(int i=0;i<4;i++)if(w[i]>0.){c+=tone(slots[i],p,h,steep,fine)*w[i];rest-=w[i];}if(rest>.01)c+=tone(0,p,h,steep,fine)*rest;return c*(.88+.24*mix(.5,en(p/26.,seed+39),fine));}
`
// The air, and the world as a ball from far away. mist: colour here and how thick, by[4]: low, high, halo and rim of the card
export const AIRY = /* glsl */`
uniform vec4 mist;uniform vec3 tint[4];uniform float thick;
vec3 airy(vec3 v){ // looking up from the ground
  float e=max(v.y,0.),s=max(dot(v,LAMP),0.);vec3 c=mix(mist.rgb,tint[1],smoothstep(0.,.55,e));c=mix(c,vec3(.91,.66,.42),pow(s,6.)*.5);return mix(c,vec3(.97,.94,.86),pow(s,60.)*.6);
}
float veil(float up,float down){float k=mist.a*.09;return 1.-exp(-(down<0.?k*(1.-exp(-up/900.))/-down:k*exp(-up/900.)/max(down,.004)+thick*6.*exp(-up/2600.)));} // how much air there is between a height and what lies that way: thickest near the ground
float veil(float up,vec3 v,float d){float k=mist.a*.0001,y=v.y*d/900.;return 1.-exp(-k*d*exp(-up/900.)*(abs(y)<.01?1.:(1.-exp(-y))/y));} // the same to something that far away
`
export const GLOBE = /* glsl */`
vec3 globe(vec3 c,vec3 d,vec3 at){ // like moonball(): straight below at, which is its height over the ground
  float R=60000.,b=(R+at.y)*d.y,rr=(R+at.y)*(R+at.y),miss=rr-b*b,q=b*b-at.y*(2.*R+at.y);
  if(b<0.&&miss>R*R&&at.y>2900.){float e=(sqrt(miss)-R)/R;return c+tint[2]*exp(-e*34.)*.55*smoothstep(-.7,.5,dot(normalize(vec3(d.x,at.y/R*.2,d.z)),LAMP));} // a thin bright skin of air
  if(q<=0.||b>=0.)return c;float t=-b-sqrt(q);
  vec3 n=vec3(d.x*t,R+at.y+d.y*t,d.z*t)/R;float l=length(n.xz),wide=t*.0024/max(-dot(n,d),.06);vec2 p=at.xz+n.xz/max(l,1e-5)*asin(min(l,1.))*R;
  float cap=smoothstep(.72,.8,abs(n.z)+(en(p/5000.,seed+41)-.5)*.16),sea=smoothstep(.46,.6,en(p/26000.,seed+42)*.7+en(p/7000.,seed+43)*.3),near=smoothstep(3000.,300.,wide);
  vec3 g=soil(p,120.*en(p/1700.,seed+3),0.,smoothstep(8.,2.,wide));g=mix(g,g*vec3(.55,.45,.5),sea*smoothstep(4000.,20000.,at.y));g=mix(g,hex(0xf3e4e0),cap*smoothstep(6000.,30000.,at.y));
  float cloud=smoothstep(.6,.78,en(vec2(p.x/9000.+en(p/14000.,seed+44)*3.,p.y/3800.),seed+45))*smoothstep(5000.,16000.,at.y)*.5;g=mix(g,tint[2],cloud);
  g*=max(dot(n,LAMP),0.)*1.25+.05;float rim=1.-max(-dot(n,d),0.);
  return mix(mix(g,tint[3]*(max(dot(n,LAMP),0.)+.08),rim*rim*rim*.7),airy(vec3(d.x,0.,d.z)),veil(at.y,dot(n,d))*smoothstep(9000.,2900.,at.y));
}
`
