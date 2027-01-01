// One job a day in free flight, the same for everybody, six taking turns. Red smoke stands over the place all day and flying into it begins the job. dailyjobs.js has what happens in each.
// Nothing is lost by missing a day. A finished job leaves a mark on the jet (marks.js), a gold one if its dare was done too.
import * as THREE from 'three'
import { scene, camera, skyUniform, skyTime, NOISE, SKY } from './render.js'
import { saved, save } from './touch.js'
import { LIST } from './dailyjobs.js'
import { JOBS, FIGHTS, quest, offer, answer, drop, giveUp } from './quests.js'
import { setHeat, heat } from './heat.js'
import { surface } from './world.js'
import { volcano } from './volcano.js'
import { tempo } from './tempo.js'
import { feat } from './looks.js'
import { hooks, jolt, buzz } from './fx.js'
import * as sfx from './audio.js'

export const daily = { day: null, i: 0, job: LIST[0], on: false, wait: 0, armed: true, calm: 0, up: 0 } // on: the job is going on. wait: seconds until it begins again after it was lost. armed: false until the jet has left the smoke once. calm: seconds after a job in which the smoke is only smoke
export const today = () => { const d = new Date(); return Math.floor((d - d.getTimezoneOffset() * 6e4) / 864e5) } // turns over at midnight where the player is
const KEY = () => 'mark' + 'ABCDEF'[daily.i], how = () => saved.tally?.[KEY()] ?? 0
export const done = () => saved.tally?.today === daily.day
export const pick = (day = today()) => { if (day === daily.day || daily.on) return; daily.day = day; daily.i = day % LIST.length; daily.job = LIST[daily.i] }
pick()
const state = () => done() ? how() > 1 ? 'Done, in gold' : 'Done' : 'Not done yet'
export const label = () => { pick(); return [daily.job.name, state()] }
export const line = () => { const l = label().join('. '), d = daily.job.dare; return `Today: ${l}` + (how() === 1 ? `. The dare: ${d.toLowerCase()}` : '') }
export const fits = ({ spec: s, tank }) => !tank && !['heli', 'rocket', 'ship', 'foot', 'car', 'steady'].some(k => s[k])

JOBS.today = {
  limit: 1e6, late: '', get on() { return daily.on }, get call() { return daily.job.call }, get hint() { return `${daily.job.call.split('. ')[0]}. FLY INTO THE RED SMOKE` },
  find: () => ({ name: 'TODAY', p: new THREE.Vector3(daily.job.at.x, 200, daily.job.at.z) }),
  step(dt, t, f, go, left, alive) {
    if (!go) return
    if (!fits(f) || Math.hypot(f.pos.x - daily.job.at.x, f.pos.z - daily.job.at.z) > daily.job.far) return { lost: 'NO WORRIES, MAYBE LATER' }
    if (daily.wait) { if ((daily.wait -= dt) <= 0) { daily.wait = 0; hooks.again() } return }
    const r = daily.job.step(dt, t, f, alive)
    if (r?.lost) { daily.wait = 3.4; sfx.drain(); return { say: r.lost } }
    if (r?.won) {
      const first = !done(), had = how(); feat(KEY(), r.gold ? 2 : 1, true)
      if (first) { feat('today', daily.day, true); hooks.feat('daily') } save()
      return { won: r.won + (r.gold || had > 1 ? '' : '. ' + daily.job.dare) }
    }
    return r
  },
  stop() { if (daily.on) daily.job.stop(daily.f); daily.on = daily.armed = false; daily.wait = 0; daily.calm = 15; return [] },
}
FIGHTS.push('today') // so nothing else turns up meanwhile

export function startDaily(f) { // from the smoke, from the main menu, or once more after a crash: where the jet begins
  if (!daily.on) { drop(); offer(f, 'today'); daily.on = true; answer(f) }
  daily.f = f; daily.wait = 0; setHeat(0); volcano.hold = null; volcano.rest = false
  if (daily.job.ruin) { daily.job.ruin = false; hooks.rebuild() }
  return daily.job.start(f)
}

// The smoke: big square-edged puffs climbing one behind the other. From far off it is drawn closer and smaller, like the volcano's
const N = 44, TALL = 1500, pos = []; for (let i = 0; i < N; i++) for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) pos.push(x, y, i / N)
const base = { value: new THREE.Vector3() }, smoke = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { sky: skyUniform, time: skyTime, base },
  vertexShader: `uniform float time;uniform vec3 base;varying vec3 vP;varying vec2 vC;varying float vD,vH,vN;void main(){
    float h=fract(position.z+time*.012),n=position.z*${N}.;vH=h;vN=n;vC=position.xy;
    vec3 c=base+vec3(h*h*260.+sin(n*2.4)*(8.+34.*h),h*${TALL}.,h*h*-90.+cos(n*3.7)*(8.+34.*h));
    vec3 v=c-cameraPosition;float d=length(v);vD=d;v*=min(1.,3300./d);
    float r=(15.+95.*sqrt(h))*min(1.,3300./d);vP=c-cameraPosition;
    vec4 q=viewMatrix*vec4(cameraPosition+v,1.);q.xy+=position.xy*r;gl_Position=projectionMatrix*q;}`,
  fragmentShader: `uniform float time;varying vec3 vP;varying vec2 vC;varying float vD,vH,vN;${NOISE}${SKY}void main(){
    vec2 g=floor(vC*7.+.5)/7.;float b=bayer(gl_FragCoord.xy),e=length(g)+.34*vn(g*2.2+vec2(vN,time*.12));
    if(e>1.||b<smoothstep(.62,1.,vH)||b<smoothstep(90.,20.,vD))discard;
    vec3 v=normalize(vP),c=mix(hex(0x8f2b33),hex(0xe0503c),step(.1,g.y*.8-g.x*.35+vn(g*3.+vN)*.5-.2))*(.35+.65*sky[12].y);
    gl_FragColor=vec4(bank(mix(c,skyCol(v),smoothstep(1800.,14000.,vD)*.5),v,vD),1.);}` }))
smoke.frustumCulled = smoke.visible = false; scene.add(smoke)

export function stepDaily(dt, t, f, alive, on) { // on: free flight by yourself
  pick(); const { at } = daily.job; smoke.visible = on && f.pos.y < 5000 && !daily.on
  if (!on) { daily.up = 0; return }
  if (smoke.visible) base.value.set(at.x, Math.max(0, surface(at.x, at.z)) - 8, at.z)
  if (!alive || f.landed || daily.on || !fits(f)) return
  const d = Math.hypot(f.pos.x - at.x, f.pos.z - at.z); daily.calm -= dt; if (d > 260) daily.armed = true
  if (d < 62 && daily.armed && daily.calm <= 0 && f.pos.y < 1100 && quest.stage !== 'go' && !quest.hold) { sfx.whoosh(); jolt(.6); buzz(60, .6); return hooks.again() }
  if ((daily.up += dt) < 7 || done() || saved.daily?.told === daily.day || quest.stage || quest.hold || quest.hush || heat.stars || !tempo.free) return
  saved.daily = { told: daily.day }; save(); offer(f, 'today') // it rings once a day
}
