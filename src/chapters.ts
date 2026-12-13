import * as T from 'three'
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
  scene,
  texture,
  motions,
  windows,
  animated,
  type V,
} from './art'
import { deck, awning, garland, lantern, roof, sign } from './architecture'
import { person, sampan, walker } from './life'
import { palm, pot, tree, blooms, parasol } from './plants'

function barrel(g: Art, x: number, y: number, z: number) {
  g.shade(x, y + 0.019, z, 0.556, 0.6)
  g.cyl(wood, x, y + 0.376, z, 0.324, 0.746, 0.317)
  g.cyl('#c78649', x, y + 0.758, z, 0.309, 0.014)
  for (const a of [0.106, 0.326, 0.62]) g.cyl('#4a3530', x, y + a, z, 0.332, 0.058)
}

function hut(g: Art, x: number, y: number, z: number, w: number, h: number, clr: string) {
  g.with(x, y, z, 0, () => {
    const d = 4.942
    for (let i = 0; i < Math.round(w / 0.341); i++) {
      const sw = w / Math.round(w / 0.341)
      g.box(tint(clr, rand(0.78, 1.15)), (i + 0.5) * sw - w / 2, h * 0.5, -2, sw - 0.012, h, 4)
    }
    for (const k of [-1, 1]) {
      g.face(clr, [(k * w) / 2, h, 0], [(k * w) / 2, h, -4], [(k * w) / 2, h + 2, -2])
      g.box(teak, w * 0.22 * k, h * 0.545, 0.04, w * 0.236, h * 0.383, 0.105)
      g.using(windows, () => g.box('#ffa344', w * 0.22 * k, h * 0.545, 0.107, w * 0.21, h * 0.33, 0.077))
      for (let j = -1; j <= 1; j++)
        g.box(teak, w * 0.22 * k + j * w * 0.055, h * 0.545, 0.151, 0.064, h * 0.35, 0.077)
      g.box(teak, w * 0.22 * k, h * 0.545, 0.197, w * 0.28, 0.092, 0.071)
      g.box(cream, w * 0.22 * k, h * 0.337, 0.096, w * 0.266, 0.089, 0.298)
      g.box(teak, k * w * 0.486, h * 0.5, 0.063, 0.135, h, 0.148)
    }
    roof(g, 0, h, -2, w + 0.64, d, 2, true, true)
  })
}

export function jetty() {
  for (let i = -1; i < 2; i++) {
    const g = new Art(),
      x = -54 + i * 7.856,
      z = bank(x)
    hut(g, x, 1.21, -0.463, 6.12, i === 0 ? 4.41 : 3.469, i === 1 ? '#417265' : '#975535')
    deck(g, x, z - 1.175, 7.75, 4.66, 1.12)
    deck(g, x - 2.761, z + 2.644, 2.084, 5.22, 0.872)
    barrel(g, x - 2.426, 1.12, z - 0.841)
    barrel(g, x - 1.796, 1.12, z - 0.037)
    for (const k of [-1, 1]) {
      const u = x + 0.336 + k * 1.027
      for (const m of [-1, 1]) g.cyl(teak, u, 2.272, z + m * 0.467, 0.063, 2.296)
      for (let j = 0; j < 4; j++) {
        g.rod(
          wood,
          [u - 1, 2.946 - j * 0.071, z - 0.53 + j * 0.32],
          [u + 1, 2.946 - j * 0.071, z - 0.53 + j * 0.32],
          0.041,
        )
      }
      for (let l = 0; l < 6; l++) {
        const a = u - 0.875 + l * 0.334
        for (let j = 0; j < 2; j++) {
          const b = z + 0.433 - j * 0.62
          const f = pick(['#b9b0a2', '#dfb799', '#f5e7c7', '#d8b888'])
          g.rod(cream, [a, 2.737 + j * 0.14, b], [a, 2.587 + j * 0.14, b], 0.009)
          g.orb(f, a, 2.334 + j * 0.14, b, 0.116, 0.257, 0.057, 0, 0.477, -0.126)
          g.gem(f, a - 0.038, 2.055 + j * 0.14, b, 0.132, 0.124, 0.046)
          g.gem(teak, a + 0.039, 2.494 + j * 0.141, b + 0.044, 0.019)
        }
      }
    }
    person(g, x - 0.197, 1.12, z + 0.822, PI, 0.949, 'straw')
    person(g, x - 2.634, 0.872, z + 3.52, 0.258, 1.072, 'songkok')
    for (let j = 0; j < 3; j++) {
      g.ring('#e45a22', x - 2.834, 1.087 + j * 0.15, z + 4.236, 0.294, 0.105, PI / 2)
    }
    g.finish()
    sampan(x + 0.866, z + 2.227, -0.038, false, i ? teal : red, false, 0.845, false)
  }
  const g = new Art()
  sign(g, -54, 4.993, 0.12, 4.674, 0.667, 'JETI NELAYAN', teal)
  garland(g, [-61, 5.21, 0.341], [-54, 4.786, 0.464], 1.243, 10, 'flag')
  garland(g, [-54, 4.786, 0.464], [-46.8, 4.934, 1.22], 0.951, 10, 'flag')
  palm(g, -49.64, 1, -0.193, 9.654, 1.625)
  palm(g, -63.673, 1, 0.196, 10.81, -1.411)
  g.finish()
  sampan(-55.17, 10.184, -0.124, true, red, false, 0.809)
}

const mist = texture(128, 128, (c) => {
  const m = c.createRadialGradient(64, 64, 0, 64, 64, 64)
  m.addColorStop(0, '#fff')
  m.addColorStop(0.48, '#ffffff6f')
  m.addColorStop(1, '#ffffff00')
  c.fillStyle = m
  c.fillRect(0, 0, 128, 128)
})
function smoke(x: number, y: number, z: number) {
  for (let j = 0; j < 14; j++) {
    const sp = new T.Sprite(
      new T.SpriteMaterial({ map: mist, transparent: true, depthWrite: false, color: '#fce9c8', opacity: 0.34 }),
    )
    animated(sp)
    scene.add(sp)
    motions.push((t) => {
      const k = (t * 0.224 + j / 14) % 1
      sp.material.opacity = 0.41 * sin(k * PI)
      sp.position.set(x + 0.298 * sin(7 * k + t) + 1.133 * k * k, y + k * 4.317, z + 0.121 * sin(k * 8))
      sp.scale.set(0.544 + k * 1.403, 0.968 + k * 0.75, 1)
    })
  }
}

function foodStall(g: Art, x: number, z: number, c: string, name: string, i: number) {
  const w = 3.978
  g.with(x, 1, z, 0, () => {
    g.shade(0, 0.024, 0, 3.5, 1.965)
    for (const a of [-1, 1]) for (const b of [-1, 1]) g.cyl(wood, a * w * 0.44, 1.518, b * 0.85, 0.051, 3.036)
    g.box(teak, 0, 0.46, 0.579, 3.576, 0.897, 0.892)
    g.box(c, 0, 0.488, 1.048, 3.528, 0.899, 0.042)
    for (let j = 0; j < 17; j++) g.box(j % 2 ? c : cream, (j - 8) * 0.209, 0.48, 1.08, 0.206, 0.869, 0.037)
    g.box('#dda361', 0, 0.962, 0.594, 3.8, 0.117, 1.067)
    for (const side of [-1, 1]) {
      g.with(0, 3.36, 0, side > 0 ? 0 : PI, () => awning(g, 0, 0, 0, w, 1.422, c))
      lantern(g, side * 1.515, 2.186, 1.067, 0.772)
      g.using(lights, () => g.orb('#ffe58a', side * 0.925, 2.261, 0.924, 0.088, 0.126, 0.088))
      glow(g, side * 0.925, 2.26, 1.067, 1.323)
    }
    sign(g, 0, 2.902, 1.486, 2.991, 0.544, name, i % 2 ? '#7f251a' : '#124640', '#ffeb93')
    person(g, 0.231, 0, -0.214, 0, 1.084, i % 2 ? 'songkok' : 'scarf')
    for (const side of [-1, 1]) {
      const a = side * 1.13
      g.cyl('#594138', a, 1.144, 0.476, 0.334, 0.175, 0.399)
      for (let j = 0; j < 12; j++) {
        if (i !== 1)
          g.orb(i === 2 ? '#96c742' : brass, a + rand(-0.264, 0.264), 1.279, 0.476 + rand(-0.216, 0.216), 0.089)
        else g.cyl('#edaa3d', a, 1.253 + j * 0.018, 0.476, 0.311, 0.026)
      }
    }
    if (i === 0) {
      g.box('#302020', 0, 1.124, 0.77, 1.423, 0.195, 0.586)
      g.using(lights, () => g.box('#ff441a', 0, 1.239, 0.77, 1.338, 0.049, 0.519))
      for (let j = 0; j < 13; j++) {
        const a = -0.633 + j * 0.106
        g.rod('#e2ab61', [a, 1.28, 0.582], [a, 1.29, 1.251], 0.016)
        for (let k = 0; k < 3; k++) g.gem('#a84b1f', a, 1.298, 0.648 + 0.117 * k, 0.055, 0.068, 0.095)
      }
      smoke(x, 2.294, z + 1.24)
    } else
      for (let j = 0; j < 6; j++) {
        g.cyl(cream, -0.544 + j * 0.217, 1.149, 0.793, 0.092, 0.257, 0.096)
        g.cyl(i === 1 ? '#965433' : '#619635', -0.544 + j * 0.217, 1.273, 0.793, 0.083, 0.023)
      }
  })
}

function tables(g: Art, x: number, z: number, coffee: boolean) {
  g.shade(x, 1.02, z, 1.717, 1.626, 0.7)
  g.cyl(teak, x, 1.379, z, 0.158, 0.758, 0.094)
  g.cyl(coffee ? cream : wood, x, 1.805, z, 0.735, 0.098, 0.74, 18)
  for (let k = 0; k < 4; k++) {
    const t = k * PI * 0.5,
      a = x + cos(t) * 0.984,
      b = z + sin(t) * 0.984
    g.cyl(coffee ? wood : red, a, 1.555, b, 0.251, 0.09)
    for (const j of [-1, 1])
      for (const i of [-1, 1])
        g.rod(
          coffee ? teak : red,
          [a + 0.149 * i, 1.541, b + 0.149 * j],
          [a + 0.205 * i, 1.017, b + 0.205 * j],
          0.034,
        )
    const u = x + cos(t) * 0.511,
      v = z + sin(t) * 0.511
    g.cyl(cream, u, 1.864, v, 0.149, 0.029)
    g.cyl('#fdf4dc', u, 1.986, v, 0.075, 0.205, 0.096)
    g.cyl(teak, u, 2.086, v, 0.08, 0.012)
    g.ring(cream, u + 0.096, 1.991, v, 0.051, 0.014)
    if (k % 2 === 0 || k === 3) person(g, a, 1.081, b, -PI / 2 - t, 1, coffee ? 'songkok' : 'hair', 'sit')
  }
}

export function market() {
  for (let i = 0; i < 4; i++) {
    const g = new Art(),
      x = -35.15 + i * 4.268
    hut(g, x, 1, -2.617, 4.294, rand(4.46, 5.646), i % 2 ? '#d8a86d' : '#6c9486')
    foodStall(
      g,
      x,
      -0.423,
      ['#1e9683', '#cc3e22', '#e9a823', '#ba3026'][i],
      ['CENDOL', 'APAM BALIK', 'SATAY', 'MEE GORENG'][i],
      [2, 1, 0, 3][i],
    )
    person(g, x - 0.722, 1, 1.429, PI * 0.928, 0.964)
    person(g, x + 0.105, 1, 1.746, PI * 1.134, 0.842)
    if (i === 0 || i === 2) tables(g, x + 0.421, bank(x) - 1.854, false)
    if (i === 1 || i === 3) parasol(g, x - 1.609, 1, bank(x) - 1.797, 1.564, red)
    g.finish()
  }
  const g = new Art()
  for (let i = 0; i < 3; i++) {
    const x = -38.076 + 8.54 * i
    g.cyl(teak, x, 3.348, 2.147, 0.069, 4.71)
    if (i < 2) garland(g, [x, 5.655, 2.147], [x + 8.54, 5.655, 2.147], 1.164, 15, 'light')
    if (i < 2) garland(g, [x, 6.744, -2], [x + 8.54, 6.744, -2], 1.042, 9, 'lantern')
  }
  pot(g, -29.61, 1, 4.624, 1.233, true)
  g.finish()
  walker(-26.3, 2.554, 4.06)
  sampan(-29.454, bank(-29.45) + 1.974, 0.296, true, teal)
  sampan(-20.28, bank(-20.28) + 1.485, -0.038, false, red)
}

function manggar(g: Art, x: number, z: number) {
  g.cyl(brass, x, 2.379, z, 0.049, 2.767)
  for (let i = 0; i < 26; i++) {
    const a = i * 2.398,
      d = rand(0.243, 1.139),
      r = rand(0.416, 1.226)
    const c = pick(['#f2a012', '#eb3647', '#4cc7aa', '#ec69a9', '#ffe36b'])
    const p = (t: number): V => [x + cos(a) * r * t, 3.648 + t * d + sin(t * PI) * 0.248, z + sin(a) * r * t]
    g.rod(c, p(0), p(0.669), 0.017)
    for (let j = 5; j <= 10; j++) g.gem(c, ...p(j / 10), 0.084, 0.129, 0.088, 1.053, a)
  }
}

export function village() {
  const g = new Art()
  g.with(27.09, 1, -2, 0, () => {
    deck(g, 0, -1.418, 11.76, 6.436, 1.518)
    hut(g, -0.057, 1.524, 0.137, 10.662, 4.106, '#a15a31')
    roof(g, 0, 5.479, -2.018, 11.876, 7.856, 3.647, true, true)
    for (let j = 0; j < 7; j++) {
      g.box(wood, 0, 1.369 - j * 0.201, 1.879 + j * 0.321, 2.175, 0.267, 0.397)
      g.box('#f9bc73', 0, 1.492 - j * 0.201, 1.879 + j * 0.321, 2.27, 0.049, 0.407)
    }
    for (const side of [-1, 1]) {
      const a = side * 1.148
      g.rod(teak, [a, 2.289, 1.693], [a, 0.913, 3.928], 0.063)
      for (let j = 0; j < 7; j++) g.cyl('#c88343', a, 1.824 - j * 0.204, 1.879 + j * 0.321, 0.048, 0.876)
      for (let j = 0; j < 15; j++) g.cyl(wood, side * (1.163 + j * 0.305), 2.046, 1.562, 0.054, 0.976, 0.079)
      g.box(teak, side * 3.329, 2.568, 1.571, 4.589, 0.143, 0.196)
      for (let j = 0; j < 3; j++) g.box(teak, side * (1.371 + j * 2.057), 3.418, 1.538, 0.198, 3.78, 0.173)
      for (let j = 0; j < 5; j++) g.gem(cream, side * (1.841 + j * 0.813), 5.144, 1.966, 0.307, 0.354, 0.048)
    }
    // The projecting, carved timber gable of the serambi
    g.face('#7a3922', [-3.474, 5.276, 2], [3.474, 5.276, 2], [0, 8.753, 2])
    for (let j = -11; j <= 11; j++) {
      const a = j * 0.286,
        h = 3.356 - Math.abs(a)
      g.box('#a56531', a, 5.264 + h * 0.5, 2.038, 0.218, h, 0.057)
      g.gem('#f8c775', a, 5.275 + h * 0.715, 2.112, 0.105, 0.213, 0.037)
    }
    for (const side of [-1, 1]) {
      g.rod(cream, [0, 8.915, 2.207], [side * 3.83, 5.159, 2.207], 0.128)
      g.rod(wood, [0, 8.976, 2.02], [side * 3.922, 5.187, 2.02], 0.19)
      g.rod(teak, [side * 3.807, 5.218, 2.028], [side * 4.193, 5.882, 2.028], 0.119, 0.032)
      for (let j = 0; j < 7; j++) {
        const a = side * (0.144 + 0.459 * j)
        g.gem(brass, a, 5.146, 2.125, 0.216, 0.309, 0.054)
      }
      person(g, side * 1.72, 1.536, 1.181, 0.251, 0.987)
    }
    g.box(teak, 0, 5.27, 2, 7.261, 0.19, 0.29)
    g.box(teak, 0, 3.12, 0.188, 1.848, 3.221, 0.427)
    for (const j of [-1, 1]) lantern(g, j * 1.698, 4.646, 2.08, 0.95)
  })
  for (let i = 0; i < 4; i++) {
    const x = 23.4 + i * 1.176
    person(g, x, 1, 2.633, 0.36 - i * 0.175, 0.968, 'songkok', 'drum')
  }
  for (let j = 0; j < 10; j++)
    person(
      g,
      28.8 + (j % 5) * 0.804 + rand(-0.1, 0.1),
      1,
      1.64 + Math.floor(j / 5) * 0.917 + rand(-0.16, 0.16),
      rand(-2.6, 0.3),
      rand(0.821, 1.03),
      pick(['scarf', 'bun', 'songkok']),
    )
  for (const i of [-1, 1]) {
    const x = 27 + i * 6.09
    garland(g, [x, 6.276, 1.316], [27, 6.471, 1.613], 1.111, 14, 'flag')
    g.cyl(teak, x, 3.718, 1.316, 0.064, 5.527)
    parasol(g, x, 1, 1.672, 1.948, '#eeae34')
    manggar(g, x, 2.588)
    manggar(g, 27 + i * 1.046, 2.347)
    blooms(g, x + 1, 1.316, 2, 1.353)
  }
  g.finish()
  sampan(27.587, bank(27.587) + 2.344, -0.116, true, red)
  sampan(37.114, bank(37.114) + 2.057, 0.249, false, teal)
}

export function cafe() {
  const g = new Art()
  for (const a of [46.37, 50.76, 54.461]) {
    tables(g, a, 1.879, true)
    parasol(g, a, 1, 1.879, 1.573, a < 49 ? teal : '#d44527')
    pot(g, a - 1.586, 1, 0.473, 0.892, true)
  }
  const span = 19.4
  g.with(57.283, 0.996, bank(57.283) - 1.484, 0.533, () => {
    const arc = (t: number) => 2.684 * sin(t * PI)
    const n = 40
    const p = (side: number, t: number, h: number): V => [side * 1.793, arc(t) + h, span * t]
    for (let i = 0; i < n; i++) {
      const t = i / n,
        b = (i + 1) / n
      g.face(i % 2 ? '#d4ab81' : '#deb889', p(-1, t, 0), p(1, t, 0), p(1, b, 0), p(-1, b, 0))
      for (const side of [-1, 1]) {
        const depth = (u: number) => -0.551 - 2.21 * (2 * u - 1) ** 4
        g.face(
          '#bf7448',
          p(side, t, 0.014),
          p(side, b, 0.014),
          p(side, b, depth(b) + 0.319),
          p(side, t, depth(t) + 0.319),
        )
        g.face(
          i % 2 ? '#f6d29e' : '#edc189',
          p(side, t, depth(t)),
          p(side, b, depth(b)),
          p(side, b, depth(b) + 0.321),
          p(side, t, depth(t) + 0.321),
        )
        g.rod('#9e3120', p(side, t, 0.097), p(side, b, 0.097), 0.097)
        g.rod('#933123', p(side, t, 1.146), p(side, b, 1.146), 0.074)
        g.rod(red, p(side, t, 0.465), p(side, b, 0.465), 0.044)
        if (i % 2 === 0) {
          g.rod(red, p(side, t, 0), p(side, t, 1.241), 0.097)
          g.orb(brass, ...p(side, t, 1.266), 0.129)
        }
        if (i % 8 === 0) {
          g.rod(teak, p(side, t, 1.141), p(side, t, 2.007), 0.049)
          lantern(g, ...p(side, t, 2.138), 0.887)
        }
      }
    }
    for (const t of [0.162, 0.39, 0.473, 0.62, 0.671, 0.851])
      person(g, rand(-1.336, 1.27), arc(t) + 0.019, span * t, t < 0.5 ? 0 : PI, 1)
    for (const i of [-1, 1]) g.box('#bd7752', i * 1.313, -0.31, 1.521, 0.964, 2.887, 2.842)
    g.box('#997351', 0, -1.339, span, 5.775, 2.648, 3.764)
    tree(g, 0, 0.015, span, 6.378)
  })
  g.finish()
  sampan(49.612, bank(49.612) + 2.496, 0.1, true, teal)
}

export function lanes() {
  for (const a of [-71.61, -40.387, 38.376, 70.764]) {
    const g = new Art()
    hut(g, a, 1.067, -1.83, 5.037, 3.746, a < 0 ? '#804635' : '#648c68')
    awning(g, a, 4.101, -1.703, 4.945, 1.367, a < 0 ? '#9e3925' : teal)
    garland(g, [a - 2.46, 4.785, -0.17], [a + 2.467, 4.793, -0.17], 0.344, 5, 'lantern')
    for (const side of [-1, 1]) {
      const x = a + side * 2.181
      g.cyl(teak, x, 2.883, -0.25, 0.058, 3.811)
      pot(g, x, 1, 0.38, 1.417, true)
      blooms(g, x + side * 0.92, 1.509, 0.25, 0.98, 0.247)
      blooms(g, x + side * 0.62, 1.27, 0.55, 0.64)
    }
    g.box(teak, a, 1.489, 0.245, 2.604, 0.171, 0.671)
    for (let i = -1; i <= 1; i++) {
      g.box(wood, a + i, 1.253, 0.285, 0.135, 0.409, 0.455)
      barrel(g, a + i * 0.722, 1.067, -0.623)
    }
    person(g, a + 0.254, 1.021, 0.55, 0.342, 0.983, 'straw', 'sit')
    person(g, a + 1.452, 1, 0.994, -1.34, 0.917, 'bun')
    g.finish()
  }
  const g = new Art()
  // Wooden drying frames for the fishermen's mending nets.
  for (const x of [-65.426, -43.039]) {
    const z = bank(x) - 1.371
    for (const i of [-1, 1]) g.cyl(wood, x + i * 1.369, 2.261, z, 0.074, 2.524)
    const p = (u: number, v: number): V => [
      x + u * 1.39,
      3.445 - v * 1.79 - 0.423 * (1 - u * u),
      z + 0.316 * sin(PI * v),
    ]
    for (let k = 0; k < 14; k++) {
      const a = k / 7 - 1
      for (let l = 0; l < 7; l++) {
        g.rod('#ac8754', p(a, l / 7), p(a, (l + 1) / 7), 0.009, 0.009, 3)
        g.rod('#d7b475', p(a, l / 7), p(a + 1 / 7, l / 7), 0.013, 0.013, 3)
      }
      g.orb(k % 2 ? cream : red, ...p(a, 0), 0.072)
    }
  }
  g.finish()
}
