// The lie of the land on the moon, and how it hangs together with the Earth. Pure sums, so test.js can run them.
// Up there "up" points the other way. So from HALFWAY on places are measured the other way round, with the moon's own ground at MOON, and
// flip() turns a place on one side into the same place on the other. How high something is always says which side it is on: see aloft()
import { Vector3, Vector4 } from 'three'
import { hash, noise, ss } from './height.js'
import { world, terrain, crust, gap, ROOF, DECK, dive, seaTop } from './worlds.js'
export const MOON = 400000, HALFWAY = 300000, SPLIT = 350000, LUNE = 60000 // LUNE: the moon's radius. SPLIT: nothing is ever this high, it only tells the two sides apart
const BOTH = 900000 // a height on one side plus the same height on the other
export const aloft = y => y > SPLIT
export const lost = p => p.y > HALFWAY && p.y < SPLIT || p.y > BOTH - HALFWAY // past the middle, so it belongs to the other side
export const flip = p => p.set(p.x, BOTH - p.y, -p.z)
export const past = p => p.set(p.x, 2 * (BOTH - HALFWAY) - p.y, -p.z) // the same from one far world to the next: still aloft, but coming down
export function load(i) { if (world.i === i) return; world.i = i; for (const d of dents) d.w = 0; tide.y = DECK.y } // another world in the far slot
// How big craters get, how likely, how deep for their width, and the seed. The same list is written into the shader below
const PITS = [[14000, .75, .05, 301], [4200, .7, .09, 311], [1300, .6, .12, 321], [420, .6, .14, 331], [140, .55, .14, 341]]
export const dents = Array.from({ length: 8 }, () => new Vector4(0, 0, 1, 0)) // craters the player made: x, z, radius, depth
let dent = 0
export function bomb(x, z, r) { if (!world.i && Math.hypot(x, z) < 900 + r) return; // the base mends itself
  if (world.card?.gas) return
  dents[dent++ % dents.length].set(x, z, r, r * .22) }
// Where on the moon the base stands. It is at 0, 0 in every sum, so it is the craters that move. z: 1 if the ground is level there, 0 before anyone has landed
export const spot = new Vector3(0, 0, 1)
const bowl = (t, d) => t < 1 ? Math.max(d * (1.25 * t * t - 1), -.8 * d) : t < 1.6 ? d * .25 * (1 - (t - 1) / .6) ** 2 : 0
function pit(x, z, [S, many, deep, s]) {
  const i = Math.floor(x / S), k = Math.floor(z / S); if (hash(i, k, s) > many) return 0
  const r = S * (.1 + .14 * hash(i, k, s + 1)), m = .5 * S - 1.6 * r
  return bowl(Math.hypot(x - (i + .5) * S - (hash(i, k, s + 2) * 2 - 1) * m, z - (k + .5) * S - (hash(i, k, s + 3) * 2 - 1) * m) / r, deep * r)
}
export const tide = { y: DECK.y } // how high the platform is just now: it rises and falls
export const onDeck = (x, z, by = 0) => !!world.card?.gas && Math.abs(x - DECK.x) < DECK.w + by && Math.abs(z - DECK.z) < DECK.l + by
export const under = y => aloft(y) && !!world.card?.hollow && y < MOON + ROOF // inside a hollow world
export function lunar(x, z, y) { // height of the ground, from MOON, on whichever world is there. y: how high whoever asks is, for whoever may be on the outside of a hollow one
  if (world.card?.gas) return onDeck(x, z) && !(y < MOON + tide.y - 30) ? tide.y : terrain(x, z)
  if (world.i) { let h = world.card.hollow && y >= MOON + ROOF && gap(x, z) > 0 ? crust(x, z) : terrain(x, z, undefined, dive.on && y < MOON + seaTop() - .01); for (const d of dents) if (d.w) h += bowl(Math.hypot(x - d.x, z - d.y) / d.z, d.w); return h }
  const wild = spot.z ? ss(900, 2600, Math.hypot(x, z)) : 1, X = x + spot.x, Z = z + spot.y; let h = 0 // level around the base
  if (wild) { h = (noise(X / 3000, Z / 3000, 351) - .5) * 110 + (noise(X / 800, Z / 800, 352) - .5) * 26; for (const p of PITS) h += pit(X, Z, p); h *= wild }
  for (const d of dents) if (d.w) h += bowl(Math.hypot(x - d.x, z - d.y) / d.z, d.w)
  return h
}
// The shader half. eh() and en() are hash() and noise() again, from space.js
export const BOWL = /* glsl */`vec3 bowl(vec2 o,float r,float deep){ // slope along x and z, then height
  float l=length(o),t=l/r,d=deep*r,h,s;if(t>=1.6)return vec3(0.);
  if(t<1.){h=d*(1.25*t*t-1.);s=2.5*t*deep;if(h<-.8*d){h=-.8*d;s=0.;}}else{float u=1.-(t-1.)/.6;h=d*.25*u*u;s=-deep*.5/.6*u;}
  return vec3(o/max(l,.01)*s,h);
}
`
export const PITTED = /* glsl */`
uniform vec3 spot;
${BOWL}vec3 pit(vec2 p,float S,float many,float deep,int s){
  vec2 c=floor(p/S);int x=int(c.x),z=int(c.y);if(eh(x,z,s)>many)return vec3(0.);
  float r=S*(.1+.14*eh(x,z,s+1));return bowl(p-(c+.5)*S-(vec2(eh(x,z,s+2),eh(x,z,s+3))*2.-1.)*(.5*S-1.6*r),r,deep);
}
float wilds(vec2 p){return mix(1.,smoothstep(900.,2600.,length(p)),spot.z);}
vec3 pits(vec2 p,float wide){ // wide: ground under a pixel. Craters smaller than that are left out
  float w=wilds(p);p+=spot.xy;vec3 s=vec3(0.);${PITS.map(([S, many, deep, seed]) => `if(wide<${Math.round(S / 12)}.)s+=pit(p,${S}.,${many.toFixed(2)},${deep.toFixed(2)},${seed})*smoothstep(${Math.round(S / 12)}.,${Math.round(S / 40)}.,wide);`).join('')}
  return s*w;
}
`
export const REGOLITH = /* glsl */`
const vec3 LAMP=vec3(-.6735,.4997,-.5432); // the sun, as SUN in render.js
vec3 regolith(vec2 p,vec3 n,vec3 s,float wide,float sun){ // n: straight up there, s: from pits(), sun: 0 in a shadow
  float level=wilds(p*.3);p+=spot.xy;n=normalize(n-vec3(s.x,0.,s.y));float seas=smoothstep(.45,.6,en(p/21000.,361)*.7+en(p/6000.,362)*.3)*level,lit=max(dot(n,LAMP),0.)*sun;
  vec2 c=floor(p/4200.);float ray=0.;if(eh(int(c.x),int(c.y),311)<.12){float r=length(p-(c+.5)*4200.)/2100.;ray=smoothstep(1.,.2,r)*(.6+.4*step(.5,en(vec2(atan(p.y-(c.y+.5)*4200.,p.x-(c.x+.5)*4200.)*5.,1.),363)));} // young ones throw bright dust about
  float a=mix(.62,.3,seas)+ray*.22+(mix(en(p/90.,364),.5,smoothstep(20.,60.,wide))-.5)*.1;
  float l=clamp(pow(a*(lit*1.3+.05),.4545),0.,1.)*7.999; // in steps of the greys there are, so that no pink or blue ones get mixed in
  int k=int(l+bayer(gl_FragCoord.xy)-.5);return hex(k<1?0x110f1c:k<2?0x242133:k<3?0x39395a:k<4?0x4c495d:k<5?0x686077:k<6?0x8b8396:k<7?0xa8a9b8:k<8?0xc5cad6:0xf9f4f3);
}
vec3 moonball(vec3 c,vec3 d,vec3 at){ // at: where the eye is, its height from the ground. The ball always lies straight below it
  float b=(${LUNE}.+at.y)*d.y,q=b*b-at.y*(${2 * LUNE}.+at.y);if(q<=0.||b>=0.)return c;
  float t=-b-sqrt(q);if(t<2000.&&at.y<2900.)return c; // moonbase.js draws the ground there
  vec3 n=vec3(d.x*t,${LUNE}.+at.y+d.y*t,d.z*t)/${LUNE}.;float flat_=length(n.xz),wide=t*.0024/max(-dot(n,d),.06);
  vec2 p=at.xz+n.xz/max(flat_,1e-5)*asin(min(flat_,1.))*${LUNE}.;return regolith(p,n,pits(p,wide),wide,1.);
}`
