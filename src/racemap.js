// The air race courses and the tunnels bored for them. Plain numbers, like railmap.js: every point [x, z, height, radius] is a ring, the first one is the start gate.
export const COURSES = [
  { name: 'Canyon', r: 27, at: [[-4480, -4440, 135], [-4880, -3960, 140], [-5190, -3500, 132], [-5310, -3000, 125], [-5370, -2500, 118], [-5490, -2060, 140], [-5790, -1620, 150], [-5740, -1150, 140], [-5420, -800, 185], [-5170, -380, 245], [-5040, -20, 325], [-4870, 340, 392], [-4680, 700, 335], [-4690, 1090, 320], [-4690, 1440, 302], [-4480, 1770, 262], [-4260, 2090, 215], [-4000, 2450, 170], [-3625, 2829, 160], [-2920, 3305, 160], [-2470, 3560, 190]] },
  { name: 'Viaduct', r: 25, at: [[-5300, 2230, 100], [-5730, 2350, 88], [-6165, 2490, 62], [-6480, 2380, 81], [-6592, 2090, 79], [-6530, 1740, 160], [-6440, 1395, 138], [-6698, 768, 130], [-6880, 480, 118], [-7060, 240, 100], [-7170, -40, 92], [-7060, -330, 84], [-6810, -560, 62], [-6640, -850, 62], [-6560, -1130, 42], [-6330, -1330, 44], [-6010, -1450, 70]] },
  { name: 'Bridges', r: 25, at: [[5000, 1500, 60], [4790, 2030, 45], [4530, 2520, 32], [4302, 2865, 17, 15], [4175, 3110, 30], [4260, 3450, 34], [4440, 3760, 40], [4590, 4120, 38], [4740, 4440, 24], [4780, 4760, 16], [4779, 5012, 15, 14], [4720, 5230, 28], [4570, 5390, 50], [4350, 5540, 66], [3960, 5660, 38], [3500, 5590, 40], [3100, 5420, 32], [2886, 5040, 14, 14], [2850, 4850, 24], [2690, 4660, 30], [2400, 4570, 30], [2040, 4425, 46], [1748, 4366, 52], [1440, 4320, 36], [1110, 4200, 36], [935, 3870, 42], [900, 3440, 32], [912, 2992, 50], [860, 2620, 50]] },
]
// Straight tunnels [x, z, height of the middle] from end to end, BORE is their radius
export const BORES = [{ a: [-3625, 2829, 160], b: [-2920, 3305, 160] }, { a: [-6698, 768, 130], b: [-6440, 1395, 130] }], BORE = 42
for (const t of BORES) { const x = t.b[0] - t.a[0], z = t.b[1] - t.a[1]; t.len = Math.hypot(x, z); t.dx = x / t.len; t.dz = z / t.len }
// What the drill laser has dug, see drill.js: { a, b, d: from one end to the other and which way [x, y, z], len, r, ends: 1 when a is closed and round, 2 when b is }
export const digs = []
// Height of a tunnel's floor at a point inside it, or undefined. pad: how much wider to look, for steering towards a mouth
export function bored(x, y, z, pad = 0) {
  for (const { a, d, len, r, ends } of digs) {
    const X = x - a[0], Y = y - a[1], Z = z - a[2], s = X * d[0] + Y * d[1] + Z * d[2]; if (s < (ends & 1 ? -r : 0) || s > len + (ends & 2 ? r : 0)) continue
    const k = Math.max(0, Math.min(len, s)), v = [X - d[0] * k, Y - d[1] * k, Z - d[2] * k], l = v[0] ** 2 + v[1] ** 2 + v[2] ** 2; if (l >= (r + pad) ** 2) continue
    const A = 1 - d[1] ** 2, B = v[1], C = Math.min(l, r * r * .98) - r * r; return y - (A < .02 ? 200 : (B + Math.sqrt(Math.max(0, B * B - A * C))) / A) // straight down from here to the wall
  }
  if (x > -2800 || z < 700 || z > 3400) return
  for (const t of BORES) {
    const p = x - t.a[0], q = z - t.a[1], s = p * t.dx + q * t.dz; if (s < 0 || s > t.len) continue
    const d = Math.abs(q * t.dx - p * t.dz), r = BORE + pad; if (d * d + (y - t.a[2]) ** 2 < r * r) return t.a[2] - Math.sqrt(Math.max(0, BORE * BORE - d * d))
  }
}
