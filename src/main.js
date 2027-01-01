import './quick.js'
import * as THREE from 'three'
import { sky, holes, cloudy } from './clouds.js'
import { stepStorm, stormAt, strikeNear, weather, rough, calm } from './storm.js'
import { wild, stepWild, calmWild, swirl, spoutAt, fogAt, lightsAt } from './wild.js'
import { skyTime, far, grit, scene, camera, render, renderer, NOISE, aimSun, stats, resize, clock, flare, lamp, mood, heat as heatAir, shaft, setClock, warm, warmDeep, resting, rest, W, H } from './render.js'
import { Flight, JETS, CLIMB, HIGH, EDGE, burn, DT, TICK, G, NEAR, levelling, setStep, sweet } from './flight.js'
import { stepGlow, showDust } from './space.js'
import * as halo from './station.js'
import { MOON, aloft, lost, flip, past, load, lunar, dents, tide, spot as landing, under as roofed } from './lunar.js'
import { world as globe, WORLDS, site, gap as opening, wet, seaTop, dive } from './worlds.js'
import * as planet from './planet.js'
import * as stars from './stars.js'
import { starOf, worldOf } from './stars.js'
import { part } from './company.js'
import { chart, setupChart, stepChart } from './chart.js'
import { land } from './landmap.js'
import { setupDesign, stepDesign, design } from './design.js'
import { yard, stepYard, drawYard, hideYard, berth as own, siteOf, stateOf, spy, ringOf, partner } from './yard.js'
import { KINDS, cost } from './modules.js'
import { shield, setupShield, full, press } from './shield.js'
import { shove } from './drill.js'
import { thud as quake } from './heavy.js'
import { warp, hasDrive, course, heading, setupWarp, stepWarp, stepCome, stay, foldWarp, showWarp, drawWarp } from './warp.js'
import { stepScan, drawScan, scan, reached, trip, known, nameOf, placeName, canName } from './scan.js'
import { strange, stepStrange, drawStrange, hideStrange, hit as struckOdd } from './strange.js'
import { finds, canPlant, plant, stepFinds, drawFinds, hideFinds, settleIn } from './finds.js'
import { stepKnack, drawKnack, canBurst, burst, sunk, lava } from './knacks.js'
import { haste, stepBurn, showBurn, drawBurn } from './burn.js'
import { tempo, stepTempo } from './tempo.js'
import { focus, toggleFocus, resetFocus, stepFocus } from './focus.js'
import { whole, stepWhole } from './whole.js'
import { graze, stepGraze } from './graze.js'
import { inTunnel, spanOf } from './spans.js'
import { thief } from './thief.js'
import { gale, stepGale, drawGale, calmGale } from './gale.js'
import { breakers, stepBreakers, drawBreakers, stopBreakers, slowBreakers } from './breakers.js'
import { cutter, slowCutter } from './cutter.js'
import { meteors, stepMeteors, drawMeteors, clearMeteors, shower } from './meteors.js'
import { town, place as colonyAt, hideColony, stepColony, drawColony, relay } from './colony.js'
import { cheat, setupCheats, stepCheats, drawCheats, saved as spared } from './cheats.js'
import { settled, struckTown, razeTown, chipTown, townIn, drawSettled, hideSettled } from './settled.js'
import { convoy, beside, slowNear, ran, stepConvoy, drawConvoy, hideConvoy } from './convoy.js'
import * as luna from './moonbase.js'
import { rampAt, drawRamp, hideRamp, hit as struckRamp } from './ramp.js'
import { gun, canRail, stepRail, showRail, stopRail } from './railgun.js'
import { setupAccount, keepUp, newest, account } from './account.js'
import { putAway } from './saves.js'
import './drill.js'
import { card, stepCard, turnCard, shutCard, fireCard, drawCard, setupCard } from './railcard.js'
import { orbiters, slot, placeAt, stepOrbiters, carryAll, struck, drawOrbiters, hideOrbiters } from './orbiters.js'
import { Rocket, arriving, padAt, haul, stepHaul, showHaul, showPad, arrive, skip, dig } from './rocket.js'
import { stepArms, clearArms, watching, beaming } from './spacearms.js'
import { Foot, print, showPrints, ROOMS, inside } from './foot.js'
import { strays, STRAY, morph, claim, where as wreckAt, setupStrays, nameOfStray, drawStrays, hideStrays } from './strays.js'
import { visitors, stepVisitors, drawVisitors, hideVisitors, hush, greet, mine as theirs } from './visitors.js'
import { moths, stepMoths, drawMoths, hideMoths } from './moths.js'
import { barns, setupBarns, stepBarns, drawBarns, hideBarns, chore, lookOf, broken, lost as dropOld } from './barns.js'
import { Tank, Ship, wrap } from './tank.js'
import { jetModel } from './jet.js'
import { tankModel, TANKS } from './armor.js'
import { gust, updateWorld, surface, ground, blockAt, treeAt, solid, chunks, edits, detail, setDetail, killBlock, resetWorld, turnSeason, kept, hot as ashen } from './world.js'
import { season } from './season.js'
import { volcano, eruptAt, stepVolcano, scorch, calmVolcano } from './volcano.js'
import * as fx from './fx.js'
import { aimBombs, sight } from './bombs.js'
import { wreckage, mend } from './wear.js'
import { falling } from './rubble.js'
import { flung } from './fling.js'
import { stepThreat, threat } from './threat.js'
import { stepAir, wet as soaked, touchdown as tyres } from './air.js'
import { shine } from './shine.js'
import * as sfx from './audio.js'
import { drawHud, show as showHud, glassy, fitHud, drawName, box, scale, OY } from './hud.js'
import { paint, shiftPaint } from './jet.js'
import { PAINTS, TRAILS, feat, worn, seat as painted } from './looks.js'
import { net, join, leave, died, fired, stepNet } from './net.js'
import { seeker, stepFoes, stepSeeker, war, spawn, spawnTank, terrain, craft } from './foes.js'
import { heat, setHeat, stepHeat, rout } from './heat.js'
import { stepGunner } from './gunner.js'
import { wing, callWing, stepWing } from './wing.js'
import { minimap } from './minimap.js'
import { cargo, stepCargo, clearCargo } from './cargo.js'
import { stepTsar, clearTsar, falling as tsars } from './tsar.js'
import { baseDist, deck, strip, CARRIER, cityAt } from './height.js'
import { life, lifeAt, carNear, stepLife, stepCables, cables, resetLife } from './life.js'
import { COURSES, KNOWN, bored, digs } from './racemap.js'
import { wagon, loose, timetable, STOPS, railNear, at as railAt } from './rail.js'
import './traffic.js'
import { berth, nearestDock, hamlet } from './roads.js'
import { docks, stepDocks, alongside, hideShip } from './docks.js'
import { stepFlak } from './flak.js'
import { fleet } from './fleet.js'
import { giants, stepGiants } from './giants.js'
import { front, weaken, stepWar, unpackWar, packWar, take, launch, open as reachable } from './frontline.js'
import { era, MISSIONS, pickEra, startEra, stopEra, stepEra, drawEra, best as bestEra } from './eras.js'
import { armada, struckArmada, slowBattle, stepArmada, drawArmada, hideArmada, stopArmada, meet, encounter } from './armada.js'
import { corvus, stepCorvus, fought, books, toll, slowRaid } from './corvus.js'
import { startFront, stopFront, stepFront, drawFront, hostile, base, targets, pick } from './front.js'
import { map, openMap, stepMap, borders, field } from './warmap.js'
import { stepNature, nature } from './nature.js'
import { stepFolk, folk } from './folk.js'
import { stepRescue, rescue } from './rescue.js'
import { stepCountry, country } from './country.js'
import { stepSkies, skies } from './skies.js'
import { behind, cover } from './cockpit.js'
import { fairs, stepFairs } from './fairs.js'
import { radio, hear, stepRadio, drawRadio } from './radio.js'
import { stepNightlife, nightlife } from './nightlife.js'
import { stepRebuild, rebuild, mendStrip } from './rebuild.js'
import { stepWash } from './wash.js'
import { winch, crew, toggleWinch, stepWinch, topOf, rooftop, flood, overboard } from './winch.js'
import { stepOdd, odd, within } from './odd.js'
import { stepSonic } from './sonic.js'
import { stepDetails, clearDetails, heard, details } from './details.js'
import { stepWires, wires } from './wires.js'
import { parachute, down, goDown, stepDown, stopDown, eject } from './eject.js'
import { showSet, showHangar, PARK, titleCamera, icon, turntable } from './title.js'
import { ROSTER, AFTER } from './roster.js'
import { career, task, JOBS, OLD, LOADS, yards, setYard, settle, bind, did, wreck, write, pay, planeOf, away as hired } from './career.js'
import * as careerApi from './career.js'
import { raise } from './raise.js'
import { tow, stow, canTow, toggleTow, heavy, stepTow } from './tow.js'
import { walk, reel, stepWalk, showWalk } from './walk.js'
import { JUNE, OTIS, openHarrow, showShed, showCentre, showYard, showHall, home, stepHarrow, forget, rivalRun, age, dusting, where } from './harrow.js'
import { office, setupOffice, open as openOffice, stepOffice } from './office.js'
import { scene as story, play as tellStory, stepScene } from './scene.js'
import { pick as answerCall, hang, stepTalk, drawPhone, quiet, phone } from './talk.js'
import { gp, pollGamepad } from './gamepad.js'
import { photo, openPhoto, closePhoto, turnPhoto, zoomPhoto, stepPhoto, placePhoto, savePhoto } from './photo.js'
import { tape, clearTape, recordTape, snapshot, openTape, closeTape, seekTape, stepTape, turnTape, zoomTape, placeTape, playTape, saveFlight, stale } from './blackbox.js'
import { album, shelf, PAGES } from './album.js'
import { replay, record, mark as best, startReplay, stopReplay, skipReplay, stepReplay, drawReplay, clearReplay } from './replay.js'
import { signal, rock, stepEmotes, stopEmotes } from './emotes.js'
import { startGhost, stepGhost, endGhost, dropGhost, split, ghost } from './ghost.js'
import { daily, startDaily, stepDaily, done as dailyDone, line as dailyLine, label as dailyLabel, fits, today } from './daily.js'
import { hands, LIST as DAILY } from './dailyjobs.js'
import { xtreme, startXtreme, stepXtreme, stopXtreme, drawXtreme } from './xtreme.js'
import { wearMarks, markCode, killCode } from './marks.js'
import { setOff } from './alarms.js'
import { streak } from './rubber.js'
import { rush, startRush, stopRush, endRush, stepRush, stepFree, favourite } from './rush.js'
import { drawRush } from './rushhud.js'
import { disaster, strike, stepDisaster, clearDisaster } from './disaster.js'
import { hitPart, real, harm, eyes, stepHarm, mendHarm, soft, bellyDown } from './harm.js'
import { quest, offer, answer, stepQuests, FIGHTS } from './quests.js'
import { escort, runaway, blaze, stepWater } from './missions.js'
import { duel } from './rival.js'
import { drawComms } from './comms.js'
import { party, startGame, stopGame, leaveGame, stepParty, drawParty, spot, wanted } from './party.js'
import { signs, stepGoal, racing } from './landmap.js'
import { race, track, best as bestRace, time as raceTime, grid, stepRace, drawRace, leaveRace } from './races.js'
import { saved, save, slot as scoreAt, desk, end, showEnd, showDone, pad, opts, openMenu, roomUi, steer, menu, garage, rematch, setupTouch, setupTitle, drawPad } from './touch.js'

const aim = new THREE.Vector3()
// What you can play as. span: width the camera frames, show: the same for the main menu, tough: how much damage gets through
const RIDES = [
  { f: new Flight(JETS[0]), model: jetModel(0), span: 10.4, show: 11, tough: 1 },
  { f: new Flight(JETS[1]), model: jetModel(1), span: 10.4, show: 11, tough: 1.2 },
  { f: new Tank(TANKS[0]), model: tankModel(0), span: 7, show: 12, tough: .5 },
  { f: new Tank(TANKS[1]), model: tankModel(1), span: 5.8, show: 10.5, tough: .8 },
  { f: new Flight(JETS[4]), model: jetModel(4), span: 10.4, show: 11.5, tough: 1.1 },
  { f: new Flight(JETS[5]), model: jetModel(5), span: 10.4, show: 11, tough: 1 },
  { f: new Flight(JETS[6]), model: jetModel(6), span: 10.4, show: 13, tough: 1.4 },
  { f: new Flight(JETS[7]), model: jetModel(7), span: 10.4, show: 11, tough: 1.1 },
  { f: new Flight(JETS[8]), model: jetModel(8), span: 10.4, show: 11, tough: 1.1 },
  { f: new Flight(JETS[9]), model: jetModel(9), span: 13.2, show: 14.5, tough: .5 },
  { f: new Flight(JETS[10]), model: jetModel(10), span: 12, show: 12.5, tough: .45 },
  { f: new Ship(TANKS[9]), model: tankModel(9), span: 56, show: 125, tough: .3 },
  { f: new Flight(JETS[12]), model: jetModel(12), span: 10.6, show: 13, tough: .7 },
  { f: new Flight(JETS[13]), model: jetModel(13), span: 16.8, show: 18, tough: .5 },
  { f: new Flight(JETS[14]), model: jetModel(14), span: 10.8, show: 14, tough: .9 },
  { f: new Rocket(JETS[15]), model: jetModel(15), span: 34, show: 46, tough: 1 },
  { f: new Flight(JETS[16]), model: jetModel(16), span: 11.6, show: 14, tough: 1 },
  { f: new Flight(JETS[17]), model: jetModel(17), span: 16, show: 17.5, tough: .6 },
  { f: new Flight(JETS[18]), model: jetModel(18), span: 11, show: 15, tough: .7 },
  { f: new Flight(JETS[19]), model: jetModel(19), span: 20.4, show: 21, tough: 1.4 },
  { f: new Flight(JETS[20]), model: jetModel(20), span: 8.2, show: 11, tough: 1.1 },
  { f: new Flight(JETS[21]), model: jetModel(21), span: 29.2, show: 30, tough: .8 },
  { f: new Flight(JETS[22]), model: jetModel(22), span: 12.4, show: 14, tough: .4 },
  { f: new Flight(JETS[23]), model: jetModel(23), span: 10.4, show: 11, tough: 1.3 },
  { f: new Flight(JETS[24]), model: jetModel(24), span: 10.4, show: 11, tough: 1.2 },
  { f: new Flight(JETS[25]), model: jetModel(25), span: 10.4, show: 11, tough: 1.05 },
  { f: new Flight(JETS[26]), model: jetModel(26), span: 13.4, show: 14, tough: 0.8 },
  { f: new Flight(JETS[27]), model: jetModel(27), span: 10.4, show: 11.5, tough: 1 },
  { f: new Flight(JETS[28]), model: jetModel(28), span: 13.6, show: 14.5, tough: 1 },
  { f: new Flight(JETS[29]), model: jetModel(29), span: 11.4, show: 13, tough: .7 },
  { f: new Flight(JETS[30]), model: jetModel(30), span: 11.4, show: 14, tough: .9 },
  { f: new Flight(JETS[31]), model: jetModel(31), span: 11.4, show: 14, tough: .6 },
  { f: new Flight(JETS[32]), model: jetModel(32), span: 11.6, show: 14, tough: .7 },
  { f: new Flight(JETS[33]), model: jetModel(33), span: 11.5, show: 14, tough: .8 }, // whichever Stray it is, see strays.js
  { f: new Flight(JETS[34]), model: jetModel(34), span: 11.8, show: 15, tough: .2 },
  { f: new Flight(JETS[35]), model: jetModel(35), span: 21.2, show: 22, tough: .45 },
  ...ROSTER.map(({ ride, span, show, tough }) => ({ f: new Flight(JETS[ride]), model: jetModel(ride), span, show, tough })),
  { f: new Foot(), model: tankModel(AFTER - 2), span: 2.9, show: 11, tough: 1.5 }, // somebody on foot: not in any list to pick from
]
const AFOOT = RIDES.length - 1; visitors.floor = (x, z, y) => surface(x, z, y); yard.cross = through; setupBarns(RIDES); barns.ride = (i, p, a) => { updateWorld(p, 0, 999); p.y += RIDES[i].f.spec.stand; setRide(i, { p, a }); snap = true }
strays.floor = visitors.floor; strays.ride = barns.ride; RIDES.forEach((r, i) => { r.f.ride = i }) // picks the cockpit
let ride = RIDES[0], f = ride.f, body = ride.model.o
for (const r of RIDES) if (r.model.rails) r.f.rails = r.model.rails; else r.f.follow = true
setupStrays(RIDES[STRAY])
const input = { pitch: 0, roll: 0, yaw: 0, throttle: 0 }
const keys = new Set(), tapped = {}
const screen = document.getElementById('screen')
let ticks = 0, t = 0, dead = 0, cockpit = false, muted = false

// Input
function act(code) {
  if (replay.on) return skipReplay()
  if (tape.on) return code === 'Space' ? playTape() : code === 'KeyP' || code === 'Escape' ? closeTape() : undefined
  if (photo.on) return code === 'KeyP' || code === 'Escape' ? closePhoto() : code === 'Space' ? savePhoto(detail.level) : undefined
  if (haul.on && haul.what === 'raise' && !['KeyP', 'KeyC', 'KeyM'].includes(code)) return skip()
  if (walk.on && !['KeyP', 'KeyM'].includes(code)) return code === 'KeyH' && !walk.reel ? reel() : undefined
  if (code === 'KeyM') muted = sfx.toggleMute()
  if (f.spec.foot && !dead && !['KeyC', 'KeyR', 'KeyP', 'KeyB', 'KeyT', 'Signal', 'Digit4', 'Digit5', 'Digit6'].includes(code)) return code === 'KeyH' || code === 'KeyJ' ? errand()?.go() : undefined
  if (code === 'KeyJ' && canLeave()) return climbOut()
  if (code === 'KeyC') { cockpit = !cockpit; if (opts.action) sfx.whoosh() }
  if (code === 'KeyR') rush.on ? rush.coop || fx.say('ONE LIFE - RESTART FROM THE MENU') : begin() // too close to the throttle to end a run by accident
  if (code === 'Again') rush.on ? rush.coop || endless() : begin()
  if (f.spec.rocket && ['KeyF', 'KeyJ', 'KeyG', 'KeyX', 'KeyZ'].includes(code)) return // nothing to shoot, and nobody on board
  if (code === 'KeyH' && !dead && tow.ready) return tow.drop()
  if (code === 'KeyH' && !dead && career.on && home(f)) return openOffice('board') // before anything else that key does
  if (code === 'KeyH' && f.spec.rocket && !dead) return f.drop()
  if (code === 'KeyF' && !dead && f.cut > 0) return sfx.dry()
  const shot = code === 'KeyF' && !dead && fx.fireMissile(f.mount, aim, seeker.lock === 1 ? seeker.target : null)
  if (shot) { for (const l of shot.length ? shot : [seeker.lock === 1 && fx.sel === 0 ? seeker.target : null]) fired(f, aim, l); punch(f.tank && fx.sel ? 11 : 7); if (f.tank && fx.sel) ride.model.fire() }
  if (code === 'KeyJ' && !f.tank && !f.landed && (!dead || down.on)) bail()
  if (code === 'Space' && down.on && down.t > .5) down.out === null ? bail() : down.out > 2 && (rush.on ? !rush.coop && !rush.over && finish() : begin()) // the trigger has nothing left to fire: first it ejects, then it skips the rest of the way down
  if (code === 'KeyV' && !dead) fx.fireChaff(f)
  if (code === 'ShiftLeft' || code === 'ShiftRight') toggleFocus(!dead && mayFocus())
  if (gun.on) return code === 'KeyP' ? openMenu() : undefined // strapped in
  if (code === 'KeyH' && !dead && canRail(f)) { if (card.shut) { card.shut = false; return } stepCard(f, true, outward()); return fireCard(f) }
  if (code === 'KeyH' && !dead && canPlant(f)) return plant(f)
  if (code === 'KeyH' && !dead && canName()) return openOffice('name')
  if (code === 'KeyH' && !dead && canTow(f)) return toggleTow(f)
  if (code === 'Hang') return career.on && hang()
  if (code === 'KeyH' && !dead && canBurst(f)) return burst(f)
  if (code === 'KeyH' && canBoard()) return board()
  if (code === 'KeyH' && !dead && f.spec.heli) return toggleWinch(f)
  if (code === 'KeyH' && !dead && f.toggleHover?.()) { sfx.clunk(); if (f.hover || f.slowly && !f.sit) sfx.whoosh(); fx.buzz(30); punch(4) }
  if (code === 'KeyH' && !dead && f.toggleFold?.()) { sfx.clunk(); fx.buzz(30) }
  if (code === 'KeyX') fx.swapAmmo(1)
  if (code === 'KeyZ') fx.swapAmmo(-1)
  if (code.startsWith('Digit')) code[5] < 4 ? fx.swapTo(code[5] - 1) : wave(code[5] - 4)
  if (code === 'Signal' && net.on) signals(!document.body.classList.contains('signals'))
  if (code === 'KeyT') career.on && answerCall() || answer(f)
  if (code === 'KeyG' && !dead && solo()) f.speed > OUTRUN ? fx.say('TOO FAST FOR WINGMEN') : callWing(f)
  if (code === 'KeyP') openMenu()
  if (code === 'KeyB') { keys.clear(); if (front.on) openMap(f); else if (!net.on && !era.on) openMenu('map') }
}
const OUTRUN = 1000 // no wingman keeps up with this
const solo = () => !f.spec.foot && !rush.on && !net.on && !race.active && race.home < 0 && !era.on // free flight by yourself
// Signals to friends: 4, 5 and 6, or a small panel on a phone or controller that closes by itself
let shut = 0
function signals(on) { document.body.classList.toggle('signals', on); clearTimeout(shut); if (on) shut = setTimeout(signals, 4000, false) }
function wave(kind) { signals(false); if (net.on && !dead && signal(f, kind)) fx.buzz(20) }
document.querySelectorAll('#signals button').forEach((b, i) => { b.onclick = () => wave(i) })
const tick = (ms = 8) => { sfx.notch(); fx.buzz(ms) } // a small click you can hear and, where the device can, feel
setupTouch({ daily: () => wandering() ? dailyLine() : '', act, tick, name: drawName, swap: fx.swapAmmo, keys, ride: () => photo.on ? {} : f, startSound: sfx.start, isMuted: () => muted, setLevel: sfx.setLevel })
// Phones report focus unreliably inside a frame, so any tap or key wakes the game and leaving the page pauses it.
let active = document.hasFocus() && !pad.on
const sleep = () => { active = false; keys.clear(); sfx.pause() }
document.addEventListener('visibilitychange', () => { if (document.hidden) sleep() })
addEventListener('pointerdown', () => { active = true; if (replay.on) skipReplay() }, true)
let stick = -9, pulled = [-9, -9]
const slam = up => { if (t - pulled[up] < .3 && !dead && !down.on && !f.tank && !f.hovering && !f.spec.heli) f[f.cut > 0 ? 'lever' : 'throttle'] = up; pulled[up] = t } // hovering, the triggers go up and down instead
const ability = () => f.spec.stovl || f.spec.fold || f.spec.heli || f.spec.rocket || canBurst(f) || drifts() // what this plane can do that others can't: press the right stick. The zoom is on d-pad down for as long
const stepZoom = () => { orbit.zoom = orbit.zoom < -.5 ? 0 : orbit.zoom > .5 ? -1 : 1 }
const padButtons = { // standard layout: bottom, right, left and top buttons, then L1 and R1
  0: () => act('Space'), 10: () => { if (t - stick < .5) act('KeyJ'); else act('ShiftLeft'); stick = t }, // one press of the left stick is focus, two eject
  1: () => !dead && !f.tank && f.startBarrel(gp.x < -.05 ? -1 : 1), 2: () => act('KeyF'), 3: () => act('KeyC'),
  4: () => act('KeyZ'), 5: () => act('KeyX'), 6: () => slam(0), 7: () => slam(1), 8: () => act(net.on ? 'Signal' : front.on ? 'KeyB' : 'KeyR'), 9: () => act('KeyP'), 12: () => act('KeyV'), 13: () => canBoard() || canRail(f) || canPlant(f) || canName() || walk.on || f.spec.foot || tow.ready || canTow(f) || career.on && home(f) ? act('KeyH') : ability() ? stepZoom() : act('KeyG'), 14: () => (career.on || quest.stage === 'ring') && act('KeyT'), // otherwise d-pad left only turns the nose
  11: () => ability() ? act('KeyH') : stepZoom(),
}
const CARD = { 0: () => fireCard(f), 1: shutCard, 14: () => turnCard(-1), 15: () => turnCard(1) }, ringing = () => quest.stage === 'ring' || phone.ring; setupCard(() => fireCard(f)); setupWarp(RIDES.find(r => r.f.spec.warp).model.o, RIDES[34].model.o); for (const r of RIDES) if (r.f.spec.orbit) setupShield(r)
for (const r of RIDES) r.f.snout = r.model.nose
const padHooks = { press: i => { if (tape.on) ({ 0: playTape, 1: closeTape, 9: closeTape, 2: keepFlight, 14: () => seekTape(tape.u - 2), 15: () => seekTape(tape.u + 2) })[i]?.(); else if (photo.on) [() => act('Space'), closePhoto][i === 9 ? 1 : i]?.(); else if (document.body.classList.contains('signals') && i > 0 && i < 4) wave([2, 3, 1].indexOf(i)); else if (card.on && !title && i in CARD && !(i === 14 && ringing())) CARD[i](); else if (!title) padButtons[i]?.() }, wake: () => { active = true; sfx.start() }, found: fx.say }
const USED = ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'KeyF', 'KeyG', 'KeyC', 'KeyV', 'KeyH', 'KeyJ', 'KeyR', 'KeyM', 'KeyT', 'KeyX', 'KeyZ', 'KeyP', 'KeyB', 'ShiftLeft', 'ShiftRight', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6']
addEventListener('keydown', e => {
  if (replay.on) return e.repeat || skipReplay()
  if (album.open || office.open || story.open) return
  if (map.open) { if (e.code === 'KeyB') map.close(); return }
  if (tape.on) { const jump = { ArrowLeft: -1, ArrowRight: 1 }[e.code]; if (jump) seekTape(tape.u + jump); else if (!e.repeat) act(e.code); if (jump || e.code === 'Space') e.preventDefault(); return }
  if (photo.on) { photo.keys.add(e.code); if (!e.repeat && ['KeyP', 'Escape', 'Space'].includes(e.code)) { e.preventDefault(); act(e.code) } return }
  if (card.on && !title && !menu.open) { const i = { Space: 0, Enter: 0, Escape: 1, ArrowLeft: 14, ArrowRight: 15 }[e.code]; if (i !== undefined) { e.preventDefault(); if (!e.repeat) { active = true; sfx.start(); CARD[i]() } return } }
  if (title || menu.open || end.open || office.open || story.open || !USED.includes(e.code) || e.ctrlKey || e.metaKey || e.altKey) return
  e.preventDefault(); if (e.repeat) return
  pad.hands = true; keys.add(e.code); active = true; sfx.start(); act(e.code)
  if (saved.roll && !f.tank && (e.code === 'KeyA' || e.code === 'KeyD')) {
    if (t - (tapped[e.code] ?? -9) < .28) f.startBarrel(e.code === 'KeyD' ? 1 : -1)
    tapped[e.code] = t
  }
})
addEventListener('keyup', e => { keys.delete(e.code); photo.keys.delete(e.code) })
addEventListener('blur', () => { if (!pad.on) sleep() })
addEventListener('focus', () => { active = true; sfx.resume() })
const orbit = { x: 0, y: 0, idle: 9, drag: false, zoom: 0 }
// Right round, over the top and under. On the ground it only goes from just below, looking up, to the same the other side
function swingRound(dx, dy) {
  const y = orbit.y + dy
  if (walk.on) { orbit.x -= dx; orbit.y = THREE.MathUtils.clamp(y, -1.5, 1.1); return } // the walk outside has its own camera
  orbit.x -= dx * (Math.cos(ELEV + orbit.y) < 0 ? -1 : 1) // upside down over the top, sideways is still the way the thumb goes
  orbit.y = f.landed ? THREE.MathUtils.clamp(y, -ELEV - 1, Math.PI - ELEV + 1) : Math.atan2(Math.sin(y), Math.cos(y))
}
screen.addEventListener('pointerdown', e => { window.focus(); sfx.start(); if (orbit.drag) return; screen.setPointerCapture(e.pointerId); orbit.drag = true; orbit.id = e.pointerId; orbit.px = e.clientX; orbit.py = e.clientY })
screen.addEventListener('pointermove', e => { if (e.pointerId !== orbit.id || !orbit.drag) return; if (tape.on) { if (touches.size < 2) turnTape(e.clientX - orbit.px, e.clientY - orbit.py) } else if (photo.on) { if (touches.size < 2) turnPhoto(e.clientX - orbit.px, e.clientY - orbit.py) } else if (f.tank) { if (touches.size < 2) turnGun((e.clientX - orbit.px) * .004, (orbit.py - e.clientY) * .003) } else if (!cockpit && touches.size < 2) swingRound((e.clientX - orbit.px) * .007, (e.clientY - orbit.py) * .006); orbit.px = e.clientX; orbit.py = e.clientY })
for (const n of ['pointerup', 'pointercancel']) screen.addEventListener(n, e => { if (e.pointerId !== orbit.id) return; orbit.drag = false; orbit.idle = 0 })
const zoom = n => { if (tape.on) return zoomTape(n); if (photo.on) return zoomPhoto(n); orbit.zoom = THREE.MathUtils.clamp(orbit.zoom + n, -1, 1) }
addEventListener('wheel', e => { e.preventDefault(); zoom(THREE.MathUtils.clamp(e.deltaY / 800, -.1, .1)) }, { passive: false })
const touches = new Map() // two fingers on the picture pinch to zoom
const gap = () => { const [a, b] = [...touches.values()]; return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) }
screen.addEventListener('pointerdown', e => { touches.set(e.pointerId, e); if (touches.size > 1) screen.setPointerCapture(e.pointerId) })
screen.addEventListener('pointermove', e => { if (!touches.has(e.pointerId)) return; const was = touches.size === 2 && gap(); touches.set(e.pointerId, e); if (was) zoom((was - gap()) / 110) })
for (const n of ['pointerup', 'pointercancel']) screen.addEventListener(n, e => touches.delete(e.pointerId))
// iPhones can lose a finger without saying so (see touch.js): forget the oldest ones until the count is right, or one finger would pinch
for (const n of ['touchstart', 'touchend', 'touchcancel']) addEventListener(n, e => {
  const down = [...e.touches].filter(q => screen.contains(q.target)).length; while (touches.size > down) touches.delete(touches.keys().next().value)
  if (!orbit.drag || touches.has(orbit.id)) return
  const [q] = touches.values(); if (q) { orbit.id = q.pointerId; orbit.px = q.clientX; orbit.py = q.clientY } else { orbit.drag = false; orbit.idle = 0 }
}, { capture: true, passive: true })

const turnGun = (x, y) => { const k = cockpit ? .45 : 1; f.aimYaw = wrap(f.aimYaw + x * k); f.aimPitch = THREE.MathUtils.clamp(f.aimPitch + y * k, f.spec.foot ? -.8 : -.2, f.spec.foot ? 1 : .62) } // finer through the sight
const racer = r => !r?.f.tank && !r?.f.spec.heli && !r?.f.spec.orbit && !r?.f.spec.rocket // fit for games and races. The space plane would win them all
function setRide(i, at) { // at: { p, a } to be put there instead of at a starting place
  if (xtreme.on && i !== 67) stopXtreme()
  if (party.on) i = party.ship ? 11 : racer(RIDES[i]) ? i : 0
  if (i === STRAY) morph(); if (RIDES[i]?.f.spec.rocket && (rush.on || front.on || race.home >= 0)) i = 0; if (era.on) i = era.m.ride // no use in a fight or a race
  const from = f.pos.clone(); arrive(); body.visible = false; ride = RIDES[i] ?? RIDES[0]; f = ride.f; painted.car = !!f.spec.car; body = ride.model.o
  document.body.classList.toggle('tank', !!f.tank); document.body.classList.toggle('walk', !!f.spec.foot); document.body.classList.toggle('rocket', !!f.spec.rocket); fx.armFor(RIDES.indexOf(ride), f); fx.player.tough = ride.tough; orbit.x = orbit.y = 0
  if (at) { updateWorld(at.p, 0, 999); reset(at.p, at.a); if (!f.tank) { f.settle(at.a) } } else begin(from)
  if (career.on) wearIn()
}
const dockAt = p => nearestDock(Math.floor(p.x / 480), Math.floor(p.z / 480))
// A battleship can also be taken over from the shore: stop next to it and board. Back at any dock the way you came is waiting
let ashore = null, offered = false
// On foot: any vehicle that has stopped can be left where it is, and climbed into again. left: { i, pos, q, vel, landed, heading, hp }, the way carryAll() likes them
const left = []; let mine = 0, ridden = null, bumped = 0
const forgetLeft = () => { for (const v of left) if (RIDES[v.i] !== ride) RIDES[v.i].model.o.visible = false; left.length = 0; ridden = null }
const mayFocus = () => !net.on && !f.spec.foot && !walk.on && !race.active && race.home < 0 && !title
const canLeave = () => !title && !f.spec.foot && !f.spec.ship && !f.spec.rocket && !dead && !down.on && !rush.on && !era.on && !party.on && !race.active && race.home < 0 && !gun.on && !haul.on && !walk.on && (f.tank || f.landed && f.throttle < .05) && f.speed < 3
const thing = (x, y, z) => { const h = lifeAt(x, y, z); return h && ROOMS[h.k] ? inside(h, x, z) === 'wall' && h : h } // places with a room in them are only solid where the walls are
const legs = { // what there is to walk on and into, see Foot.step
  get g() { return aloft(f.pos.y) ? 30 * (globe.i ? globe.card.g : .17) : 30 },
  wet: (x, z) => aloft(f.pos.y) ? globe.i && !globe.card.gas && wet(lunar(x, z, f.pos.y)) ? surface(x, z, f.pos.y) : undefined : !dock && ground(x, z) < -1.4 ? 0 : undefined,
  floor(x, y, z) {
    if (dock) return dock.floor(x, z)
    const h = legs.wet(x, z) === undefined ? surface(x, z, y) : -1e6; if (aloft(y)) return h
    const r = lifeAt(x, y + 1, z); if (r && ROOMS[r.k] && inside(r, x, z) === 'room') return r.y + ROOMS[r.k].up
    for (let k = 5; k > -5; k--) { const at = y + k * .25; if (at <= h) break; if (blockAt(x, at, z) || thing(x, at, z)) return at + .25 } return h
  },
  free(x, y, z) {
    if (aloft(y)) return !luna.hit(o.set(x, y + 2, z)) && !struckTown(o) && !struckRamp(o)
    if (dock) { if (dock.floor(x, z) !== dock.p.y) return false; dock.local(o.set(x, y + 2, z), off); return !dock.hit(off, off) }
    return ![1.45, 2.9].some(h => blockAt(x, y + h, z) || thing(x, y + h, z)) && (legs.wet(x, z) !== undefined || surface(x, z, y) < y + 1.45)
  },
}
const stand = (i, pos, heading) => left.push({ i, pos, heading, q: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -heading), vel: new THREE.Vector3(), landed: true, hp: 100 })
function spotBy(v) { // a clear spot next to it: left, right, in front, behind
  const s = Math.sin(v.heading), c = Math.cos(v.heading), n = RIDES[v.i].span * .5 + 2.5
  for (const [a, b] of [[-n, 0], [n, 0], [0, -n * 1.4], [0, n * 1.4], [0, 0]]) { const x = v.pos.x + c * a - s * b, z = v.pos.z + s * a + c * b, y = legs.floor(x, v.pos.y, z); if (!a && !b || y > v.pos.y - 9 && legs.free(x, y, z)) return new THREE.Vector3(x, Math.max(y, v.pos.y - 9), z) }
}
function climbOut() {
  const i = mine = RIDES.indexOf(ride), a = f.tank ? f.yaw : f.heading; let v = left.find(v => v.i === i); if (v) left.splice(left.indexOf(v), 1); stand(i, f.pos.clone(), a); v = left.at(-1); v.q.copy(f.q); v.hp = fx.player.hp
  if (!aloft(f.pos.y) && !dock) { // what else stands about: the tank out of the C-130's belly, the tanks next to the strip, or in a career everything you own
    const s = Math.sin(a), c = Math.cos(a), add = (i, x, z, a) => { if (!left.some(v => v.i === i) && left.length < 7) stand(i, new THREE.Vector3(x, ground(x, z) + (RIDES[i].f.tank ? 0 : RIDES[i].f.spec.stand), z), a) }
    if (i === 13 && !career.on) add(3, f.pos.x - s * 19, f.pos.z + c * 19, a + Math.PI)
    if (career.on) { if (home(f)) [...career.data.own, ...OLD.filter(p => career.data.barn.p[p.old] > 1 && broken(p.ride)).map(p => p.ride)].filter(r => r !== i && !RIDES[r].f.spec.ship && !RIDES[r].f.spec.rocket && !hired(r)).forEach((r, n) => add(r, PARK.x + 13, PARK.z + 97 + n * 36, -Math.PI / 2)) }
    else if (baseDist(f.pos.x, f.pos.z) === 0) { const s = strip(f.pos.x, f.pos.z); add(2, s.x - 60, s.z + 300, 0); add(3, s.x - 72, s.z + 300, 0) }
  }
  setRide(AFOOT, { p: spotBy(v), a: a - Math.PI / 2 }); f.aimYaw = a; f.point(); showLeft(); sfx.clunk(); fx.buzz(30); snap = true; if (!saved.walked) { saved.walked = true; save(); if (pad.on) fx.say('LEFT WALKS, RIGHT LOOKS') }
}
function climbIn(v) {
  left.splice(left.indexOf(v), 1); if (career.on && !career.job && !broken(v.i)) { career.data.at = v.i; write() }
  setRide(v.i, { p: v.pos, a: v.heading }); fx.player.hp = v.hp; sfx.clunk(); fx.buzz(30); ridden = null; showLeft()
}
function showLeft() { for (const v of left) if (RIDES[v.i] !== ride) { const m = RIDES[v.i].model.o; m.visible = v.pos.distanceTo(f.pos) < 2500; m.position.copy(v.pos); m.quaternion.copy(v.q) } }
function errand() { // what the job button does on foot: { say, go }
  const v = left.filter(v => !career.job || v.i === career.job.ride).map(v => [v.pos.distanceTo(f.pos) - RIDES[v.i].span * .5, v]).sort((a, b) => a[0] - b[0])[0]
  if (career.on && !aloft(f.pos.y)) { const m = [[JUNE, 'board'], [OTIS, 'hangar']].find(([p]) => Math.hypot(f.pos.x - p.x, f.pos.z - p.z) < 9.5); if (m) return { say: 'Talk', go: () => openOffice(m[1]) } }
  if (v && v[0] < 5 && !(broken(v[1].i) && v[1].i !== OLD[barns.out]?.ride)) return { say: 'Get in', go: () => climbIn(v[1]) }
  const b = greet(f) ?? claim(f) ?? (!aloft(f.pos.y) && chore(f)); if (b) return b
  if (canBoard()) return { say: 'Board', go: board }
  if ((moths.on || moths.dark) && yard.dock?.onStrip(f.pos)) return { say: moths.dark ? 'Switch on' : 'Switch off', go: () => moths.power(moths.dark) }
  return left.length ? null : { say: 'Lift home', go: () => begin() } // the plane is gone
}
function faint(why = 'KNOCKED OUT') { // nobody dies on foot
  punch(8); fx.buzz(90, 1); sfx.struck(); ridden = null; const v = left.find(v => v.i === mine); if (!v) begin()
  else { const p = spotBy(v); updateWorld(p, 0, 999); reset(p, v.heading); fx.player.hp = 100 } fx.say(why)
}
function stroll(x, y) {
  const p = f.pos, h = ridden; if (h) { const a = h.o.a - h.a, c = Math.cos(a), s = Math.sin(a), X = p.x - h.x, Z = p.z - h.z; p.x = h.o.x + X * c - Z * s; p.z = h.o.z + X * s + Z * c; f.yaw += a; f.aimYaw += a } // a train or a ship takes you along
  const was = f.stride; f.step({ x, y, jump: !photo.on && (keys.has('Space') || gp.name && gp.fire) }, legs)
  const u = !aloft(p.y) && !dock && !f.air ? lifeAt(p.x, p.y - .3, p.z) : null; ridden = u?.a !== undefined && u.x !== undefined ? { o: u, x: u.x, z: u.z, a: u.a } : null
  if (Math.floor(f.stride / Math.PI) !== Math.floor(was / Math.PI) && f.speed > 2 && !f.air && !f.swim) { sfx.step(); if (aloft(p.y)) print(f, away.at + ',' + globe.i) }
  if (f.hit > 12) { sfx.step(); fx.puff(p.x, p.y, p.z, 2, .6, 0xc4aa80); if (f.hit > 34) return faint() }
  if ((bumped -= DT) < 0 && !aloft(p.y)) { const c = carNear(p, 2.4); if (c) { bumped = 1.5; f.vel.y = 9; f.air = true; fx.hurt(28, f, o.set(c.x, c.y, c.z)); sfx.struck() } }
  if (globe.i && globe.card.id === 3 && f.swim) faint('THAT WAS LAVA')
}
const canBoard = () => !career.on && !era.on && !dead && !down.on && !rush.on && !party.on && !race.active && f.speed < 4 && (f.spec.ship ? alongside(f.pos) : docks.free && (f.tank || f.landed) && alongside(f.pos, 190))
function board() {
  sfx.clunk(); fx.buzz(30)
  if (!f.spec.ship) { const b = berth(docks.near), k = docks.near.k; ashore = { i: RIDES.indexOf(ride), p: f.pos.clone(), a: f.tank ? f.yaw : f.heading }; setRide(11, { p: new THREE.Vector3(b.x, 0, b.z), a: b.a }); docks.taken = k; return }
  const { x, z, dx, dz } = docks.near.pier, p = new THREE.Vector3(x - dx * 14 - dz * 4, 8, z - dz * 14 + dx * 4), back = ashore?.p.distanceTo(p) < 400 ? ashore : { i: RIDES[ashore?.i]?.f.tank ? ashore.i : 3, p, a: Math.atan2(-dx, dz) }
  ashore = null; setRide(back.i, back)
}
// Everyone starts at the nearest airstrip: jets lined up on the runway, tanks on the grass beside it
const flies = f => !f.tank && !f.spec.heli && !f.spec.rocket && !f.spec.ship
const camp = from => away.at && !!globe.i && aloft(from.y) && flies(f) ? true : career.on ? ['survey', 'field', 'scoop'].includes(career.job?.kind) || ['far', 'goods', 'trade', 'part'].includes(career.job?.kind) && !!globe.i && aloft(from.y) : !!globe.i && aloft(from.y) && flies(f) && !net.on // who starts on the far world, beside the light if there is one
function visit(i) { if (globe.i === i) return; forgetLeft(); load(i); planet.dress(i); settleIn(); clearMeteors(); planet.planet.snap = true; if (i && !away.at && i === card.course) card.course = 0 } // there: the course is done
const { enter, sky: away } = stars
const go = (id, i) => { if (id !== away.at) reached(id); travel(id, i) } // the same, and it counts as a visit
function travel(id, i) { stay(); hush(); moths.jumped(id); planet.planet.dark = false; if (away.at !== id) { enter(id); globe.i = -1 } visit(i) } // another star, and one of its worlds
// What the hyperdrive asks for on the way, see warp.js
const jump = {
  dark() { moths.leaving(); visit(0); planet.planet.dark = true; f.pos.set(0, MOON + 26000, 9000); wasAt.copy(f.pos); fx.clearRibbons() },
  arrive({ id, i, moon }) {
    go(id, i); f.throttle = .5; f.wheels = false
    if (i || moon) { gun.near(f.pos); look.lookAt(o.set(0, 0, 0), fwd.set(0, -.55, -1), up.set(0, 1, 0)) } else { f.pos.copy(halo.place(0, 900, 9000)); look.lookAt(f.pos, halo.station.p, up.set(0, 1, 0)) }
    f.q.setFromRotationMatrix(look); f.vel.copy(fwd.set(0, 0, -1).applyQuaternion(f.q)).multiplyScalar(f.speed = 600); wasAt.copy(f.pos); snap = true; fx.clearRibbons(); orbit.x = orbit.y = 0
  },
}
let aboard = -1 // the station of their own they start from next, by place
function through(way) { // a gate ring: out of the one at the next station that has one, the same way round
  const to = partner(yard.at); if (to < 0 || net.on || f.spec.foot) return; const g = ringOf(stateOf(to)), was = yard.gate.n.clone(); go(starOf(to), worldOf(to) % 5)
  f.pos.copy(siteOf(to)).add(g.c).addScaledVector(g.n, way * 90); const turn = new THREE.Quaternion().setFromUnitVectors(was, g.n); f.q.premultiply(turn); f.vel.applyQuaternion(turn); f.mount?.q !== f.q && f.mount?.q.premultiply(turn); wasAt.copy(f.pos); fx.clearRibbons(); snap = true; fx.jolt(.8); fx.buzz(80, 1); sfx.beam(); fx.say(`${placeName(to).toUpperCase()} STATION`)
}
function begin(from = f.pos) {
  resetFocus(); setStep(TICK)
  if (era.on) return mission()
  if (daily.on) return toJob()
  if (xtreme.on) return toBoss()
  clearDetails(); forgetLeft(); dropOld(); if (f.spec.foot || broken(RIDES.indexOf(ride))) { const i = f.spec.foot ? mine : -1; return setRide(i < 0 || broken(i) ? career.data.at : i) }
  if (planet.planet.dark) { planet.planet.dark = false; if (away.at) visit(1) } warp.stage = 0; stay()
  stow(f); const mate = beside(); if (mate) { reset(mate.p, mate.a); f.vel.copy(mate.v); f.speed = mate.v.length(); return } // next to the colony ship
  if (career.on && career.job?.kind === 'join' && f.spec.tug) aboard = career.job.at.w; else if (aboard < 0 && !career.on && !net.on && yard.near && yard.dock.strip && yard.dock.p.distanceTo(from) < 3000 && f.spec.orbit) aboard = yard.at
  if (aboard >= 0) { // sent there from the Stations tab, lost near it, or with a module to dock
    const i = aboard, c = siteOf(i); aboard = -1; go(starOf(i), worldOf(i) % 5); updateWorld(PARK, 0, 999)
    if (career.job?.kind === 'join') { reset(c.clone().add(o.set(0, 240, 2600)), 0); f.wheels = f.landed = false; f.throttle = .3; f.vel.set(0, 0, -120); f.speed = 120; own(c.y, false); return }
    const s = own(c.y); if (s) { reset(s.place(0, f.spec.stand, 380), 0); f.settle(0); return }
  }
  if (camp(from)) {
    visit(career.job?.kind === 'scoop' ? 4 : globe.i || 1); const b = known().beacon ?? site(0), p = new THREE.Vector3(b[0] + (known().beacon ? 34 : 0), 0, b[1] + 30); if (globe.card.gas) p.set(0, 0, 600); p.y = MOON + lunar(p.x, p.z) + f.spec.stand; updateWorld(PARK, 0, 999); reset(p, 0); return f.settle(0)
  }
  travel(0, 0)
  if (['goods', 'trade', 'convoy', 'second'].includes(task()?.kind) && f.spec.orbit) from = new THREE.Vector3(0, MOON, 0) // these jobs start at the moon base
  else if (task()?.kind === 'settle') from = new THREE.Vector3(0, 100000, 0) // and this one at Halo
  else if (career.on) from = PARK // home is always Harrow Field
  const at = spot(); if (at) { updateWorld(at.p, 0, 999); return reset(at.p, at.heading) } // a game with friends
  if (race.home >= 0 && !rush.on && !f.tank) { const s = grid(race.home); race.last = null; updateWorld(s.p, 0, 999); return reset(s.p, s.heading) } // racing: back to the start line
  const n = Math.max(0, net.id - 1)
  if (f.spec.ship) { const d = dockAt(from), b = berth(d, n), p = new THREE.Vector3(b.x, 0, b.z); docks.taken = d.k; updateWorld(p, 0, 999); return reset(p, b.a) }
  if (f.spec.orbit && aloft(from.y) && luna.site.built > 2) { reset(new THREE.Vector3(net.on ? n % 2 * 24 - 12 : 0, MOON + f.spec.stand, 640 - (n >> 1) * 40), 0); f.settle(0); return }
  if (f.spec.orbit && from.y > 60000 && halo.station.built > 1) { const s = halo.station; reset(halo.place(net.on ? n % 2 * 24 - 12 : 0, f.spec.stand, 640 - (n >> 1) * 40), s.a); f.settle(s.a); return } // lost in space: back at the station
  if (f.spec.rocket) { const p = padAt(from); p.z -= n * 70; updateWorld(p, 0, 999); patch(); p.y = ground(p.x, p.z) + f.spec.stand; reset(p, 0); f.settle(0); return }
  const s = front.on ? base(from) : strip(from.x, from.z), p = f.tank ? new THREE.Vector3(s.x - 60 - n * 12, 0, s.z + 300) : new THREE.Vector3(s.x + (net.on ? n % 2 * 24 - 12 : 0), 0, s.z + 430 - (n >> 1) * 40) // friends line up side by side
  updateWorld(p, 0, 999); patch(); p.y = ground(p.x, p.z) + (f.tank ? 0 : f.spec.stand); reset(p, 0); if (!f.tank) f.settle(0)
}
const parked = (o = f) => (o.spec?.ship ? alongside(o.pos) : baseDist(o.pos.x, o.pos.z) === 0 && !hostile(o.pos.x, o.pos.z) || deck(o.pos.x, o.pos.z) > 0 || halo.onStrip(o.pos) || !!yard.dock?.onStrip(o.pos) || luna.onStrip(o.pos)) && o.vel.length() < 4 && (o.tank || o.landed !== false) && !party.on
// Main menu: the world stands still while the chosen vehicle waits outside the hangar
let title = false, dark = false // dark: lightning has cut the power
const wasAt = new THREE.Vector3(), stage = PARK.clone() // stage: where the main menu looks
function parkRide(i) {
  body.visible = false; ride.model.park(false); ride = RIDES[i] ?? RIDES[0]; f = ride.f; painted.car = !!f.spec.car; body = ride.model.o; hideShip()
  const b = f.spec.ship && berth(dockAt(PARK)), from = stage.x; if (b) stage.set(b.x, 0, b.z); else stage.copy(PARK); if (stage.x !== from) updateWorld(stage, 0, 999)
  wasAt.copy(PARK); wasAt.y = ground(PARK.x, PARK.z) + ride.model.stand; f.reset(wasAt, Math.PI - .38)
  if (b) { f.reset(stage, b.a); f.aimYaw = f.tYaw = b.a - .5; f.point() } else if (f.tank) { f.pos.y = wasAt.y; f.tYaw = f.aimYaw = Math.PI - .1; f.gPitch = .05; f.point() } else { f.throttle = 0; f.gear = 1; if (f.spec.sit) f.q.multiply(q.setFromAxisAngle(o.set(1, 0, 0), f.spec.sit)) }
  fx.armFor(RIDES.indexOf(ride), f); fx.rearm(f); aimBombs(f, 0); ride.model.park(true); body.visible = true
}
// fresh: with a whole city. A room keeps its ruins for someone who joins half way
function endless(fresh = true, run = 0) {
  clearCargo(); clearTsar(); if (fresh) { resetWorld(); resetLife(); clearTape() } if (!rush.on) setRide(RIDES[opts.ride]?.f.spec.rocket ? 0 : opts.ride)
  clearReplay(); startRush(net.on, run); rush.uncounted = false;  if (!net.on) { startGhost(scoreAt()); rush.record = saved.best?.[scoreAt()] ?? 0 } begin(PARK); cockpit = false; for (const m of fx.flying) { m.life = 0; m.o.visible = false }
}
const again = () => { if (!rush.coop) return endless(); const run = rush.run + 1; fx.tell('w', run); net.again(run) }
net.again = run => { if (title) return resetWorld(); if (run <= rush.run) return; if (end.open) end.close(); endless(true, run) }
fx.hooks.wave = split
function finish() { endRush(); if (!rush.uncounted) endGhost(rush.score, RIDES.indexOf(ride)); if (!rush.uncounted) for (const k of ['mult', 'wave', 'score']) fx.hooks.feat(k, k === 'mult' ? rush.best : rush[k], true); closePhoto(); if (menu.open) menu.close(); keys.clear(); dead ||= 1e9; const results = () => { body.visible = false; updateWorld(f.pos, 0, 999); showEnd(rush, favourite(), { again, home: showTitle }) }; startReplay(ride.model, results) || results() }
fx.hooks.harm = hitPart
fx.hooks.best = best
fx.hooks.home = p => struckTown(p) || struckArmada(p); fx.hooks.chip = chipTown; fx.hooks.raze = (p, r) => { const l = razeTown(p, r); if (l.length) { fx.heap(l); fx.hooks.score?.('BUILDING', l.length * 100, p) } }
// Shot down with friends still flying: ride along with one of them until the next wave, then come back beside them
const flying = () => net.others().filter(o => !o.down), friend = () => flying().find(o => !o.tank) ?? flying()[0]
function watch() { const o = friend(); if (!o) return; f.pos.copy(o.pos); f.q.copy(o.q); f.vel.copy(o.vel); if (f.tank) { f.point(); f.mount.pos.copy(o.mount.pos) } }
function rejoin() {
  const o = friend(); if (!o || f.tank || o.tank || o.pos.y - surface(o.pos.x, o.pos.z) < 60) return begin(o?.pos ?? PARK)
  const d = o.vel.clone().setY(0).normalize(), p = o.pos.clone().addScaledVector(d, -70); p.x -= d.z * 25 * net.id; p.z += d.x * 25 * net.id; p.y = Math.max(p.y + 30, surface(p.x, p.z) + 150); reset(p, Math.atan2(d.x, -d.z))
}
function showTitle() {
  if (career.on) leaveCareer()
  travel(0, 0); course(null)
  patch(); cabin = -1; clearCargo(); clearArms(); clearTsar(); stepGiants(0, 0, f, false); stopFront(); stopEra(); stopArmada(); calmGale(); stopBreakers(); grit.value.set(0, 0, 0); clearDisaster()
  if (!title) shelf.last = snapshot(rideName()) ?? shelf.last; clearTape()
  closePhoto(); clearReplay(); stopEmotes(); leaveGame(); leaveRace(); stepRace(0, f, false, false); signals(false); stepQuests(0, t, f, false, false); stepWing(0, t, f, false, false); resetFocus(); setStep(TICK); title = true; leave(); stopRush(); dropGhost(); stopXtreme(); setStep(TICK); document.body.classList.remove('rush', 'era'); dead = 0; stopDown(); cockpit = false; seen = 0; keys.clear(); calm(); calmWild(); calmVolcano(); setClock(0); setHeat(0); fx.clearRibbons(); land.goal = null; updateWorld(stage, 0, 999); showSet(true); parkRide(opts.ride); titleUi.show()
}
// A mission: its plane is lent, and it always begins the same way
function mission() {
  const { m } = era; forgetLeft(); dropOld(); planet.planet.dark = false; warp.stage = 0; stay(); stow(f); cockpit &&= !f.spec.rocket
  const space = m.kind === 'fleet'; travel(0, m.world ?? 0); updateWorld(space ? PARK : new THREE.Vector3(m.at[0], 0, m.at[1]), 0, 999); const s = startEra(); height = space ? 2 : 0; reset(s.p, s.a); f.throttle = .8; f.wheels = false; f.gear = 0
}
function toJob() { // into the daily job, or into it again
  forgetLeft(); dropOld(); clearDetails(); planet.planet.dark = false; warp.stage = 0; stay(); stow(f); travel(0, 0); const s = startDaily(f)
  updateWorld(s.p, 0, 999); reset(s.p, s.a); f.throttle = .8; f.wheels = f.landed = false; f.gear = 0; f.vel.set(Math.sin(s.a) * s.v, 0, -Math.cos(s.a) * s.v); f.speed = s.v; hands.let = false
}
function toBoss() { // a boss of the Xtreme's quest, or once more
  forgetLeft(); dropOld(); clearDetails(); planet.planet.dark = false; warp.stage = 0; stay(); stow(f); travel(0, 0); if (!xtreme.on) { origin.copy(f.pos); origin.w = Math.atan2(f.vel.x, -f.vel.z) }
  const s = startXtreme(f); updateWorld(s.p, 0, 999); if (s.ground) s.p.y = ground(s.p.x, s.p.z) + f.spec.stand; reset(s.p, s.a); f.throttle = .8; if (s.ground) f.settle(s.a, s.v); f.vel.set(Math.sin(s.a) * s.v, 0, -Math.cos(s.a) * s.v); f.speed = s.v
}
const origin = new THREE.Vector4() // where the car was before it left for another time, and its heading
rematch.go = n => { opts.ride = saved.ride = 67; play(67); xtreme.pick = n; toBoss() }
fx.hooks.boss = toBoss; fx.hooks.home2day = () => {
  stopXtreme(f); const { x, z, w } = origin, p = new THREE.Vector3(x - Math.sin(w) * 220, 0, z + Math.cos(w) * 220); updateWorld(p, 0, 999); p.y = surface(p.x, p.z) + 80; reset(p, w); f.throttle = .7
}
fx.hooks.again = toJob; fx.hooks.rebuild = () => { resetWorld(); resetLife() }
const flyToday = () => { play(fits(RIDES[opts.ride]?.f) ? opts.ride : 0); if (wandering()) toJob() }
const flyMission = i => { showTitle(); pickEra(i); play(MISSIONS[i].ride); document.body.classList.add('era') }
function debrief() { const { m, i, over } = era; keys.clear(); if (menu.open) menu.close(); showDone({ name: m.name, ...over, next: over.won && i + 1 < MISSIONS.length }, { again() { begin() }, next: () => flyMission(i + 1), home: showTitle }) }
armada.won = won => { if (fought(won)) return won && career.on && pay(400000); if (won && career.on) { pay(400000); fx.say('THEY PAID YOU 400,000') } else fx.say(won ? 'THE WHITE FLEET THANKS YOU' : 'THE WHITE FLEET IS GONE') }
function play(i = opts.ride, run = false, course = -1, fight = false) {
  if (fight) startFront()
  race.home = course; race.visit = false; race.last = null; clearTape()
  title = false; showSet(false); ride.model.park(false); titleUi.hide(); setRide(i); active = true; document.body.classList.toggle('rush', run); if (run) endless(!net.on)
  if (fight) openMap(f); else if (net.on) fx.say('ROOM ' + net.code); else if (pad.on && !pad.point && !f.tank && !f.spec.steady) fx.say('DOUBLE TAP STICK TO ROLL')
}
// Career mode: the same world and planes, only that somebody pays for it. Everything of its own is in career.js, harrow.js, office.js, talk.js and scene.js
let visited = false
const wearIn = () => { const i = RIDES.indexOf(ride); paint(ride.model, lookOf(i)); age(ride.model, broken(i) ? undefined : career.data.log[career.data.at]) }
bind(saved, save)
const opened = () => { bind(saved, save); dress(...worn()); arrive() } // another game is in use now
setupAccount({ applied: () => { dress(...worn()); arrive(); titleUi.offer() }, free: () => title && !office.open && !story.open && !garage.open && !menu.open && !net.on }, (c, s) => drawName(c, s)); setInterval(keepUp, 5000)
function enterCareer() {
  const go = () => { document.getElementById('title').classList.remove('away'); career.on = true; career.data.barn.s ||= 1 + Math.floor(Math.random() * 65535); quest.hold = true; visited = true; document.body.classList.add('career'); openHarrow(true); heavens(); play(career.data.at); showHangar(true); openOffice('board') }
  if (story.seen('arrival')) go(); else { parkRide(career.data.at); tellStory('arrival', go) }
}
const heavens = () => arrive() // whose sky it is: in career mode only what the player has built is there
function leaveCareer() { forget(); career.on = false; quest.hold = false; for (const m of wing.men) m.busy = false; quiet(); openHarrow(false); heavens(); document.body.classList.remove('career'); for (const r of RIDES) age(r.model); write() }
function flyJob(job) {
  forget(); travel(0, 0); course(null)
  career.job = job; career.data.at = job.ride; showShed(); showCentre(); showYard(); showHall(); race.home = -1; race.rival = null
  if (job.kind === 'race') { const i = career.data.day % KNOWN; race.home = i; race.rival = rivalRun(i, RIDES[job.ride].f.spec.slow, Math.max(0, career.data.met.kestrel ?? 0)) }
  setRide(job.ride)
}
function bill() { if (!career.data.seen.includes('crash')) career.data.seen.push('crash'); const n = wreck(); if (n) fx.say(`REPAIRS ${n}`) }
function careerStep() {
  for (const m of wing.men) m.busy = !!career.data.hire[m.name.toLowerCase()]
  const what = stepHarrow(DT, t, f, !dead && !down.on); if (what === 'aged') wearIn(); if (what === 'home') { race.home = -1; travel(0, 0); begin(); visited = true; openOffice('board') }
  if (stepBarns(DT, f, !dead, home(f) && !dead) === 'found') wearIn()
  stepTalk(DT, t, !dead && !f.landed && barns.out < 0 && !career.job && !heat.stars && !haul.on && !walk.on)
  const here = home(f) && !dead; if (here && !visited && Math.hypot(f.pos.x - 112, f.pos.z + 494) < 46 && f.throttle < .1) { visited = true; openOffice('board') } else if (!here && f.speed > 20) visited = false
}
setupOffice({ name: drawName, icon: (c, i) => icon(c, RIDES[i].model.o), enter: enterCareer, fly: flyJob, pick: i => { forget(); race.home = -1; career.data.at = i; write(); showShed(); setRide(i) }, look: (i, id) => { if (i === STRAY) morph(id); paint(RIDES[i].model, lookOf(i)) }, from: nameOfStray, news: () => { showCentre(); showYard(); showHall() }, map: () => openMenu('map'), leave: () => { if (title) { document.getElementById('title').classList.remove('away'); parkRide(opts.ride); titleUi.show() } } })
const logbook = () => { document.getElementById('title').classList.add('away'); parkRide(career.data?.at ?? 7); openOffice('book') }
document.getElementById('t-career').onclick = () => { putAway(saved, 'career'); save(); opened(); logbook() } // the logbook of a career that has not begun
const dress = (p, t) => { for (const r of RIDES) { const car = !!r.f.spec.car; paint(r.model, PAINTS[car === painted.car ? p : worn(car)[0]]) } fx.wearing.trail = TRAILS[t] }
fx.hooks.feat = (k, n, best) => { did(k, n); heard(k); for (const l of feat(k, n, best)) { unlocked.push(l); if (rush.on) rush.got.push(l); sfx.fanfare() } }
const wandering = () => solo() && !title && !career.on && !front.on && !party.on // free flight, where the daily job is
const unlocked = []; let shown = 0, rolling = false
const titleUi = setupTitle({ today: dailyLabel, flyToday, newest, opened, onward: () => { document.getElementById('title').classList.add('away'); parkRide(career.data?.at ?? 7); if (career.data) enterCareer(); else openOffice('book') }, mission: flyMission, missions: () => MISSIONS.map((m, i) => ({ ...m, best: bestEra(i), o: RIDES[m.ride].model.o })), icon, swap: setRide, dress, play, net, join, leave, preview: parkRide, courses: () => COURSES.map((c, i) => { const b = bestRace(i); return b && raceTime(b.t) }), name: (c, s = 'PIXEL JET') => drawName(c, s), icons: list => list.forEach(c => icon(c, RIDES[c.previousElementSibling.value].model.o)) })
document.getElementById('m-wing').onclick = () => { menu.close(); act('KeyG') }
document.getElementById('m-photo').onclick = () => { menu.close(); if (title) return; cockpit = false; seen = 0; keys.clear(); if (!net.on) sfx.pause(); openPhoto(() => { snap = true; if (active) sfx.resume() }) }
// Black box: watched on the spot when alone. A room does not stand still, so there it goes into the album for later
const rideName = () => document.querySelector(`[name=pick][value="${RIDES.indexOf(ride)}"] ~ span b`).textContent
let flight = null
const keepFlight = async () => { const b = document.getElementById('x-save'); if (b.disabled) return; b.disabled = true; b.textContent = await saveFlight(flight) }
function watchFlight(rec) {
  const home = title; flight = rec; stepGiants(0, 0, f, false); document.getElementById('x-save').textContent = rec.id ? 'In the album' : 'Save flight'; document.getElementById('x-save').disabled = !!rec.id; cockpit = false; seen = 0; keys.clear(); if (home) { titleUi.hide(); showSet(false) }
  openTape(rec, [...RIDES.map(r => r.model.o), ...craft().map(e => e.o), ...wing.men.flatMap(m => m.o ?? []), ...[parachute()].filter(Boolean), ...rebuild.all, ...rescue.all, ...cargo.map(c => c.o)], (now, dt, p, g) => { // the world as it was, without anything that thinks for itself
    stepStorm(now, dt, g, detail.level); stepWild(now, dt, p); stepVolcano(now, dt, p, false); setClock(clock.t); stepLife(now, p, detail.level); updateWorld(p, dt); now %= 86400
    stepNature(now, dt, p, [p]); stepOdd(now, dt, p, [p]); stepFolk(now, dt, p, [g], detail.level); life.things.length = 0; stepCountry(now, dt, p, [g], life.things); stepSkies(now, p, life.things); stepNightlife(now, dt, p, [g]); stepFairs(now, p)
  }, () => { if (home) return showTitle(); setClock(clock.t); updateWorld(f.pos, 0, 999); snap = true; sfx.resume(); openMenu() })
}
shelf.watch = watchFlight
document.getElementById('m-box').onclick = async () => {
  const rec = snapshot(rideName()), note = document.getElementById('note'); if (!rec) { note.textContent = 'Nothing recorded yet. Fly a little first.'; return }
  if (net.on) note.textContent = await saveFlight(rec) + (rec.id ? '. Watch it from the main menu.' : ''); else { menu.close(); watchFlight(rec) }
}
document.getElementById('x-save').onclick = keepFlight; document.getElementById('x-done').onclick = closeTape
document.getElementById('p-save').onclick = () => act('Space'); document.getElementById('p-done').onclick = closePhoto
document.getElementById('m-hangar').onclick = () => { menu.close(); forget(); race.home = -1; travel(0, 0); begin(); visited = true; openOffice('hangar') } // to change planes. A job that was on is given up
setupDesign({ ship: () => f, busy: () => net.on || era.on || front.on || rush.on || party.on, aboard: () => yard.near && f.pos.distanceTo(siteOf(yard.at)) < 700 && (f.landed || f.spec.foot),
  fly: i => { menu.close(); aboard = i; begin() }, hand: (i, k) => { const m = stateOf(i).all[k]; menu.close(); flyJob({ kind: 'join', ride: 18, who: 'vale', pay: Math.round(cost(m.kind) * .4), title: `Dock the ${KINDS[m.kind].name.toLowerCase()}`, at: { w: i, k } }) } })
land.live = () => [...giants.list.filter(g => g.on).map(g => [g, g.k === 'zep' ? 'AIRSHIP' : 'ARMOURED TRAIN', '#ff6a4a']), ...quest.stage && quest.stage !== 'bye' && quest.kind !== 'today' ? [[quest.mark.p, quest.mark.tag, '#fffdf5']] : [], ...xtreme.mark ? [[xtreme.mark.p, xtreme.mark.tag, '#7ce0cc']] : [], ...net.others().map(o => [o.pos, (o.name ?? '').toUpperCase(), '#86f0a8'])]
const flyCourse = i => { menu.close(); if (racing()) return leaveRace(); race.home = i; race.visit = true; begin() } // from the planet map: straight to the start line, or out of the race again
land.now = () => net.on ? Date.now() / 1000 : t
setupChart({ ship: () => f, route: (w, who) => { menu.close(); openOffice('lend', w, who) }, send: sendShip, name: (p, then) => openOffice('name', p, then), busy: () => front.on || era.on || rush.on || party.on || race.active, race: flyCourse, noRace: () => net.on || front.on || era.on || rush.on || party.on || xtreme.on || daily.on || down.on ? 'Not right now' : racer(ride) ? '' : 'Not with this ride' })
// A colony ship to any world where people could live. In a career it is a job like the ones on the board, in free flight it goes the moment they ask
function sendShip(star, w) {
  menu.close(); const kind = star ? 'settle' : 'convoy', at = { star, w }, { pay, who, rides, title } = JOBS[kind], own = career.on && rides.filter(r => career.data.own.includes(r) && !hired(r)); if (career.on) return flyJob({ kind, at, who, pay, title: title(at), ride: own.includes(career.data.at) ? career.data.at : own[0] })
  forget(); course(null); const k = known(w, star); k.beacon ??= stars.landing(star, w); career.sent = { kind, at }; race.home = -1
  if (!star) { travel(0, 0); setRide(f.spec.orbit ? RIDES.indexOf(ride) : 14) } else if (![true, 'time'].includes(f.spec.warp) || dead) setRide(14)
  if (star && star === away.at && globe.i === w) { f.landed = false; jump.arrive({ id: star, i: w }) } // here already: from high up, or the ship has nowhere to come from
  offer(f, kind); quest.mark.plate = true; answer(f)
}
document.getElementById('k-go').onclick = () => { menu.close(); if (!career.on) { showTitle(); return logbook() } forget(); race.home = -1; travel(0, 0); begin(); visited = true; openOffice('board') }
document.getElementById('k-book').onclick = () => { menu.close(); if (!career.on) { showTitle(); logbook() } else openOffice('book') }
document.getElementById('m-main').onclick = () => { menu.close(); showTitle() }
net.changed = () => { resetLife(); updateWorld(title ? stage : f.pos, 0, 999); roomUi() }
party.place = () => { if (title) return; if (menu.open) menu.close(); closePhoto(); updateWorld(f.pos, 0, 999); if (party.ship) { cabin = RIDES.indexOf(ride); setRide(11) } else if (party.on && !racer(ride)) setRide(0); else begin() }
let cabin = -1 // what the captain of a sea battle came in, and goes on in afterwards
party.changed = roomUi
for (const [i, k] of ['tag', 'race', 'outlaw', 'sea'].entries()) document.getElementById('m-' + k).onclick = () => startGame(i, f)
document.getElementById('m-stop').onclick = () => { menu.close(); stopGame() }
net.safe = () => !!dead || !!title || parked()
let held = 0 // the climb or dive kept for a while once the thumb lets go
let fell = null // where the vehicle that was lost is, until its player starts again
const patch = () => { if (fell) mendStrip(fell, net.others()); fell = null }
function reset(pos, heading) { patch(); stopRail(); stopDown(); dark = false; f.reset(pos, heading); mendHarm(); dead = held = 0; body.visible = true; mend(ride.model); fx.clearRibbons(); fx.rearm(f); snap = true }
// Hull gone in the air: the jet falls burning, and there is time to get out
function shotDown(hit = true) { if (career.on) bill(); goDown(f, hit); fell = f.pos; dead = 1; died(); if (hit) { punch(9); fx.jolt(1); fx.buzz(120, 1) } }
function bail() {
  if (f.pos.y > EDGE && !down.on) { fx.say('NO AIR OUT THERE'); return sfx.dry() }
  if (!down.on) shotDown(false)
  if (!eject(f)) return
  punch(8); fx.jolt(.6); fx.buzz(60, 1); fx.hooks.score?.('EJECTED')
}
function plunge() {
  const flip = pad.flip ? -1 : 1, s = pad.on && !gp.name ? steer() : { x: 0, lift: 0 }, { clamp } = THREE.MathUtils
  const end = stepDown(DT, t, f, body, clamp(on('KeyD', 'KeyA') + s.x + gp.x, -1, 1), clamp(on('KeyS', 'KeyW') + (s.lift + gp.y) * flip, -1, 1))
  if (down.flat > .4 && !rush.on && !party.on && !race.active && Math.hypot(on('KeyD', 'KeyA') + s.x + gp.x, on('KeyS', 'KeyW') + s.lift + gp.y) > .3) { const p = f.pos.clone(), a = Math.atan2(f.vel.x, -f.vel.z); mine = RIDES.indexOf(ride); forgetLeft(); stopDown(); return setRide(AFOOT, { p, a }) } // up and off on foot
  if (end === 'jet') { wreckage(ride.model, f.vel); punch(8); if (down.out === null) { stopDown(); dead = 2.4; f.vel.set(0, 0, 0) } }
  if (rush.on && !rush.over && (rush.coop ? down.on && down.out > 4.5 && !down.jet : end === 'home')) { if (!rush.coop) finish(); else { stopDown(); dead = 1e9 } } // a run ends here, but there are points for getting out and for where you land
  else if (end === 'home' && !rush.on) begin()
}
let pulling = false // the trigger was already down
function crash() {
  if (spared()) return
  if (career.on) bill()
  if (f.spec.ship) for (const a of [-60, 55]) fx.explode(f.pos.clone().add(o.set(0, 8, a).applyQuaternion(f.q)), 44)
  stopDown(); fell = f.pos; dead = f.spec.ship ? 6 : 2.4; died(); wreckage(ride.model, f.vel); body.visible = false; fx.explode(f.pos.clone(), f.tank ? 40 : 60)
  f.vel.set(0, 0, 0)
}

// The picture fills whatever shape the screen is
const fit = () => { const { width, height } = screen.getBoundingClientRect(); if (!width || !height) return; resize(width, height); fitHud(width); snap = true; if (!resting()) draw() }

// Camera. Distance is solved from the lens so the 10-unit jet always spans about 10% of the frame.
const SHARE = .1, ELEV = .36, TILT = .2
const rig = new THREE.Quaternion(), want = new THREE.Quaternion(), look = new THREE.Matrix4(), o = new THREE.Vector3(), fwd = new THREE.Vector3(), up = new THREE.Vector3(), off = new THREE.Vector3(), e = new THREE.Euler(0, 0, 0, 'YXZ'), q = new THREE.Quaternion()
let snap = true, fov = 55, share = SHARE, seen = 0, burner = false, below = 0, peer = 0 // peer: 0 to 1, how far the camera has tilted down to aim bombs
const bombing = () => !!fx.AMMO[fx.sel].bombs && !(fx.AMMO[fx.sel].one && f.bare) && !dead && !f.landed
const spring = () => ({ x: 0, v: 0 }), pull = (s, to, k, c) => { s.v += ((to - s.x) * k - s.v * c) * DT; s.x += s.v * DT }
const lean = spring(), swing = spring(), dip = spring(), kick = spring()
const punch = n => { if (opts.action) kick.v += n * (detail.calm ? 14 : 16) }
const seat = new THREE.Vector3(), seatQ = new THREE.Quaternion()
function moveCamera() {
  const { clamp, smoothstep } = THREE.MathUtils, act = opts.action ? 1 : 0
  // Action moves: swoop under and around a barrel roll, lean into hard turns, surge with the afterburner
  const u = f.barrel > 0 ? Math.sin(Math.PI * (1 - f.barrel / 1.1)) * f.barrelDir * act : 0
  pull(swing, -u * .75, 60, 12); pull(dip, -Math.abs(u) * .42, 60, 12); pull(kick, Math.abs(u) * 14, 90, 14)
  pull(lean, u * .55 + act * clamp(Math.sin(f.bank) * Math.max(0, Math.abs(f.g) - 1.5) * .07, -.4, .4), 45, 11)
  if (!f.tank && !f.spec.prop && !f.spec.dry && burn(f) > .75 !== burner) { burner = !burner; if (burner) { punch(f.kick > 0 ? 11 : 6); if (act) fx.jolt(f.kick > 0 ? .7 : .4); if (f.kick > 0) { sfx.whoosh(); fx.buzz(40) } } }
  if (act && !dead && !f.tank && f.pos.y - surface(f.pos.x, f.pos.z, f.pos.y) < 45 && f.speed > 150) fx.jolt(.16) // rattle when low and fast

  peer += ((bombing() || f.falling || down.on && down.out === null ? 1 : down.on && down.flat === null ? .7 : 0) - peer) * (snap ? 1 : .055)

  below += (+watching() - below) * .04 // looks straight down until a bomb dropped from space has gone off
  const to = cockpit && !dead ? 1 : 0
  if (dead) seen = 0; else if (snap || !act) seen = to; else seen = clamp(seen + Math.sign(to - seen) * DT / .45, 0, 1)
  const s = smoothstep(seen, 0, 1)
  const fast = clamp((f.speed - 90) / 150, 0, 1) + clamp((f.speed - 260) / 500, 0, 1) * .9 + clamp((f.speed - 7000) / 15000, 0, 1) * 1.6, chaseFov = 52 + Math.max(0, orbit.zoom) * 16 + fast * 14
  share += (SHARE * (W < H ? 1.5 : 1) * (orbit.zoom < 0 ? 1 - orbit.zoom * 1.14 : 1 - orbit.zoom * .5) - share) * (snap ? 1 : .12) // the jet spans 5% of the width zoomed out, 10% by default, 21% zoomed in
  fov += (chaseFov - fov) * (snap ? 1 : .06)
  const tall = x => W < H ? Math.atan(Math.tan(x * Math.PI / 360) * 1.5) * 360 / Math.PI : x // an upright screen needs a taller lens to see as far sideways
  const wide = tall(clamp(fov + kick.x, 25, 105))
  if (f.tank) tankChase(wide); else jetChase(wide)
  camera.fov = wide
  if (s > 0) { // dive into the seat, or shoot back out of it
    if (f.spec.rocket) { seat.set(0, 5.5, -9).applyQuaternion(f.q).add(f.pos); seatQ.copy(f.q).multiply(q.setFromEuler(e.set(-.16, Math.PI, 0))) } else if (f.tank) { seat.copy(f.mount.pos); if (!f.spec.foot) seat.y += .9; seatQ.setFromEuler(e.set(f.tilt + f.aimPitch, -f.aimYaw, 0)) } else { seat.set(0, 1.3, -2.6).applyQuaternion(f.q).add(f.pos); seatQ.copy(f.q).multiply(q.setFromEuler(e.set(-.26 * peer, 0, 0))) }
    camera.position.lerp(seat, s); camera.quaternion.slerp(seatQ, s)
    camera.fov = wide + (tall((f.tank && !f.spec.foot ? 30 + orbit.zoom * 14 : 62) + kick.x) - wide) * s + Math.sin(Math.PI * seen) * 16
    if (f.spec.rocket || f.spec.foot) camera.clearViewOffset(); else camera.setViewOffset(W, H, 0, (H / 2 - OY - (f.tank ? 180 : 148)) * s, W, H) // line up with the glass
  } else camera.clearViewOffset()
  if (fx.shake && act) camera.position.add(o.set(Math.random() - .5, Math.random() - .5, 0).multiplyScalar(fx.shake * (detail.calm ? .35 : 1.15) * (seen === 1 ? .5 : 1.6)))
  camera.updateProjectionMatrix(); camera.updateMatrixWorld(); snap = false
}
function jetChase(wide) {
  const { smoothstep } = THREE.MathUtils
  if (down.on) {
    fwd.copy(f.vel).setY(0).normalize(); if (down.flat === null && fwd.lengthSq()) { want.setFromRotationMatrix(look.lookAt(o.set(0, 0, 0), fwd, up.set(0, 1, 0))); rig.slerp(want, 1 - Math.exp(-2.6 * DT)) }
  } else if (!dead || dead > 1e8 && rush.coop) {
    fwd.set(0, 0, -1).applyQuaternion(f.q); up.set(0, 1, 0).applyQuaternion(f.q); if (f.spec.rocket) fwd.set(Math.sin(f.heading), 0, -Math.cos(f.heading)) // seen from the side, whichever way it points
    const loose = f.space && input.steer?.free, steep = smoothstep(Math.abs(fwd.y), .75, .97) // near vertical, borrow the jet's own up
    off.set(0, 1, 0).lerp(up, .12 + .88 * steep)
    want.setFromRotationMatrix(look.lookAt(o.set(0, 0, 0), fwd, off)); if (loose) want.copy(f.flat)
    if (!f.sit && !f.catching) rig.slerp(want, snap ? 1 : 1 - Math.exp(-3.4 * DT)) // it tumbles, the camera does not
  }
  orbit.idle += DT
  if (!orbit.drag && orbit.idle > 2) { orbit.x = Math.atan2(Math.sin(orbit.x), Math.cos(orbit.x)) * .95; orbit.y *= .95 }
  const yaw = orbit.x + swing.x
  const dist = ride.span / share / (2 * Math.tan(wide * Math.PI / 360) * W / H) * (1 + .33 * Math.abs(Math.sin(yaw))) // side-on the exhaust makes it longer
  const roofed = f.pos.y < 200 && !!inTunnel(railNear(f.pos.x, f.pos.z), f.pos.y), inside = roofed || bored(f.pos.x, f.pos.y, f.pos.z) !== undefined
  const low = !inside && !down.on && (f.landed || orbit.y < -.05 || f.pos.y - surface(f.pos.x, f.pos.z, f.pos.y) < 8), rise = wide * Math.PI / 360 * .75 // rise: how far above the jet it can look with the jet still in the picture
  if (low && f.landed) orbit.y = THREE.MathUtils.clamp(orbit.y, -ELEV - rise, Math.PI - ELEV + rise)
  let elev = ELEV + orbit.y + dip.x + peer * (f.falling ? 1.15 * Math.min(1, f.high / 220) : .32) * (1 - smoothstep(-fwd.y, .15, .6)) + below * 1 // already diving: the ground is in view
  const blocked = (x, y, z) => solid(x, y, z) && lifeAt(x, y, z)?.kind !== 'beam' || roofed && inTunnel(railNear(x, z), y) === false, first = elev, lift = inside ? -.08 : .08; let clear = false // in a tunnel the way out is down
  for (let i = 0; i < 24; i++, elev += lift) { // swing up over terrain instead of clipping through it
    off.set(0, 0, dist).applyQuaternion(q.setFromEuler(e.set(-elev, yaw, 0))).applyQuaternion(rig)
    if (low) break
    let ok = true
    for (let k = 1; k <= 4 && ok; k++) { o.copy(f.pos).addScaledVector(off, k / 4); ok = !blocked(o.x, roofed ? o.y + 3 : o.y - 5, o.z) }
    if (clear = ok) break
  }
  if (inside && !clear) { // round a bend there is no such place: closer, then
    elev = first; off.set(0, 0, dist).applyQuaternion(q.setFromEuler(e.set(-elev, yaw, 0))).applyQuaternion(rig)
    for (let i = 0; i < 9; i++) { o.copy(f.pos).addScaledVector(off, 1.1); if (!blocked(o.x, o.y, o.z)) break; off.multiplyScalar(.8) }
  }
  // On the ground or looking up from low down: the ground and walls pull it in along its line instead, so the sky stays in view
  const floor = (x, z) => Math.max(surface(x, z, f.pos.y), f.landed ? f.pos.y - f.spec.stand : -Infinity) + 1.5 // the wheels' own level, for decks
  let reach = 1, wall = false
  if (low) for (let k = 2; k <= 32; k++) { o.copy(f.pos).addScaledVector(off, k / 32); if ((wall = !!(blockAt(o.x, o.y, o.z) || lifeAt(o.x, o.y, o.z))) || o.y < floor(o.x, o.z)) { reach = (k - 1.5) / 32; break } }
  room = snap ? reach : room + (reach - room) * (wall && reach < room ? .3 : .08)
  camera.position.copy(f.pos).addScaledVector(off, Math.max(Math.min(1, share * 2.2), room))
  const free = Math.min(1, Math.hypot(orbit.x, orbit.y) * 2); let pitch = -elev + TILT * (1 - free) * (1 - peer * +down.on)
  if (low) {
    const c = camera.position; c.y = Math.max(c.y, floor(c.x, c.z))
    o.copy(f.pos).sub(c).applyQuaternion(q.copy(rig).invert()).applyQuaternion(q.setFromEuler(e.set(0, -yaw, 0)))
    const to = Math.atan2(o.y, -o.z), past = Math.atan2(Math.sin(pitch - to), Math.cos(pitch - to))
    if (past > rise) pitch = to + rise
  }
  camera.quaternion.copy(rig).multiply(q.setFromEuler(e.set(pitch, yaw, -lean.x)))
}
// Behind the turret, looking where it is told to point; the gun catches up. Slides closer when a wall is in the way.
let room = 1
function tankChase(wide) {
  const { clamp } = THREE.MathUtils, elev = clamp(.36 - f.aimPitch * .8, .08, 1)
  const dist = ride.span / share / (2 * Math.tan(wide * Math.PI / 360) * W / H)
  off.set(0, 0, dist).applyQuaternion(q.setFromEuler(e.set(f.tilt - elev, -f.aimYaw, 0)))
  want.setFromEuler(e.set(f.tilt + Math.min(f.aimPitch - (f.spec.ship ? .2 : .1), .34 - elev), -f.aimYaw, -lean.x))
  o.copy(f.pos); o.y += f.spec.eye ?? 4
  let free = 1; const p = seat
  for (let k = 2; k <= 16; k++) { p.copy(o).addScaledVector(off, k / 16); if (blockAt(p.x, p.y, p.z) || blockAt(p.x, p.y - 4, p.z) || p.y < surface(p.x, p.z, f.pos.y) + (f.spec.foot ? .5 : 1.5) || f.spec.foot && thing(p.x, p.y, p.z)) { free = (k - 1.5) / 16; break } }
  room = snap ? free : room + (free - room) * (free < room ? .3 : .04)
  camera.position.copy(o).addScaledVector(off, Math.max(.3, room)); camera.position.y = Math.max(camera.position.y, surface(camera.position.x, camera.position.z, f.pos.y) + (f.spec.foot ? .7 : 2))
  rig.copy(want); camera.quaternion.copy(want)
}

let felt = false, hitAt = 0
function findAim() { // first solid thing along the nose or the gun
  fwd.set(0, 0, -1).applyQuaternion(f.mount.q)
  let d = f.tank ? 10 : 20; if (f.pos.y > HIGH && !(aloft(f.pos.y) && f.pos.y < MOON + 2500)) return aim.copy(f.pos).addScaledVector(fwd, f.space ? 80000 : 1800)
  if ((felt = !felt) && hitAt) d = hitAt; else { for (; d < 1800; d += f.tank ? 4 : 8) if (solid(f.mount.pos.x + fwd.x * d, f.mount.pos.y + fwd.y * d, f.mount.pos.z + fwd.z * d)) break; hitAt = d } // feeling all the way out is a lot of work, so every other time the last distance will do
  aim.copy(f.mount.pos).addScaledVector(fwd, d)
}
// The helicopter flies like a hovering jet but comes down on anything flat. In the sea, or too hard, it is lost
function lift() {
  wasAt.copy(f.pos); stepHarm(DT, f, input, !dead, ride.model); if (!f.landed) { f.step(input); const bump = rough(f, t, DT, f.pos.y - surface(f.pos.x, f.pos.z, f.pos.y)); if (bump) fx.jolt(bump * .3); const pull = swirl(f, DT), hot = scorch(f, DT); if (pull || hot) fx.jolt(Math.max(pull, hot) * .6) }
  const floor = topOf(f.pos.x, f.pos.z, f.pos.y - f.spec.stand), up = f.pos.y - floor, was = f.landed, down = f.perch(floor, input.throttle)
  if (up < 24 && !f.landed) fx.dust(f)
  if (down < 0 || down && floor < 1) return crash()
  if (down) { fx.hooks.feat('land'); sfx.clunk(); fx.jolt(.3); fx.buzz(30) } else if (was && !f.landed) sfx.whoosh()
  else if (f.landed && fx.news.t <= 0 && !input.throttle && f.pos.distanceTo(wasAt) < .1 && parked() && fx.player.hp >= 100 && ticks % 240 === 0) fx.say(gp.name ? `HOLD ${gp.name[0] === 'P' ? 'R2' : 'RT'} TO TAKE OFF` : pad.on ? 'THROTTLE UP TO TAKE OFF' : 'HOLD E TO TAKE OFF')
}
// In the suit the thumb, the stick and the arrows all say where to go; more gas on the trigger, the fire button or E, and Q to hold still
function outside() {
  const s = pad.on && !gp.name ? steer() : { x: 0, lift: 0 }, x = s.x + (gp.name ? gp.x : 0) + (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0), y = (pad.on && !gp.name ? pad.flip ? -s.lift : s.lift : 0) + (gp.name ? gp.y * (pad.flip ? -1 : 1) : 0) + (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0)
  if (stepWalk(DT, { x, y, push: keys.has('KeyQ') || gp.name && gp.throttle < -.2 ? -1 : keys.has('KeyE') || keys.has('Space') || gp.name && (gp.fire || gp.throttle > .2) ? 1 : 0 })) dig(7, f)
}
const STILL = { pitch: 0, roll: 0, yaw: 0, throttle: 0 }
const hits = p => { const h = lifeAt(p.x, p.y, p.z); if (h?.kind !== 'balloon') return h; fx.explode(p.clone(), 12, false); f.vel.multiplyScalar(.9) } // a balloon only bursts
const CAR = [[0, .1, -3.3], [0, .1, 3.2], [-1.5, .2, 0], [1.5, .2, 0]]
const tread = (x, z, y = f.sit || f.catching ? Math.max(f.pos.y, wasAt.y) : f.pos.y) => Math.max(topOf(x, z, y - f.spec.stand + .3), life.roads.deck(x, z, y) ?? 0) // falling, the whole step counts; what a car can stand on: roads, bridges and roofs too
const HULL = [[0, 0, -3.4], [0, .6, 6], [-3.4, 1.6, -.5], [3.4, 1.6, -.5]] // of the helicopter
const TIPS = [[0, 0, -6.2], [0, 0, 4.5], [-4.7, 0, 2], [4.7, 0, 2]]
const came = new THREE.Vector3(), went = new THREE.Vector3()
const diver = y => dive.on ? Math.min(y, MOON + seaTop() - 1) : y // for a swimmer the ground is the bed, also from just above the sea
function touchdown() { // on the moon: the ground, and what stands on it
  if (f.sunk) { const up = Math.max(...TIPS.map(p => { o.set(...p).applyQuaternion(f.q).add(f.pos); return surface(o.x, o.z, diver(o.y)) + 1 - o.y })); if (up > 0) { f.pos.y += up; if (f.speed > 30) { fx.jolt(.4); sfx.clunk() } f.vel.y = Math.abs(f.vel.y) * .4 } } // the bed is soft
  for (const p of TIPS) {
    o.set(...p).applyQuaternion(f.q).add(f.pos)
    if (f.fall) { // falling on its legs: houses give way, and off anything harder it bounces
      if (struckTown(o)) fx.explode(o.clone(), 16)
      else if (luna.hit(o) || planet.hit(o) || struckArmada(o) || struckRamp(o) || struckOdd(o) || ran(o)) { fwd.set(0, 0, -1).applyQuaternion(f.q); f.pos.copy(wasAt); f.vel.set(fwd.x * 20, 14, fwd.z * 20); f.landed = false; f.leap = f.falls = true; sfx.impact(o); fx.jolt(.5); return }
      continue
    }
    if (!f.landed && o.y < surface(o.x, o.z, o.y) - (f.gear === 1 ? 2.5 : 0) || luna.hit(o) || planet.hit(o) || struckTown(o) || struckArmada(o) || struckRamp(o) || struckOdd(o) || ran(o)) return crash()
  }
  if (f.landed && !f.spec.warm && !(f.spec.hop && !lava()) && globe.i && !globe.card.gas && wet(lunar(f.pos.x, f.pos.z, f.pos.y))) crash() // no sea out here is one to float on
}
const HALO = { get p() { return halo.station.p }, local: halo.local, floor: halo.floor, hit: halo.hit, onStrip: halo.onStrip }; let dock = null // the station close by, Halo or one of their own (yard.js)
function docking() { // near the station nothing else is there to hit. The whole step counts, however fast it was
  if (f.landed && !dock.onStrip(f.pos)) { f.landed = false; f.vel.set(0, 0, -Math.abs(f.v)).applyQuaternion(f.q) } // off the end: it just floats away
  dock.local(wasAt, came); dock.local(f.pos, went)
  if (f.landed) { came.y = went.y = Math.max(went.y, 0) } // the tail may dip on the way up
  if (dock.hit(came, went)) return crash()
  if (!f.landed) for (const p of TIPS) { dock.local(o.set(...p).applyQuaternion(f.q).add(f.pos), went); if (went.y > -2.5 && went.y < 0 && f.gear === 1) went.y = 0; if (dock.hit(went, went)) return crash() }
}
// The Cricket's legs take any fall, but the ground does not: the harder it lands, the bigger the crater
function thud() {
  if (dock || f.hit < 80) return
  const p = f.pos.clone(), up = aloft(p.y); p.y -= f.spec.stand
  fx.explode(p, Math.min(12 + f.hit * .12, 120), !up || !globe.i || !wet(lunar(p.x, p.z, p.y)) && !(globe.card.hollow && !roofed(p.y))) // no holes in a sea, nor in the thin roof of a hollow world
}
// The Xtreme behind its own shield comes down like a meteor from any height, whichever way up: through whatever stands there, and into the ground
const tough = () => !!f.spec.car && (f.sit || f.catching) && !f.landed && full(f) > 1000 && shield.left > 1
function meteor() {
  const v = f.hit, p = f.pos.clone(), wet = surface(p.x, p.z, p.y) < 1; p.y = wet ? 0 : p.y - f.spec.stand; f.fall = false; f.hit = 0
  const low = p.y < 34, r = Math.min(30 + v * .25, 120); fx.explode(p, !low ? r : p.y > 13.5 && v > 300 ? 200 : Math.min(r, Math.max(20, (p.y - 2) / .26)), !wet); updateWorld(f.pos, 0) // near the sea wide instead of deep, or it would fill with water
  quake(p, 2 + v / 60, p, wet ? 0xf3f8f8 : undefined); fx.hurt(Math.min(v * 3, shield.left - 1), f, p) // height alone never breaks it
  if (f.landed) f.pos.y = tread(p.x, p.z) + f.spec.stand; sfx.sonic(); fx.hold(.12); fx.jolt(1.7); fx.buzz(200, 1); punch(16)
}
// Behind the finished shield the car does not go over things, it goes through them: nothing lifts it, it shoves high ground aside, and what is in the way comes down
const ram = () => !!f.spec.car && !f.landed && !f.sit && !f.catching && !f.slowly && !dock && !aloft(f.pos.y) && !race.active && full(f) > 1000 && shield.left > 1 && !ashen(f.pos.x, f.pos.z) // not the volcano, which nothing digs
let bitten = 0
function plough() { // the shield shoves the ground aside as it goes: the hollow is made where the car is, and the earth flies off its nose
  const way = fwd.copy(f.vel).normalize()
  if (!shove(f.pos, way, f.speed * DT) || t - bitten < .05) return
  bitten = t; const side = off.set(-way.z, 0, way.x).normalize(), over = up.crossVectors(side, way), nose = o.copy(f.pos).addScaledVector(way, 8)
  for (let i = 0; i < 5; i++) { const a = Math.random() * 6.28, x = Math.cos(a), y = Math.sin(a), v = 26 + Math.random() * 30, drag = f.speed * .6
    fx.chunksPool.add(nose.x + (side.x * x + over.x * y) * 4, nose.y + (side.y * x + over.y * y) * 4, nose.z + (side.z * x + over.z * y) * 4, (side.x * x + over.x * y) * v + way.x * drag, (side.y * x + over.y * y) * v + way.y * drag, (side.z * x + over.z * y) * v + way.z * drag, { size: .9 + Math.random() * 1.4, life: .7, color: [0x6f4c38, 0x4a3230, 0x8a6a4a][i % 3], g: 38 }) }
  press(f, o.copy(f.pos).addScaledVector(way, 6)); fx.jolt(.1); fx.buzz(12)
  if (ticks % 12 === 0) sfx.impact(f.pos)
}
function collide() {
  const through = ram()
  if (dock) return docking()
  if (aloft(f.pos.y)) return touchdown()
  if (f.space && struck(wasAt, f.pos)) return crash()
  if (f.landed && !f.spec.float && !f.spec.car && surface(f.pos.x, f.pos.z, f.pos.y) < 1) return crash()
  if (f.landed && f.pos.y - wasAt.y > 4) { if (f.v > 25) return crash(); f.v = -8; f.throttle = 0; f.pos.copy(wasAt); return } // the carrier's tower
  const slack = f.gear === 1 && !f.tank ? Math.max(0, 2.1 - f.spec.stand) : 0 // short legs still land on slopes: the tail and wingtips may brush the ground
  for (const p of f.spec.heli ? HULL : f.spec.car ? CAR : TIPS) {
    o.set(...p).applyQuaternion(f.q).add(f.pos)
    if (f.spec.car && !through && !f.landed && !f.sit && !f.catching) { const deep = surface(o.x, o.z, o.y) - o.y; if (deep > 0 && deep < 6) { f.pos.y += deep; o.y += deep; f.vel.y = Math.max(f.vel.y, 0) } } // a steep hill lifts the corner that meets it
    if ((f.fall || through) && !f.landed) { if (hits(o)) fx.explode(o.clone(), 16, false) }
    else if (!f.landed && (!f.sit && !f.catching && o.y < surface(o.x, o.z, o.y) - slack || hits(o))) return !hits(o) && soft(f, o) ? bellyDown(f, ride.model) : crash()
    const h = blockAt(o.x, o.y, o.z)
    if (h && f.spec.heli && (f.landed || f.speed < 24)) { if (f.landed) continue; f.pos.copy(wasAt); f.vel.multiplyScalar(-.5); sfx.impact(o); fx.jolt(.3); return } // a slow brush with a wall only pushes it back
    if (h && f.spec.car && !f.fall && (f.landed || f.slowly)) { // walls only throw it back, and it pays for what it did over 24
      if ((f.sit || f.catching) && (f.wedged = (f.wedged ?? 0) + 1) > 12) { f.wedged = 0; f.pos.copy(wasAt); return void f.settle(f.face ?? 0) } // jammed between two walls
      if (f.sit || f.catching) { f.pos.copy(wasAt); o.sub(f.pos).setY(0).setLength(-9); f.vel.set(o.x, Math.min(f.vel.y, 0) * .3, o.z); sfx.impact(f.pos); return } // falling past an edge: off it slides
      const v = Math.abs(f.landed ? f.v : f.speed); if (v > 24) { fx.hurt((v - 24) * .9, f, o.clone()); punch(5) } if (v > 3) { sfx.impact(o); fx.jolt(.3) }
      f.pos.copy(wasAt); if (f.landed) f.v = -Math.sign(f.v) * Math.min(8, v * .4); else f.vel.multiplyScalar(-.4); return
    }
    if (h && f.landed && f.v < 25) { f.v = f.v < 0 ? 0 : -8; f.throttle = 0; f.pos.copy(wasAt); return } // nudged a wall while taxiing: roll back so there is room to turn
    if (h && (f.fall || through)) { fx.explode(o, 16, false); fx.breakBlock(h, true); continue } // straight through floor after floor
    if (h) { if (h.b.ny > 1 || h.b.nx * h.b.nz > 1) return crash(); fx.explode(o, 16); fx.breakBlock(h, true); f.vel.multiplyScalar(.8); f.v *= .8 }
  }
  const h = treeAt(f.pos.x, f.pos.y, f.pos.z, 2.5)
  if (h) { fx.felled(h, f.pos, fwd.copy(f.vel)); if (!through) { f.vel.multiplyScalar(.93); f.v *= .93 } }
}

const small = h => h.b.ny === 1 && h.b.nx * h.b.nz === 1
const world = { ...terrain, blocked: (x, y, z) => !!blockAt(x, y, z) || !!life.roads.quay(x, y, z), ground: (x, z) => life.roads.deck(x, z, f.pos.y) ?? ground(x, z), ram(x, y, z) { // the heavy tank drives through walls, the light one only through sheds
  const h = blockAt(x, y, z); if (!h) return !life.roads.quay(x, y, z)
  if (f.speed < 9 || !(f.spec.rams || small(h))) return false
  fx.breakBlock(h, small(h)); punch(3); fx.jolt(.5); return true
} }
// A ship stays in deep water, off quays and out from under anything too low for its masts: a road bridge has to be brought down first
const sea = { sea: (x, z) => ground(x, z) < -3 && !life.roads.quay(x, 2, z) && !life.roads.over(x, z, 0) && !((railNear(x, z)?.d ?? 99) < 12) }
let rammed = 0
function sail() {
  f.step({ drive: input.throttle, steer: input.roll }, sea)
  if ((rammed -= DT) > 0) return
  for (const k of [-1, -.6, -.2, .2, .6, 1]) { // running into another ship hurts both
    o.set(0, 5, k * f.spec.len).applyQuaternion(f.q).add(f.pos); const h = lifeAt(o.x, 5, o.z)
    if (h?.kind === 'ship' || h?.kind === 'warship') { rammed = .8; fx.explode(o.clone(), 45, false); fx.hurt(45, f, o); f.v *= .4; punch(8); return }
  }
}
function driveTank() {
  const g = gp.name && !photo.on ? gp : { x: 0, y: 0, throttle: 0, yaw: 0, lookX: 0, lookY: 0 }, s = pad.on && !photo.on ? steer() : { x: 0, y: 0 }, { clamp } = THREE.MathUtils, flip = pad.flip ? -1 : 1
  input.throttle = clamp(on('KeyW', 'KeyS') - s.y - g.y + g.throttle, -1, 1); input.roll = clamp(on('KeyD', 'KeyA') + s.x + g.x, -1, 1); input.pitch = input.yaw = 0
  if (dead) return f.founder?.(DT)
  if (!f.spec.ship && !f.spec.foot && f.speed > 6) { const c = carNear(f.pos, 5.5); if (c) { fx.explode(o.set(c.x, c.y + 1, c.z).clone(), 8, false); punch(3) } } // cars lose to tanks
  turnGun((clamp(on('ArrowRight', 'ArrowLeft') + on('KeyE', 'KeyQ'), -1, 1) * 1.3 + g.lookX * Math.abs(g.lookX) * 2.4) * DT, (on('ArrowUp', 'ArrowDown') * .7 - g.lookY * Math.abs(g.lookY) * 1.3) * flip * DT)
  if (f.spec.foot) return stroll(input.roll, input.throttle)
  if (f.spec.ship) return sail()
  f.step({ drive: input.throttle, steer: input.roll }, world); fx.dust(f, fx.wearing.trail)
  if (f.pos.y < -2) return crash() // the bridge went from under it
  for (const [a, b] of [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]]) {
    o.set(a * f.spec.wide, 2, b * f.spec.len).applyQuaternion(f.q).add(f.pos); const h = treeAt(o.x, o.y, o.z, -3)
    if (h) { fx.felled(h, o, fwd.copy(f.vel)); f.v *= .9 }
  }
}
const on = (a, b) => keys.has(a) - keys.has(b), trigger = () => keys.has('Space') || gp.fire, firing = () => !hands.full && !photo.on && !f.spec.rocket && !f.spec.foot && !(f.spec.hop && (f.landed || f.leap)) && !walk.on && !(f.cut > 0) && !gun.on && !card.on && trigger()
const drifts = () => f.spec.drift && f.space && !f.landed && !gun.on // the Wren and the Peregrine: hold the job button
const outward = () => ['far', 'goods', 'trade', 'convoy', 'second'].includes(task()?.kind) || career.job?.kind === 'part' && !part.have ? task().at.w ?? 1 : 0 // these aim the moon's railgun by themselves
const level = (x, z) => dock ? f.pos.y > dock.p.y - 25 ? dock.floor(x, z) : -1e6 : aloft(f.pos.y) ? MOON + lunar(x, z, diver(Math.max(f.pos.y, wasAt.y))) : race.active || bored(x, f.pos.y, z) !== undefined ? 0 : ground(x, z) // as if over water: no wheels and no landing in a race or a tunnel
const regolith = { c: [0x8b8396, 0xa1a0ac, 0xc5cad6] }, HALF = new THREE.Quaternion(1, 0, 0, 0)
function over() { // half way to the moon up and down change places, see lunar.js. The camera turns over with everything else, so nothing shows
  if (!lost(f.pos)) return
  if (!gun.on && (globe.i || planet.planet.dark || away.at)) return void (f.pos.y = 900000 - 300000) // nothing lies further out but what the drives reach
  if (gun.on && !gun.to && away.at) { flip(f.pos); go(0, 0) } // a railgun at another star, aimed at home
  else if (planet.planet.dark || away.at && !(gun.on && gun.to && globe.i !== gun.to)) past(f.pos); else if (gun.on && gun.to && (away.at || !globe.i)) { (aloft(f.pos.y) ? past : flip)(f.pos); visit(gun.to) } else { flip(f.pos); visit(0) } // another world takes the moon's place while there is nothing to see but streaks
  wasAt.copy(f.pos); f.vel.set(f.vel.x, -f.vel.y, -f.vel.z); f.q.premultiply(HALF); rig.premultiply(HALF); fx.clearRibbons()
}
function ride_() { // the rocket
  if (keys.has('Space') || gp.name && gp.fire) input.throttle = 1
  if (f.stage === 0 && !f.throttle && f.t > 1 && fx.news.t <= 0 && !haul.on) fx.say(gp.name ? `HOLD ${gp.name[0] === 'P' ? 'R2' : 'RT'} TO LAUNCH` : pad.on ? 'THROTTLE UP TO LAUNCH' : 'HOLD E TO LAUNCH')
  const was = f.stage, end = f.fly(input); if (was === 1 && f.stage === 1 && !f.fuel) f.drop()
  if (end === 'again') return haul.on && haul.what === 'raise' ? undefined : begin(f.home)
  if (end === 'crash') return crash()
  if (end === 'land') { fx.hooks.feat('land'); sfx.clunk(); sfx.fanfare(); fx.jolt(.5); fx.buzz(60, 1) } else if (was === 0 && f.stage === 1) punch(14)
}
const waiting = () => walk.on || haul.on && raise.n > 6 && raise.n !== 14 // the plane hangs where it is while something is built on the moon
function fly() {
  document.body.classList.toggle('walk', waiting()); if (waiting()) { f.vel.set(0, 0, 0); f.speed = 0; if (walk.on) outside(); return }
  if (heavy(f) < 1) { input.roll *= .5; input.pitch *= .6; input.yaw *= .5; if (input.steer) { input.steer.x *= .5; input.steer.y *= .6 } }
  if (f.spec.rocket) return ride_()
  if (f.spec.heli) return lift()
  wasAt.copy(f.pos); stepHarm(DT, f, input, !dead, ride.model)
  if (!f.space) f.limit = Infinity; if (f.landed || !f.space) stepKnack(DT, f, keys.has('Space') || !!gp.fire)
  if (f.landed && !gun.on) { if (f.v < 1 && f.throttle < .05 && fx.news.t <= 0) fx.say(f.spec.car ? `${gp.name || pad.on ? 'STICK UP' : 'W'} TO DRIVE, ${gp.name ? 'RIGHT STICK PRESS' : pad.on ? 'LIFT OFF' : 'H'} TO FLY` : gp.name ? `HOLD ${gp.name[0] === 'P' ? 'R2' : 'RT'} TO TAKE OFF` : pad.on ? 'THROTTLE UP TO TAKE OFF' : 'HOLD E TO TAKE OFF'); f.taxi(input, dock ? dock.floor : aloft(f.pos.y) ? level : f.spec.car ? tread : ground); if (f.spec.car && f.speed > 10) { const c = carNear(f.pos, 3.6); if (c) { fx.explode(o.set(c.x, c.y + 1, c.z).clone(), 8, false); fx.hurt(6, f, o.clone()); f.v *= .6; punch(3) } } if ((f.spec.car ? f.brake : f.throttle < .1) && f.v > 20 && !dock) fx.dust(f, regolith); return }
  if (gun.on) { stepRail(DT, f, { punch }); over(); return }
  warp.seat = cockpit; if (warp.stage) { f.power(input.throttle); stepWarp(DT, f, true, jump); return void stepCome(DT, f) }
  if (stepCome(DT, f)) return void f.power(input.throttle)
  if (!net.on) stepWarp(DT, f, true, jump)
  f.drifting = drifts() && (keys.has('KeyH') || !!gp.name && gp.job) ; f.limit = f.space ? Math.min(pace(), slowNear(f), slowBattle(f), slowRaid(), slowCutter(), slowBreakers()) : Infinity; if (f.space) stepKnack(DT, f, false); const out = f.space, down = f.wheels, lamp = Math.floor((f.gear + .03) * 3); f.step(input); if (f.spec.car && !f.wheels && !f.sit && !f.catching && !dock && !aloft(f.pos.y)) { const through = ram(); f.skim(s => { const x = f.pos.x + f.vel.x * s, z = f.pos.z + f.vel.z * s; return (through ? deck(x, z) || Math.min(surface(x, z, f.pos.y), 21) : Math.max(tread(x, z), surface(x, z, f.pos.y), 0)) + f.spec.stand + 1.5 }); if (through) plough() } if (planet.planet.dark) f.pos.set(0, MOON + 26000, 9000); stepBurn(DT, f, true, net.on, jump); if (f.space) over(); const bump = rough(f, t, DT, f.pos.y - surface(f.pos.x, f.pos.z, f.pos.y)); if (bump) fx.jolt(bump * .3); const pull = swirl(f, DT); if (pull) fx.jolt(pull * .6); const hot = scorch(f, DT); if (hot) fx.jolt(hot * .7); if (f.fan > .5 && f.pos.y - surface(f.pos.x, f.pos.z, f.pos.y) < 30) fx.dust(f)
  if (f.space && !out && !f.spec.any) { fx.say('SPACE THRUSTER'); sfx.ignite(); punch(12); fx.jolt(1); fx.buzz(90, 1) }
  if (f.spec.car) { f.tough = tough(); f.fall = f.tough && f.vel.y < -80 } const falling = !!f.spec.car && f.fall
  const onto = f.touch(f.spec.car && !falling && !dock && !aloft(f.pos.y) && (f.sit || f.catching ? bored(f.pos.x, f.pos.y, f.pos.z) === undefined : !race.active) ? tread : level); if (f.smash) { const v = f.smash; f.smash = 0; if (v > 25) return crash(); fx.hurt(v, f, f.pos.clone()) }
  if (falling && (onto || !f.catching && !f.sit)) meteor()
  if (onto) { if (f.spec.hop) thud(); else if (f.spec.car && f.hit > 25) { fx.jolt(f.hit / 50); punch(f.hit / 12); f.hit = 0 } fx.hooks.feat('land'); if (dock) { fx.say(dock === yard.dock ? 'YOUR STATION' : 'HALO STATION'); if (dock === yard.dock && !career.on) spy(); sfx.fanfare() } else if (aloft(f.pos.y)) { fx.say(globe.i ? nameOf() : luna.onStrip(f.pos) ? 'MOON BASE' : 'ON THE MOON'); sfx.fanfare() } else if (f.wire) hear('deck', 'CARRIER'); else if (!baseDist(f.pos.x, f.pos.z)) hear('land', 'AIRSTRIP'); if (f.space) f.throttle = 0; fx.jolt(.5); sfx.clunk(); tyres(f); if (f.wire) { sfx.ratchet(); fx.hooks.feat('deck'); fx.buzz(60, 1); fx.jolt(.9); punch(5); fx.say('ON DECK') } if (!dock) for (let i = 0; i < 8; i++) fx.dust(f, regolith); if (f.throttle > .1) fx.say('THROTTLE DOWN TO BRAKE') }
  else if (f.wheels !== down && !f.spec.fixed && !f.sit) { sfx.clunk(); if (f.wheels) fx.say('WHEELS DOWN') }
  if (f.wheels && !f.spec.fixed && Math.floor((f.gear + .03) * 3) > lamp) tick(14) // each wheel locks with a click
}
// Space, from behind: every kind of stick points the plane across the screen, and it stays the right way up
let rising = false
const pilot = () => !f.spec.any && (!pad.on || !!gp.name) // the Guest has no wings to roll
function spaceSteer(x, y, roll = 0) { // roll: keys and controllers fly it like a pilot there, so x is only the rudder until something is near
  const { clamp } = THREE.MathUtils, v = Math.max(f.speed, 40), s = input.steer = { x, y, roll }, own = pilot(); rising = y > .2; if (f.landed) return
  s.free = !f.wheels && f.away <= 0 && (!f.spec.any || f.pos.y > EDGE || f.pos.y - surface(f.pos.x, f.pos.z, f.pos.y) > 60) && !(halo.station.built && halo.station.p.distanceTo(f.pos) < (own ? 1200 : 2500)) && !(yard.near && (!own || yard.dock.p.distanceTo(f.pos) < 1200)) && !(aloft(f.pos.y) && f.pos.y - surface(f.pos.x, f.pos.z, f.pos.y) < (own ? 700 : 1500)) // away from everything: loops and rolls, any way up
  if (!s.free) { if (own && cockpit) return input.steer = undefined; s.x = clamp(x + roll, -1, 1); s.roll = 0 }
  if (!own || !cockpit || warp.to) lineUp(); if (s.free) return // from the seat they aim by themselves, but for the hyperdrive
  const deck = !!dock && dock.strip !== false && f.pos.y > dock.p.y - 25; if (f.wheels && y < .4 && f.away <= 0 && (!deck || dock.floor(f.pos.x, f.pos.z) === dock.p.y)) { const here = level(f.pos.x, f.pos.z), side = level(f.pos.x - f.vel.z / v * 6, f.pos.z + f.vel.x / v * 6) - here, rise = (level(f.pos.x + f.vel.x * .3, f.pos.z + f.vel.z * .3) - here) / (v * .3); s.y = Math.abs(side) > 2.4 ? Math.max(s.y, .3) : Math.min(s.y, clamp((rise - .05 - f.vel.y / v) * 6, -1, 1)) } // with the wheels out it settles, though not on the side of a hill
  if (deck || aloft(f.pos.y) && f.pos.y - surface(f.pos.x, f.pos.z, f.pos.y) < 700) for (const t of [.25, .6, 1, 1.6]) { const X = f.pos.x + f.vel.x * t, Z = f.pos.z + f.vel.z * t, need = ((deck ? dock.floor(X, Z) + (f.wheels ? f.spec.stand - 3.5 : 10) : lowest(X, Z)) - f.pos.y) / (v * t) - f.vel.y / v; if (need > 0) s.y = clamp(Math.max(s.y, need * 5), -1, 1) } // held down there it means land, not dig
}
// How fast a full throttle goes here: slower close to a world without air, and the closer a station gets, as long as it is flying that way
function pace() {
  f.air = Infinity
  const { clamp } = THREE.MathUtils, v = Math.max(f.speed, 1)
  if (yard.o) { const s = yard.dock.p, d = off.subVectors(s, f.pos).length(), on = off.dot(f.vel) / v; if (d < 900 && f.away <= 0 && Math.abs(s.y - f.pos.y) < 200) return 105; if (d < 16000 && on > -.8 * d && d * d - on * on < 1500 ** 2) return clamp((d - 1000) * .45, 105, 1e5) } // the same for a station of their own
  if (aloft(f.pos.y)) { const h = f.pos.y - surface(f.pos.x, f.pos.z, f.pos.y); const { hyper = 300, corner = hyper * .8 } = f.spec, air = globe.i ? globe.card.air : 0
    if (!globe.i && h < 500 && Math.hypot(f.pos.x, f.pos.z) < 3000 && f.away <= 0 && !rising) return Math.max(105, h * .5) // coming in to the moon base
    if (air > .05) return Infinity // there the air does it, see airOf() in flight.js
    f.air = corner / .15 ** .35 * Math.exp(Math.min(20, Math.max(0, h) / 700)) // nothing to slow it but itself, and only close to the ground
    return f.air + (f.vel.y > .1 * v && (h > 150 || rising) ? 300 + h * 2 : 0) }
  const { station } = halo; if (!station.built) return Infinity
  const d = off.subVectors(station.p, f.pos).length(), on = off.dot(f.vel) / v // how far off it is, and how far until the closest it will get
  if (d < 1100 && f.away <= 0 && Math.abs(station.p.y - f.pos.y) < 200) return 105 // over the strip
  if (on < 0 && d > 4000) return Infinity // past it and on the way home
  if (on < -.8 * d) return 250 + d * .8
  return d * d - on * on > 3000 ** 2 && d > 4000 ? Infinity : clamp((d - 1300) * .45, 105, 1e5)
}
// Space, phones: pointing roughly at the way in to a landing strip with the thumb at rest, it lines itself up. A thumb pushed all the way always wins
const lane = new THREE.Vector3()
function lineUp() {
  const { station } = halo; if (warp.to && warp.ready) { lane.copy(heading()); if (toward(.8)) return } else if (!f.landed && haste.aim && !haste.on && !warp.held && f.throttle > .6 && haste.dot > .95) { lane.copy(haste.aim.d); if (toward(.95)) return }
  const mine = yard.dock?.strip && f.pos.distanceTo(yard.dock.p) < 14000 && yard.dock, s = mine || !!station.built && !aloft(f.pos.y) && halo; if (!s && (globe.i || !aloft(f.pos.y)) || f.away > 0) return
  if (s) s.local(f.pos, lane); else lane.copy(f.pos).setY(f.pos.y - MOON)
  const { z } = lane; if (z < -200 || lane.length() > (s ? 14000 : 9000)) return
  const Z = Math.min(1500, z - 300), H = z > 1800 ? 60 : z > (s ? 700 : 1100) ? 14 : -2
  if (s) lane.copy(s.place(0, H, mine ? Math.min(Z, z - 300) : Z)); else lane.set(0, MOON + H, Z)
  lane.sub(f.pos).normalize(); toward(.9)
}
function toward(close) { // lane: which way
  fwd.set(0, 0, -1).applyQuaternion(f.q); const rest = 1 - Math.hypot(input.steer.x, input.steer.y); if (lane.dot(fwd) < close || rest <= 0) return false
  const clamp = THREE.MathUtils.clamp; if (input.steer.free) { lane.applyQuaternion(q.copy(f.flat).invert()); fwd.set(0, 0, -1) } // seen from the plane, whichever way up it is
  const turn = Math.atan2(lane.x, -lane.z) - Math.atan2(fwd.x, -fwd.z)
  input.steer.x = clamp(input.steer.x + Math.atan2(Math.sin(turn), Math.cos(turn)) * 3 * rest, -1, 1); input.steer.y = clamp(input.steer.y + (Math.asin(lane.y) - Math.asin(clamp(fwd.y, -1, 1))) * 3 * rest, -1, 1); return true
}
// Phones: the jet banks, turns and climbs towards where the thumb points by itself. x right, y up, both -1 to 1
let mark = null
function flyTo(x, y) {
  const { clamp } = THREE.MathUtils, k = f.spec.slow, v = Math.max(f.speed, 40 * k), air = v / k
  fwd.set(0, 0, -1).applyQuaternion(f.q); mark = null
  if (photo.on) input.throttle = f.landed ? -1 : f.space || f.away > 0 ? 1 : clamp((clampT(.54 + ((f.spec.cruise ?? 155) - air) * .02) - f.throttle) * 6, -1, 1) // nobody is at the controls. Otherwise it stays where the player put it
  if (f.space) { held = 0; spaceSteer(x, y); if (x || y) mark = aimed.copy(f.pos).addScaledVector(fwd, 300).addScaledVector(off.set(1, 0, 0).applyQuaternion(f.q), x * 110).addScaledVector(up.set(0, 1, 0).applyQuaternion(f.q), y * 80); if (!f.landed) return }
  if (f.landed) { held = 0; input.roll = x; input.pitch = y > .5 ? 1 : 0; return }
  if (f.slowly) { held = 0; input.roll = x; input.pitch = y; return } // the car, too slow for its wings
  // Level axes around the way it is flying: side to the right, over straight up from the path
  const go = way.copy(f.vel).divideScalar(v), side = off.set(-go.z, 0, go.x); if (side.lengthSq() < .06) side.set(1, 0, 0).applyQuaternion(f.q); side.normalize()
  const over = o.crossVectors(side, go), body = up.set(0, 1, 0).applyQuaternion(f.q)
  if (x || y) mark = aimed.copy(f.pos).addScaledVector(go, 300).addScaledVector(side, x * 110).addScaledVector(over, y * 80)
  if (f.loose > .3 && y <= .92) { held = 0; mark = null; return } // an F-22 or F-35B with its nose off the flight path: hands off until it flies again
  const room = f.pos.y - surface(f.pos.x, f.pos.z, f.pos.y), need = Math.max(330 * k, v * v / 90)
  looping = y > (looping ? .4 : Math.abs(Math.sin(f.bank)) < .35 ? .8 : .92) && !f.spec.steady && (f.spec.car || !f.spec.orbit && !f.spec.hyper) && f.away <= 0 && (looping && (body.y < .5 || Math.abs(go.y) > .3) || room > (body.y > 0 ? need : need * 2)) // once it is on its way over, a thumb that slips back a little does not stop it. From a bank, most of the way up still only climbs. Already upside down it goes round through the bottom, which takes more height
  if (looping) { held = 0; input.pitch = 1; under = false; return } // nearly all the way up keeps pulling, right over into a loop, where there is room for one. The space plane and the SR-72 just climb
  const free = !levelling.on && !f.spec.steady && !f.wheels && f.away <= 0 && !photo.on
  if (free && !x && !y) { held = clamp(go.y, -.5, .5); under = false; return } // let go: it stays as it is, see flight.js
  held = f.wheels ? 0 : y ? clamp(go.y, -.5, .5) : free && Math.abs(held) > NEAR ? held : held * Math.exp(-DT / 3) // drifts back to level over a few seconds
  let climb = y > 0 ? y * .95 : y * (f.spec.car ? .995 : .85) || held
  if (!y && f.away > 0) climb = .22
  // With auto levelling it is never flown into the ground: it levels off just above it, and pushing down puts that off as long as there is room. Off, only the wheels still settle gently. Rolled past the vertical it needs longer to come round
  const safe = watched(), near = f.wheels || race.active || y >= 0 || go.y < -.3 ? 1 : 1 - .45 * clamp(-y * 1.5, 0, 1) * Math.min(1, (150 / v) ** 4) * clamp((f.pos.y - lowest(f.pos.x, f.pos.z)) / 40, 0, 1)
  const slow = f.wheels ? 1.2 : 1.6 + clamp(Math.abs(f.bank) - .9, 0, 1.6) * .5
  if (safe) for (const s of f.spec.steady ? [1, 1.8, 3.5, 5] : race.active ? [.4, 1.2] : [.5, slow, 2.4]) { const n = s * near, need = (lowest(f.pos.x + f.vel.x * n, f.pos.z + f.vel.z * n) + (f.spec.steady ? 10 : 1.5) * !f.wheels - f.pos.y) / (v * n); if (s < 2 || need > 0) climb = Math.max(climb, Math.min(need, .85)) }
  if (safe && !f.wheels && !race.active && go.y < 0 && f.pos.y - Math.max(...[0, .6, 1.7].map(s => lowest(f.pos.x + f.vel.x * s, f.pos.z + f.vel.z * s))) < v * v / 85 / k / Math.min(1, f.spec.pitch) * (1 - Math.sqrt(1 - go.y * go.y)) - (.4 + Math.max(0, Math.abs(f.bank) - 1) * .4) * v * go.y) climb = Math.max(climb, 0) // the faster the dive, the more room it takes to pull out
  if (f.spec.steady) { input.roll = x; input.pitch = clamp(climb / CLIMB, -1, 1); return }
  // The pull wanted, in g: sideways for the turn, upwards to reach that climb or dive on top of holding the jet up.
  // Then roll until the canopy faces it and pull: down and to the side goes over past the vertical instead of pushing the nose down
  const most = clamp(.0068 * air * air * k / G * (1 + .7 * sweet(air)), 1.2, Math.max((6.5 + 3 * sweet(air)) * k, v * (f.spec.nimble ?? 0) * .7 / G)), turn = x * Math.abs(x) ** .3 * most // small pushes already turn
  let lift = Math.sqrt(Math.max(0, 1 - go.y * go.y)) + clamp((climb - go.y) * 12, -most, most)
  under = lift < 0 && (under || Math.abs(x) > .3 || go.y > .8)
  if (under && safe) lift = Math.max(lift, -most * clamp((f.pos.y - surface(f.pos.x, f.pos.z, f.pos.y) - 90) / 170, 0, 1)) // low down there is no room to go past the vertical
  if (lift < 0 && !under) { input.load = lift; input.roll = clamp((x * .8 - f.bank) * 2.5, -1, 1); return } // straight down: ease the nose over with the wings level
  const want = way.copy(side).multiplyScalar(turn).addScaledVector(over, lift), right = off.set(1, 0, 0).applyQuaternion(f.q), err = Math.atan2(want.dot(right), want.dot(body))
  input.roll = clamp(err * 2.5, -1, 1); input.load = want.length() * Math.max(0, Math.cos(err))
}
// From the pilot's seat the thumb works like the stick in a real jet: sideways rolls for as long as it is held, up pulls and down pushes whichever way up you are.
// Let go near level and the wings settle; let go further over, or upside down, and it stays there. Low down, or with the wheels out, flyTo takes over
let saving = 0 // seconds left of flyTo keeping the jet off the ground
const roof = new THREE.Vector3(), watched = () => ram() ? false : levelling.on || f.wheels || f.away > 0 || photo.on
function tooLow(y) { // Room it takes to come round from here: roll upright, then pull out of the dive. Rising ground ahead counts as well
  const v = Math.max(f.speed, 40 * f.spec.slow), climb = f.vel.y / v, over = Math.abs(f.bank)
  const c = Math.min(climb, 0) + Math.min(roof.set(0, 1, 0).applyQuaternion(f.q).y, 0) * Math.max(y, 0) * .4, drop = v * v / 85 / f.spec.slow * (1 - Math.sqrt(Math.max(0, 1 - c * c))) - (over / 2.4 + .4) * v * c, at = [0, .6, 1.7].map(s => lowest(f.pos.x + f.vel.x * s, f.pos.z + f.vel.z * s))
  if (!watched()) return false
  if (f.pos.y - Math.max(...at) < drop + (saving > 0 ? 60 : 30) || climb < (at[2] - f.pos.y) / v / 1.7) saving = .6; else saving -= DT
  return saving > 0
}
function flySeat(x, y) {
  if (f.spec.steady || f.space) return flyTo(x, y)
  held = 0; const v = Math.max(f.speed, 40 * f.spec.slow), climb = f.vel.y / v, over = Math.abs(f.bank)
  if (!f.landed && !f.wheels) {
    if (!tooLow(y)) {
      mark = null; under = false
      if (Math.abs(x) < .25 * Math.abs(y)) x = 0 // a thumb is never quite straight: loops stay clean
      input.roll = x * Math.abs(x) * .65; input.pitch = y * Math.abs(y) ** .4
      if (!input.roll && over > .9) input.roll = 1e-6 // hands on: stops the jet from levelling itself
      return
    }
  }
  flyTo(x, saving > 0 ? THREE.MathUtils.clamp(y, climb < (y < 0 ? -.35 : -.25) ? .2 : -1, .9) : y)
}
const port = { p: new THREE.Vector3(), tag: '' }
function haven() { // where the space plane can put down up here
  if (warp.stage || planet.planet.dark) return null
  if (!aloft(f.pos.y)) { if (!halo.station.built && !yard.dock?.strip) return null; port.p.copy(halo.station.p); port.tag = 'STATION' }
  if (yard.dock?.strip && !(port.p.distanceTo(f.pos) < yard.dock.p.distanceTo(f.pos) && !aloft(f.pos.y))) { port.p.copy(yard.dock.p); port.tag = 'YOUR STATION' }
  else if (aloft(f.pos.y)) { const b = globe.i ? known().beacon : [0, 0]; if (!b) return null; port.p.set(b[0], MOON + 10, b[1]); port.tag = globe.i ? 'LIGHT' : 'MOON BASE' }
  return port.p.distanceTo(f.pos) > 1600 ? port : null
}
const lowest = (x, z) => { // with the wheels down over water: just above the carrier's deck until it is underneath
  const y = bored(x, f.pos.y, z, Math.hypot(x - f.pos.x, z - f.pos.z) * .3) ?? surface(x, z, aloft(f.pos.y) ? diver(f.pos.y) : f.pos.y) // a swimmer may go under. Making for a tunnel it may still be a little off
  if (!f.wheels) return y + (race.active ? 7 : 14)
  return !f.spec.float && (deck(x, z) || y <= 0) && !deck(f.pos.x, f.pos.z) ? CARRIER.y + 8 : y + f.spec.stand - 3.5
}
const way = new THREE.Vector3(); let under = false, looping = false, sense = 0
const clampT = v => THREE.MathUtils.clamp(v, .05, 1), aimed = new THREE.Vector3()
let notch = 0, gear = 0
const turrets = m => m.turret ? [m.o, m.turret, ...m.turret.children] : m.crew ? [m.o, m.crew.head, m.crew.gun] : [m.o]
let height = 0 // the last mark passed on the way up
function reach(y) { const n = y > 110000 ? 2 : y > 26000 ? 1 : y < 9000 ? 0 : Math.min(height, 1); if (n > height) { fx.say(['', 'EDGE OF SPACE', 'YOU ARE IN SPACE'][n]); sfx.fanfare() } height = n }
export function step() {
  if (tape.on) return stepTape(TICK)
  if (replay.on) { if (net.on) stepNet(DT, t, f, RIDES.indexOf(ride), input, 0, false); return stepReplay(TICK) } // friends still need to hear that the run is over
  t += DT; mark = null; input.load = input.steer = undefined
  if (cabin >= 0 && !party.on && !dead) { const i = cabin; cabin = -1; setRide(i) }
  if (photo.on) { input.pitch = input.roll = input.yaw = input.throttle = 0; if (f.tank) driveTank(); else if (!dead) flyTo(f.landed ? 0 : .3, 0) } // only in a room: nobody is at the controls
  else if (f.tank) driveTank()
  else {
    input.pitch = on('KeyS', 'KeyW'); input.roll = on('KeyD', 'KeyA'); input.yaw = on('ArrowRight', 'ArrowLeft'); input.throttle = THREE.MathUtils.clamp(on('KeyE', 'KeyQ') + on('ArrowUp', 'ArrowDown'), -1, 1)
    if (f.hovering || f.driving || f.spec.heli || f.spec.rocket) { if (pad.on && !gp.name) { const s = steer(); input.pitch += s.y; input.roll += s.x; if (pad.sliding) input.throttle = f.spec.rocket ? f.throttle : f.throttle * 2 - 1 } }
    else if (pad.point && !gp.name) { const s = steer(); (cockpit ? flySeat : flyTo)(s.x, pad.flip ? -s.lift : s.lift) }
    else if (pad.on) { // part way sideways holds a banked turn, all the way keeps rolling; letting go levels out
      const s = steer(); input.pitch += s.lift
      fwd.set(0, 0, -1).applyQuaternion(f.q)
    if (f.spec.steady) input.roll += s.x
    else if (Math.abs(s.x) < .45 * Math.abs(s.y)) {} // mostly up or down: a clean loop, wings left as they are
    else if (Math.abs(s.x) > .85 || Math.abs(f.bank) > 1.6 || Math.abs(fwd.y) > .8) input.roll += s.x * Math.abs(s.x)
    else if (s.x) input.roll = THREE.MathUtils.clamp((s.x * 1.4 - f.bank) * 2.5, -1, 1)
    }
    if (gp.name) {
      const add = (k, v) => { input[k] = THREE.MathUtils.clamp(input[k] + v, -1, 1) }
      add('pitch', gp.y * Math.abs(gp.y)); add('roll', gp.x * Math.abs(gp.x)); add('yaw', gp.yaw); add('throttle', gp.throttle) // squared, for fine aim near the middle
      if (!cockpit && (gp.lookX || gp.lookY)) { swingRound(gp.lookX * .045, gp.lookY * .03); orbit.idle = 0 }
    }
    if (pad.flip && !f.hovering && !f.driving && !f.spec.heli && !f.spec.rocket && !(pad.point && !gp.name)) input.pitch = -input.pitch
    // Only with a thumb on the glass: seen from behind, up on the stick is up on the screen, also when the plane lies on its back. Keys and controllers pull the nose the way a pilot would. Settled when the stick leaves the middle, so a loop held on keeps going over
    if (Math.abs(input.pitch) < .05) sense = 0; else if (!sense) sense = pad.on && !pad.point && !pad.hands && !gp.name && !cockpit && off.set(0, 1, 0).applyQuaternion(f.q).y < -.1 && Math.abs(fwd.set(0, 0, -1).applyQuaternion(f.q).y) < .9 ? -1 : 1
    if (f.space && (!cockpit || pilot()) && !input.steer && !f.hovering) { const own = pilot(), { roll, pitch, yaw } = input; spaceSteer(own ? yaw : THREE.MathUtils.clamp(roll + yaw, -1, 1), pitch, own ? roll : 0); if (input.steer) input.roll = input.pitch = input.yaw = 0 } else if (sense < 0) input.pitch = -input.pitch
  }
  foldWarp(DT); halo.stepStation(DT, net.on ? Date.now() / 1000 : t); stepOrbiters(); if (halo.station.near) left.forEach(v => carryAll(v, halo.carry)); if (!f.tank || f.spec.foot) carryAll(f, halo.carry); dock = stepYard(DT, f) ?? (halo.station.near ? HALO : null); if (f.spec.foot && halo.station.near && halo.station.d) { f.yaw += halo.station.d[2]; f.aimYaw += halo.station.d[2] }
  if (left.length) showLeft(); showPrints(away.at + ',' + globe.i)
  if (down.on) plunge()
  else if (dead) { dead -= DT; if (dead <= 0) { if (era.over) dead = .5; else if (!rush.on) begin(); else { dead = 1e9; if (!rush.coop) finish() } } if (dead > 1e8 && rush.coop) watch() }
  else { if (!f.tank) { fly(); if (!gun.on && !f.spec.rocket && !waiting()) collide()
    const n = Math.floor(f.throttle * 4 + .001); if (n !== notch) { if (pad.sliding || input.throttle) n >= 3 && notch < 3 ? (sfx.clunk(), fx.buzz(22)) : tick(); notch = n } } // detents, with a heavier one into the burner
    const od = f.od | 0; if (od !== gear) { if (od > gear) { sfx.gate(od); fx.buzz([40 + od * 10, 50, 30], 1); fx.jolt(.5 + od * .2); punch(6 + od * 3) } else { sfx.clunk(); fx.buzz(18); fx.jolt(.15) }
      document.getElementById('throttle').animate([{ transform: `translateY(${od > gear ? -12 - od * 2 : 7}px) scaleX(1.35)` }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,2.2,.4,1)' }); gear = od } // the lever itself bangs into the gate // one clunk for each step of overdrive
    if (parked()) { if (rush.on && !rush.coop && fx.player.hp < 100) rush.heat -= DT * .2; fx.repair(rush.on && f.tank ? DT * .4 : DT) } // in an endless run repairs cost the multiplier, and a tank can't just sit there
    if (!dead && fx.player.hp <= 0) f.spec.foot ? faint() : f.tank || f.spec.rocket || f.landed ? crash() : shotDown() }
  stepStorm(net.on ? Date.now() / 1000 : t, DT, f, detail.level, [
    ...(dead || f.tank || f.landed || tempo.big ? [] : [{ k: net.id, p: f.pos, o: f }]), ...net.others().filter(o => !o.tank && !o.down).map(o => ({ k: o.id, p: o.pos, o })), // numbered as in net.js: players first, then everyone the computer flies
    ...craft().filter(e => !e.ground && e.hp > 0).map(e => ({ k: e.slot + 10, p: e.p, o: e })), ...skies.flying])
  stepWild(net.on ? Date.now() / 1000 : t, DT, f.pos); stepVolcano(net.on ? Date.now() / 1000 : t, DT, f.pos)
  if (dark !== f.cut > 0) { dark = !dark; if (dark) { fx.say('POWER OUT'); sfx.snap(); punch(7); fx.jolt(.9); fx.buzz(120, 1) } else if (!dead) { sfx.clunk(); fx.buzz(30); if (quest.kind !== 'today') fx.hooks.feat('bolt') } }
  setClock(net.on ? Date.now() / 1000 : clock.t + DT) // shortcut: friends share the time of day through their own clocks; send it with the room if a wrong clock ever matters
  const up = f.pos.y > HIGH; if (up) skyTime.value += DT; else { stepLife(net.on ? Date.now() / 1000 : t, f.pos, detail.level); updateWorld(f.pos, DT) } // up there none of it can be seen, and no phone could lay out land at Mach 10
  stepCables(DT, [{ id: 'me', pos: f.pos, vel: f.vel, held: !dead && !!f.landed && !!f.wire }, ...net.others().map(o => ({ id: o.id, pos: o.pos, vel: o.vel, held: !o.tank && o.throttle < .1 && o.vel.length() > 1 && deck(o.pos.x, o.pos.z) > 0 && o.pos.y < CARRIER.y + 3.5 }))]) // a friend braking on the deck has the wire
  if (!dead) findAim()
  stepHaul(DT, f, !dead); stepArms(DT, !dead); stepTsar(DT, f, !dead && !parked()); stepSeeker(DT, f, fwd.set(0, 0, -1).applyQuaternion(f.mount.q), !dead && !f.spec.rocket && fx.sel === 0 && !fx.AMMO[0].cargo && !fx.AMMO[0].salvo && !(f.cut > 0), ticks++)
  if (!down.on) ride.model.pose(f, input, fx.loaded, t, fx.AMMO[fx.sel].tip, fx.swapping / .42)
  const crew = ride.model.crew && stepGunner(DT, t, ride.model.crew, f, dead || parked() || photo.on ? [] : fx.foes.filter(e => !e.friend && !e.wing && !e.quit && e.hp > 0)) // the rival is not shot at before the duel
  if ((!dead || down.jet) && !f.spec.foot) fx.showWear(ride.model, fx.player, fx.player.hp / 100, f.vel)
  stepCheats(); fx.player.safe = parked(); stepThreat(DT, f, !dead)
  if (net.on && seeker.target?.net && net.hostile(seeker.target.id) && fx.sel === 0 && seeker.lock > .3 && ticks % 45 === 0) fx.tell('l', -1, seeker.target.id) // warn a friend who is being locked on to
  if (f.barrel > 0 !== rolling) { rolling = !rolling; if (rolling) fx.hooks.feat('roll') }
  if (rush.on && f.spec.guard > 1000) { rush.uncounted = true; rush.record = 0 } if (rush.on && !rush.uncounted && ticks % 30 === 0) for (const k of ['mult', 'wave', 'score']) fx.hooks.feat(k, rush[k], true)
  if (rush.free && ticks % 30 === 0) fx.hooks.feat('combo', rush.score, true)
  if (unlocked.length && (shown -= DT) <= 0) { const l = unlocked.shift(); fx.say(`${l.name} ${PAINTS.includes(l) ? 'PAINT' : 'TRAIL'} UNLOCKED`.toUpperCase()); shown = 2.2 } // one after another
  aimBombs(f, bombing() ? fx.AMMO[fx.sel].r : 0, fx.AMMO[fx.sel].count, fx.AMMO[fx.sel].chute)
  const T = [{ f, alive: !dead && !parked() && !f.spec.foot && wanted(0) }, ...net.others().map(f => ({ f, alive: !f.down && !parked(f) && wanted(f.id) }))] // nobody attacks you while you are parked at an airstrip
  if (rush.on) { stepRush(TICK, f, !dead, T, flying().length + (!dead || down.on && !(down.out > 4))); if (rush.done) finish(); else if (rush.back) { rush.back = false; if (dead) rejoin() } } else if (race.active) rush.heat = 0; else stepFree(DT, f, !dead)
  const fighting = heat.stars > 0 || !!threat.missile || fx.foes.some(e => !e.friend && !e.wing && !e.quit && e.hp > 0)
  setStep(TICK * Math.min(rush.on ? rush.rate : 1, stepFocus(TICK, !dead && mayFocus(), fighting, (rush.mult - 1) / 24 || 0)))
  if (!dead && !race.active && !front.on && !era.on) { const n = stepGoal(f); if (n) { fx.say(n.toUpperCase()); sfx.notch() } }
  stepParty(DT, f, !dead && !down.on); stepRace(DT, f, !dead && !down.on, !rush.on && !era.on && !(quest.stage === 'go' && ['thief', 'today'].includes(quest.kind))); if (rush.on && !rush.over) stepGhost(f, !dead && !down.on); stepGraze(DT, f, !dead && !down.on && !f.tank && !f.landed && !f.wheels && !f.space && !f.hovering && !race.active && !photo.on)
  if (rush.punch) { punch(Math.min(16, rush.punch)); rush.punch = 0 }
  rock(f, body); stepEmotes(DT, fx.wearing.trail.name === 'Vapour' ? PAINTS[worn()[0]].c : fx.wearing.trail.c)
  if (rush.on && !rush.over) { const foes = craft(); record(DT, f, !dead && firing(), [...turrets(ride.model), ...foes.flatMap(e => turrets(e.jet ?? e.m)), ...fx.flying.map(m => m.o)], foes) }
  moveCamera(); body.visible = (!dead || f.spec.ship && dead < 9) && (seen < .8 || f.spec.rocket) || down.jet // a ship can be seen going down
  { const on = f.spec.foot ? !dead && errand()?.say : canBoard() && !f.spec.ship ? 'Board' : !dead && !tow.ready && canName() && !canRail(f) && !canPlant(f) && 'Name this world'; if (!on || on === offered || fx.news.t <= 0 || /TAKE OFF$/.test(fx.news.text) || pad.on) { if (on && on !== offered && !pad.on) fx.say((gp.name ? 'D-PAD DOWN TO ' : 'H TO ') + (on === 'Lift home' ? 'GET A LIFT HOME' : on.toUpperCase())); offered = on } }
  stepNet(DT, t, f, RIDES.indexOf(ride), input, !dead ? 1 : !down.on ? 0 : down.out === null ? 2 : 3, (!dead && firing()) + 2 * !!crew)
  { const jets = [...(dead ? [] : [f.pos]), ...flying().map(o => o.pos)], now = net.on ? Date.now() / 1000 % 86400 : t; if (!up) { stepNature(now, DT, f.pos, jets); stepOdd(now, DT, f.pos, jets); if (f.spec.car && !f.spec.wild && !f.spec.found && !xtreme.on && !dead && within(f.pos)) fx.wild(f, !saved.tally?.xtreme) }
    const about = [...(dead ? [] : [f]), ...flying()]; if (!up) { stepFolk(now, DT, f.pos, about, detail.level); stepRescue(now, DT, f.pos); life.things.length = 0; stepGiants(life.t, DT, f, !rush.on && !party.on && !race.active && !front.on && !era.on && !xtreme.on, !dead) } stepEra(DT, f, !dead && !down.on); if (era.over?.age > 3.5 && !end.open) debrief(); stepFront(t, DT, f, !dead); if (front.ending > 0 && (front.ending -= DT) <= 0) openMap(f); if (!up) { stepCountry(now, DT, f.pos, about, life.things); stepWires(DT, f, !dead && !f.tank && !f.landed); stepSkies(now, f.pos, life.things); stepDocks(now, f.pos, [f, ...net.others()], life.things); stepRebuild(DT, f, net.others(), !rush.on, life.things); stepNightlife(now, DT, f.pos, about); stepFairs(now, f.pos); stepWash(DT, dead || f.tank || f.landed ? null : f, about.filter(o => !o.tank && !o.landed)) } }
  { const fight = quest.stage === 'go' && FIGHTS.includes(quest.kind), chase = quest.kind === 'thief' || quest.kind === 'runaway'; stepTempo(DT, solo() ? { boss: xtreme.on, police: heat.stars > 0, breakers: breakers.on, storm: gale.t >= 0, disaster: !!disaster.kind, battle: armada.on, raid: !!corvus.raid, moths: moths.on, meteors: meteors.left > 0, chase: fight && chase, fight: fight && !chase } : {}, f.space) }
  stepRadio(DT, f, !dead, !rush.on); stepHeat(DT, t, T, !!dead, !rush.on && !front.on && !era.on && !xtreme.on && (!net.on || net.enemies) && party.kind !== 3 && !(away.at && f.pos.y > HIGH)); // no police at other stars
  stepFoes(DT, T); stepWing(DT, t, f, !dead && (racer(ride) || f.spec.orbit) && !f.landed, solo() && f.speed < OUTRUN); stepCargo(DT, t, f, !dead); stepTow(DT, f, !dead); stepWater(DT, f, !dead); stepWinch(DT, t, f, !dead, net.others()); stepQuests(DT, t, f, !dead, solo() && !front.on && !xtreme.on && (!f.spec.ship && !f.spec.rocket || career.job)) // a ship can't get to the towns that ring
  if (hands.full && !dead) { if (trigger() && !pulling) hands.let = true } pulling = trigger(); stepDaily(DT, t, f, !dead && !down.on, wandering() && !f.space && !xtreme.on); wearMarks(ride.model, f.tank ? 0 : markCode(), f.tank ? 0 : killCode())
  if (career.on) careerStep()
  stepVisitors(DT, f, !dead && !down.on, !rush.on && !net.on && !race.active && race.home < 0 && !party.on && !front.on && !era.on && !armada.on && !task() && !heat.stars && !haul.on && !walk.on && !gun.on && !warp.stage && barns.out < 0 && !moths.on && !moths.finale && (visitors.what || tempo.free))
  stepMoths(DT, f, !dead && !down.on, tempo.free && !visitors.what && !rush.on && !net.on && !race.active && race.home < 0 && !party.on && !front.on && !era.on && !armada.on && !task() && !heat.stars && !haul.on && !walk.on && !gun.on && !warp.stage)
  const lone = !dead && !down.on && !xtreme.on && solo() && !front.on && !party.on && !visitors.what && !moths.on && !moths.finale && !haul.on && !walk.on && !gun.on && !warp.stage && !convoy.stage && !f.landed && !dock
  stepGale(DT, f, !dead, lone && !task() && tempo.free); stepBreakers(DT, f, !dead && !gun.on && !warp.stage, lone && !task() && tempo.free && !heat.stars && !armada.on && !corvus.raid && !yard.near && !halo.station.near && gale.t < 0)
  { const hard = Math.max(heat.stars * .17, breakers.held * .22, gale.k * .4, dead ? 0 : (60 - fx.player.hp) / 90); grit.value.x += (Math.max(0, Math.min(.9, hard)) - grit.value.x) * .02 } // the worse it gets, the harder the picture
  const calm = !breakers.on && !xtreme.on && gale.t < 0 && !dead && !down.on && solo() && !front.on && !party.on && !visitors.what && !moths.on && !moths.finale && !task() && !haul.on && !walk.on && !gun.on && !warp.stage
  if (!era.on) { meet(DT, f, calm && tempo.free && !yard.near && !(career.on && career.data.up < 6)); stepArmada(DT, f, !dead) }
  stepConvoy(DT, f, !dead); if (!era.on && !net.on) stepCorvus(DT, f, !dead, calm); if (disaster.kind || calm) stepDisaster(DT, f, !dead, calm && !career.on && !armada.on && !quest.stage && !yard.near); stepColony(DT)
  if (!gun.on) gun.dock = yard.gun && yard.dock.onStrip(f.pos) ? yard.dock : rampAt(f.pos); gun.far = gun.free && !net.on && career.job?.kind !== 'moon'; stepCard(f, !dead && !title, outward()); stepScan(DT, f, !dead); stepStrange(DT, t, f, !dead && !f.landed, n => fx.hurt(n)); stepFinds(DT, f, !dead, f.landed && f.speed < 4 && !baseDist(f.pos.x, f.pos.z)); stepMeteors(DT, f, !dead)
  showDust(f, f.space && !f.landed && !dead && !gun.on, camera.position, scene)
  { const hot = stepGlow(DT, f, !dead && !f.tank ? body : null, NOISE); if (hot > .1) fx.jolt(hot * .3); reach(f.pos.y) }
  stepSonic(DT, dead || gun.on ? null : f, net.others(), seen > .5, () => { punch(10); fx.jolt(.7); fx.buzz(60, 1) })
  stepFlak(DT, rush.on ? !rush.over : front.on || era.on ? front.flak || era.flak : heat.stars > (f.spec.ship ? 0 : 3), f, !dead && (f.spec.ship || !f.tank && !f.landed)) // warships shoot back at a battleship straight away
  sfx.update(f, camera, !dead || down.on && down.out === null, cockpit, Math.max(clock.storm, wild.near * 3))
  fx.stepFx(DT, f, !dead, firing(), camera.position); stepAir(DT, f, !dead && !down.on, seen > .55); stepDetails(DT, t, f, !dead && !down.on, !net.on, ride.model, !dead && parked()); stepXtreme(DT, t, f, !dead && !down.on, !!f.spec.wild && wandering() && !up)
  { const by = (l, r) => l.some(e => e.p.distanceToSquared(f.pos) < r * r)
    stepWhole(f, pad.on && calm && tempo.free && !f.tank && !f.landed && !aloft(f.pos.y) && !firing() && !fx.shake && fx.swapping <= 0 && !orbit.drag && !heat.stars && !threat.missile && clock.storm < .3 && !wild.near && !cloudy(camera.position)
      && !armada.on && !convoy.stage && !corvus.raid && !disaster.kind && !yard.near && !halo.station.near && !fx.flying.some(m => m.life > 0) && !by(fx.foes, 2500) && !by(fx.mates, 1500) && !by(skies.flying, 700)) }
  recordTape(net.on ? Date.now() / 1000 : t, f, RIDES.indexOf(ride), ride.model, PAINTS[worn()[0]], input, !dead, firing(), net.others())
}
const live = document.getElementById('g-live')
function spin() { // the vehicle page's one live model. What is behind the page waits
  const r = RIDES[titleUi.chosen()], now = performance.now() / 1000; if (r !== ride) { r.f.throttle = 0; r.f.gear = 1; r.model.pose(r.f, STILL, 9, now, 0, 0) } turntable(r.model.o, live, .6 + now * .5)
}
let splash = document.getElementById('splash') // the loading screen, until there is a first picture
export function draw() {
  if (splash) { splash.remove(); splash = null }
  if (garage.open) { spin(); if (title || !net.on) return } else if (menu.open && menu.dataset.at === 'ride' && !title) turntable(ride.model.o, document.getElementById('r-live'), .6 + performance.now() / 2000)
  showPad(f, !front.on)
  if (tape.on) { placeTape(); luna.drawMoon(); planet.drawPlanet(t); drawStrange(t); aimSun(tape.eye); render(detail.level); return }
  const goal = warp.to, heads = goal?.i ? stars.system(goal.id)[goal.i] : WORLDS[haste.dot > .95 && f.throttle > .6 ? haste.aim?.i : 0]; if (heads) planet.ahead(heads)
  if (f.spec.orbit && !title) warmDeep() // it may leave for another world at any time. Not on the menu, where the game is still getting going
  halo.model.visible = false; luna.hide(); planet.hidePlanet(); hideFinds(); hideBarns(); hideVisitors(); hideStrays(); hideMoths(); hideArmada(); hideStrange(); hideOrbiters(); hideYard(); hideColony(); hideRamp(); hideSettled(); hideConvoy()
  if (title) { // no sky ahead to light, so the shadows can be fine
    ride.model.pose(f, STILL, fx.loaded, t, fx.AMMO[fx.sel].tip, 0); if (f.spec.ship) titleCamera(ride.show, t, stage, -1, 12); else if (f.spec.rocket) titleCamera(ride.show, t, stage, 0, 22); else titleCamera(ride.show, t); aimSun(stage, f.spec.ship ? 200 : 70); render(detail.level); return
  }
  if (replay.on) { aimSun(o.copy(replay.best.p)); render(detail.level); drawReplay(); return showHud() }
  if (photo.on) { // the whole screen is the picture
    placePhoto(); drawOrbiters(); drawYard(t); halo.drawStation(); luna.drawMoon(); planet.drawPlanet(t); drawStrange(t); body.visible = !dead || down.jet; aimSun(o.copy(photo.pos).addScaledVector(camera.getWorldDirection(fwd).setY(0), 200).setY(photo.pos.y > HIGH ? f.pos.y : ground(photo.pos.x, photo.pos.z))); render(detail.level); return
  }
  showHaul(t, orbit); if (walk.on) showWalk(orbit, t); drawOrbiters(arriving()); drawYard(t); halo.drawStation(); luna.drawMoon(); planet.drawPlanet(t); drawFinds(t); drawBarns(f, tape.on || photo.on ? 0 : DT); drawVisitors(t, f); drawStrays(t, f); drawMoths(); drawArmada(t); drawGale(t); drawBreakers(f, t); shiftPaint(t); drawStrange(t); drawColony(t); drawRamp(); drawSettled(t); drawConvoy(t); drawMeteors(); showRail(f, dead ? 0 : t); drawXtreme(f); showWarp(f, t, !dead); showBurn(f, DT, t, !dead); drawKnack(f, t, !dead); planet.planet.who = f.pos
  if (dock || aloft(f.pos.y)) aimSun(o.copy(f.pos).setY(dock ? dock.p.y : surface(f.pos.x, f.pos.z, f.pos.y))); else aimSun(o.copy(f.pos).addScaledVector(fwd.set(0, 0, -1).applyQuaternion(f.mount.q).setY(0), 260).setY(ground(f.pos.x, f.pos.z)))
  const view = f.spec.rocket || f.spec.foot ? 0 : seen
  behind.visible = view === 1 && !f.tank && !dead && !haul.on && !walk.on && !shaft.z && !shaft.w && cover(f); render(detail.level); behind.visible = false
  drawHud({ task: dead || era.on ? null : xtreme.task, signs: dead || race.active || party.on || front.on || era.on || rush.on || xtreme.on || walk.on ? [] : signs(f), dock: era.on ? null : xtreme.mark && !dead ? xtreme.mark : armada.on && armada.met === true && !dead ? armada.mark : moths.on && !yard.near && !dead ? moths.mark : f.spec.orbit && !dead && !f.landed && !gun.on && f.pos.y > HIGH ? haven() : null, f, input, view, seeker, aim, alive: !dead && !haul.on && !walk.on, out: walk.on, t, muted, focused: active || net.on || !game.auto, touch: pad.on, controller: gp.name, floor: gun.on ? f.pos.y - 99999 : dock && f.pos.y > dock.p.y ? dock.p.y : surface(f.pos.x, f.pos.z, f.pos.y), mark, going: down.on && down.out === null, room: net.on })
  drawCard(pad.on, !dead && !haul.on && !walk.on); drawWarp(f, pad.on, !dead && !haul.on && !walk.on && !net.on); drawBurn(f, pad.on, !dead && !haul.on && !walk.on && !gun.on, net.on)
  { const key = gp.name ? 'PAD' : pad.on ? '' : 'T'; if (career.on) drawPhone(view > .55 && !dead, pad.on, key, t, !replay.on); else drawComms(view > .55 && !dead, !!f.tank, pad.on, key, t, !replay.on) }
  drawScan(pad.on, !dead && !warp.spin && !haul.on && !convoy.stage)
  drawRadio(view > .55 && !dead, !!f.tank, pad.on, !replay.on)
  drawRace(view, pad.on, !dead); drawFront(view, pad.on, !dead); drawEra(view, pad.on, !dead); drawParty(view, pad.on)
  drawRush(view, pad.on, !dead || down.on, dead > 1e8 && friend()?.owner.name); showHud()
  drawPad(f, box, scale, down.on && down.flat === null ? down.out === null ? 'Eject' : rush.coop ? 'Guns' : 'Skip' : walk.on ? 'Jets' : f.spec.foot ? 'Jump' : f.spec.hop && f.landed ? 'Leap' : f.spec.rocket ? 'Engine' : hands.full ? 'Let go' : 'Guns', fx.AMMO[fx.sel].name, !dead && (threat.missile || threat.lock > 0), !dead && solo() && !f.spec.rocket && !waiting() && wing, haul.on && haul.what === 'raise' ? 'Skip' : walk.on ? 'Reel in' : f.spec.foot ? offered : f.canDrop || tow.ready ? 'Drop' : canTow(f) ? tow.held ? 'Let go' : 'Grab' : canBoard() ? f.spec.ship ? 'Ashore' : 'Board' : career.on && !dead && home(f) ? 'Jobs' : !dead && (gun.on ? false : canRail(f) ? !card.on && 'Railgun' : canPlant(f) ? 'Light' : canName() ? 'Name' : canBurst(f) ? 'Burst' : drifts() && 'Drift'), winch.on, !!quest.box, canLeave())
}

// Fixed 60 Hz steps; a frame is drawn only when the simulation moved.
let last = 0, acc = 0, slow = 0, late = 0, before = 0, still = 0, owed = 0 // still: when a paused picture was last drawn. owed: steps since the last picture
setDetail(pad.on ? 1 : 0)
// Little is moving: standing still with hands off, the results on show, or the end of a crash. Every other step gets a picture then, to save battery; any touch is back to 60 at once
const idle = () => {
  if (end.open && !net.on) return true
  if (net.on || replay.on || down.on || haul.on || fx.shake > 0) return false
  if (dead) return dead < 1.6 // after the blast
  return f.speed < 1 && (f.tank || f.landed && f.throttle < .05) && !keys.size && !touches.size && !orbit.drag && !pad.x && !pad.y && !pad.sliding && !(gp.name && (gp.fire || gp.x || gp.y || gp.lookX || gp.lookY)) && fx.swapping <= 0 && !heat.stars && !threat.missile && !fx.flying.some(m => m.life > 0)
}
// On foot, or outside on a line, the mouse looks round without a button held. Esc lets it go, a click takes it again
const roaming = () => (f.spec.foot || walk.on) && !dead && !pad.on && !title && !menu.open && !end.open && !office.open && !story.open && !album.open && !card.on && !tape.on && !photo.on && !replay.on
const mouseIn = () => document.pointerLockElement === screen, takeMouse = () => { try { screen.requestPointerLock()?.catch?.(() => {}) } catch {} } // refused without a fresh key or click: the next click gets it
let roamed = false
function holdMouse() { const now = roaming(); if (now !== roamed) { roamed = now; if (now) takeMouse() } if (!now && mouseIn()) document.exitPointerLock() }
screen.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && !mouseIn() && roaming()) takeMouse() })
document.addEventListener('mousemove', e => { if (!mouseIn()) return; if (walk.on) { orbit.x -= e.movementX * .004; orbit.y = THREE.MathUtils.clamp(orbit.y + e.movementY * .0035, -1.5, 1.1); orbit.idle = 0 } else turnGun(e.movementX * .0026, -e.movementY * .0022) })

function loop(now) {
  requestAnimationFrame(loop); holdMouse()
  if (!game.auto) return
  if (resting()) { last = now; return }
  pollGamepad(padHooks); drawCheats(now)
  let dt = Math.min(.1, (now - last) / 1000); last = now
  if (Math.abs(dt - TICK) < .003) dt = TICK // lock to 60 Hz displays so frames never double or skip
  if (tape.on) { turnTape(gp.lookX * 500 * dt, gp.lookY * 400 * dt); zoomTape(gp.y * dt); for (acc += dt; acc >= TICK - 1e-6 && tape.on; acc -= TICK) step(); if (tape.on && stale(now)) draw(); slow = 0; return }
  if (title) { if ((acc += dt) < TICK * (detail.saver ? 3 : 2) - 1e-6) return; t += acc; updateWorld(stage, acc); talkOn(acc); acc = 0; draw(); return }
  if (photo.on) { stepPhoto(dt, f.pos); if (!net.on) { if ((acc += dt) >= TICK - 1e-6) { draw(); acc = 0 } slow = 0; return } }
  if (map.open) { if (active) stepMap(dt); acc = 0; slow = 0; return }
  if (menu.open) { stepChart(dt, !net.on); stepDesign(dt) }
  if (office.open || story.open) { if ((acc += dt) < TICK * 2 - 1e-6) return; talkOn(acc); acc = slow = 0; if (now - still > 250) { draw(); still = now } return }
  if (!net.on && (!active || menu.open || era.on && end.open)) { if (now - still > (garage.open || menu.dataset.at === 'ride' ? detail.saver ? 60 : 30 : 250)) { draw(); still = now } acc = 0; slow = 0; return } // nothing moves: a few pictures a second pick up what the menu changes // a room does not wait for anyone
  // Frames that stay late step the detail down. If that made no difference the limit is elsewhere (a phone saving power holds 30 a second), so put it back and leave it
  if (dt > .021) { slow++; late += dt } else if (slow) { late -= late / slow; slow-- }
  if (slow > 90 && before >= 0) { const each = late / slow; if (before && each > before * .95) { setDetail(detail.level - 1); before = -1 } else if (detail.level < 3) { before = each; setDetail(detail.level + 1) } slow = late = 0 }
  if (fx.held.t > 0) { fx.held.t -= dt; if (opts.action && !net.on) return } // a kill or a big blast holds the picture for a moment. Not in a room, which waits for nobody
  acc += dt * cheat.fast
  while (acc >= TICK - 1e-6) { acc -= TICK; step(); owed++ }
  if (owed > detail.saver + (idle() || whole.still)) { draw(); game.frames++; owed = 0 }
}
const talkOn = dt => { if (story.open) stepScene(dt); else if (office.open) stepOffice(dt) }
const game = window.game = { slowmo: focus, heat, whole, behind, glassy, rematch, rout, setOff, rubber: streak, encounter, xtreme, toBoss, shine, lamp, loose, railAt, ground, spanOf, details, wires, ghost, dailyLine, dailyDone, daily, toJob, DAILY, markCode, wearMarks, gale, breakers, cutter, grit, land, levelling, soaked, mood, heatAir, shaft, logbook, digs, treeAt, resetWorld, flare, kept, real, harm, eyes, mendHarm, soft, chunks, disaster, strike, corvus, books, toll, careerApi, sendShip, era, armada, flyMission, MISSIONS, meet, struckArmada, tsars, rampAt, farOff: far.back, resting, cheat, go, pay, planeOf, keep: () => pay(0), save, settled, townIn, struckTown, razeTown, strays, wreckAt, moths, stateOf, siteOf, pickUp: answerCall, dress, visitors, theirs, story, talkOn, stepDesign, desk, openMenu, burn: haste, yard, design, setYard, yards, settle, get dock() { return dock }, holdMouse, top: p => surface(p.x, p.z, p.y), barns, chore, OLD, shield, stepArms, updateWorld, legs, cityAt, left, climbOut, climbIn, errand, warp, chart, stepChart, part, CARDS: stars.system, course, heading, trip, travel, enter, kinds: planet.KINDS, stars, account, gap: opening, strange, tide, card, convoy, camera, town, relay, colonyAt,  load, planet, globe, scan, known, finds, plant, meteors, shower, visit, begin, past, raise, walk, tow, dig, landing, site: luna.site, flyJob, where, careerStep, career, get ride() { return RIDES.indexOf(ride) }, height: ground, office, openOffice, story, tellStory, dusting, phone, home, stepScene, stepOffice, orbiters, slot, placeAt, haul, padAt, halo, luna, gun, canRail, lunar, dents, flip, beaming, minimap, cargo, hamlet, front, weakenTest: n => weaken(n, 25), stepWar, unpackWar, packWar, take, launch, reachable, targets, pick, map, openMap, stepMap, borders, field, startFront, saved, giants, stepGiants, winch, crew, topOf, docks, dockAt, berth, canBoard, act, wing, callWing, time: () => skyTime.value, tape, snapshot, watchFlight, closeTape, seekTape, recordTape, PAGES, rebuild, blockAt, volcano, eruptAt, wild, spoutAt, fogAt, lightsAt, season, turnSeason, party, startGame, stopGame, tempo, graze, jobs: { thief, escort, runaway, blaze, duel, rooftop, flood, overboard }, loose, tt: timetable, courses: COURSES, track, signs,  race, grid, bestRace, flung, tally: () => saved.tally ?? {}, surface, quest, offer, answer, nature, folk, rescue, country, stepCountry, skies, stepSkies, nightlife, stepNightlife, fairs, stepFairs, radio, hear, gust, stops: STOPS.map(railAt), railAt, odd, replay, photo, stepPhoto, savePhoto, fleet, down, crash, scene, sky, holes, weather, stepStorm, craft, stormAt, strikeNear, auto: true, rush, stepRush, endless, cables, life, lifeAt, wagon, carNear, stepLife, resetLife, threat, play, airborne: () => reset(new THREE.Vector3(1800, 190, 900), -.3), showTitle, get title() { return title }, gp, input, poll: () => pollGamepad(padHooks), pad, opts, war, heat, setHeat: n => { heat.at.copy(f.pos); setHeat(n) }, spawn, spawnTank, setRide, solid, seeker, sight, falling, killBlock, resetWorld, updateWorld, get model() { return ride.model }, net, clock, setClock, get view() { return seen }, detail, chunks, edits, sfx, frames: 0, get f() { return f }, get jet() { return body }, keys, orbit, fx, step, draw, stats, camera, renderer, aim, floor: () => surface(f.pos.x, f.pos.z, f.pos.y), get dead() { return dead }, get inCockpit() { return cockpit }, set cockpit(v) { cockpit = v } }
setupCheats(game); showTitle(); warm(); rest(); fit(); new ResizeObserver(fit).observe(screen); requestAnimationFrame(loop)
