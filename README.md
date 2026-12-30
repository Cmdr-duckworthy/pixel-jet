# Pixel jet

A small pixel-art game for the browser. Fly one of five jets, two old propeller planes, a cargo plane, a rescue helicopter or a rocket, drive one of two tanks or sail a battleship through an endless sunset world, break things, and see how long you can outrun the police. Works with a keyboard or on a phone.

Play it at https://cmdr-duckworthy.github.io/pixel-jet/

## Controls

Press Start on the main menu and choose a plane, a tank or the battleship. You can switch later in the pause menu (P), which also leads back to the main menu.

### Jets

| Key | Action |
| --- | --- |
| W / S | Pitch |
| A / D | Roll (double tap for a barrel roll, once switched on in Settings) |
| E / Q | Throttle up / down (or the up and down arrows) |
| Left / Right | Yaw |
| Space | Guns |
| F | Fire missile |
| X / Z, or 1 2 3 | Swap weapon |
| C | Cockpit view, different in every jet |
| P | Menu |
| M | Sound |
| V | Chaff, against homing missiles |
| J | Eject |
| G | Call a wingman, then a second one, then send both home |
| T | Answer the phone (d-pad left on a controller, or tap it) |
| B | The war map, in a territory war |
| R | Reset |

You start on the runway: hold the throttle up and the jet takes off. To land, throttle back and fly low; the wheels drop by themselves below about 375 knots, on any open ground. Throttle right down to brake, and up again to leave.

The hull only mends while you are stopped at an airstrip or on the aircraft carrier off the east coast. When it gets low, a green marker leads to the nearest one. Tanks mend there too, and nobody attacks you while you are parked at one.

The carrier takes jets only. Come in along the deck, low and slow; a wire stops you as soon as the wheels touch. There is plenty of deck left to take off again.

### The planes

| Plane | What it is good at |
| --- | --- |
| Su-27 Flanker | Tightest turns at medium speed |
| JAS 39 Gripen | Quickest roll |
| F-22 Raptor | Enemies have to come close to lock on, and it keeps turning hard when slow |
| F-35B Lightning II | Hovers, lands and lifts off on the spot, and turns a little better than most when slow |
| SR-72 | Hypersonic: climbs to the edge of space, cruises at Mach 6 and reaches Mach 10. Shaped after the published SR-72 concept, black, with windows of our own |
| P-51D Mustang | A piston fighter with small turning circles, about 500 knots flat out |
| A-10 Warthog | The strongest gun by far, and it takes the least damage. Turns tightly and flies slowly, about 500 knots flat out |
| B-25 Mitchell | Guns twice as hard as most, and nearly as tough as the A-10. Slow and steady: the stick sets how far it leans and climbs, and it levels itself. No rolls or loops. A gunner in the back shoots at enemies on their own |
| Grumman Ag Cat | A crop duster: a biplane that cruises at about 210 knots, slow enough to skim the trees |
| Starling | A space plane: about Mach 4 in the air, turns tighter than the F-22, and a thruster that lights at the edge of space for Mach 30. The only one that reaches the station and the moon |
| Rocket | Launches from a pad beside the runway, drops its ship and comes back to land on its legs. See below |
| C-130 Hercules | A big, steady cargo plane that drops tanks, supplies and skydivers out of the back |
| MH-60T Jayhawk | A rescue helicopter: hovers, lands on rooftops and winches people out |

The rocket: hold E to launch and lean it with W/A/S/D. When the booster is empty it lets go of the ship, or press H to drop it sooner (press the right stick on a controller, the Drop button on a phone). The booster turns itself round and falls back towards the pad. Steer it there and hold E (the Engine button on a phone) to brake; there are about nine seconds of fuel, and it has to touch down slowly and upright. C looks down from the booster. Every ship puts a new small station in orbit, up to twelve at a time, and the Starling can fly up to them. `node rocket.mjs` checks it, also with `phone`, and `rocketroom.mjs` checks it in a room.

On a phone one button does whatever your plane can do that others can't, and says what that is: Hover in the F-35B and the Harrier, Winch in the helicopter, Sweep and Spread for the F-14's wings, Tail up and Tail down in SpaceShipTwo. On a keyboard it is H, on a controller press the right stick (d-pad down then does the zoom, which that press does in every other plane). The F-14's wings and SpaceShipTwo's tail also move by themselves: what you set by hand stays until you press again, and once it is back where it would be by itself, it moves by itself again. Swept back the F-14 is faster and turns wider; the tail up brakes hard and lets SpaceShipTwo fall gently.

In the F-35B press H (the right stick on a controller, the Hover button on a phone) to hover. The nose keys then move it forwards and back, the roll keys turn it, the left and right arrows slide it sideways and the throttle takes it up and down. Press it again to fly off, or on the ground to lift straight up.

The nozzles of the F-22 and the F-35B tilt with the stick. Shut the throttle, pull all the way back and hold it, and they swing the nose round past the way you are flying, even right behind you. Add power to fly off that way, or let go and the nose sinks back. It costs most of your speed. In a hard pull or a flip both jets go white with vapour over the wings, and two thin vortices come off the nose. `node nozzles.mjs` checks it.

Every jet's afterburner kicks for about a second when you throttle up from shut in the air. From a standstill that is a shove to about 300 knots. It stays quiet on takeoff, and for small touches of power on the way in to land. The propeller planes and the A-10 don't have one.

### The edge of space

Point the SR-72 up with the throttle open and it is at 100,000 feet in about a minute: black sky, stars, and the Earth curving away below. Any other jet runs out of air long before. Coming back down fast, the air in front of it glows. `src/space.js` draws the sky, the Earth and the glow by height alone, and the flight model has no ceiling, so something that flies higher needs no new sky. `node space.mjs` checks it.

### Halo Station

A station with two turning rings and a landing strip through the middle, 333,000 feet up, once around every twelve minutes. Only the Starling gets there. Its thruster lights at 60,000 feet, goes where the nose points, and pushes backwards when the throttle is right down. Landing on the strip repairs and rearms, the rings wreck whatever hits them, and a crash up there starts again on the strip. `src/station.js` has the model, the orbit (worked out from the clock, so everyone in a room sees it in the same place) and what is solid. `node station.mjs` flies there and back; `node station.mjs phone` does it with one thumb.

### The moon and the railguns

Stop anywhere on the station's strip in the Starling and press H (d-pad down on a controller, the Railgun button on a phone). The railgun down the middle of the strip fires you to the moon at Mach 100, about 25 seconds with loading. It lets go of you in front of the moon base, and you land it yourself. The base has a railgun of its own, up a ramp beside the strip, which works the same way and takes you back. You can also fly there on the thruster: straight up, a little over a minute.

Nothing up there needs a runway. The moon pulls so little that with the throttle right down the plane settles on any open ground. The hull mends at the base, and bombs leave craters. `node moon.mjs` (also `phone`) checks it, and `node moonroom.mjs` checks it with a friend.

### The minimap

A round map in every kind of game, with the way you are going at the top. White triangle: you. Runways are airstrips (blue: the carrier). Red and blinking blue diamonds are enemies and police, green squares are friends, rings are where to go next, and in a territory war the squares are the places and who holds them. It zooms out with speed and height. `src/minimap.js` draws it and `node minimap.mjs` checks it.

### The helicopter

W and S lean it forwards and back, A and D turn it, the left and right arrows slide it sideways and E and Q take it up and down; let go and it holds where it is. It lands on anything flat enough, rooftops included. H (press the right stick on a controller, the Winch button on a phone) lets the winch down and reels it in. Towns ring for people stuck on a roof above a fire, in a flood or in the sea: hold the hook over them, wind them in, and set them down on level ground. `src/winch.js`, checked by `node heli.mjs`.

### Wingmen

Magpie and Finch fly in formation with you and take on the police, who then go after them instead of you. One who is shot down is replaced after a little over a minute. Press G, d-pad down on a controller (in a plane with an action of its own that is the zoom, so use the pause menu), or the Wing button on a phone. Free flight by yourself only. `src/wing.js` flies them and `node wing.mjs` checks them.

### Photo album and black box

Pictures saved in photo mode are also stuck in the album when one of its subjects is well in view. A better picture replaces an older one. The Album button is in the main menu and in photo mode. `src/album.js` holds the list and `node album.mjs` checks it.

The black box keeps the last 30 seconds of a flight. Black box in the pause menu flies them again while you drag to look from any side, pinch or scroll to come closer, and jump with the arrow keys or the slider. Up to 12 flights can be saved in the album. In a room it saves the flight, to be watched later from the main menu. `src/blackbox.js`, checked by `node blackbox.mjs`.

### Tanks

| Key | Action |
| --- | --- |
| W / S | Drive forward / back |
| A / D | Steer |
| Drag, or arrow keys | Aim the turret |
| Space | Machine gun |
| F | Fire the main gun |
| X / Z, or 1 2 3 | Swap ammo |
| V | Smoke, against homing missiles |
| C | Gunner's sight |

The heavy tank drives through buildings. The light tank is faster and reloads sooner.

### Battleship

It sails and aims with the same keys as a tank, and starts at a dock. Docks lie along the coasts, each at the end of a road from a highway, and at each a battleship is moored: stop a tank or a landed jet next to it and press H (or down on the D-pad) to board, and H again at any dock to go ashore. All three turrets bear to the side, two ahead and one astern. The hull mends while you are stopped at a dock. Warships fire back. `src/roads.js` works out the docks, `src/docks.js` moors the ship, `node docks.mjs` checks it all.

### The world

Towns are slowly put up again: two minutes after the last hit, cranes come and set one block after another. `src/rebuild.js`, checked by `node rebuild.mjs` and, for a room, `node rebuildroom.mjs`. Far out at sea lies a volcano that rumbles, smokes and now and then erupts, at the same moment for everyone in a room (`src/volcano.js`).

Cars fill the city streets, twelve trains run both ways between four big cities and cargo ships cross the eastern sea. All of them can be destroyed (a ship takes two good hits) and are back after a minute or two. In a room everyone sees them in the same place. At four stars, six anti-air guns around the city and on the coast fire at jets that come near.

The railway is a loop through the cities in `CITIES` (`src/height.js`), with a station at each. Its line is worked out ahead of time: run `node plan-rail.mjs` again after changing the land, the cities or the highways. `src/rail.js` holds the timetable and `node trains.mjs` checks it all.

Highways join every town and the city. `src/roads.js` works them out from the land alone, so everyone in a room has the same ones: two towns are joined when no third is closer to both, and each road looks for the cheapest way round hills, water and airstrips, bends gently and never climbs more than 7%. Small hills are cut through, dips are filled, and the rest is bridges and tunnels, with a roundabout in every town. `src/traffic.js` draws them and drives the cars. Bombs leave holes and bring bridges down, rockets throw the cars around (`src/fling.js`), and you can fly under a bridge or drive a tank over it. `node roads.mjs` checks all of this.

Three warships, each with two escorts, patrol the open sea further out. Hit one and its whole group fights back with guns and homing missiles. Each hull is five sections that take damage where they are hit, a wrecked section takes its gun with it, and once three are gone the ship breaks in two. At four stars and up they fire without being asked. Their five large turrets can be knocked out one at a time, and can't shoot through their own tower. `node fleet.mjs` checks them.

People walk the pavements and the towns and wait on the station platforms. They wave when you fly past and run when you come too close (`src/folk.js`). Any explosion near a street or a highway calls out two fire engines and an ambulance, which drive there, put the fire out and go home (`src/rescue.js`). Down low a jet throws up spray, sand, dust or leaves, and the trees bend away from it (`src/wash.js`). `node town.mjs` checks them.

Farms with a tractor and a herd of cows that bolts from low jets, and rows of wind turbines on the hills (`src/farms.js` picks the places, `src/country.js` draws them). Hot air balloons by day, small propeller planes, and now and then an airliner high up with its trail (`src/skies.js`). After dark windows go on and off, neon signs light up, and searchlights look for you while you are wanted (`src/nightlife.js`). `node country.mjs` checks all of that.

Smaller things: flocks of birds that scatter when a jet comes close, a deck crew that waves at whoever flies past the carrier, and whales. There are also three secrets. `node nature.mjs` checks them.

**Photo mode** is in the pause menu. Alone, the world stands still; in a room it carries on and your jet circles by itself. Move with WASD (E and Q for up and down, Shift for faster), the touch stick or the left stick, look round by dragging or with the right stick, zoom with the wheel or a pinch. Save picture keeps it without instruments. `node photo.mjs` checks it.

**Kill cam:** when an endless run ends, its best kill is flown again before the results. Any key or tap skips it. `node killcam.mjs` checks it.

**Signals** to friends in a room: flares, coloured smoke and a wave of the wings, on 4, 5 and 6, the Signal button on a phone, or View/Create on a controller. `node signals.mjs` checks them, with the same setup as `rooms.mjs`.

**Sea battle** is one of the room games in the pause menu: one friend takes the battleship, everyone else has four minutes to sink it from the air. `node seabattle.mjs` checks it, with the same setup.

### The job of the day

Every day at midnight, where you are, there is a new job, the same for everybody. Six take turns: catching the biggest bomb there is over the city, keeping a train with a bomb on board from slowing down, flying through a burning airship, landing on the carrier without an engine, breaking the rock that blocks the volcano, and following Kestrel through the canyon. Press Today in the main menu to go straight there, or look for the red smoke in free flight and fly into it. A crash starts the job again, as often as you like. A finished job paints a mark under the cockpit, and whoever is on the phone then has a dare for you that turns the mark gold. Friends in a room see the marks.

`src/daily.js` picks the job and draws the smoke, `src/dailyjobs.js` holds the six jobs and `src/marks.js` the marks. `node dailyjobs.mjs` flies all of them, `node dailyjobs.mjs 3` only the fourth.

### Things that happen around the jet

Brass falls out of the gun and bounces off the roofs, the barrels glow and tick, and shots glance off armour. Flares leave in the shape of wings. Fast and low over the sea splits it, low over a street throws the cars around, and a big blast sends a wave of dust down the streets. The jet gets dirty and stays patched until you paint it. Power lines run along the highways: cut one and the town behind it goes dark for a while. Fuel trucks drive in convoys. `src/details.js` and `src/wires.js` hold most of it, `node details.mjs` checks it.

### Earthquakes, falling stones and tsunamis

Now and then, alone in free flight, one of them hits a town near you, and the people there ask for help: a winch for those left in the ruins, or supplies dropped from a plane. `src/disaster.js`, checked by `node disaster.mjs`.

### Enemy giants

An airship 320 units long circles the east coast and the city, and an armoured train runs on the railway. Both shoot at whoever comes close. The airship comes apart by its five hull sections, four engines, gondola and guns: with three sections gone it breaks in two and falls. Each wagon of the train can be knocked off the viaduct, and without the engine the rest follow. New ones come after ten minutes. In a room everyone sees the same ones in the same state. `src/giants.js`, checked by `node giants.mjs`.

### Weapons

Everything but the SR-72 and the B-25 carries three weapons besides its guns, and the third is special to it.

| Vehicle | 1 | 2 | 3 |
| --- | --- | --- | --- |
| Su-27 Flanker | Homing missile | Strike missile | Carpet bomb: a stick of eight |
| JAS 39 Gripen | Homing missile | Strike missile | Swarm: six small missiles |
| F-22 Raptor | Homing missile | Strike missile | Salvo: four homing missiles, one each for up to four enemies ahead |
| F-35B Lightning II | Homing missile | Strike missile | Rockets: twelve in a ripple |
| SR-72 | Homing missile | | |
| Starling | Homing darts: four at once, also in space | Beam: cuts through whatever it touches | Mega bomb: flattens half a city, also from orbit |
| P-51D Mustang | Homing missile | Rockets | Carpet bomb |
| A-10 Warthog | Homing missile | Strike missile | Carpet bomb |
| B-25 Mitchell | Homing missile | Carpet bomb | |
| Grumman Ag Cat | Homing missile | Rockets | Spray: harmless powder |
| C-130 Hercules | Tank: comes down by parachute and fights for you, three at most | Crate: scores when it reaches a town or city | Skydivers: six at a time, worth more on a roof or an airstrip |
| Heavy tank | Guided missile | Shell | Mortar: over the rooftops with a big blast |
| Light tank | Guided missile | Shell | Rail shot: straight through walls and armour |
| Battleship | Guided missile | Shell from every turret that bears | Salvo: nine shells over a wide area |

The A-10's gun fires 30 rounds a second, each worth four of another plane's. One round takes out a block of a building with the ones above and below it. `node a10.mjs` checks it.

With the carpet bomb chosen the camera tilts down and a target on the ground shows where the bombs will land and how far the blasts reach.

Homing and guided missiles steer themselves, but do less damage: a heavy tank takes two. The others bend a little towards an enemy close to the sight, which turns red when they will.

### Endless mode

One life, waves that keep getting harder, and a boss every fourth wave. Every kill raises the multiplier (up to x25); it drains when you go quiet and holds between waves. Bonuses come from flying with style: kills upside down or mid roll, low passes, threading between buildings, quick kills in a row, swapping weapons, dropping a building on someone, two with one shot, fooling a missile. Landing repairs you but costs the multiplier. Best scores are kept on your device, one per vehicle. The Action camera switch also controls the slow motion.

With friends: create a room with Endless on. Everyone shares one combo and one score, waves grow with the number of players, and anyone shot down rides along with a friend until the next wave. The run ends when nobody is left flying. There is no slow motion in rooms.

### Missions and fleet battles

Missions in the main menu: short battles for particular planes, from triplanes to spaceships, each with a best time. The last ones are battles between two fleets of big ships in space, whose guns, engines and cores can be shot off one by one. `src/eras.js` and `src/armada.js`, checked by `node eras.mjs`.

### Corvus

A rival company that settles planets too. It starts once you have the hyperdrive, or a first colony in free flight, and the star map shows where it is heading. Beat its ship there with your own, chase its ship down, or clear the fleet that guards a world it holds. It also raids your loads. `src/corvus.js`, checked by `node corvus.mjs`.

### Territory war

A mode of its own, by yourself. Twenty-seven towns, docks, cities and airstrips are held by you or the enemy, and both sides keep attacking along the roads. The map (B, View on a controller, Map on a phone) shows who holds what, the attacks on their way and the borders as they move; the war goes on while you look at it. Fly to an enemy place, wreck its stores and shoot down its defenders to wear out the garrison: once that is gone your troops move in, if you hold a place next to it. Help where yours are attacked. An airstrip the enemy holds does not mend you. A capital stands until its side is down to eight places; taking Red Base wins, losing Home Base loses, and every war won brings a tougher enemy. It is kept between flights.

`src/frontline.js` runs the war, `src/front.js` puts it into the world and `src/warmap.js` draws the map. `node front.mjs` checks them.

### Paint jobs and trails

Pick them with Paint in the vehicle picker; any of them can be tried on there. Three paints and three trails are yours from the start, the rest are earned by flying (landings, barrel rolls, the carrier, ships, trains, cars, enemies, demolition, lightning, calls for help, shaking off the police, big combos, points altogether) or in endless mode. They are looks only, they stay on your device, and friends in a room see them. A trail colours the wingtip vortices, so it shows only in hard turns and pulls. In a tank it colours the dust.

To add a paint job or trail, add a line at the end of its list in `src/looks.js`: saves and rooms go by the number of the line, and a room has space for 32 paints. A new vehicle gets all of them by wrapping its model in `primed(model, bodyColours, accentColours)`; see `jetModel`.

### Missiles after you

The police and other enemies now and then lock on and fire a homing missile, and so can friends in a room. Being locked on shows an amber edge and beeps slowly. A missile turns the edge red and beeps faster as it gets closer, from the side it is on, with an arrow showing where it comes from. Chaff, or smoke from a tank, sends it astray and takes 6 seconds to reload. A hard turn sometimes shakes one off. On a phone the button for it appears when you need it.

### Damage

A building stands as long as every storey can hold up the middle. Knock out one side low down and the rest topples that way, breaking up where it lands and sometimes taking the neighbours along. Jets and tanks smoke, burn and lose parts on the side that was hit. Repairs put your own vehicle right again.

**Realistic damage** in the settings (on unless you turn it off) makes hits count where they land: a torn wing drags you to that side, a hurt engine loses power and pulls, a hit tail makes the plane sloppy, and a leaking tank trails fuel, can catch fire and runs dry. When the wheels are stuck, come in flat and slow on open ground: the plane slides on its belly, and a crew patches it up enough to fly home. Small planes spin when you pull too hard while slow (let go of the stick to stop it), heavy ones lean slowly, and hard turns darken the view, or redden it the other way. Spaceplanes pull far more, and their systems keep the pilot out of it. `src/harm.js`, checked by `node harm.mjs`.

### The sound barrier

At about 665 knots a jet breaks the sound barrier, with a cone of vapour and a double crack. Any faster than that and a low pass takes the glass out of every building nearby. `src/sonic.js` works it out from speed alone, so friends in a room see and hear it too.

### Sound

The menu has separate volumes for the engine and for everything else. The game asks iPhones to mix its sound with whatever music is already playing; like most games it then goes quiet with the silent switch.

### Going down

A jet whose hull runs out in the air burns and falls. You can still steer it a little, and the guns button ejects you before it hits something. Under the parachute you steer left and right, sink faster nose down, and the same button skips the rest. You start again at the nearest airstrip. Flying straight into something still ends it at once. Coming down on a rooftop, a train, a ship, a warship or the carrier scores points, more for the ones that are hard to hit, and you ride along for a moment. In an endless run ejecting and landing earn points, but then the run is over. `src/eject.js` does all of it (`node eject.mjs` and `node dive.mjs` check it), and friends in a room see the burning jet and the parachute.

### Time of day

A day lasts 12 minutes, from sunset through night, dawn and day. The runway, streets and windows light up after dark. Everyone in a room sees the same time.

### Clouds and storms

The clouds are real volumes: fly over, under or through them. `src/clouds.js` marches rays through a small block of repeating noise at half the game's resolution or less, and steps down with the level of detail on slow phones. About every seven minutes a storm builds for two minutes, with rain, lightning and rough air (`src/storm.js`). It is only weather: lightning never hits anyone. Everything follows the shared time, so everyone in a room has the same sky. Jets leave tunnels in the clouds and explosions blow round holes; both close over in about ten seconds. Phones work the clouds out every other frame and shift the last result in between, which saves battery.

### Controllers

An Xbox or PlayStation controller works too. Press any button on it to connect.

| Xbox | PS5 | Action |
| --- | --- | --- |
| Left stick | Left stick | Pitch and roll |
| RT / LT | R2 / L2 | Throttle up / down |
| Double tap RT / LT | Double tap R2 / L2 | Full throttle / throttle shut |
| LB / RB | L1 / R1 | Swap ammo |
| A | Cross | Guns |
| X | Square | Fire missile |
| B | Circle | Barrel roll (towards the stick) |
| Y | Triangle | Cockpit view |
| Right stick | Right stick | Look around |
| D-pad left / right | D-pad left / right | Yaw |
| D-pad up | D-pad up | Chaff, or smoke in a tank |
| D-pad down | D-pad down | Wingmen, or hover in the F-35B |
| Press the left stick twice | Press the left stick twice | Eject |
| Press the right stick | Press the right stick | Zoom: normal, wide, close |
| Menu | Options | Menu |
| View | Create | Reset, or the map in a territory war |

In the pause menu LB / RB (L1 / R1) turn the pages; the d-pad or the left stick does the rest.

In a tank the left stick drives, the triggers go forward and back, and the right stick aims.

Drag to look around and use the wheel to zoom. 

### Phones

Put your thumb anywhere on the left and pull. The jet banks, turns and climbs that way by itself, and flies level when you let go. Hold it all the way up for a loop. A double tap does a barrel roll once that is switched on in Settings. The throttle stays where you slide it. Slide it up on the runway to take off; to land, slide it low and hold down near the ground. In the cockpit the thumb works like the stick of a real jet instead: sideways keeps rolling, up keeps pulling, and upside down it stays that way until you roll back. Low down it eases you away from the ground. Tap or flick the ammo panel to swap. Pinch to zoom on the right side. A direct stick and tilt steering are in the menu. In a tank the stick drives and dragging the other side aims.

## Put it on an iPhone Home Screen

Open the game in Safari, tap Share, then Add to Home Screen. Opened from there it fills the whole screen.

**In free flight** the points, multiplier and bonuses are there too, without waves, slow motion or a score to beat. A combo starts with the first thing you wreck, every 500 points of damage or enemy shot down raises the multiplier, and when it runs dry or you crash it is added up. `node combos.mjs` checks it.

**The radio** has remarks about what you just did: towers, towns, pilots and the police (`src/radio.js` holds the lines). Some nights there are fireworks over a city, and now and then a town has a fair (`src/fairs.js`). `node events.mjs` checks them.

## The police

Wrecking things earns stars, up to five, on a plate under the weapon reel. Buildings, traffic, trains, ships and police all count. One star brings a helicopter, three bring jets, four bring tanks and wake the anti-air guns. Someone in a tank gets tanks sooner.

While the lamps on the plate flash, someone can see you. Out of sight the stars work loose and drop off one at a time, and the police search where they last saw you. Hills and buildings hide you, flying low and darkness help, a stealth jet has to be close to be seen, and nobody finds you at an airstrip. Being destroyed clears everything.

`src/heat.js` keeps count and sends them, `src/foes.js` flies and drives them, `src/chopper.js` is the helicopter. A town that rang for a demolition does not report you, and towns do not ring someone who is wanted. Endless mode keeps its own enemies.

## Working on it

`npm install`, then `npm run dev` to play locally, `npm run build` to build into `dist/`, and `npm test` for the flight and driving checks.

The other scripts drive the built game in headless Chromium and need Playwright: `weather.mjs` (clouds and storms), `holes.mjs` (holes in the clouds), `eject.mjs` (going down and the parachute), `boom.mjs` (sound barrier, windows, volumes), `perf.mjs` (time per frame), `live.mjs` (keys), `phone.mjs` (touch, tilt, layouts), `gamepad.mjs` (controllers), `menu.mjs` (main menu and vehicle picker), `police.mjs` (stars, police, getting away), `war.mjs` (ammo, enemies, camera), `tanks.mjs` (tanks and the second jet), `jets.mjs` (the F-22, F-35B and SR-72), `cargo.mjs` (the C-130 and its drops), `space.mjs` (the edge of space), `minimap.mjs` (the minimap in every mode), `station.mjs` (the space plane and the station), `spacearms.mjs` (its weapons), `stationroom.mjs` (both in a room, set up like `rooms.mjs`), `cargoroom.mjs` (a drop seen by a friend, set up like `rooms.mjs`), `looks.mjs` (paint jobs and trails), `fling.mjs` (cars thrown by rockets), `endless.mjs` (endless mode), `coop.mjs` (endless in a room, set up like `rooms.mjs`), `sound.mjs` (levels) and `shots.mjs` (screenshots).

The site is the contents of `dist/` on the `gh-pages` branch.

Made with [three.js](https://threejs.org), whose MIT licence is in `public/three-license.txt`.

## Online rooms

Friends join with a five-character code or a link, up to eight in a room, and share the same planes, tanks, shots and ruins. Whoever creates the room chooses whether there are police, who then go after everyone together, and whether players can hurt each other (PvP).

`server/` is a small Cloudflare Worker (one Durable Object per room) that runs on the free plan. To host it, import this repository under Workers & Pages in the Cloudflare dashboard with `pixel-jet-rooms` as the name and `server` as the root directory. The menu shows "Play with friends" once the game is built with the server's address:

    VITE_ROOMS=wss://pixel-jet-rooms.YOUR-NAME.workers.dev

Put that line in `.env.production` (the address is public, not a secret). The same Worker keeps the accounts, one more Durable Object per player: `src/account.js` is the game's side, the end of `server/worker.js` the other. The Google client ID in both files is public; there is no secret. `WRANGLER=path/to/wrangler node accounts.mjs` checks it against a local server with a made-up key. To allow another site to use the server, add it to `SITES` in `server/worker.js`.
