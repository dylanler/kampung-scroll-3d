import {
  Art,
  PI,
  rand,
  pick,
  cos,
  sin,
  tint,
  wood,
  teak,
  cream,
  brass,
  red,
  teal,
  bank,
  lights,
  glow,
  type V,
} from './art'
import { garland, shop, roof, deck } from './architecture'
import { person, walker, sampan, bicycle } from './life'
import { tree, palm, pot, blooms, parasol } from './plants'
import { market, village, jetty, cafe, lanes } from './chapters'
import { initAtmosphere } from './atmosphere'
import { initEasterEggs } from './easterEggs'

function lamp(g: Art, x: number, z: number) {
  const c = '#213e38'
  g.cyl(c, x, 2.547, z, 0.065, 3.112, 0.048)
  g.cyl(c, x, 1.295, z, 0.146, 0.59, 0.114)
  for (const h of [1.61, 3.782, 3.89]) g.cyl(brass, x, h, z, 0.098, 0.069)
  g.cyl(c, x, 4.035, z, 0.142, 0.19, 0.236, 6)
  g.using(lights, () => g.cyl('#ffe497', x, 4.338, z, 0.153, 0.471, 0.261, 6))
  for (let i = 0; i < 6; i++)
    g.rod(
      c,
      [x + cos((i * PI) / 3) * 0.169, 4.111, z + sin((i * PI) / 3) * 0.169],
      [x + cos((i * PI) / 3) * 0.261, 4.574, z + sin((i * PI) / 3) * 0.261],
      0.019,
    )
  g.cyl(c, x, 4.69, z, 0.35, 0.25, 0.049, 6)
  g.orb(brass, x, 4.866, z, 0.066, 0.134, 0.066)
  glow(g, x, 4.363, z + 0.217, 1.76)
  g.shade(x, 1.018, z, 0.503, 0.413)
}

const stone = ['#a17d69', '#ad8d78', '#a78a75', '#b3967d', '#8e7062', '#b48b70']
function street(g: Art, start: number) {
  const end = start + 9
  g.box('#9d826b', start + 4.5, -0.02, -14, 9, 2.006, 31)
  for (let x = start; x < end; x += 0.75) {
    const p = (u: number, y: number, d = 0): V => [u, y, bank(u) + d]
    const f = (a: number, b: number, y: number, d: number, e: number, c: string) =>
      g.face(c, p(a, y, d), p(a, y, e), p(b, y, e), p(b, y, d))
    f(x, x + 0.75, 1, 0, -10, '#d0a57b')
    g.face('#735f56', p(x, -0.51), p(x + 0.75, -0.51), p(x + 0.75, 1), p(x, 1))
    for (let j = 0; j < 4; j++) {
      const a = x + (j % 2) * 0.375,
        b = a + 0.735
      const y = j * 0.254 - 0.02
      g.face(pick(stone), p(a, y, 0.024), p(b, y, 0.024), p(b, y + 0.243, 0.024), p(a, y + 0.243, 0.024))
    }
    const a = bank(x + 0.374)
    const angle = -Math.atan((bank(x + 0.75) - bank(x)) / 0.75)
    g.box(
      tint('#e5c39e', rand(0.85, 1.09)),
      x + 0.375,
      1.001,
      a - 0.11,
      0.75 / Math.cos(angle) - 0.014,
      0.174,
      0.344,
      0,
      angle,
    )
    for (let j = 0; j < 12; j++) {
      const b = x + (j % 2) * 0.375,
        d = a - 0.314 - j * 0.446
      const p = (u: number, v: number): V => [u, 1.006, v]
      g.face(tint('#e7ba8c', rand(0.86, 1.076)), p(b, d), p(b + 0.734, d), p(b + 0.734, d - 0.43), p(b, d - 0.43))
    }
    if (rand() > 0.63) {
      for (let j = 0; j < 11; j++) {
        const u = x + rand(0, 0.56)
        g.gem(pick(['#53712c', '#70982d', '#3a6550']), u, rand(0.33, 0.943), bank(u) + 0.076, 0.111, 0.113, 0.097)
      }
    }
  }
  for (let j = 0; j < 3; j++) {
    const x = start + j * 3,
      z = bank(x) - 0.245
    if ((x < -38 && x > -68) || (x > 54 && x < 62) || (x > 5 && x < 12)) continue
    g.cyl('#585145', x, 1.337, z, 0.093, 0.613)
    g.cyl('#262c2a', x, 1.623, z, 0.134, 0.09)
    g.cyl(brass, x, 1.489, z, 0.101, 0.065)
    if ((x >= -38 && x <= 51 && x !== 6) || x >= 62) {
      const p = (u: number): V => [x + u, 1.516 - 0.264 * sin((u * PI) / 3), bank(x + u) - 0.245]
      for (let i = 0; i < 5; i++) g.rod(teak, p(i * 0.6), p((i + 1) * 0.6), 0.023)
    }
  }
}

function skyline() {
  for (let start = -96; start < 96; start += 12) {
    const g = new Art()
    for (let j = 0; j < 12; j++) {
      const x = start + rand(0, 12),
        z = rand(-20, -10)
      tree(g, x, 1, z, rand(5, 9), true)
    }
    for (let j = 0; j < 5; j++) {
      const a = start + rand(0, 12),
        b = rand(-16, -10),
        h = rand(4, 7.28)
      g.box(pick(['#f0b37c', '#e9c288', '#eaae73', '#a0b599']), a, h * 0.5, b, 5.94, h, 6.6)
      roof(g, a, h, b, 6.2, 7, rand(1.3, 2.28), false)
    }
    if (rand() < 0.85) palm(g, start, 1, -11, rand(8, 10.8), rand(-2.5, 2.5))
    g.finish(undefined, false)
  }
  for (const x of [-64, -21, 5, 39, 67]) {
    const g = new Art()
    const h = x === 5 ? 7.8 : 7
    g.with(x, 0, -17, 0, () => {
      g.cyl('#e3ae77', 0, h * 0.5, 0, 2, h, 1.46, 8)
      for (let i = 0; i < 3; i++) {
        const r = 2.32 - 0.387 * i,
          y = h + i * 1.31
        g.cyl(teal, 0, y, 0, r, 0.82, 0.504 * r, 8)
        g.cyl(cream, 0, y + 0.955, 0, r * 0.48, 0.641, r * 0.48, 8)
        g.cyl(wood, 0, y - 0.32, 0, r * 1.017, 0.146, r * 1.011, 8)
        for (let k = 0; k < 8; k++) {
          const t = (k * PI) / 4
          g.rod(
            teal,
            [cos(t) * r, y - 0.29, sin(t) * r],
            [cos(t) * r * 1.131, y + 0.097, sin(t) * r * 1.131],
            0.083,
            0.017,
          )
        }
      }
      g.cyl(brass, 0, h + 4.388, 0, 0.761, 1.57, 0.06)
      g.orb(brass, 0, h + 5.223, 0, 0.151)
    })
    g.finish(undefined, false)
  }
}

export function world() {
  skyline()
  for (let start = -90; start < 90; start += 9) {
    const g = new Art()
    street(g, start)
    if (start > -81 && start <= 72) {
      if (start < -36 || (start > 18 && start < 45)) {
        tree(g, start + rand(0, 6), 1, -6.712, rand(7.4, 10))
      }
      if (start < -70 || start >= 67) {
        g.box('#c59363', start, 3, -3, 6, 5, 5)
        roof(g, start, 5.5, -3, 6.4, 5.8, 1.8)
      }
      if (start > -45 && start < 54) lamp(g, start - 1.13, bank(start - 1.13) - 0.627)
      if (start % 18 === 0 && start !== -54 && start !== 0)
        bicycle(g, start - 2.46, 1, bank(start - 2.46) - 0.91, 0.173)
      if (start !== 0 && start !== -54 && start !== 54) {
        const a = start + rand(1.5, 4)
        pot(g, a, 1.012, bank(a) - 0.659, 1.15, true)
      }
      if (start < -66 || start >= -45) {
        // Leave a clear walking lane alongside each set of stalls.
        const routes: Record<number, [number, number, number]> = {
          [-36]: [-33.6, 2.326, 3.747],
          [-27]: [-21.491, 2.416, 2.84],
          [-18]: [-15.695, 3.167, 1.661],
          [-9]: [-2.943, 1.965, 1.45],
          0: [3.82, 3.04, 2.82],
          9: [11.556, 3.296, 3.469],
          18: [20.92, 2.618, 2.047],
          27: [27.736, 3.986, 4.137],
          36: [38.874, 2.128, 3.373],
          45: [49.021, 4.264, 4.322],
        }
        const [x, z, range] = routes[start] ?? [start + 5, bank(start + 5) - 1.623, 3.89]
        walker(x, z, range)
      }
    }
    g.finish()
  }
  for (let i = 0; i < 7; i++) {
    const g = new Art()
    shop(g, (i - 3) * 5.352, -1.548, i)
    if (i > 0 && i < 6) {
      const a = (i - 3) * 5.352
      bicycle(g, a - 1.27, 1, 1.078, rand(-0.451, 0.311))
      person(g, a + 0.88, 1.017, 0.663, rand(-1.5, 1.5), rand(0.87, 1.01))
      person(g, a + 1.674, 1.018, 1.291, -1.793, rand(0.766, 0.985))
    }
    g.finish()
  }
  for (let i = 0; i < 4; i++) {
    const g = new Art()
    shop(g, 45.09 + i * 5.354, -2.56, i === 1 ? 7 : (i + 1) % 7)
    g.finish()
  }
  for (const [x, z, h, lean] of [
    [-14, 0.397, 8.969, -1.944],
    [-8.88, 1.244, 9.37, 0.48],
    [10.112, 0.248, 10.564, 1.615],
    [16.21, 0.423, 9.451, 1.363],
    [-35.605, 1.223, 10.43, -1.21],
    [-42.45, -4.91, 12.2, 1.452],
    [-58.79, -1.446, 10.86, -1.79],
    [22.69, 0.22, 10.56, -1.69],
    [34.74, -0.516, 11.79, 1.237],
    [43.117, 0.054, 11.098, 0.737],
    [63.555, 1.163, 9.924, 1.4],
    [69, 1.3, 11.34, 2.03],
  ]) {
    const g = new Art()
    palm(g, x, 1, z, h, lean)
    blooms(g, x, 1.248, z, 0.787, 0.76)
    g.finish()
  }
  for (const [x, z, h] of [
    [-67, 1, 10],
    [-60.567, -2, 7.75],
    [-43, 0.562, 8.2],
    [-18, 0.187, 7.459],
    [-10.77, 0.233, 6.46],
    [13, 0.312, 7.251],
    [18, -1, 11],
    [35.5, -1, 9],
    [41, -1, 10],
    [66, -0.55, 7.6],
  ]) {
    const g = new Art()
    tree(g, x, 1, z, h)
    blooms(g, x, 1.364, z, 1.385)
    g.finish()
  }
  const g = new Art()
  garland(g, [-8.705, 5.461, 1.288], [-0.552, 4.442, 1.426], 1.073, 8, 'lantern')
  garland(g, [-0.552, 4.442, 1.426], [10.871, 5.32, 0.711], 1.237, 10, 'lantern')
  g.cyl(teak, -0.552, 2.83, 1.426, 0.045, 3.66)
  for (const x of [-6.076, 5.695]) {
    const z = bank(x) - 1.532
    parasol(g, x, 1, z, 1.172, x < 0 ? '#d13c28' : '#1f9b8f')
    g.cyl(wood, x, 1.738, z, 0.754, 0.102)
    g.cyl(wood, x, 1.399, z, 0.166, 0.713)
    for (let j = -1; j <= 1; j++) {
      const c = pick(['#eeb733', '#74a538', '#ef561c'])
      g.cyl(teak, x + j * 0.412, 1.872, z, 0.152, 0.166, 0.205)
      for (let i = 0; i < 6; i++) g.gem(c, x + j * 0.412 + rand(-0.12, 0.12), 1.993, z + rand(-0.145, 0.145), 0.081)
    }
    person(g, x + 0.883, 1, z, -0.961, 1, 'straw')
  }
  walker(-10.72, 2.292, 3.74)
  walker(0, 2.483, 4.73)
  walker(11.057, 2.154, 5.385)
  deck(g, 8.622, bank(8.622) + 0.773, 4.641, 1.946)
  person(g, 9.54, 0.793, bank(8.622) + 0.814, 0.426, 0.95, 'songkok')
  g.finish()
  sampan(-8.087, 6.328, 0.287, false, teal, false, 0.909)
  sampan(3.693, 8.441, -0.251, false, red, false, 0.987)
  sampan(13.21, 8.256, 0.276, false, '#28536e', false, 0.846, false)
  for (let i = -4; i <= 3; i++) sampan(i * 22.45 - 3.036, 11.804, 0.101, i % 2 === 0, i % 2 ? teal : red, true, 1.069)
  market()
  village()
  jetty()
  cafe()
  lanes()
  initAtmosphere()
  initEasterEggs()
}
