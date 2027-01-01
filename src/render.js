import * as THREE from 'three'
import { EARTH } from './space.js'
import { HIGH } from './flight.js'
import { MOON, aloft, spot, PITTED, REGOLITH } from './lunar.js'
import { WORLDS, TERRAIN, GROUND, AIRY, GLOBE, HEAVENS, INSIDE } from './worlds.js'
export let W = 640, H = 360 // the picture takes the shape of the screen: at least 640x360, or 360 wide on an upright phone
export const SUN = new THREE.Vector3(-0.62, 0.46, -0.5).normalize()

const LOW = new THREE.Vector2(-0.5, -0.86).normalize() // where the sun sets. Shadows always fall from SUN, higher up, so they stay readable and never crawl
export const NOISE = /* glsl */`
float hs(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
vec3 hex(int c){return pow(vec3((c>>16)&255,(c>>8)&255,c&255)/255.,vec3(2.2));}
float bayer(vec2 f){ivec2 p=ivec2(f);int x=p.x&3,y=p.y&3,q=x^y;return float(((q&1)<<3)|((y&1)<<2)|(q&2)|((y&2)>>1))/16.+.03;}`
// Time of day. Each look: sky low, middle and top (away from the sun, then towards it), distant air, clouds lit and dim, then sun light and sky light.
const rgb = h => [h >> 16 & 255, h >> 8 & 255, h & 255].map(v => v / 255)
const LOOKS = {
  golden: { sky: [.93, .73, .52, 1, .76, .38, .84, .66, .56, .98, .71, .38, .50, .50, .64, .56, .36, .30, ...[0xf6d08c, 0xffe9a0, 0xa7828a, 0xdc9058].flatMap(rgb)], light: [0xffbc68, 3.9, 0xc8b8d0, 0x9a7050, 2.2], dark: 0, dim: 1 },
  sunset: { sky: [.80, .68, .72, .97, .83, .60, .66, .56, .70, .86, .72, .66, .46, .42, .64, .30, .24, .42, ...[0xdfb8a8, 0xf5d6a1, 0x8a78a0, 0xc19da5].flatMap(rgb)], light: [0xffdcb4, 3.3, 0xb9b0dc, 0x8a7080, 2.1], dark: 0, dim: 1 },
  dusk: { sky: [.46, .36, .56, .85, .47, .42, .32, .27, .48, .52, .33, .50, .20, .19, .38, .10, .08, .20, ...[0x8a6a90, 0xcf7a6a, 0x4a3b63, 0x713f60].flatMap(rgb)], light: [0xd89aa8, 1.6, 0x8f8ace, 0x5a4a70, 1.8], dark: .7, dim: .65 },
  night: { sky: [.17, .22, .42, .20, .26, .46, .11, .14, .32, .13, .17, .36, .07, .07, .17, .025, .035, .10, ...[0x3b436d, 0x55597a, 0x202f5b, 0x273663].flatMap(rgb)], light: [0xa8c0ff, 1.5, 0x6a80c8, 0x343a60, 1.7], dark: 1, dim: .42 },
  dawn: { sky: [.72, .62, .74, .98, .74, .62, .52, .52, .74, .80, .62, .68, .36, .38, .64, .24, .22, .40, ...[0xd7b5ad, 0xf5d6a1, 0x9380a1, 0xc19da5].flatMap(rgb)], light: [0xffc8b0, 2.5, 0xb0b0e0, 0x7a7090, 2], dark: .2, dim: .85 },
  day: { sky: [.80, .86, .88, .93, .90, .80, .56, .72, .84, .66, .78, .84, .30, .50, .70, .20, .30, .46, ...[0xf9f4f3, 0xfffdf5, 0xb0bccb, 0xc5cad6].flatMap(rgb)], light: [0xfff2dc, 3.6, 0xbcd0e8, 0x8a8878, 2.2], dark: 0, dim: 1 },
}
export const DAY = 720 // seconds from one golden hour to the next
const TIMES = [ // when, look, height of the sun and of the moon
  [0, 'golden', .19, -.4], [100, 'golden', .1, -.4], [150, 'sunset', .03, -.4], [200, 'dusk', -.06, -.05], [250, 'night', -.4, .13], [450, 'night', -.4, .2],
  [500, 'dawn', .05, .05], [560, 'day', .42, -.4], [650, 'day', .42, -.4], [DAY, 'golden', .19, -.4],
]
const skyNow = new Float32Array(57) // the ten colours above, then the sun's direction, the moon's, and [dark, dim, storm]. After that, [snow, blossom, green] from the season, and from wild.js [northern lights, is there fog, how thick] and the four mounds of a fog bank: x, z, radius
for (const s of Object.values(THREE.ShaderLib)) if (s.uniforms.fogColor) s.uniforms.sky = { value: skyNow } // every fogged material shares this one array
export const flare = new Float32Array(12) // the light of two explosions: x, y, z and how far each reaches, 0 when there is none. Set by fx.js. The third is this player's burner at night, set by shine.js
export const lamp = new Float32Array(8) // the landing light: x, y, z, how far it reaches, then which way it points and how strong it is. Set by shine.js
THREE.ShaderLib.lambert.uniforms.flare = { value: flare }; THREE.ShaderLib.lambert.uniforms.lamp = { value: lamp }
THREE.ShaderChunk.lights_lambert_pars_fragment += `\nuniform vec4 flare[3],lamp[2],mood[4];uniform sampler2D cover;
vec3 flared(vec4 f,vec3 at,vec3 n){vec3 l=(viewMatrix*vec4(f.xyz,1.)).xyz-at;float d=length(l),k=1.-d/f.w;return k<=0.?vec3(0.):vec3(1.,.42,.14)*k*k*min(3.,f.w/d)*min(4.,f.w*.045)*(dot(n,l/d)*.5+.5);}`
THREE.ShaderChunk.lights_fragment_end += `\n#ifdef LAMBERT
#ifdef USE_FOG
if(mood[0].y>0.){vec3 at=cameraPosition+vFogP;if(at.y<430.)reflectedLight.directDiffuse*=1.-mood[0].y*smoothstep(mood[0].z,mood[0].w,texture2D(cover,(at.xz+vec2(${(SUN.x / SUN.y).toFixed(4)},${(SUN.z / SUN.y).toFixed(4)})*(560.-at.y)+vec2(mood[0].x,0.))/8192.).r);}
#ifndef JET
if(lamp[0].w>0.){vec3 o=cameraPosition+vFogP-lamp[0].xyz;float d=length(o),k=1.-d/lamp[0].w;if(k>0.)reflectedLight.directDiffuse+=vec3(1.,.93,.78)*k*lamp[1].w*smoothstep(.945,.985,dot(o/d,lamp[1].xyz))*diffuseColor.rgb;}
#endif
#endif
if(flare[0].w>0.)reflectedLight.directDiffuse+=flared(flare[0],-vViewPosition,normal)*diffuseColor.rgb;
if(flare[1].w>0.)reflectedLight.directDiffuse+=flared(flare[1],-vViewPosition,normal)*diffuseColor.rgb;
#ifndef JET
if(flare[2].w>0.)reflectedLight.directDiffuse+=flared(flare[2],-vViewPosition,normal)*diffuseColor.rgb*.6;
#endif
#endif
`
// The mood of the air and the land, shared by all lit things and set by air.js. Four each: cloud shadows (how far the clouds have drifted, how dark, where a cloud begins and is whole),
// [mist in the low places, how wet the streets are, lights on the water], where the jet cuts through the mist (x, y, z, how far behind it), and which way it flies
export const mood = new Float32Array(16)
THREE.ShaderLib.lambert.uniforms.mood = { value: mood }
export const cover = new THREE.DataTexture(new Uint8Array(128 * 128), 128, 128, THREE.RedFormat); cover.wrapS = cover.wrapT = THREE.RepeatWrapping; cover.minFilter = cover.magFilter = THREE.LinearFilter // where the clouds are, from above; filled in by clouds.js
cover.clone = () => cover // three.js would hand every material a copy of its own
THREE.ShaderLib.lambert.uniforms.cover = { value: cover }
export const skyUniform = { value: skyNow }
export const FOG = 125 // how high a fog bank reaches
// Sky colour doubles as fog colour, so terrain melts into the sky behind it.
export const SKY = /* glsl */`
uniform vec3 sky[19];${EARTH}
vec3 skyCol(vec3 d){
  if(moonside())d=away(d);
  float e=d.y+rise(),y=max(e,0.), s=max(dot(normalize(d.xz+1e-5),normalize(vec2(${LOW.x.toFixed(4)},${LOW.y.toFixed(4)}))),0.);
  vec3 c=mix(sky[0],sky[1],s*s*(e<0.?min(1.,dot(d.xz,d.xz)*1.3):1.)),low=c;
  c=mix(c,mix(sky[2],sky[3],s*s*s),smoothstep(.02,.3,y));
  c=mix(c,sky[4],smoothstep(.2,.75,y));
  c=pow(c,vec3(2.2));if(cameraPosition.y<1400.)return c;
  return e<0.?earth(c,d):heavens(c,pow(low,vec3(2.2)),e);
}
vec3 bank(vec3 c,vec3 d,float far){ // a colour that far away along d, seen through the fog bank: exact sums through four flat, soft mounds lying on the sea
  if(sky[14].y<.5)return c;
  float sum=0.;
  for(int i=15;i<19;i++){
    vec3 r=vec3(1./sky[i].z,1./${FOG}.,1./sky[i].z),o=(cameraPosition-vec3(sky[i].x,0.,sky[i].y))*r,e=d*r;
    float a=dot(e,e),b=dot(o,e)/a,q=(dot(o,o)-1.)/a,h=b*b-q;if(h<=0.)continue;
    h=sqrt(h);float s=max(-b-h,0.),t=min(h-b,far);if(t<=s)continue;
    vec3 p=cameraPosition+d*s; // wisps: thicker and thinner by where the look goes in
    sum+=a*((s-t)*q+(s*s-t*t)*b+(s*s*s-t*t*t)/3.)*(1.+.55*sin(p.x*.013+p.y*.05)*sin(p.z*.017-p.y*.03)+.3*sin(p.x*.041+p.z*.029));
  }
  return mix(c,pow(mix(sky[0],sky[6],.65),vec3(2.2)),1.-exp(-sum*sky[14].z));
}`
THREE.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\nvarying vec3 vFogP;\n#endif'
THREE.ShaderChunk.fog_vertex = '#ifdef USE_FOG\nvFogP=transpose(mat3(viewMatrix))*mvPosition.xyz;\n#endif'
THREE.ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG\nuniform vec3 fogColor;uniform float fogNear;uniform float fogFar;varying vec3 vFogP;${SKY}\n#endif`
THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
float fogD=length(vFogP);
gl_FragColor.rgb=mix(gl_FragColor.rgb,sky[5],smoothstep(300.,1900.,fogD)*.42); // violet air before the sky takes over
if(fogD>fogNear)gl_FragColor.rgb=mix(gl_FragColor.rgb,skyCol(vFogP/fogD),smoothstep(fogNear,fogFar,fogD)); // what is close by need not know the sky
#ifdef LAMBERT
if(mood[1].x>0.){ // mist that lies in the low places: thinner with every bit of height, summed along the way to here
  float a=cameraPosition.y/24.,b=a+vFogP.y/24.,d=b-a,sum=(abs(d)<.01?exp(-a):(exp(-a)-exp(-b))/d)*fogD*smoothstep(0.,420.,fogD);
  if(sum>.5){vec3 at=cameraPosition+vFogP,o=at-mood[2].xyz;sum*=(at.y<.5?.4:1.)*(.75+.45*sin(at.x*.011+at.z*.004)*sin(at.z*.013-at.x*.003));
    if(mood[2].w>0.){float back=clamp(-dot(o,mood[3].xyz),0.,mood[2].w);sum*=mix(smoothstep(12.,46.,length((o+mood[3].xyz*back).xz)),1.,back/mood[2].w);} // where a low jet has just been it is gone
    gl_FragColor.rgb=mix(gl_FragColor.rgb,pow(mix(sky[0],sky[6],.6),vec3(2.2)),1.-exp(-sum*mood[1].x));}
}
#endif
gl_FragColor.rgb=bank(gl_FragColor.rgb,vFogP/fogD,fogD);
#endif`

// Sampled from the reference art, plus a few saturated leaf, sea and fire tones
const PALETTE = `f9f4f3 dbd2d0 e9c49b cfada1 6e9eab d18f67 a1c0c6 906752 9f8178 b39ca5 4d7792 cf604e b36852 834c4c 8b8396 817275 686077
5f6367 585269 4c495d 4a3b53 375982 a54d45 664f53 78605b 713649 8b403f 65364d 583652 713a30 5b393f 3f3958 32496e 39395a 303e4b 333045 482c28 242133 1d1a2c 110f1c
f3e4cf f5d6a1 cbd5db eecd9a e7c499 e6c8b2 d5b19f dfb893 d7b5ad ceb084 9eb6bc cea9a8 c19da5 bfa873 c48661 b295a7 b4998e a79071 a089a4 9d8887 7197a5 9380a1 9f7960 b16152
958076 857695 8c6555 6f6e84 507392 55597a 425f85 964748 743a45 4e4e6a 34507a 3b436d 273663 2a3d6b 202f5b 1c2850 181d39
c4402f d9542f 8f2a30 e08a35 d9a93c 7d8a4a 5a6b3f 3d5443 2e4a48 4fa0ae 7cc7c4 2f6f96 b0a45c e0603c f08a50 ffe9a0 fffdf5 c5cad6 8f95ab 5d6280
fcc566 f8b552 f2a24c f6d08c eebb7a e8a566 dc9058
5a7a40 6d8a45 7d9a4a a8a9b8 8fae56 e89aae f2bcc6 5fd8a0 3f9a80 2c5f62 6a4a9a 2f6ff0 6ab0ff`.split(/\s+/).map(h => [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16)))
const LUT = 48 // nearest-palette lookup cube, so the screen pass costs one texture read
const cube = new Uint8Array(LUT ** 3 * 4), flat = new Float64Array(PALETTE.flat()) // one plain list: this runs 20 million times while the game starts
for (let b = 0, n = 0; b < LUT; b++) for (let g = 0; g < LUT; g++) for (let r = 0; r < LUT; r++, n += 4) {
  const k = 255 / (LUT - 1), R = r * k, G = g * k, B = b * k; let best = 1e9, o = 0
  for (let i = 0; i < flat.length; i += 3) { const x = R - flat[i], y = G - flat[i + 1], z = B - flat[i + 2], m = x * x + 1.6 * y * y + .8 * z * z; if (m < best) { best = m; o = i } }
  cube[n] = flat[o]; cube[n + 1] = flat[o + 1]; cube[n + 2] = flat[o + 2]; cube[n + 3] = 255
}
const lut = new THREE.Data3DTexture(cube, LUT, LUT, LUT); lut.needsUpdate = true

export const canvas = document.getElementById('gl')
export const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, depth: false, powerPreference: 'high-performance' })
renderer.setPixelRatio(1)
renderer.setSize(W, H, false)
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.BasicShadowMap
renderer.setOpaqueSort((a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || a.z - b.z || a.id - b.id) // nearest first, so that a hill or a house hides what is behind it before that is painted. three.js sorts by material before it looks at the distance
{ // colours written into the shaders are worked out here, once, and not by every browser that builds them
  const gl = renderer.getContext(), source = gl.shaderSource
  gl.shaderSource = (s, text) => source.call(gl, s, text.replace(/hex\(0x([0-9a-f]{6})\)/g, (_, h) => `vec3(${[0, 2, 4].map(i => ((parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2).toFixed(7))})`))
}

export const scene = new THREE.Scene()
scene.updateMatrixWorld = force => { for (const o of scene.children) o.visible ? o.updateMatrixWorld(force) : o.updateWorldMatrix(false, false) } // parts of what is hidden can wait
export const DEEP = new THREE.MeshDepthMaterial() // shadows of coloured copies. Sharing one material with single objects makes three.js look its shader up again at every change between them
scene.fog = new THREE.Fog(0xffffff, 500, 2750)
export const camera = new THREE.PerspectiveCamera(55, W / H, 1, 4000)

const sun = new THREE.DirectionalLight(0xffdcb4, 3.3)
sun.castShadow = true
sun.shadow.mapSize.set(2048, 2048)
sun.shadow.bias = -0.0008
Object.assign(sun.shadow.camera, { left: -420, right: 420, top: 420, bottom: -420, near: 10, far: 2600 })
const air = new THREE.HemisphereLight()
scene.add(sun, sun.target, air)
export const lights = { sun, air } // planet.js colours them for its world
export const clock = { t: 0, dark: 0, dim: 1, storm: 0 } // storm: 0 to 1, set by storm.js; seconds since golden hour began; dark: how lit up lamps are; dim: how much light smoke catches
const mixed = new THREE.Color()
export function setClock(t) {
  t = clock.t = (t % DAY + DAY) % DAY
  let i = 0; while (t >= TIMES[i + 1][0]) i++
  const [t0, a, sun0, moon0] = TIMES[i], [t1, b, sun1, moon1] = TIMES[i + 1], A = LOOKS[a], B = LOOKS[b], k = (t - t0) / (t1 - t0), mix = (x, y) => x + (y - x) * k
  for (let j = 0; j < 30; j++) skyNow[j] = mix(A.sky[j], B.sky[j])
  const w = clock.storm; if (w) for (let j = 0; j < 30; j += 3) { const g = (skyNow[j] + skyNow[j + 1] + skyNow[j + 2]) / 3 * .62; for (let c = 0; c < 3; c++) skyNow[j + c] += (g * (.9 + c * .1) - skyNow[j + c]) * w * .8 }
  for (const [at, y] of [[30, mix(sun0, sun1)], [33, clock.moonless ? -2 : mix(moon0, moon1)]]) { const l = Math.hypot(1, y); skyNow[at] = LOW.x / l; skyNow[at + 1] = y / l; skyNow[at + 2] = LOW.y / l }
  const out = aloft(camera.position.y) ? 1 : THREE.MathUtils.smoothstep(camera.position.y, 125000, 290000) // on the way to the moon there is no night, and the sun moves to where the light up there comes from
  if (out) { const a = aloft(camera.position.y) ? 1.326 * (1 - THREE.MathUtils.smoothstep(camera.position.y - MOON, 3000, 90000)) : 0, y = Math.sin(a) * SUN.z - Math.cos(a) * SUN.y, z = -Math.sin(a) * SUN.y - Math.cos(a) * SUN.z /* away() in space.js */; skyNow[30] += (SUN.x - skyNow[30]) * out; skyNow[31] += (y - skyNow[31]) * out; skyNow[32] += (z - skyNow[32]) * out; const l = Math.hypot(skyNow[30], skyNow[31], skyNow[32]); for (let j = 30; j < 33; j++) skyNow[j] /= l }
  skyNow[38] = w; skyNow[36] = clock.dark = mix(A.dark, B.dark) * (1 - out); skyNow[37] = clock.dim = mix(A.dim, B.dim)
  const [s0, si, h0, g0, hi] = A.light, [s1, sj, h1, g1, hj] = B.light
  sun.color.set(s0).lerp(mixed.set(s1), k); sun.intensity = mix(si, sj) * (1 - w * .7); air.color.set(h0).lerp(mixed.set(h1), k); air.groundColor.set(g0).lerp(mixed.set(g1), k); air.intensity = mix(hi, hj) * (1 - w * .15)
  const o = THREE.MathUtils.smoothstep(camera.position.y, 5000, 26000) * (1 - clock.dark * .8); if (o) { sun.color.lerp(mixed.set(0xfffcf4), o); air.color.lerp(mixed.set(0xb4bed2), o); air.groundColor.lerp(mixed.set(0x5a6680), o); sun.intensity += (3.7 - sun.intensity) * o; air.intensity += (1.5 + out * .9 - air.intensity) * o } // no air to colour the light: out there white is white
}
setClock(0)
export function aimSun(c, half = 420) { // half: how far the shadow map reaches, small for close-ups
  const k = sun.shadow.camera; if (k.right !== half) { k.left = k.bottom = -half; k.right = k.top = half; k.updateProjectionMatrix() }
  const s = half / 13 // move in coarse steps so shadow edges do not crawl, and what the land casts can be kept in between, see world.js
  sun.target.position.set(Math.round(c.x / s) * s, Math.round(c.y / s) * s, Math.round(c.z / s) * s)
  sun.position.copy(sun.target.position).addScaledVector(SUN, 1300)
}

export const skyTime = { value: 0 }
// What a far world looks like, shared by all that draws it. trip: 0 to 1, on the way there from the moon. on: it is there. folk: people live there. sea: how high it stands, how much it glows, time, how white the poles are. state: hollow or not, inside or not. thick: its air. See worlds.js
export const far = { folk: { value: 0 }, seed: { value: 0 }, slots: { value: new THREE.Vector4() }, mist: { value: new THREE.Vector4() }, tint: { value: [0, 0, 0, 0].map(() => new THREE.Color()) }, sea: { value: new THREE.Vector4() }, state: { value: new THREE.Vector2() }, seaTone: { value: new THREE.Color() }, light: { value: new THREE.Vector4() }, dye: { value: new THREE.Vector4(1, 1, 1, 0) }, sunTone: { value: new THREE.Vector4(1, 1, 1, 0) }, twin: { value: new THREE.Vector4() }, trip: { value: 0 }, back: { value: 0 }, on: { value: 0 }, thick: { value: 0 }, dive: { value: 0 }, beam: { value: new THREE.Vector4() }, beamAt: { value: new THREE.Vector3() } }
// Everything that draws far ground is built for one world at a time, with its four grounds and its shape written in. For all fifteen at once Windows needs minutes, and Chrome gives up before that. No loops round land() or tone() either, for the same reason: lost.mjs watches both
export const shapeOf = c => ({ SLOTS: `ivec4(${c.ground})`, SHAPE: (c.isles ? 2 : +!!c.hollow) + '.' })
export const curtains = { value: 3 } // of the northern lights. One in power saver
const dome = deep => new THREE.ShaderMaterial({ defines: deep ? shapeOf(WORLDS[1]) : {},
  side: THREE.BackSide, depthWrite: false, // as far away as can be, and drawn once the land is there: only what shows of it is worked out
  vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w;}',
  uniforms: { time: skyTime, sky: skyUniform, spot: { value: spot }, curtains, ...far },
  fragmentShader: `varying vec3 d;uniform float time;uniform int curtains;${NOISE}${deep ? SKY.replace('/100800.', '/(100800.-52000.*smoothstep(300000.,420000.,p.y))') : SKY}${PITTED}${REGOLITH}${deep ? TERRAIN + GROUND + AIRY + GLOBE + HEAVENS + INSIDE + 'uniform float trip,on;' : 'uniform float on;uniform vec3 tint[4];'}
  void main(){
    vec3 v=normalize(d),n=v,c=on>.5?vec3(.006,.005,.012):skyCol(v);${deep ? 'c=mix(c,vec3(.006,.005,.012),trip);' : ''}if(moonside())n=away(n);float s=dot(n,sky[10]),mo=dot(n,sky[11]),dark=sky[12].x,E=on>.5?1.:n.y+rise(),away=smoothstep(9000.,24000.,cameraPosition.y),night=max(dark,away);
    float open=E*max(1.,eye().y/100000.);
    if(night>.05&&open>.02){ // stars: one here and there in a grid, each about a pixel. Out there they show by day
      vec3 m=abs(n);vec2 g=(m.y>max(m.x,m.z)?n.xz/n.y:m.x>m.z?n.yz/n.x+7.:n.xy/n.z+3.)*85.;float h=hs(floor(g));
      if(h>.955&&length(fract(g)-.5)<.24)c=mix(c,mix(hex(0x7197a5),hex(0xfffdf5),step(.985,h)),night*smoothstep(.02,.2+away*.1,open));
    }
    if(sky[14].x*dark>.01&&n.y>.02){ // northern lights: three curtains of rays, opposite where the sun went down
      float az=atan(n.x*${LOW.y.toFixed(4)}-n.z*${LOW.x.toFixed(4)},-dot(n.xz,vec2(${LOW.x.toFixed(4)},${LOW.y.toFixed(4)}))),show=sky[14].x*dark*smoothstep(2.6,1.3,abs(az));
      if(show>0.)for(int i=0;i<curtains;i++){
        float k=float(i),w=az*(1.6+k*.5)+k*2.1,y=n.y-(.05+.06*k+.03*sin(w*2.+time*.06+k)+.04*vn(vec2(w*4.,time*.09+k*7.)));
        c+=mix(hex(0x5fd8a0),hex(0x6a4a9a),smoothstep(.03,.2,y))*show*1.25*smoothstep(-.012,.015,y)*exp(-max(y,0.)*(8.-k))*(.25+.75*vn(vec2(w*34.-time*.3,k*5.+time*.15)));
      }
    }
    // Brushed cirrus: noise stretched along one wind direction on a flat cloud deck
    vec2 p=n.xz/(max(n.y,0.)+.1);p=mat2(.88,.47,-.47,.88)*p;p.x+=time*.004;
    float a=vn(vec2(p.x*.5,p.y*5.))*.55+vn(vec2(p.x*1.1+7.,p.y*13.))*.3+vn(vec2(p.x*2.6,p.y*31.))*.15;
    float m=vn(p*.55+3.)*.35,q=a+m-.17,up=smoothstep(.03,.16,n.y)*(1.-smoothstep(2500.,7000.,cameraPosition.y));
    vec3 lit=pow(mix(sky[6],sky[7],smoothstep(.2,.95,max(s,mo*dark))),vec3(2.2)),dim=pow(mix(sky[8],sky[9],smoothstep(.1,.9,s)),vec3(2.2));
    c=mix(c,dim,smoothstep(.47,.4,q)*up*.55);
    c=mix(c,lit,smoothstep(.54,.6,q)*up*.8);
    c=mix(c,mix(lit,hex(0xf3e4cf),.6*(1.-dark)),smoothstep(.66,.69,q)*up*.8);
    float up2=smoothstep(-.02,.0,E);
    if(away<.5)c=mix(c,hex(0x55597a),smoothstep(.985,.9985,mo)*.6*dark);
    if(mo>.9986&&E>0.&&away<.5)c=vn(n.xy*70.+3.)>.62?hex(0xc5cad6):hex(0xfffdf5);
    c=mix(c,hex(0xf5d6a1),smoothstep(.985,.9925,s)*.9*up2);
    ${deep ? 'if(on>.5)c*=mix(vec3(1.),sunTone.rgb,smoothstep(.98,.99,s));' : ''}if(s>.9938&&E>0.)c=n.y>.128||away>.5?hex(0xfffdf5)${deep ? '*mix(vec3(1.),sunTone.rgb,on)' : ''}:mix(hex(0xf9ecd0),hex(0xf5d6a1),step(.5,fract(n.y*85.))*.6);
    ${deep ? `vec3 at=vec3(cameraPosition.x,cameraPosition.y-400000.+back,cameraPosition.z);
    bool far_=on>.5&&on<1.5,in_=SHAPE>.5&&far_&&state.y>.5,deck=far_&&!in_&&slots.x==10&&at.y<0.,ball=far_&&!in_&&!deck,trip_=on<=.5&&trip>0.; // globe(), heavens() and inside() are called from one place each: every call written here is a whole copy for the browser to build
    if(ball||trip_)c=mix(c,globe(c,ball?v:vec3(v.x,-v.yz),ball?at:vec3(at.x,400000.-at.y,-at.z)),ball?1.:trip);
    if(deck)c=mix(airy(v),mist.rgb,min(1.,.3-at.y/300.)*step(-.9,v.y));
    if(ball){float b=(60000.+at.y)*v.y;if(b>0.||b*b<at.y*(120000.+at.y))c=mix(c,airy(v),veil(at.y,max(v.y,0.)));else if(at.y<2900.)c=mix(c,airy(vec3(v.x,0.,v.z)),veil(at.y,v.y));}
    if(in_&&SHAPE>1.5)c=mix(c,airy(v),veil(at.y+2200.,max(v.y,0.)));
    if(in_&&SHAPE>1.5||ball&&sunTone.a+light.y+twin.a+dye.a>0.)c=heavens(c,v,at,time);
    if(in_)c=inside(c,v,at,time);
    if(on<=.5){c=moonball(c,v,at);}` : `if(cameraPosition.y>12000.&&on<1.5){bool m=moonside();vec3 q=vec3(cameraPosition.x,m?cameraPosition.y-400000.+back:500000.-cameraPosition.y,m?cameraPosition.z:-cameraPosition.z);vec3 b=moonball(c,m?v:vec3(v.x,-v.yz),q);if(on>.5&&b!=c)b=mix(tint[0],tint[1],min(1.,dot(b,vec3(.6))));c=mix(c,b,smoothstep(12000.,30000.,cameraPosition.y));}`} // the moon you can fly to, or the world past it
    gl_FragColor=vec4(bank(mix(c,skyCol(v),sky[12].z*.95*(1.-away)),v,3000.),1.);}`, // a storm hides the sun and everything else up there
})
const near_ = dome(false), deep_ = dome(true), sky = new THREE.Mesh(new THREE.SphereGeometry(3000, 24, 16), near_)
// The far sky takes seconds to build, so it is built in the background, and until it is there the near one stands in. Drawing with it any sooner makes the browser wait, and one that waits too long throws the whole picture away
let asked = false, built = false
const build = o => { renderer.setRenderTarget(target); renderer.compile(o, camera, scene); renderer.setRenderTarget(null) }
export const warmDeep = () => { if (asked) return; asked = true; const m = sky.material; sky.material = deep_; build(sky); sky.material = m }
let sooner = [], next = ''
export function foresee(c, meshes) { // where somebody is going next: built on the way, so it is there when they are
  const d = shapeOf(c), k = d.SLOTS + d.SHAPE; if (k === next) return; next = k
  const old = sooner; sooner = [[sky, deep_], ...meshes.map(o => [o, o.material])].map(([o, m]) => { const was = o.material, n = m.clone(); Object.assign(n.defines, d); o.material = n; build(o); o.material = was; return n }); old.forEach(m => m.dispose()) // the same words make the same program, so shape() finds these ready
}
export function shape(c, meshes) { // before anybody gets there. It is built in the background, see isBuilt
  const d = shapeOf(c); if (deep_.defines.SLOTS === d.SLOTS && deep_.defines.SHAPE === d.SHAPE) return
  for (const m of [deep_, ...meshes.map(o => o.material)]) { Object.assign(m.defines, d); m.needsUpdate = true } sky.material = near_; asked = built = false; warmDeep(); meshes.forEach(build)
}
export const isBuilt = m => !!renderer.properties.get(m).currentProgram?.isReady() // drawing with one that is not makes the browser wait for it, with everything standing still
const ready = () => built ||= isBuilt(deep_)
export const deepen = on => { if (on) warmDeep(); const m = on && ready() ? deep_ : near_; if (sky.material !== m) sky.material = m }
// The graphics card let go of the game: every shader is gone. All are asked for again at once, and the game rests until they are there
let gone = 0, first = true
export const rest = () => { gone = performance.now() } // also right at the start: the menu can be used while the shaders are still being built, instead of everything standing still
canvas.addEventListener('webglcontextlost', () => { gone = performance.now() })
canvas.addEventListener('webglcontextrestored', () => { asked = built = false; warm() })
export const resting = () => { if (!gone) return false; const s = (performance.now() - gone) / 1000; if (renderer.getContext().isContextLost() || s < 90 && !renderer.info.programs.every(p => p.isReady())) return true; gone = 0; window.note?.((first ? 'first picture' : 'picture back') + ' after ' + s.toFixed(1) + 's'); first = false; return false }
sky.renderOrder = .5 // after the world, before everything that is painted over it (1 and up)
sky.frustumCulled = false
scene.add(sky)

const target = new THREE.WebGLRenderTarget(W, H, {
  type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter,
})
export const heat = [0, 0].map(() => new THREE.Vector4()), shaft = new THREE.Vector4() // on the screen, set by air.js: hot air (x, y, how wide, how many pixels it bends) and the low sun (x, y, how strong, how much it glints in the lens)
export const grit = { value: new THREE.Vector3() } // z: how hard a solar storm blows. x: how hard things are, which takes colour and light out of the picture. y: how much radiation snows on it. Set in main.js and gale.js
const post = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false,
  uniforms: {
    t: { value: target.texture },
    lut: { value: lut }, time: skyTime, heat: { value: heat }, shaft: { value: shaft }, grit,
  },
  vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `precision highp sampler3D;uniform sampler2D t;uniform sampler3D lut;uniform float time;uniform vec4 heat[2],shaft;uniform vec3 grit;${NOISE}
  vec2 bend(vec4 h){vec2 d=(gl_FragCoord.xy-h.xy)/h.z;float k=1.-dot(d,d);return k>0.?h.w*k*vec2(sin(gl_FragCoord.y*.7+time*23.)+sin(gl_FragCoord.y*.31-time*17.),.6*sin(gl_FragCoord.x*.6+time*19.)):vec2(0.);}
  float jet(ivec2 p){return step(abs(texelFetch(t,clamp(p,ivec2(0),textureSize(t,0)-1),0).a-.5),.02);} // jet and missiles write alpha .5
  void main(){
    ivec2 p=ivec2(gl_FragCoord.xy);
    if(heat[0].w+heat[1].w>0.){vec2 o=vec2(0.);if(heat[0].w>0.)o+=bend(heat[0]);if(heat[1].w>0.)o+=bend(heat[1]);if(o!=vec2(0.)&&jet(p)<.5){ivec2 q=clamp(p+ivec2(floor(o+.5)),ivec2(0),textureSize(t,0)-1);if(jet(q)<.5)p=q;}}
    vec3 c=pow(clamp(texelFetch(t,p,0).rgb,0.,1.),vec3(1./2.2));
    if(shaft.z>0.){ // the low sun: how much of the bright sky round it this ray gets past the hills, the houses and the clouds
      vec2 s=gl_FragCoord.xy-shaft.xy;float l=length(s),open=0.;s/=max(l,1.);
      if(l<460.){for(int i=0;i<6;i++){float r=(float(i)+bayer(gl_FragCoord.xy))*13.;vec3 x=texelFetch(t,clamp(ivec2(shaft.xy+s*r),ivec2(0),textureSize(t,0)-1),0).rgb;open+=smoothstep(.45,.8,dot(x,vec3(.3,.6,.1)));}
        c+=vec3(1.,.72,.4)*shaft.z*open/6.*(1.-l/460.)*smoothstep(8.,70.,l);}
    }
    if(shaft.w>0.&&jet(ivec2(gl_FragCoord.xy))<.5){ // the sun has just come into the picture: a thin streak and two faint rings on the far side of the middle, gone in a second. Nothing if something stands in front of it
      vec3 x=texelFetch(t,clamp(ivec2(shaft.xy),ivec2(0),textureSize(t,0)-1),0).rgb;float open=smoothstep(.6,.85,dot(x,vec3(.3,.6,.1)))*shaft.w;
      if(open>0.){vec2 m=vec2(textureSize(t,0))*.5,o=gl_FragCoord.xy-shaft.xy,q=m-shaft.xy;float a=length(gl_FragCoord.xy-shaft.xy-q*1.35),b=length(gl_FragCoord.xy-shaft.xy-q*1.75);
        c+=open*(vec3(1.,.86,.6)*.5*smoothstep(1.6,.4,abs(o.y))*max(0.,1.-abs(o.x)/190.)+vec3(.9,.5,.25)*.13*step(a,15.)+vec3(.3,.7,.65)*.14*(step(b,27.)-step(b,22.)*.6));}
    }
    p=ivec2(gl_FragCoord.xy);if(jet(p)<.5&&jet(p+ivec2(1,0))+jet(p-ivec2(1,0))+jet(p+ivec2(0,1))+jet(p-ivec2(0,1))>0.)c=vec3(.08,.07,.13);
    if(grit.x>0.){vec2 e=gl_FragCoord.xy/vec2(textureSize(t,0))-.5;vec3 h=mix(vec3(dot(c,vec3(.3,.59,.11))),c,.72);h=mix(h,h*h*(3.-2.*h),.8)*(1.-.75*smoothstep(.2,.55,dot(e,e)));c=mix(c,h,grit.x);}
    if(grit.z>0.&&jet(p)<.5){vec2 q=gl_FragCoord.xy;float n=vn(q*vec2(.004,.028)+vec2(-time*1.9,q.x*.004))*.6+vn(q*vec2(.012,.09)+vec2(-time*4.3,q.x*.012))*.4;c+=grit.z*(1.-c)*smoothstep(.42,.85,n)*mix(vec3(.5,.14,.08),vec3(.95,.5,.2),smoothstep(.62,.8,n));} // burning gas, thin enough to see through
    if(grit.y>0.){vec2 q=floor(gl_FragCoord.xy/vec2(hs(floor(gl_FragCoord.yy/9.))>.7?4.:1.,1.));if(hs(q+floor(mod(time,50.)*20.)*vec2(17.,31.))>1.-grit.y*.02)c=vec3(1.);}
    c+=(bayer(gl_FragCoord.xy)-.5)*.034;
    gl_FragColor=vec4(texelFetch(lut,ivec3(clamp(c,0.,1.)*${LUT - 1}.+.5),0).rgb,1.);
  }`,
}))
post.frustumCulled = false
const postScene = new THREE.Scene().add(post)

export function resize(w, h) {
  const s = h > w ? w / 360 : Math.min(w / 640, h / 360)
  W = Math.min(1280, Math.round(w / s)); H = Math.min(900, Math.round(h / s))
  renderer.setSize(W, H, false); target.setSize(W, H); camera.aspect = W / H
}

export const passes = [] // drawn before the picture itself, each given the level of detail
export const stats = { calls: 0, triangles: 0 }
export const warm = () => { renderer.setRenderTarget(target); renderer.compile(scene, camera); renderer.setRenderTarget(null); renderer.compile(postScene, camera); for (const f of early) f() } // build every shader up front, so the first explosion does not stutter
export const early = [] // what else has shaders to build
let odd = false
export const shade = { on: false } // up in space only the station has shadows
renderer.shadowMap.autoUpdate = false
export function render(level = 0) { // level: detail, 0 is full
  odd = !odd; renderer.shadowMap.needsUpdate = (camera.position.distanceTo(sun.target.position) < 2400 || shade.on) && // further away the haze has swallowed them
    (level < 1 || odd) // redrawing the shadows is about half of all the drawing, so phones do it every other frame
  const size = level > 1 ? 1024 : 2048; if (sun.shadow.mapSize.x !== size) { sun.shadow.mapSize.set(size, size); sun.shadow.map?.dispose(); sun.shadow.map = null; renderer.shadowMap.needsUpdate = true }
  sky.position.copy(camera.position)
  for (const p of passes) p(level)
  renderer.setRenderTarget(target)
  renderer.render(scene, camera)
  const gl = renderer.getContext(); gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.DEPTH_ATTACHMENT]) // nobody reads the distances again, so a phone need not write them to memory
  stats.calls = renderer.info.render.calls; stats.triangles = renderer.info.render.triangles
  renderer.setRenderTarget(null)
  renderer.render(postScene, camera)
}
