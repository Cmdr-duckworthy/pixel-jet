import { MOON, SPLIT, lunar } from './lunar.js'
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { renderer, canvas, scene, DEEP, NOISE, skyTime, clock, skyUniform, lights } from './render.js'
import { season, setSeason } from './season.js'
import { height, hash, noise, forest, leaf, cityDist, baseDist, strip, deck, CITY, CITIES, BASE, SPAN, FLAK, VOLCANO, clamp, ss } from './height.js'
import { life, lifeAt } from './life.js'
import { railNear } from './rail.js'
import { sites, planted, cleared } from './farms.js'
import { BORES, BORE, bored, digs } from './racemap.js'
import { hamlet, pointsNear, grade, clear, ready } from './roads.js'

export const SIZE = 480, CELL = 16, N = SIZE / CELL, N1 = N + 1, RADIUS = 6
export const BW = 14, BH = 12 // building block footprint and storey height
export const gust = { value: [new THREE.Vector4(), new THREE.Vector4()] } // where this player's jet is and how strong its wind, then which way it flies and how far that is faded in; set by wash.js
const time = skyTime, M = N1 + 2, at2 = (i, j) => (j + 1) * M + i + 1 // height grid has a one-vertex border for smooth normals
const GLSL = NOISE + `
vec3 leafCol(float h){vec3 c=mix(hex(0x5a6b3f),hex(0xc08a30),smoothstep(.24,.36,h));c=mix(c,hex(0xcc622c),smoothstep(.42,.52,h));return mix(c,hex(0xb0382e),smoothstep(.58,.7,h));}`
const STREAK = `
float streak(vec2 p,vec2 to,float wide){ // light from over there on the water here: only between it and whoever looks, broken into columns
  vec2 e=cameraPosition.xz,a=to-e;float l=length(a);a/=l;vec2 o=p-e;float near=dot(o,a),far=l-near,side=(o.x*a.y-o.y*a.x)*l/max(near,1.),s=abs(side);
  return near<0.||far<0.||s>wide?0.:smoothstep(wide,wide*.5,s)*smoothstep(wide+1500.,wide*.8,far)*step(.5,hs(vec2(floor(side/(l*.012)),floor(to.x))));}`

function patch(mat, colour, attr = '') {
  mat.onBeforeCompile = s => {
    s.uniforms.time = time
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;${attr && 'attribute vec4 extra;varying vec4 vE;varying vec3 vN;'}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvec4 wp4=vec4(position,1.);\n#ifdef USE_INSTANCING\nwp4=instanceMatrix*wp4;\n#endif\nvW=(modelMatrix*wp4).xyz;${attr && 'vE=extra;vN=normal;transformed.y*=1.-smoothstep(2250.,2750.,length(vW.xz-cameraPosition.xz));'}`)
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float time;varying vec3 vW;${attr && 'varying vec4 vE;varying vec3 vN;'}${GLSL}`).replace('void main() {', `${attr && STREAK}\nvoid main() {`)
      .replace('#include <color_fragment>', colour)
  }
  return mat
}

// All ground colouring happens per pixel: sea, biomes, fields, streets, runway.
// extra = forest density, burn, autumn hue, true height (the sea is the ground mesh clamped to 0).
const groundMat = patch(new THREE.MeshLambertMaterial(), `
  vec3 p=vW,view=vW-cameraPosition;float up=normalize(vN).y,dist=length(view),h=vE.w;
  float far=1.-smoothstep(300.,1500.,dist);
  vec3 c;
  if(h<0.){
    float brush=vn(vec2(p.x/90.,p.z/26.)+time*.03)*.6+vn(vec2(p.x/30.,p.z/9.)-time*.05)*.4,deep=-h+brush*7.-3.;
    c=mix(hex(0x34608e),hex(0x24396a),smoothstep(.3,.7,brush));
    c=mix(hex(0x3f86a0),c,smoothstep(5.,13.,deep));
    c=mix(hex(0x86ccc4),c,smoothstep(.5,6.,deep));
    // Glints live in cells that grow with distance, so each stays about a pixel tall
    float lod=exp2(floor(log2(max(dist,90.)/210.)));vec2 side=normalize(vec2(-view.z,view.x)),fw=vec2(side.y,-side.x);
    vec2 g=vec2(dot(p.xz,vec2(1.,0.)),dot(p.xz,vec2(0.,1.)))/(lod*vec2(5.,1.7));vec2 cell=floor(g);
    float tw=hs(cell+floor(time*2.5+hs(cell+3.)*7.)*.61);
    float sunny=max(dot(normalize(view.xz),normalize(vec2(-.5,-.86))),0.);
    float path=smoothstep(.93,1.,sunny)*smoothstep(120.,900.,dist);
    path*=path;c=mix(c,hex(0xcfa58a),path*.4);
    if(tw>.993-.5*path-.06*smoothstep(4.,0.,deep))c=mix(hex(0xdbe4ee),hex(0xffe9c0),path);
    float foam=sin(-h*3.2-time*1.1+brush*7.);
    if(h>-.5-brush*.6||(h>-2.6&&foam>.93))c=hex(0xf9f4f3);
    if(mood[1].z>0.){ // the moon, the towns and any fire, drawn out over the water in broken streaks
      float wave=step(.5,vn(vec2(dot(p.xz,vec2(.86,-.5))/14.,dot(p.xz,vec2(.5,.86))/(lod*3.))+time*.5));vec3 l=hex(0x8f95ab)*path*wave;
      ${CITIES.map(c => `l+=hex(0xe08a35)*streak(p.xz,vec2(${c.x}.,${c.z}.),${c.r}.)*wave;`).join('')}
      totalEmissiveRadiance+=l*sky[12].x*mood[1].z;
      for(int i=0;i<3;i++)if(flare[i].w>0.)totalEmissiveRadiance+=vec3(1.,.42,.14)*streak(p.xz,flare[i].xz,flare[i].w*.12)*wave*mood[1].z;
    }
  }else{
  float a=hs(floor(p.xz/2.)),b=vn(p.xz/38.),g=(a-.5)*far,dab=vn(p.xz/vec2(9.,15.)+p.y/11.);
  float fo=vE.x+g*.05;
  c=mix(hex(0x8f9150),hex(0xb9a55c),smoothstep(.3,.7,b+(dab-.5)*.5));
  c=mix(c,hex(0x6d7d48),smoothstep(.62,.7,dab)*.6);
  if(sky[13].z>0.)c=mix(mix(hex(0x6d8a45),hex(0x8fae56),smoothstep(.3,.7,b+(dab-.5)*.5)),hex(0x5a7a40),smoothstep(.62,.7,dab)*.6);
  vec2 q=mat2(.92,.39,-.39,.92)*p.xz/vec2(120.,84.);float fh=hs(floor(q));vec2 fe=abs(fract(q)-.5);
  if(fo<.44&&up>.975&&h>10.&&h<70.&&hs(floor(q/3.)+9.)>.6){
    c=fh<.25?hex(0xcf9a5c):fh<.5?hex(0xceb084):fh<.75?hex(0x7d8a4a):hex(0xb0a45c);
    c*=1.-.18*far*step(.5,fract(q.y*9.));
    if(sky[13].z>0.&&fh<.5)c=mix(c,sky[13].y>0.?hex(0x8fae56):hex(0xd9a93c),.55);
    if(max(fe.x,fe.y)>.475)c=hex(0x5a6b3f);
  }
  if(vE.x<-1.2){ // the sea floor, when the sea is gone: ripples, weed, and what water is left
    float rip=vn(vec2(p.x/26.+b*3.,p.z/7.)),left=vn(p.xz/75.+7.);c=mix(hex(0x96796f),hex(0x6d5866),smoothstep(.35,.65,rip*.6+b*.4));c=mix(c,hex(0xb89a86),smoothstep(.66,.7,rip)*far);c=mix(c,hex(0x5a6a4a),smoothstep(.66,.7,vn(p.xz/21.+3.))*.7);
    if(left>.72){float edge=smoothstep(.72,.735,left);c=mix(hex(0x4a3b4e),mix(pow(mix(sky[0],sky[2],.6),vec3(2.2)),hex(0x3f5f7a),.45),edge);}
  }else if(vE.x<-.35){ // a farm's own field, in rows
    float kind=hs(floor(p.xz/480.)+3.);c=mix(kind<.4?hex(0xcf9a5c):kind<.7?hex(0x7d8a4a):hex(0x906752),kind<.4?hex(0xe7c499):kind<.7?hex(0xb0a45c):hex(0x78605b),mix(.5,step(.5,fract(p.x/4.)),far));
  }
  if(mood[1].z>0.&&far>0.&&sky[13].x<.5&&h>5.){ // gusts run over the grass and the crops: the stalks lean and show their pale side
    float blow=vn(vec2(p.x/85.-time*.42,p.z/34.+p.x/160.+time*.05));c*=1.+far*(.24+.2*sky[12].z)*(smoothstep(.52,.74,blow)-.3)*(.8+.4*step(.5,fract(p.x/3.+a)));
  }
  float spot=vn(p.xz/17.),clump=smoothstep(.35,.7,spot);
  float hue=clamp(vE.z+(vn(p.xz/27.+5.)-.5)*.55,0.,1.);vec3 wood=leafCol(hue);
  if(sky[13].z>0.)wood=mix(mix(hex(0x4d6340),hex(0x7d9a4a),smoothstep(.25,.75,hue)),hex(0xf2bcc6),sky[13].y*smoothstep(.56,.62,hue));
  if(sky[13].x>0.)wood=mix(hex(0x5f5562),hex(0x3d5443),smoothstep(.4,.6,hue));
  wood=mix(wood*.42,mix(wood,hex(0x4a3b53),.45-.33*sky[13].z),smoothstep(1300.,200.,dist))*(.65+.7*clump);
  c*=1.-.25*smoothstep(.34,.49,fo); // the edge of a wood stands in its own shade
  c=mix(c,wood,smoothstep(.47,.51,fo));
  // Violet rock in broad brush strokes
  float stroke=vn(vec2(p.x/40.+p.y/18.,p.z/40.-p.y/30.))*.6+vn(vec2(p.x/13.-p.y/7.,p.z/13.+p.y/9.))*.4;
  float grit=vn(vec2(p.x/4.5+p.y/2.5,p.z/4.5-p.y/3.));stroke=stroke*.72+grit*.28;
  stroke=mix(stroke,floor(stroke*9.+.5)/9.,far); // hard-edged dabs up close
  vec3 rock=mix(hex(0x5d5882),hex(0xa99ab4),smoothstep(.3,.68,stroke));
  rock=mix(rock,hex(0xcfada1),smoothstep(.66,.7,stroke)*.5);
  rock=mix(rock,hex(0x9a8f62),smoothstep(.62,.68,up+(stroke-.5)*.5)*.65*smoothstep(330.,200.,h));
  c=mix(c,rock,smoothstep(.87,.79,up+(dab-.5)*.12));
  c=mix(c,rock,smoothstep(200.,270.,h+b*70.));
  c=mix(c,hex(0xf3e4e0),smoothstep(400.,440.,h+b*80.+stroke*60.)*smoothstep(.55,.7,up+(stroke-.5)*.4));
  if(vE.x>-1.2)c=mix(c,mix(hex(0xecd3a8),hex(0xcfa590),smoothstep(1.6,.6,h)),smoothstep(5.,4.,h+dab*3.));
  if(sky[13].x>0.){ // winter: snow on everything but steep rock and the beach, bluish in the hollows, thinner under the trees
    float lie=smoothstep(.8,.9,up+(stroke-.5)*.25)*smoothstep(4.,9.,h+dab*3.)*(1.-.45*smoothstep(.47,.51,fo)*(1.-clump*.5));
    c=mix(c,mix(hex(0xcbd5db),hex(0xf9f4f3),smoothstep(.3,.55,b*.6+dab*.4))*(1.+g*.06),lie*.93);
  }
  float slick=0.;
  float cd=${CITIES.reduce((s, c) => { const d = `length(p.xz-vec2(${c.x}.,${c.z}.))`; return s ? `min(${s},${d})` : d }, '')};
  if(cd<${CITY.r + 40}.&&h>4.){
    vec2 l=mod(p.xz,60.);bool rx=l.x<13.,rz=l.y<13.;slick=rx||rz?1.:.5;
    c=mix(hex(0xa89aa8)*(1.+g*.2),hex(0xf3f0f2),sky[13].x*smoothstep(.25,.45,b*.5+dab*.5));
    c*=1.-.38*smoothstep(0.,11.,min(min(l.x-13.,60.-l.x),min(l.y-13.,60.-l.y))); // darker where the walls stand
    if(sky[12].x>0.){ // street lamps, at every other crossing and half way along
      vec2 q=mod(p.xz-6.5+15.,30.)-15.;float d=length(q);
      if(rx||rz)totalEmissiveRadiance+=hex(0xe08a35)*sky[12].x*(d<max(1.3,dist*.004)?1.6:.5*exp(-d*.16));
    }
    if(rx||rz){c=hex(0x4e4a66)*(1.+g*.2);
      if(rx!=rz){float m=rx?l.x:l.y,n=rx?p.z:p.x;if(abs(m-6.5)<.6&&fract(n/9.)<.5)c=hex(0xf3e4cf);}}
  }
  vec2 r=mod(p.xz-vec2(${BASE.x}.,${BASE.z}.)+${SPAN / 2}.,${SPAN}.)-${SPAN / 2}.;
  if(abs(r.y)<520.&&r.x>-40.&&r.x<215.&&h>8.){
    float x=abs(r.x);slick=x<24.||r.x>=62.&&r.x<200.?1.:0.;
    if(x<24.&&abs(r.y)<480.){c=hex(0x4e4a66)*(1.+g*.2);
      if(x>22.||(x<.9&&fract(r.y/36.)<.55))c=hex(0xf9f4f3);
      if(abs(r.y)>440.&&abs(r.y)<470.&&x<19.&&fract(x/5.)<.5)c=hex(0xf9f4f3);}
    else if((r.x>62.&&r.x<84.)||(r.x>=24.&&r.x<=62.&&(abs(abs(r.y)-430.)<11.||abs(r.y)<11.))){c=hex(0x7c7690);if(abs(r.x-73.)<.7)c=hex(0xf0b850);}
    else if(r.x>=84.&&r.x<200.&&abs(r.y)<230.){c=hex(0xa89aa8)*(1.+g*.2);if(min(fract(r.x/24.),fract(r.y/24.))<.04)c=hex(0x7c7690);}
  }
  if(sky[12].x>0.&&abs(r.y)<920.&&abs(r.x)<30.&&h>4.){ // runway lights: edges, ends and the approach, never smaller than a pixel or two
    float x=abs(r.x),y=abs(r.y),w=max(1.1,dist*.0035);vec3 l=vec3(0.);
    if(y<482.&&abs(x-23.)<w&&abs(mod(r.y+12.,24.)-12.)<w*1.4)l=hex(0xffe9a0);
    if(abs(y-482.)<w*1.3&&x<23.&&abs(mod(x,5.)-2.5)<max(1.,w*.7))l=hex(0x7cc7c4);
    if(y>500.&&abs(mod(y,48.)-24.)<w*1.5&&x<w+step(mod(y,144.),48.)*9.)l=hex(0xfffdf5);
    totalEmissiveRadiance+=l*sky[12].x*(1.-clamp(vE.y,0.,1.))*1.5;
  }
  if(mood[1].y>0.){ // after rain: darker everywhere, and paved ground shines with the sky and the lamps in its puddles
    float wet=mood[1].y,low=1.-abs(view.y)/dist,pool=slick*(.25+.75*smoothstep(.38,.62,vn(p.xz/13.)));c*=1.-wet*(.12+.4*slick);
    c=mix(c,pow(mix(sky[0],sky[2],.6),vec3(2.2))*.75,wet*pool*low*low*.8);totalEmissiveRadiance*=1.+wet*slick*(.4+low*.8);
  }
  float last=smoothstep(.075,.01,sky[10].y)*smoothstep(-.17,-.05,sky[10].y); // the sun is gone down here, but not up there
  if(last>0.&&h>150.)totalEmissiveRadiance+=mix(hex(0xe0603c),hex(0xf08a50),smoothstep(300.,480.,h))*last*(1.-sky[12].z)*smoothstep(170.,330.,h+b*50.)*(.25+.75*max(0.,dot(normalize(vN),vec3(-.5,.05,-.86))))*(.4+.4*dot(c,vec3(1.)))*.58;
  c=mix(c,hex(0x33283f)*(1.+g),clamp(vE.y,0.,1.)*.85);
  float pit=smoothstep(1.,1.5,vE.y+(b-.5)*.5); // burn over 1: the Tsar Bomba's pit, where nothing of what was there is left: churned earth, glassy black at the bottom
  if(pit>0.){c=mix(c,mix(mix(hex(0x5a4650),hex(0xb08d78),smoothstep(.35,.65,stroke)),mix(hex(0x241d30),hex(0x443a4c),smoothstep(.3,.7,stroke)),smoothstep(.955,.99,up)*smoothstep(30.,8.,h))*(1.+g*.2),pit);totalEmissiveRadiance*=1.-pit;}
  }
  diffuseColor.rgb=c;`, 'extra')

const tint = (g, c) => {
  const k = new THREE.Color(c), n = g.attributes.position.count
  g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => [k.r, k.g, k.b][i % 3]), 3)); return g
}
const blob = (r, y, x, z, sq, k) => { // lumpy canopy with smooth normals
  const g = new THREE.SphereGeometry(r, 7, 5).scale(1, sq, 1), p = g.attributes.position
  for (let i = 0; i < p.count; i++) { const f = 1 + (hash(Math.round(p.getX(i) * 9), Math.round(p.getZ(i) * 9), k) - .5) * .28; p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f) }
  return tint(g.translate(x, y, z), 0xffffff)
}
const trunk = () => tint(new THREE.CylinderGeometry(.5, .8, 6, 4, 1, true).toNonIndexed().translate(0, 3, 0), 0x5b393f)
const flat = g => g.index ? g.toNonIndexed() : g
const deepen = g => { const p = g.attributes.position, c = g.attributes.color; for (let i = 0; i < p.count; i++) { const k = .66 + .42 * clamp((p.getY(i) - 1) / 9, 0, 1); c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k) } return g } // dark underneath, where a crown shades itself
// The shadows are drawn after three has listed what to draw, so the tree can be a plainer one for just that long
const drawShadows = renderer.shadowMap.render; renderer.shadowMap.render = (...a) => {
  const map = renderer.shadowMap, { sun } = lights, { shadow } = sun, at = sun.target.position; if (!map.needsUpdate || !a[0].includes(sun)) return // the pictures of planes in the menus have no sun
  // What trees and buildings cast hardly ever changes, so it is drawn into a map of its own, and only again when the light moves on or something in there does. Every picture starts from a copy and adds what moves
  const casts = [], near = []; let now = 7; const mix = v => { now = Math.imul(now ^ v, 16777619) }
  for (const c of chunks.values()) if (Math.hypot(c.x + SIZE / 2 - at.x, c.z + SIZE / 2 - at.z) < shadow.camera.right * 2 + SIZE) for (const m of [c.treeMesh, c.blockMesh]) if (m?.castShadow && m.visible) { casts.push(m); if (m.geometry === treeGeo) near.push(m); mix(m.id); mix(m.instanceMatrix.version); mix(+(m.geometry === treeGeo)) }
  if (!casts.length) return drawShadows.apply(map, a)
  for (const v of [at.x, at.y, at.z, shadow.camera.right, shadow.mapSize.x]) mix(v * 8)
  const live = shadow.map, { clear } = renderer
  if (now !== kept.now) {
    kept.now = now; shadow.map = kept.map; land.children = casts
    renderer.clear = () => { bare(shadow.map); clear.call(renderer, false, true, false) }
    for (const m of near) m.geometry = treeShade; drawShadows.call(map, a[0], land, a[2]); renderer.clear = clear; for (const m of near) m.geometry = treeGeo
    kept.map = shadow.map; shadow.map = live; map.needsUpdate = true; kept.drawn++
  }
  const gl = renderer.getContext(), buffer = t => renderer.properties.get(t).__webglFramebuffer, n = shadow.mapSize.x
  renderer.clear = () => { bare(shadow.map); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, buffer(kept.map)); gl.blitFramebuffer(0, 0, n, n, 0, 0, n, n, gl.DEPTH_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, buffer(shadow.map)) } // three.js clears the map before it draws: here that is where the copy goes in
  for (const m of casts) m.castShadow = false; drawShadows.apply(map, a); for (const m of casts) m.castShadow = true
  renderer.clear = clear
}
const bared = new WeakSet(), bare = t => { // three.js gives a shadow map a colour picture that nobody looks at, 16 MB of it: gone. Its framebuffer is the one in use
  const gl = renderer.getContext(), b = renderer.properties.get(t).__webglFramebuffer; if (bared.has(b)) return; bared.add(b)
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, null, 0); gl.deleteTexture(renderer.properties.get(t.texture).__webglTexture)
}
export const kept = { map: null, now: 0, drawn: 0 }, land = new THREE.Object3D()
canvas.addEventListener('webglcontextrestored', () => { kept.now = 0 })
export const detail = { level: 0, trees: 1900, near: 620, saver: false, calm: false } // lower levels draw fewer trees and shadows
export function setDetail(l) {
  if (detail.saver) l = 3
  if (l > 3) return
  Object.assign(detail, { level: l, trees: [1900, 1400, 1000, 700][l], near: [620, 330, 180, 0][l] })
  for (const c of chunks.values()) shade(c)
}
const shade = c => { if (c.treeMesh) c.treeMesh.castShadow = detail.level < 2; if (c.blockMesh) c.blockMesh.castShadow = detail.level < 3 }
const farTree = new THREE.SphereGeometry(6, 5, 3).scale(1.1, .95, 1.1).translate(1, 5.6, 0); deepen(tint(farTree, 0xffffff))
const treeShade = mergeGeometries([[5.4, 5.8, 0, 0], [3.6, 4.5, 4, 1.4]].map(([r, y, x, z]) => new THREE.SphereGeometry(r, 5, 4).scale(1, .88, 1).translate(x, y, z))) // what a near tree's shadow is made of: just inside the leaves, half the work
const treeGeo = deepen(mergeGeometries([trunk(), flat(blob(5.8, 6, 0, 0, .88, 1)), flat(blob(3.9, 4.6, 4, 1.4, .85, 2))]))
// Leaf dabs and a warm rim, both by world position, so crowns look painted rather than faceted
const treeMat = patch(new THREE.MeshLambertMaterial({ vertexColors: true }), `#include <color_fragment>
  float leafy=vn(vW.xz/1.5+vW.y/1.3)*.6+vn(vW.xz/.6-vW.y/.7)*.4;
  diffuseColor.rgb*=.72+.6*smoothstep(.35,.62,leafy);
  if(sky[13].x>0.)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.9,.92,.96),smoothstep(.15,.45,dot(normalize(vNormal),(viewMatrix*vec4(0.,1.,0.,0.)).xyz)+(leafy-.5)*.5));`)
const rooted = treeMat.onBeforeCompile
treeMat.onBeforeCompile = s => { // they lean out of the way of a low jet, and swing for a moment after it has gone
  rooted(s); s.uniforms.gust = gust
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec4 gust[2];').replace('#include <project_vertex>', `#include <project_vertex>
  #ifdef USE_INSTANCING
  if(gust[1].w>.01){
    vec3 root=(modelMatrix*instanceMatrix*vec4(0.,5.,0.,1.)).xyz-gust[0].xyz;float back=clamp(-dot(root,gust[1].xyz),0.,190.);vec3 off=root+gust[1].xyz*back;float near=1.-length(off)/58.;
    if(near>0.){
      float a=gust[1].w*gust[0].w*near*exp(-back*.009)*cos(back*.07),y=max(0.,position.y-1.);
      vec3 lean=normalize(vec3(off.x,0.,off.z)+gust[1].xyz*14.)*a*y*y*.13;lean.y=-abs(a)*y*.3;mvPosition.xyz+=mat3(viewMatrix)*lean;gl_Position=projectionMatrix*mvPosition;
    }
  }
  #endif`)
}

export const blockGeo = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0)
{ // top and bottom faces sample a plain texel instead of windows
  const uv = blockGeo.attributes.uv; for (let i = 8; i < 16; i++) uv.setXY(i, .01, .01)
}
function windows(lit) {
  const c = document.createElement('canvas'); c.width = c.height = 32
  const g = c.getContext('2d'), r = (x, y, w, h, k) => { g.fillStyle = k; g.fillRect(x, y, w, h) }
  r(0, 0, 32, 32, lit ? '#000' : '#fff')
  if (!lit) for (const y of [15, 31]) r(0, y, 32, 1, '#c8bcc8')
  for (let y = 0; y < 2; y++) for (let x = 0; x < 4; x++) {
    const on = (x * 3 + y * 5) % 7 === 3, X = 2 + x * 8, Y = 4 + y * 16
    if (lit) r(X, Y, 4, 8, on ? '#e0a050' : '#000')
    else { r(X, Y, 4, 8, '#55597a'); r(X, Y, 4, 2, '#8b83a6'); r(X - 1, Y + 8, 6, 1, '#b8acb8') }
  }
  const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter; t.colorSpace = THREE.SRGBColorSpace; return t
}
export const blockMat = new THREE.MeshLambertMaterial({ map: windows(false), emissiveMap: windows(true), emissive: 0xffffff })
export const outage = { value: new THREE.Vector4(0, 0, 0, 1) } // a town without power: where, how much of it is dark (0 to 1, a street at a time) and how far it reaches
const SMASHED = 8 // added to the red of a block whose windows are out
blockMat.onBeforeCompile = s => {
  s.uniforms.time = skyTime; s.uniforms.outage = outage
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nflat varying vec4 vRoom;varying vec3 vFar;').replace('#include <project_vertex>', `#include <project_vertex>
    vFar=mvPosition.xyz;vRoom=vec4(0.);
    #ifdef USE_INSTANCING
      vec3 at=(modelMatrix*instanceMatrix*vec4(0.,.5,0.,1.)).xyz;vRoom=vec4(floor(at/vec3(${BW}.,${BH}.,${BW}.)+.01),normal.x*17.+normal.z*31.);
    #endif`)
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float time;uniform vec4 outage;flat varying vec4 vRoom;varying vec3 vFar;\nfloat rnd(vec3 p){p=fract(p*vec3(.1031,.1130,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}\nfloat shard(vec2 p){return fract(sin(dot(floor(p),vec2(12.9898,78.233)))*43758.5453);}')
    .replace('#include <color_fragment>', `#ifdef USE_COLOR
      bool smashed=vColor.r>${SMASHED / 2}.;
      if(smashed&&sampledDiffuseColor.r<.35)diffuseColor.rgb=shard(vMapUv*64.)>.8?vec3(.5,.6,.7):vec3(.012,.01,.022);
      else diffuseColor.rgb*=vec3(smashed?vColor.r-${SMASHED}.:vColor.r,vColor.gb);
      if(sky[13].x>0.&&vRoom.w==0.)diffuseColor.rgb=vec3(.86,.89,.94); // snow on the roofs
    #endif`)
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
    if(sky[12].x>.02){ // after dark people come home, switch lamps on and off and go to bed, each room in its own time
      vec2 w=vMapUv*vec2(4.,2.),q=fract(w)*vec2(8.,16.);float pane=step(2.,q.x)*step(q.x,6.)*step(4.,q.y)*step(q.y,12.)*step(.02,vMapUv.x),near=1.-smoothstep(260.,620.,length(vFar));
      vec3 id=vec3(vRoom.x*4.+floor(w.x)+vRoom.w,vRoom.y*2.+floor(w.y),vRoom.z*4.+floor(w.x)*2.);float h=rnd(id),turn=floor(time/(22.+h*50.)+h*9.),on=step(rnd(id+turn*7.),.34);
      vec3 lamp=h<.55?vec3(.75,.35,.08):h<.85?vec3(.9,.72,.3):vec3(.28,.5,.6);float block=rnd(vRoom.xyz+floor(time/40.+vRoom.x*.37)*5.);
      totalEmissiveRadiance=mix(totalEmissiveRadiance,mix(totalEmissiveRadiance*(block*1.6+.25),lamp*pane*on*1.15,near),min(1.,sky[12].x*1.4));
    }
    if(sky[10].y>-.03&&sky[10].y<.3&&vRoom.w!=0.){ // a low sun in the panes: only from where they throw it back, and each pane hangs a little differently
      vec3 r=reflect(normalize(vFar),normal),s=(viewMatrix*vec4(sky[10],0.)).xyz,e=r-s;vec3 U=(viewMatrix*vec4(0.,1.,0.,0.)).xyz;e-=U*dot(e,U)*.6;
      float glass=mix(1.-smoothstep(.3,.75,sampledDiffuseColor.r),.26*step(.02,vMapUv.x),smoothstep(250.,700.,length(vFar))),own=rnd(vRoom.xyz*2.+floor(vMapUv.x*4.));
      totalEmissiveRadiance+=vec3(1.,.55,.16)*2.6*glass*smoothstep(.46,.2,length(e)+own*.2)*(1.-sky[12].z)*(1.-smoothstep(.2,.3,sky[10].y));
    }
    if(outage.z>0.&&length(vRoom.xz*14.-outage.xy)<outage.w&&rnd(vec3(floor(vRoom.x*14./60.),floor(vRoom.z*14./120.),3.))<outage.z)totalEmissiveRadiance*=.03;
    #ifdef USE_COLOR
      if(vColor.r>${SMASHED / 2}.)totalEmissiveRadiance*=.12;
    #endif`)
}
const TINTS = [0xe9c49b, 0xdbd2d0, 0xb39ca5, 0xcf8f78, 0x9eb6bc, 0xceb084, 0xf3e4cf]

const groundIndex = []
for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) { const i = z * N1 + x; groundIndex.push(i, i + N1, i + 1, i + 1, i + N1, i + N1 + 1) }
const groundIdx = new THREE.BufferAttribute(new Uint16Array(groundIndex), 1)

const key = (cx, cz) => cx + ',' + cz
// Only the few chunks with a tunnel's mouth in them pay for looking whether a pixel is inside it
const holed = groundMat.clone(), mouth = BORES.map(t => `{vec3 q=vW-vec3(${[t.a[0], t.a[2], t.a[1]].map(v => v.toFixed(1))}),d=vec3(${t.dx.toFixed(5)},0.,${t.dz.toFixed(5)});float s=dot(q,d);if(s>0.&&s<${t.len.toFixed(1)}&&length(q-d*s)<${(BORE - .5).toFixed(1)})discard;}`).join('')
holed.onBeforeCompile = s => { groundMat.onBeforeCompile(s); s.fragmentShader = s.fragmentShader.replace('vec3 p=vW,', mouth + 'vec3 p=vW,') }; holed.customProgramCacheKey = () => 'holed'
// And for the mouths of whatever the drill laser dug: ground and rock are left out inside any of them
const DIG = { dN: { value: 0 }, dA: { value: Array.from({ length: 16 }, () => new THREE.Vector4()) }, dB: { value: Array.from({ length: 16 }, () => new THREE.Vector4()) } }, dugIn = new Set()
export const hollow = (s, code) => { Object.assign(s.uniforms, DIG); return `uniform int dN;uniform vec4 dA[16],dB[16];
bool hollow(vec3 p){for(int i=0;i<16;i++){if(i>=dN)break;vec3 q=p-dA[i].xyz,d=dB[i].xyz-dA[i].xyz;float l=length(d),s=dot(q,d)/l,e=dB[i].w;if(s<0.&&mod(e,2.)<.5||s>l&&e<1.5)continue;if(length(q-d/l*clamp(s,0.,l))<dA[i].w*.94)return true;}return false;}
` + code }
const dug = groundMat.clone(); dug.onBeforeCompile = s => { holed.onBeforeCompile(s); s.fragmentShader = hollow(s, s.fragmentShader).replace('vec3 p=vW,', 'if(hollow(vW))discard;vec3 p=vW,') }; dug.customProgramCacheKey = () => 'dug'
export const hot = (x, z) => near(Math.floor(x / SIZE), Math.floor(z / SIZE)) // the volcano's own ground
export function dig() { // digs has changed
  DIG.dN.value = digs.length; digs.forEach((t, i) => { DIG.dA.value[i].set(...t.a, t.r); DIG.dB.value[i].set(...t.b, t.ends) }); const was = new Set(dugIn); dugIn.clear()
  for (const t of digs) for (let s = -t.r; s <= t.len + t.r; s += t.r) for (const i of [-1, 1]) for (const j of [-1, 1]) dugIn.add(key(Math.floor((t.a[0] + t.d[0] * s + i * t.r) / SIZE), Math.floor((t.a[2] + t.d[2] * s + j * t.r) / SIZE)))
  for (const k of new Set([...was, ...dugIn])) { const c = chunks.get(k); if (c) c.ground.material = coat(k, c.cx, c.cz) }
}
let caveIn = () => {}; export const dugUp = f => { caveIn = f }
// A hole in the middle of a town that everything slides into, see drain.js. Set r and call swallow() when it reaches new chunks. The ground is left out inside it, and is as deep there as deep() says
export const sink = { value: new THREE.Vector4(0, 0, 0, 0) } // x, z, how wide, how deep
const eaten = groundMat.clone(); eaten.onBeforeCompile = s => { groundMat.onBeforeCompile(s); s.uniforms.sink = sink; s.fragmentShader = 'uniform vec4 sink;\n' + s.fragmentShader.replace('vec3 p=vW,', 'if(length(vW.xz-sink.xy)<sink.z)discard;vec3 p=vW,') }; eaten.customProgramCacheKey = () => 'eaten'
export const deep = (x, z) => { const { x: a, y: b, z: r, w } = sink.value; if (!r) return; const s = Math.hypot(x - a, z - b) / r; return s < 1 ? CITY.h - w * (1.04 - Math.sqrt(s)) : undefined }
const eats = (cx, cz) => sink.value.z > 0 && Math.hypot((cx + .5) * SIZE - sink.value.x, (cz + .5) * SIZE - sink.value.y) < sink.value.z + SIZE * .75
export const swallow = () => { for (const c of chunks.values()) c.ground.material = coat(c.k, c.cx, c.cz) }
const coat = (k, cx, cz) => eats(cx, cz) ? eaten : near(cx, cz) && !mouths.has(k) ? burnt : dugIn.has(k) ? dug : mouths.has(k) ? holed : groundMat
// The same for the volcano: ash, a lake of lava and the streams that run down when it erupts
export const lava = { value: new THREE.Vector2() } // how far the streams have come, 0 to 1, and how hot they are; set by volcano.js
const burnt = groundMat.clone(), near = (x, z) => Math.hypot((x + .5) * SIZE - VOLCANO.x, (z + .5) * SIZE - VOLCANO.z) < VOLCANO.r + 340
burnt.onBeforeCompile = s => {
  groundMat.onBeforeCompile(s); s.uniforms.lava = lava
  s.fragmentShader = s.fragmentShader.replace('uniform float time;', 'uniform float time;uniform vec2 lava;').replace('c=mix(c,hex(0x33283f)*(1.+g)', `
  vec2 vq=p.xz-vec2(${VOLCANO.x}.,${VOLCANO.z}.);float vd=length(vq);
  c=mix(c,mix(hex(0x333045),hex(0x5f5562),smoothstep(.35,.62,stroke))*(1.+g*.2),smoothstep(430.,250.,vd+(b-.5)*190.));
  float melt=0.,crust=vn(p.xz/9.+time*.12)*.6+vn(p.xz/3.7-time*.2)*.4;
  if(vd<${VOLCANO.rim}.)melt=smoothstep(${VOLCANO.lake + 5}.,${VOLCANO.lake + 2}.,h);
  else if(lava.y>0.){ // four streams that wind down the gullies, thinner and cooler the further they get
    float turn=atan(vq.y,vq.x)*.6366+sin(vd*.021)*.09+sin(vd*.057+2.)*.035,lane=abs(fract(turn)-.5)*vd*1.57,far2=(vd-${VOLCANO.rim}.)/(300.+130.*hs(vec2(floor(turn),4.)));
    melt=smoothstep(1.,.55,lane/(13.-6.*far2))*step(far2,lava.x)*lava.y;
  }
  if(melt>0.){c=mix(c,hex(0x482c28),min(1.,melt*2.));totalEmissiveRadiance+=mix(hex(0xc4402f),mix(hex(0xf08a50),hex(0xffe9a0),smoothstep(.55,.7,crust)),smoothstep(.36,.5,crust))*melt*1.25;}
  c=mix(c,hex(0x33283f)*(1.+g)`)
}
burnt.customProgramCacheKey = () => 'burnt'
const mouths = new Set(BORES.flatMap(t => [t.a, t.b].flatMap(([x, z]) => [-1, 0, 1].flatMap(i => [-1, 0, 1].map(j => key(Math.floor((x + i * 90) / SIZE), Math.floor((z + j * 90) / SIZE)))))))
export const chunks = new Map(), edits = new Map() // edits outlive chunks, so damage persists for the session
const m4 = new THREE.Matrix4(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(), qt = new THREE.Quaternion(), col = new THREE.Color(), UP = new THREE.Vector3(0, 1, 0)
let lastX, lastZ, lastC // most lookups in a row land in the same chunk
const chunkAt = (x, z) => { x = Math.floor(x / SIZE); z = Math.floor(z / SIZE); if (x !== lastX || z !== lastZ || !lastC) { lastX = x; lastZ = z; lastC = chunks.get(key(x, z)) } return lastC }
// What changed in the world lately, newest last, so the black box can take it back and let it happen again. Damage nobody saw is left out
export const journal = Object.assign([], { off: false })
const note = (k, c, o) => { if (!journal.off) journal.push({ k, c, u: time.value, ...o }) }
const editOf = k => { let e = edits.get(k); if (!e) edits.set(k, e = { craters: [], blocks: new Map(), trees: new Map() }); return e }

// What the Tsar Bomba leaves: a bowl with a high rim. It stops just above the sea, or every one near the coast would be a lake. It only looks at the untouched ground, so it can be filled in again
const PIT = 400, pits = [] // wider than this is one of those. pits: all there are, also where nothing is loaded
function bowl(k, dx, dz, base) {
  const a = Math.atan2(dz, dx), d = Math.hypot(dx, dz) / k.r / (1 + .05 * Math.sin(a * 3 + k.x) + .03 * Math.sin(a * 7 + k.z))
  return (d < 1 ? -Math.min(k.depth * (1 - d * d), Math.max(0, base - 3)) : 0) + k.depth * .45 * (d < 1 ? ss(.72, 1, d) : Math.max(0, 1 - (d - 1) / .7) ** 2) * ss(-2, 8, base)
}
export const inPit = (x, z) => sink.value.z > 0 && Math.hypot(x - sink.value.x, z - sink.value.y) < sink.value.z + 40 || pits.some(k => Math.hypot(x - k.x, z - k.z) < k.r * 1.7)
life.pit = inPit // life.js can't import this file

function dent(c, k, dir = 1) { // apply one crater to a chunk's height grid, or with -1 fill it in again
  if (k.cut !== undefined && dir < 0) { c.H.set(c.base); for (const e of c.edit.craters) if (e !== k) dent(c, e); return } // a cutting can't be added back, so the rest is laid out again
  for (let j = -1; j <= N1; j++) for (let i = -1; i <= N1; i++) {
    const d = Math.hypot(c.x + i * CELL - k.x, c.z + j * CELL - k.z) / k.r
    if (d > 1.7) continue
    if (k.cut !== undefined) c.H[at2(i, j)] = Math.min(c.H[at2(i, j)], k.cut + Math.max(0, d - 1) * k.r * 2) // flat floored, straight through whatever stood higher
    else c.H[at2(i, j)] += dir * (k.r > PIT ? bowl(k, c.x + i * CELL - k.x, c.z + j * CELL - k.z, c.base[at2(i, j)]) : d < 1 ? -k.depth * (1 - d * d) : k.depth * .22 * (1 - Math.abs(d - 1.3) / .4))
    if (dir > 0 && i >= 0 && j >= 0 && i < N1 && j < N1) { const n = (j * N1 + i) * 4 + 1; c.extra[n] = k.r > PIT ? Math.max(c.extra[n], 2 * ss(1.7, 1.15, d)) : Math.max(c.extra[n], Math.min(1, c.extra[n] + clamp(1.7 - d, 0, 1))) }
  }
}
function refreshGround(c) {
  const { position: p, normal: q, extra: e } = c.ground.geometry.attributes, H = c.H, y = (i, j) => Math.max(0, H[at2(i, j)])
  for (let j = 0, n = 0; j < N1; j++) for (let i = 0; i < N1; i++, n++) {
    const h = H[at2(i, j)], dx = y(i - 1, j) - y(i + 1, j), dz = y(i, j - 1) - y(i, j + 1), l = Math.hypot(dx, dz, CELL * 2)
    p.array[n * 3 + 1] = Math.max(0, h); e.array[n * 4 + 3] = h
    q.array[n * 3] = dx / l; q.array[n * 3 + 1] = CELL * 2 / l; q.array[n * 3 + 2] = dz / l
  }
  p.needsUpdate = q.needsUpdate = e.needsUpdate = true
}

const leafColour = h => col.set(season.trees[clamp(Math.floor(h * 7.6 - .3), 0, 6)])
const leaves = c => { c.trees.forEach((t, i) => c.treeMesh.setColorAt(i, leafColour(t.hue))); c.treeMesh.instanceColor.needsUpdate = true }
export function turnSeason(code) { // code: see season.js
  const turned = setSeason(code); skyUniform.value.set(season.glsl, 39)
  if (turned) for (const c of chunks.values()) if (c.treeMesh) leaves(c)
}
function placeTree(c, i, fall = 0) {
  const t = c.trees[i], e = c.edit?.trees.get(i)
  qt.setFromAxisAngle(UP, t.rot)
  let y = t.y
  if (e !== undefined) { qt.premultiply(q2.setFromAxisAngle(v3.set(Math.sin(e), 0, -Math.cos(e)), -fall)); y = ground(t.x, t.z) + (fall > 1 ? .8 : 0) }
  const s = e !== undefined && inPit(t.x, t.z) ? 0 : t.s // nothing left of those in a pit
  c.treeMesh.setMatrixAt(i, m4.compose(v3.set(t.x - c.x, y, t.z - c.z), qt, s3.set(s, s, s)))
  c.treeMesh.instanceMatrix.needsUpdate = true
}
const q2 = new THREE.Quaternion()

// The lowest floors get less of the sky, and more floors do where taller houses stand round about (hemmed: how many)
const tintBlock = (c, b, n) => c.blockMesh.setColorAt(b.base + n, col.set(b.tone).multiplyScalar((.92 + hash(b.base + n, c.cx, c.cz) * .12) * (1 - .3 * Math.exp(-Math.floor(n / b.nx / b.nz) / (.7 + b.hemmed * .5)))))
function placeBlock(c, b, n) {
  const i = n % b.nx, j = Math.floor(n / b.nx) % b.nz, k = Math.floor(n / b.nx / b.nz), v = c.edit?.blocks.get(b.base + n)
  // Dead ground-floor blocks stay as low, scorched rubble.
  const h = v === undefined ? BH : k === 0 && !inPit(b.x, b.z) ? 1.5 + v * 4 : 0 // but a pit swallows it
  m4.makeScale(h ? BW : 0, h, h ? BW : 0).setPosition(b.x + (i + .5) * BW - c.x, b.y + k * BH, b.z + (j + .5) * BW - c.z)
  c.blockMesh.setMatrixAt(b.base + n, m4)
  if (v !== undefined) c.blockMesh.setColorAt(b.base + n, col.set(0x6b5c5a))
}

function build(cx, cz) {
  const k = key(cx, cz), c = { k, cx, cz, x: cx * SIZE, z: cz * SIZE, H: new Float32Array(M * M), extra: new Float32Array(N1 * N1 * 4), trees: [], buildings: [], edit: edits.get(k) }
  const pos = new Float32Array(N1 * N1 * 3), roads = pointsNear(cx, cz)
  for (let j = 0, n = 0; j < N1; j++) for (let i = 0; i < N1; i++, n++) {
    const x = c.x + i * CELL, z = c.z + j * CELL
    pos[n * 3] = i * CELL; pos[n * 3 + 2] = j * CELL; c.extra[n * 4] = forest(x, z) * ss(20, 60, baseDist(x, z)) * (roads.length ? ss(18, 46, clear(roads, x, z)) : 1); if (life.dry && height(x, z) < 5) c.extra[n * 4] = -5; c.extra[n * 4 + 2] = leaf(x, z)
  }
  for (let j = -1; j <= N1; j++) for (let i = -1; i <= N1; i++) { const x = c.x + i * CELL, z = c.z + j * CELL, h = dry(height(x, z), x, z); c.H[at2(i, j)] = roads.length ? grade(roads, x, z, h) : h }
  const base = c.base = c.H.slice()
  c.sites = sites(cx, cz, roads, (x, z) => sample(base, x - c.x, z - c.z)); if (c.sites.farm) for (let j = 0, n = 0; j < N1; j++) for (let i = 0; i < N1; i++, n++) if (planted(c.sites, c.x + i * CELL, c.z + j * CELL)) c.extra[n * 4] = -1
  c.edit?.craters.forEach(e => dent(c, e))
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('extra', new THREE.BufferAttribute(c.extra, 4)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N1 * N1 * 3), 3)); g.setIndex(groundIdx)
  c.ground = new THREE.Mesh(g, coat(k, cx, cz)); c.ground.receiveShadow = true; refreshGround(c); g.computeBoundingSphere()
  c.group = new THREE.Group(); c.group.position.set(c.x, 0, c.z); c.group.add(c.ground)
  chunks.set(k, c)

  // Trees use the untouched ground, so a crater never changes which trees exist.
  const TG = 16, at = (x, z) => sample(base, x - c.x, z - c.z)
  for (let j = 0; j < SIZE / TG; j++) for (let i = 0; i < SIZE / TG; i++) {
    const gx = cx * 30 + i, gz = cz * 30 + j, r = hash(gx, gz, 60)
    const x = c.x + (i + .15 + .7 * hash(gx, gz, 61)) * TG, z = c.z + (j + .15 + .7 * hash(gx, gz, 62)) * TG
    const cd = cityDist(x, z), f = sample2(c.extra, x - c.x, z - c.z)
    let park = false
    if (cd < CITY.r + 60) { const lx = Math.floor(x / 60), lz = Math.floor(z / 60), mx = x - lx * 60, mz = z - lz * 60; if (lot(lx, lz) || mx < 17 || mz < 17) continue; park = r < .8 }
    if (!park && r > (f > .5 ? .74 : f > .46 ? .12 : .02)) continue
    if (baseDist(x, z) < 30 || railNear(x, z)?.d < 17 || FLAK.some(g => Math.hypot(x - g[0], z - g[1]) < 28) || clear(roads, x, z) < 19 || cleared(c.sites, x, z)) continue
    const y = at(x, z)
    if (y < 8 || y > (near(cx, cz) ? 110 : 270) || bored(x, y + 5, z) || Math.abs(at(x + 6, z) - y) > 5 || Math.abs(at(x, z + 6) - y) > 5) continue
    if (clearing.at?.(x, z) || f < -1.2) continue
    c.trees.push({ x, y: y - .5, z, s: .85 + hash(gx, gz, 63) * .65, rot: r * 40, hue: sample2(c.extra, x - c.x, z - c.z, 2) + (hash(gx, gz, 64) - .5) * .42 })
  }
  if (c.trees.length) {
    c.treeMesh = new THREE.InstancedMesh(treeGeo, treeMat, c.trees.length)
    c.treeMesh.castShadow = c.treeMesh.receiveShadow = true; c.treeMesh.customDepthMaterial = DEEP
    c.trees.forEach((t, i) => placeTree(c, i, 1.5)); leaves(c)
    c.treeMesh.computeBoundingSphere(); c.group.add(c.treeMesh)
  }

  let n = 0
  const add = (x, z, nx, nz, ny, tone) => {
    let y = Infinity; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) y = Math.min(y, at(x + a * nx * BW, z + b * nz * BW))
    if (y < 5) return
    c.buildings.push({ x, z, y: y - .5, nx, nz, ny, tone, base: n, x1: x + nx * BW, z1: z + nz * BW, alive: nx * nz * ny }); n += nx * nz * ny
  }
  for (let lx = cx * 8; lx < cx * 8 + 8; lx++) for (let lz = cz * 8; lz < cz * 8 + 8; lz++) { // city lots are 60 units, 8 per chunk side
    const l = lot(lx, lz); if (l) add(lx * 60 + 13 + (47 - l.nx * BW) / 2, lz * 60 + 13 + (47 - l.nz * BW) / 2, l.nx, l.nz, l.ny, l.tone)
  }
  const s = strip(c.x + SIZE / 2, c.z + SIZE / 2)
  for (const [x, z, nx, nz, ny, tone] of AIRBASE) if (Math.floor((s.x + x) / SIZE) === cx && Math.floor((s.z + z) / SIZE) === cz) add(s.x + x, s.z + z, nx, nz, ny, tone)
  for (const h of hamlet(cx, cz)?.houses ?? []) add(h.x, h.z, 1, 1, 1, h.tone)
  if (n) {
    for (const b of c.buildings) b.hemmed = c.buildings.filter(o => o !== b && o.ny > b.ny && Math.abs(o.x - b.x) < 75 && Math.abs(o.z - b.z) < 75).length
    c.blockMesh = new THREE.InstancedMesh(blockGeo, blockMat, n); c.blockMesh.castShadow = c.blockMesh.receiveShadow = true; c.blockMesh.customDepthMaterial = DEEP
    for (const b of c.buildings) for (let i = 0, t = b.nx * b.nz * b.ny; i < t; i++) {
      tintBlock(c, b, i); placeBlock(c, b, i); if (c.edit?.blocks.has(b.base + i)) b.alive--
    }
    for (const b of c.buildings) if (c.edit?.glass?.has(b.base)) smash(c, b)
    c.blockMesh.computeBoundingSphere(); c.group.add(c.blockMesh)
  }
  shade(c); scene.add(c.group); c.group.traverse(o => { o.updateMatrix(); o.matrixAutoUpdate = false }) // the land never moves
  const due = later.get(k); later.delete(k); journal.off = true; due?.forEach(f => f()); journal.off = false
}
const AIRBASE = [[130, -200, 4, 3, 1, 0x8a9a45], [130, -130, 4, 3, 1, 0x8a9a45], [130, -60, 4, 3, 1, 0x8a9a45], [160, 20, 1, 1, 4, 0xf4f1e4], [130, 60, 3, 2, 2, 0xc9c9c6], [130, 120, 4, 3, 1, 0x7d7b85], [130, 180, 2, 2, 1, 0xd9a090]]
function lot(lx, lz) {
  const d = cityDist(lx * 60 + 36, lz * 60 + 36), r = hash(lx, lz, 80)
  if (d > CITY.r - 20 || r < .12) return null
  const core = 1 - ss(60, 480, d)
  return { nx: 2 + (hash(lx, lz, 81) > .5), nz: 2 + (hash(lx, lz, 82) > .5), ny: 1 + Math.floor(hash(lx, lz, 83) * 3 + core * (2 + hash(lx, lz, 84) * 9)), tone: TINTS[Math.floor(hash(lx, lz, 85) * TINTS.length)] }
}
function drop(c) {
  scene.remove(c.group); c.ground.geometry.dispose(); c.treeMesh?.dispose(); c.blockMesh?.dispose(); chunks.delete(c.k); lastC = whole = null
}

function sample(H, lx, lz) { // same triangle split as the mesh
  const x = clamp(lx / CELL, 0, N - .001), z = clamp(lz / CELL, 0, N - .001), i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, n = at2(i, j)
  return u + v < 1 ? H[n] + (H[n + 1] - H[n]) * u + (H[n + M] - H[n]) * v
    : H[n + M + 1] + (H[n + M] - H[n + M + 1]) * (1 - u) + (H[n + 1] - H[n + M + 1]) * (1 - v)
}
const sample2 = (E, lx, lz, k = 0) => E[(clamp(Math.round(lz / CELL), 0, N) * N1 + clamp(Math.round(lx / CELL), 0, N)) * 4 + k]
export function ground(x, z) { const e = sink.value.z && deep(x, z); if (e) return e; const d = deck(x, z); if (d) return d; const c = chunkAt(x, z); return c ? sample(c.H, x - c.x, z - c.z) : dry(height(x, z), x, z) }
export const surface = (x, z, y) => y > SPLIT ? MOON + lunar(x, z, y) : (y === undefined ? y : bored(x, y, z)) ?? (sink.value.z && deep(x, z) || Math.max(0, ground(x, z))) // y: how high whoever asks is, for whoever may be in a tunnel

export function blockAt(x, y, z) {
  const c = chunkAt(x, z); if (!c) return null
  for (const b of c.buildings) if (x >= b.x && x < b.x1 && z >= b.z && z < b.z1 && y >= b.y && y < b.y + b.ny * BH) {
    const n = (Math.floor((y - b.y) / BH) * b.nz + Math.floor((z - b.z) / BW)) * b.nx + Math.floor((x - b.x) / BW)
    if (!c.edit?.blocks.has(b.base + n)) return { c, b, n }
  }
  return null
}
// life.dry lets the sea out: what was under water is then a low, bare plain. Only for what is laid out while it is so; the roads never look at this
const dry = (h, x, z) => life.dry && h < 6 ? 1.2 + (h + 30) * .133 + noise(x / 170, z / 170, 77) * 11 * ss(6, -9, h) : h
export const clearing = { at: null } // where nothing grows, while somebody needs the room: set before the land is laid out
export function treeAt(x, y, z, pad = 0) {
  const c = chunkAt(x, z); if (!c) return null
  for (let i = 0; i < c.trees.length; i++) { const t = c.trees[i], r = 4.6 * t.s + pad; if (Math.abs(x - t.x) < r && Math.abs(z - t.z) < r && y > t.y - 8 && y < t.y + 11 * t.s + pad && !c.edit?.trees.has(i)) return { c, i, t } }
  return null
}
export const solid = (x, y, z) => y < surface(x, z, y) || !!blockAt(x, y, z) || !!lifeAt(x, y, z)

const falling = []
export function fellTree({ c, i }, dx, dz, wait = 0) { const dir = Math.atan2(-dz, -dx); const e = c.edit = editOf(c.k); if (e.trees.has(i)) return; e.trees.set(i, dir); note('t', c.k, { i, dir }); falling.push({ c, i, a: 0, w: wait ? 1.6 : .4, wait }) }

// Kill blocks (n: one or a list), then bring down everything above a storey that is mostly gone or no longer holds up the middle.
// Which blocks end up gone never depends on the order of the hits, so rooms stay the same for everyone.
export function killBlock({ c, b, n }, onFall, all = false, from = null) {
  const e = c.edit = editOf(c.k), per = b.nx * b.nz, hit = [], fall = [], ids = [], cx = (b.x + b.x1) / 2, cz = (b.z + b.z1) / 2
  const kill = (m, list) => {
    if (e.blocks.has(b.base + m)) return
    e.blocks.set(b.base + m, Math.random()); b.alive--; placeBlock(c, b, m); ids.push(b.base + m)
    list.push({ x: b.x + (m % b.nx + .5) * BW, y: b.y + (Math.floor(m / per) + .5) * BH, z: b.z + (Math.floor(m / b.nx) % b.nz + .5) * BW })
  }
  if (!all) for (const m of [n].flat()) kill(m, hit)
  let down = all, sway = null, y = b.y
  for (let k = 0; k < b.ny; k++) {
    if (down) { for (let m = 0; m < per; m++) kill(k * per + m, fall); continue }
    let alive = 0, sx = 0, sz = 0, x0 = 9, x1 = 0, z0 = 9, z1 = 0
    for (let m = 0; m < per; m++) if (!e.blocks.has(b.base + k * per + m)) { const i = m % b.nx, j = Math.floor(m / b.nx); alive++; sx += i + .5 - b.nx / 2; sz += j + .5 - b.nz / 2; x0 = Math.min(x0, i); x1 = Math.max(x1, i + 1); z0 = Math.min(z0, j); z1 = Math.max(z1, j + 1) }
    down = alive / per < .4 || x0 >= b.nx / 2 || x1 <= b.nx / 2 || z0 >= b.nz / 2 || z1 <= b.nz / 2
    if (down) { y = b.y + (k + .6) * BH; sway = alive ? { x: -sx, z: -sz } : from && { x: from.x - cx, z: from.z - cz }; if (sway && Math.hypot(sway.x, sway.z) < (alive ? .1 : 5)) sway = null } // it goes over the side that is missing
  }
  ;(e.hit ??= new Map()).set(b.base, time.value); if (ids.length) note('b', c.k, { ids, hit: hit.length, sway, y, from }); onFall({ b, hit, fall, sway, y, from })
  c.blockMesh.instanceMatrix.needsUpdate = true; c.blockMesh.instanceColor.needsUpdate = true
}

// Builders put blocks back. What is sent is always everything still missing from the building, so games that saw things in another order agree again after the next block
export const missing = (c, b) => { const out = []; for (let n = 0, t = b.nx * b.nz * b.ny; n < t; n++) if (c.edit?.blocks.has(b.base + n)) out.push(n); return out }
export function rebuildTo(c, b, dead) { // dead: the blocks that are still gone
  const e = c.edit = editOf(c.k), gone = new Set(dead), ids = []
  for (let n = 0, t = b.nx * b.nz * b.ny; n < t; n++) {
    const id = b.base + n, was = e.blocks.has(id); if (was === gone.has(n)) continue
    if (was) { ids.push(id); e.blocks.delete(id); b.alive++; tintBlock(c, b, n); if (b.hits) b.hits[n] = 0 } else { e.blocks.set(id, .5); b.alive-- }
    placeBlock(c, b, n)
  }
  if (ids.length) note('r', c.k, { ids })
  if (!gone.size && e.glass?.delete(b.base)) { b.smashed = false; for (let n = 0, t = b.nx * b.nz * b.ny; n < t; n++) tintBlock(c, b, n) }
  c.blockMesh.instanceMatrix.needsUpdate = c.blockMesh.instanceColor.needsUpdate = true
}
const BITS = 45 // to a number: three of them hold the biggest building
export const packMissing = list => { const m = [0, 0, 0]; for (const n of list) m[n / BITS | 0] += 2 ** (n % BITS); return m }
const unpackMissing = m => m.flatMap((v, i) => Array.from({ length: BITS }, (_, k) => Math.floor(v / 2 ** k) % 2 ? i * BITS + k : -1).filter(n => n >= 0))
export const site = { built: () => {} } // rebuild.js listens in to put up a crane
export function fillCrater(x, z, only) {
  const pit = pits.findIndex(q => Math.abs(q.x - x) < .01 && Math.abs(q.z - z) < .01), R = pit < 0 ? 130 : pits.splice(pit, 1)[0].r * 1.7
  for (let i = Math.floor((x - R) / SIZE); i <= Math.floor((x + R) / SIZE); i++) for (let j = Math.floor((z - R) / SIZE); j <= Math.floor((z + R) / SIZE); j++) {
    const k = key(i, j), c = chunks.get(k); if (only && only !== k) continue
    if (!c) { wait(k, () => fillCrater(x, z, k)); continue }
    const list = c.edit?.craters ?? [], n = list.findIndex(q => Math.abs(q.x - x) < .01 && Math.abs(q.z - z) < .01); if (n < 0) continue
    const q = list.splice(n, 1)[0]; note('f', k, { q }); dent(c, q, -1); soot(c); refreshGround(c)
  }
}
function soot(c) { // what is left of the burn marks
  for (let n = 1; n < c.extra.length; n += 4) c.extra[n] = 0
  const H = c.H; c.H = H.slice(); for (const k of c.edit.craters) dent(c, k); c.H = H
}

function smash(c, b) { // only for show, so nobody else is told
  b.smashed = true; const a = c.blockMesh.instanceColor
  for (let n = b.base, end = n + b.nx * b.nz * b.ny; n < end; n++) if (!c.edit?.blocks.has(n)) a.setX(n, a.getX(n) + SMASHED)
  a.needsUpdate = true
}
export function smashWindows(p, r, shards) { // every building this close loses its glass, once
  for (const [dx, dz] of [[-r, -r], [r, -r], [-r, r], [r, r]]) {
    const c = chunkAt(p.x + dx, p.z + dz)
    if (c) for (const b of c.buildings) if (!b.smashed && b.alive && Math.hypot(p.x - clamp(p.x, b.x, b.x1), p.y - clamp(p.y, b.y, b.y + b.ny * BH), p.z - clamp(p.z, b.z, b.z1)) < r) {
      const e = c.edit = editOf(c.k); (e.glass ??= new Set()).add(b.base); smash(c, b); shards(b)
    }
  }
}

// Damage to ground that is not loaded waits for it
const later = new Map(), quiet = () => {}
const wait = (k, f) => { if (!later.has(k)) later.set(k, []); later.get(k).push(f) }
export function resetWorld() { for (const c of [...chunks.values()]) drop(c); edits.clear(); later.clear(); caveIn(); dig(); due.length = falling.length = journal.length = pits.length = 0; life.roads.reset() }
export function redo(e, onFall) { // a block or tree another player destroyed: ['b', cx, cz, block, whole building] or ['t', cx, cz, tree, direction]
  if (e[0] === 'v') return fillCrater(e[1], e[2]) // ['v', x, z]: a crater filled in
  const [kind, cx, cz, n, a] = e, k = key(cx, cz), c = chunks.get(k); if (!c) return wait(k, () => redo(e, quiet))
  if (kind === 't') { if (c.trees[n]) fellTree({ c, i: n }, -Math.cos(a), -Math.sin(a)); return }
  const b = c.buildings.find(b => n >= b.base && n < b.base + b.nx * b.nz * b.ny); if (!b) return
  if (kind === 'u') { rebuildTo(c, b, unpackMissing(e.slice(4))); return site.built(c, b) } // ['u', cx, cz, first block, what is still missing]
  killBlock({ c, b, n: n - b.base }, onFall, !!a)
}
// For the black box: takes one entry of the journal back, or lets it happen again. show: what to do with a building that comes down
export function replayEdit({ k, c: at, ids, hit, sway, y, from, q, i, dir }, done, show) {
  const c = chunks.get(at), e = editOf(at); if (k === 'r' || k === 'f') done = !done; if (c) c.edit = e
  if (k === 't') { if (done) e.trees.set(i, dir); else e.trees.delete(i); if (!c) return; if (done && show) falling.push({ c, i, a: 0, w: .4, wait: 0 }); else { for (let n = falling.length; n--;) if (falling[n].c === c && falling[n].i === i) falling.splice(n, 1); placeTree(c, i, 1.5) } }
  else if (q) {
    const n = e.craters.findIndex(o => o.x === q.x && o.z === q.z); if (done === n >= 0) return
    if (done) e.craters.push(q); else e.craters.splice(n, 1)
    if (c) { dent(c, q, done ? 1 : -1); if (!done) soot(c); refreshGround(c) }
  } else {
    const b = c?.buildings.find(b => ids[0] >= b.base && ids[0] < b.base + b.nx * b.nz * b.ny), list = []
    for (const id of ids) {
      if (e.blocks.has(id) === done) continue
      if (done) e.blocks.set(id, .5); else e.blocks.delete(id); if (!b) continue
      const n = id - b.base; b.alive += done ? -1 : 1; if (!done) tintBlock(c, b, n); placeBlock(c, b, n); list.push({ x: b.x + (n % b.nx + .5) * BW, y: b.y + (Math.floor(n / b.nx / b.nz) + .5) * BH, z: b.z + (Math.floor(n / b.nx) % b.nz + .5) * BW })
    }
    if (!list.length) return
    c.blockMesh.instanceMatrix.needsUpdate = c.blockMesh.instanceColor.needsUpdate = true; if (done && show && k === 'b') show({ b, hit: list.slice(0, hit), fall: list.slice(hit), sway, y, from })
  }
}
const r2 = v => Math.round(v * 100) / 100
export const packWorld = near => [...edits].filter(([k]) => near((+k.split(',')[0] + .5) * SIZE, (+k.split(',')[1] + .5) * SIZE)).map(([k, e]) => [k, [...e.blocks].map(([i, v]) => [i, r2(v)]), [...e.trees].map(([i, v]) => [i, r2(v)]), e.craters.map(({ x, z, r, depth, cut }) => ({ x, z, r, depth, cut })), [...e.glass ?? []]])
export function swapWorld(w) { // another world with other damage, from packWorld. Returns the way back
  const old = [...edits], due = [...later], clean = () => { for (const c of [...chunks.values()]) drop(c); edits.clear(); later.clear(); falling.length = 0 }
  clean(); for (const [k, b, t, c, g] of w) edits.set(k, { blocks: new Map(b), trees: new Map(t), craters: c.map(q => ({ ...q })), glass: new Set(g) }); journal.off = true
  return () => { clean(); for (const [k, e] of old) edits.set(k, e); for (const [k, f] of due) later.set(k, f); journal.off = false }
}
const shaped = (x, z) => grade(pointsNear(Math.floor(x / SIZE), Math.floor(z / SIZE)), x, z, height(x, z)) // the untouched ground, with its roads
// Anything bigger than this is taken a chunk at a time, one each step from the middle outwards, so that a phone never has to do it all at once
// The very biggest (over 600) also waits for the shockwave to get there
export const SHOCK = 430
const HUGE = 120, due = []; let now = 0
export function blast(p, r, onFall, only, cut) { // cut: take the ground down to this height, and everything standing on it
  if (r > HUGE && !only) {
    const at = { x: p.x, y: p.y, z: p.z }, R = r * 1.4, all = []; life.roads.hit(at, r)
    if (r > 600 && !pits.some(q => Math.hypot(q.x - p.x, q.z - p.z) < q.r * 2)) pits.push(at.pit = { x: p.x, z: p.z, r: r * .45, depth: 170 }) // two in one place would dig below the sea
    for (let x = Math.floor((p.x - R) / SIZE); x <= Math.floor((p.x + R) / SIZE); x++) for (let z = Math.floor((p.z - R) / SIZE); z <= Math.floor((p.z + R) / SIZE); z++) all.push([x, z])
    const far = ([x, z]) => Math.hypot((x + .5) * SIZE - p.x, (z + .5) * SIZE - p.z); all.sort((a, b) => far(a) - far(b))
    for (const [x, z] of all) { const k = key(x, z), go = (f, c) => c && blast(at, r, f, c); if (chunks.has(k)) due.push({ at: r > 600 ? now + Math.max(0, far([x, z]) - SIZE / 2) / SHOCK : 0, go: () => chunks.has(k) ? go(onFall, chunks.get(k)) : wait(k, () => go(quiet, chunks.get(k))) }); else wait(k, () => go(quiet, chunks.get(k))) }
    return
  }
  const near = only ? [only] : []
  if (!only) for (let x = Math.floor((p.x - r * 2) / SIZE); x <= Math.floor((p.x + r * 2) / SIZE); x++) for (let z = Math.floor((p.z - r * 2) / SIZE); z <= Math.floor((p.z + r * 2) / SIZE); z++) {
    const c = chunks.get(key(x, z)); if (c) near.push(c); else { const at = { x: p.x, y: p.y, z: p.z }; wait(key(x, z), () => blast(at, r, quiet, chunks.get(key(x, z)), cut)) }
  }
  if (!only) life.roads.hit(p, r)
  if (p.y - shaped(p.x, p.z) < r * .5) { // the untouched height, so the order of blasts never matters
    const k = r > 600 ? p.pit : cut === undefined ? { x: p.x, z: p.z, r: r * .62, depth: r > HUGE ? 12 : r * .26 } : { x: p.x, z: p.z, r, depth: 0, cut } // a wide one stays shallow, or every town by the sea would become a lake
    if (k && (r <= 600 || pits.includes(k))) for (const c of near) { (c.edit = editOf(c.k)).craters.push(k); note('c', c.k, { q: k }); dent(c, k); refreshGround(c) }
  }
  for (const c of near) {
    for (const b of c.buildings) {
      if (!b.alive) continue
      const dx = p.x - clamp(p.x, b.x, b.x1), dy = cut === undefined ? p.y - clamp(p.y, b.y, b.y + b.ny * BH) : 0, dz = p.z - clamp(p.z, b.z, b.z1), d = Math.hypot(dx, dy, dz)
      if (d >= r) continue
      const lost = [], small = b.nx * b.nz * b.ny === 1 // the blast takes the blocks it reaches; what they carried follows
      for (let n = 0; n < b.nx * b.nz * b.ny; n++) { // neighbours lose the blocks facing the blast
        const x = b.x + (n % b.nx + .5) * BW, y = b.y + (Math.floor(n / b.nx / b.nz) + .5) * BH, z = b.z + (Math.floor(n / b.nx) % b.nz + .5) * BW
        if ((small || Math.hypot(x - p.x, cut === undefined ? y - p.y : 0, z - p.z) < r * .8) && !c.edit?.blocks.has(b.base + n)) lost.push(n)
      }
      if (lost.length) killBlock({ c, b, n: lost }, onFall, false, { x: p.x, y: p.y, z: p.z })
    }
    c.trees.forEach((t, i) => { const d = Math.hypot(t.x - p.x, cut === undefined ? t.y - p.y : 0, t.z - p.z); if (d < r * (r > HUGE ? 1.35 : 1.9)) fellTree({ c, i }, t.x - p.x, t.z - p.z, .02 + (r > 600 ? Math.random() * .8 : d / 260)) }) // flattened as the shockwave gets there
  }
}

let whole = null, ring = [] // chunk offsets, nearest first
for (let z = -RADIUS; z <= RADIUS; z++) for (let x = -RADIUS; x <= RADIUS; x++) if (Math.hypot(x, z) <= RADIUS + .3) ring.push([x, z])
ring.sort((a, b) => Math.hypot(...a) - Math.hypot(...b))

export function updateWorld(p, dt, budget = 1) {
  now += dt; if (due[0]?.at <= now) due.shift().go()
  time.value += dt; blockMat.emissiveIntensity = 1 + clock.dark * 1.6
  const cx = Math.floor(p.x / SIZE), cz = Math.floor(p.z / SIZE)
  const here = key(cx, cz)
  if (whole !== here) { let n = budget; for (const [x, z] of ring) if (!chunks.has(key(cx + x, cz + z))) { if (budget > 1) while (!ready(cx + x, cz + z)); else if (!ready(cx + x, cz + z)) { n = 0; break } build(cx + x, cz + z); if (--n <= 0) break } if (n > 0) whole = here } // all there until the next chunk border
  life.roads.load(p, budget)
  for (const c of chunks.values()) {
    if (Math.hypot(c.cx - cx, c.cz - cz) > RADIUS + 1.5) drop(c)
    else if (c.treeMesh) { const d = Math.hypot(c.x + SIZE / 2 - p.x, c.z + SIZE / 2 - p.z); c.treeMesh.visible = d < detail.trees; c.treeMesh.geometry = d < detail.near ? treeGeo : farTree }
  }
  for (let i = falling.length; i--;) {
    const f = falling[i]; if ((f.wait -= dt) > 0) continue; f.w += f.w * 3.2 * dt + dt; f.a = Math.min(1.5, f.a + f.w * dt)
    placeTree(f.c, f.i, f.a); if (f.a >= 1.5) falling.splice(i, 1)
  }
}
