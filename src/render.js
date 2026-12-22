import * as THREE from 'three'
export let W = 640, H = 360 // the picture takes the shape of the screen: at least 640x360, or 360 wide on an upright phone
export const SUN = new THREE.Vector3(-0.62, 0.46, -0.5).normalize()

const SUN_DISC = new THREE.Vector3(-0.5, 0.15, -0.86).normalize() // drawn lower than the light, for a sunset with readable shadows
export const NOISE = /* glsl */`
float hs(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
vec3 hex(int c){return pow(vec3((c>>16)&255,(c>>8)&255,c&255)/255.,vec3(2.2));}
float bayer(vec2 f){ivec2 p=ivec2(f);int x=p.x&3,y=p.y&3,q=x^y;return float(((q&1)<<3)|((y&1)<<2)|(q&2)|((y&2)>>1))/16.+.03;}`
// Sky colour doubles as fog colour, so terrain melts into the sky behind it.
export const SKY = /* glsl */`
vec3 skyCol(vec3 d){
  float y=max(d.y,0.), s=max(dot(normalize(d.xz+1e-5),normalize(vec2(${SUN_DISC.x.toFixed(4)},${SUN_DISC.z.toFixed(4)}))),0.);
  vec3 c=mix(vec3(.80,.68,.72),vec3(.97,.83,.60),s*s);
  c=mix(c,mix(vec3(.66,.56,.70),vec3(.86,.72,.66),s*s*s),smoothstep(.02,.3,y));
  c=mix(c,vec3(.46,.42,.64),smoothstep(.2,.75,y));
  return pow(c,vec3(2.2));
}`
THREE.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\nvarying vec3 vFogP;\n#endif'
THREE.ShaderChunk.fog_vertex = '#ifdef USE_FOG\nvFogP=transpose(mat3(viewMatrix))*mvPosition.xyz;\n#endif'
THREE.ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG\nuniform vec3 fogColor;uniform float fogNear;uniform float fogFar;varying vec3 vFogP;${SKY}\n#endif`
THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
float fogD=length(vFogP);
gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.30,.24,.42),smoothstep(300.,1900.,fogD)*.42); // violet air before the sky takes over
gl_FragColor.rgb=mix(gl_FragColor.rgb,skyCol(vFogP/fogD),smoothstep(fogNear,fogFar,fogD));
#endif`

// Sampled from the reference art, plus a few saturated leaf, sea and fire tones
const PALETTE = `f9f4f3 dbd2d0 e9c49b cfada1 6e9eab d18f67 a1c0c6 906752 9f8178 b39ca5 4d7792 cf604e b36852 834c4c 8b8396 817275 686077
5f6367 585269 4c495d 4a3b53 375982 a54d45 664f53 78605b 713649 8b403f 65364d 583652 713a30 5b393f 3f3958 32496e 39395a 303e4b 333045 482c28 242133 1d1a2c 110f1c
f3e4cf f5d6a1 cbd5db eecd9a e7c499 e6c8b2 d5b19f dfb893 d7b5ad ceb084 9eb6bc cea9a8 c19da5 bfa873 c48661 b295a7 b4998e a79071 a089a4 9d8887 7197a5 9380a1 9f7960 b16152
958076 857695 8c6555 6f6e84 507392 55597a 425f85 964748 743a45 4e4e6a 34507a 3b436d 273663 2a3d6b 202f5b 1c2850 181d39
c4402f d9542f 8f2a30 e08a35 d9a93c 7d8a4a 5a6b3f 3d5443 2e4a48 4fa0ae 7cc7c4 2f6f96 b0a45c e0603c f08a50 ffe9a0 fffdf5 c5cad6 8f95ab 5d6280`.split(/\s+/).map(h => [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16)))
const LUT = 48 // nearest-palette lookup cube, so the screen pass costs one texture read
const cube = new Uint8Array(LUT ** 3 * 4)
for (let b = 0, n = 0; b < LUT; b++) for (let g = 0; g < LUT; g++) for (let r = 0; r < LUT; r++, n += 4) {
  const k = 255 / (LUT - 1); let best = 1e9, o
  for (const p of PALETTE) { const x = r * k - p[0], y = g * k - p[1], z = b * k - p[2], m = x * x + 1.6 * y * y + .8 * z * z; if (m < best) { best = m; o = p } }
  cube.set(o, n); cube[n + 3] = 255
}
const lut = new THREE.Data3DTexture(cube, LUT, LUT, LUT); lut.needsUpdate = true

export const canvas = document.getElementById('gl')
export const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' })
renderer.setPixelRatio(1)
renderer.setSize(W, H, false)
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.BasicShadowMap

export const scene = new THREE.Scene()
scene.fog = new THREE.Fog(0xffffff, 500, 2750)
export const camera = new THREE.PerspectiveCamera(55, W / H, 1, 4000)

const sun = new THREE.DirectionalLight(0xffdcb4, 3.3)
sun.castShadow = true
sun.shadow.mapSize.set(2048, 2048)
sun.shadow.bias = -0.002
Object.assign(sun.shadow.camera, { left: -420, right: 420, top: 420, bottom: -420, near: 10, far: 2600 })
scene.add(sun, sun.target, new THREE.HemisphereLight(0xb9b0dc, 0x8a7080, 2.1))
export function aimSun(c, half = 420) { // half: how far the shadow map reaches, small for close-ups
  const k = sun.shadow.camera; if (k.right !== half) { k.left = k.bottom = -half; k.right = k.top = half; k.updateProjectionMatrix() }
  const s = half / 1024 * 16 // move in coarse steps so shadow edges do not crawl
  sun.target.position.set(Math.round(c.x / s) * s, Math.round(c.y / s) * s, Math.round(c.z / s) * s)
  sun.position.copy(sun.target.position).addScaledVector(SUN, 1300)
}

export const skyTime = { value: 0 }
const sky = new THREE.Mesh(new THREE.SphereGeometry(3000, 24, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, depthTest: false,
  vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  uniforms: { time: skyTime },
  fragmentShader: `varying vec3 d;uniform float time;${NOISE}${SKY}
  void main(){
    vec3 n=normalize(d),c=skyCol(n);float s=dot(n,vec3(${SUN_DISC.toArray().map(x => x.toFixed(4))}));
    // Brushed cirrus: noise stretched along one wind direction on a flat cloud deck
    vec2 p=n.xz/(max(n.y,0.)+.1);p=mat2(.88,.47,-.47,.88)*p;p.x+=time*.004;
    float a=vn(vec2(p.x*.5,p.y*5.))*.55+vn(vec2(p.x*1.1+7.,p.y*13.))*.3+vn(vec2(p.x*2.6,p.y*31.))*.15;
    float m=vn(p*.55+3.)*.35,q=a+m-.17,up=smoothstep(.03,.16,n.y);
    vec3 lit=mix(hex(0xdfb8a8),hex(0xf5d6a1),smoothstep(.2,.95,s)),dim=mix(hex(0x8a78a0),hex(0xc19da5),smoothstep(.1,.9,s));
    c=mix(c,dim,smoothstep(.47,.4,q)*up*.55);
    c=mix(c,lit,smoothstep(.54,.6,q)*up*.8);
    c=mix(c,mix(lit,hex(0xf3e4cf),.6),smoothstep(.66,.69,q)*up*.8);
    c=mix(c,hex(0xf5d6a1),smoothstep(.985,.9925,s)*.9);
    if(s>.9938)c=n.y>.128?hex(0xfffdf5):mix(hex(0xf9ecd0),hex(0xf5d6a1),step(.5,fract(n.y*85.))*.6);
    gl_FragColor=vec4(c,1.);}`,
}))
sky.renderOrder = -10
sky.frustumCulled = false
scene.add(sky)

const target = new THREE.WebGLRenderTarget(W, H, {
  type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter,
})
const post = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false,
  uniforms: {
    t: { value: target.texture },
    lut: { value: lut },
  },
  vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `precision highp sampler3D;uniform sampler2D t;uniform sampler3D lut;${NOISE}
  float jet(ivec2 p){return step(abs(texelFetch(t,clamp(p,ivec2(0),textureSize(t,0)-1),0).a-.5),.02);} // jet and missiles write alpha .5
  void main(){
    ivec2 p=ivec2(gl_FragCoord.xy);
    vec3 c=pow(clamp(texelFetch(t,p,0).rgb,0.,1.),vec3(1./2.2));
    if(jet(p)<.5&&jet(p+ivec2(1,0))+jet(p-ivec2(1,0))+jet(p+ivec2(0,1))+jet(p-ivec2(0,1))>0.)c=vec3(.08,.07,.13);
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

export const stats = { calls: 0, triangles: 0 }
export function render() {
  sky.position.copy(camera.position)
  renderer.setRenderTarget(target)
  renderer.render(scene, camera)
  stats.calls = renderer.info.render.calls; stats.triangles = renderer.info.render.triangles
  renderer.setRenderTarget(null)
  renderer.render(postScene, camera)
}
