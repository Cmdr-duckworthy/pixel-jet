# Pixel jet

A small pixel-art fighter jet game for the browser. Fly over an endless sunset world, break things, and switch on enemy jets if you want company. Works with a keyboard or on a phone.

Play it at https://s1xinch.github.io/pixel-jet/

## Controls

| Key | Action |
| --- | --- |
| W / S | Pitch |
| A / D | Roll (double tap for a barrel roll) |
| Q / E | Yaw |
| Up / Down | Throttle |
| Space | Guns |
| F | Fire missile |
| X / Z, or 1 2 3 | Swap ammo |
| C | Cockpit view |
| P | Menu |
| M | Sound |
| R | Reset |

An Xbox or PlayStation controller works too. Press any button on it to connect.

| Xbox | PS5 | Action |
| --- | --- | --- |
| Left stick | Left stick | Pitch and roll |
| RT / LT | R2 / L2 | Throttle up / down |
| LB / RB | L1 / R1 | Swap ammo |
| A | Cross | Guns |
| X | Square | Fire missile |
| B | Circle | Barrel roll (towards the stick) |
| Y | Triangle | Cockpit view |
| Right stick | Right stick | Look around |
| D-pad left / right | D-pad left / right | Yaw |
| D-pad up / down | D-pad up / down | Zoom |
| Menu | Options | Menu |
| View | Create | Reset |

Drag to look around and use the wheel to zoom. Phones get on-screen buttons, pinch to zoom, and tilt steering in the menu.

## Put it on an iPhone Home Screen

Open the game in Safari, tap Share, then Add to Home Screen.

## Working on it

`npm install`, then `npm run dev` to play locally, `npm run build` to build into `dist/`, and `npm test` for the flight checks.

The other scripts drive the built game in headless Chromium and need Playwright: `live.mjs` (keys), `phone.mjs` (touch, tilt, layouts), `gamepad.mjs` (controllers), `war.mjs` (ammo, enemies, camera), `sound.mjs` (levels) and `shots.mjs` (screenshots).

The site is the contents of `dist/` on the `gh-pages` branch.

Made with [three.js](https://threejs.org), whose MIT licence is in `public/three-license.txt`.
