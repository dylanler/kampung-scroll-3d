import * as T from 'three'
import { scene, animated, clamp } from './art'
import { Art, PI, TAU, rand, pick, cos, sin, foliage, tint, wood, teak, cream, brass, type V } from './art'
const leafColors = ['#216550', '#43833d', '#638932', '#9ea337', '#385b2d', '#879737', '#529443']
const petal = ['#ef3977', '#ec2251', '#ff91ab', '#d91b52', '#ff6439']

export function blooms(g: Art, x: number, y: number, z: number, r: number, flower = 1) {
  for (let i = 0; i < r * 30; i++) {
    const u = rand(0, TAU),
      k = rand(0.1, 1),
      a = x + cos(u) * r * k,
      b = y + rand(-0.12, 0.22),
      c = z + sin(u) * r * 0.55 * k
    const s = rand(0.11, 0.24)
    g.gem(pick(leafColors), a, b, c, s, s * 0.77, s * 0.9, u)
    if (rand() < flower) {
      for (let j = 0; j < 3; j++)
        g.gem(
          pick(petal),
          a + rand(-0.09, 0.09),
          b + s * 0.68 + rand(-0.06, 0.06),
          c + 0.06 + rand(-0.05, 0.08),
          0.073,
          0.062,
          0.068,
          rand(),
        )
    }
  }
}

export function pot(g: Art, x: number, y: number, z: number, s = 1, flowers = false) {
  g.with(
    x,
    y,
    z,
    rand(),
    () => {
      const c = pick(['#b5522d', '#2a8e84', '#9f4930', '#1c5961', '#cf6b43'])
      g.shade(0, 0.016, 0, 0.58, 0.55)
      g.cyl(c, 0, 0.245, 0, 0.22, 0.47, 0.32)
      g.cyl(tint(c, 1.3), 0, 0.445, 0, 0.345, 0.095)
      g.cyl(teak, 0, 0.497, 0, 0.28, 0.018)
      if (flowers) blooms(g, 0, 0.72, 0, 0.48)
      else
        for (let i = 0; i < 14; i++) {
          const angle = i * 2.42,
            d = rand(0.15, 0.66)
          const h = 1.6 - 1.5 * d + rand(0, 0.24),
            c = pick(leafColors)
          const leaf = (r: number, t: number, k: number): V => [
            r * cos(angle) - k * sin(angle),
            t,
            r * sin(angle) + k * cos(angle),
          ]
          g.face(
            c,
            leaf(0, 0.48, 0),
            leaf(d * 0.58, h * 0.72 + 0.23, -0.12),
            leaf(d, h, 0),
            leaf(d * 0.58, h * 0.72 + 0.23, 0.12),
            tint(c, 1.6),
          )
        }
    },
    s,
  )
}

export function palm(g: Art, x: number, y: number, z: number, h: number, lean = 1) {
  const bend = rand(-1, 1)
  const point = (t: number): V => [x + lean * sin(t * 1.72), y + h * t, z + t * bend]
  const rad = (t: number) => 0.08 + h * 0.008 + 0.16 * (1 - t) ** 2
  for (let j = 0; j < 16; j++) {
    const t = j / 16
    g.rod(pick(['#694537', '#754c35', '#936143']), point(t), point(t + 0.063), rad(t), rad(t + 0.06), 8)
    g.rod('#b68359', point(t + 0.052), point(t + 0.058), rad(t) + 0.018, rad(t) + 0.012)
  }
  const [a, b, c] = point(1)
  for (let i = 0; i < 10; i++) {
    const u = rand(0, TAU)
    g.gem(
      pick([teak, wood, '#b97528', '#7e9035']),
      a + 0.22 * cos(u),
      b - 0.2,
      c + 0.22 * sin(u),
      0.18,
      0.29,
      0.17,
      0,
      u,
      0.61,
    )
  }
  g.using(foliage, () => {
    for (let j = 0; j < 15; j++) {
      const u = j * 2.4 + rand(-0.24, 0.24),
        r = rand(0.84, 1.22) * Math.min(1, h / 7)
      const high = j / 14,
        dist = (3.56 - high * 1.23) * r
      const color = pick(['#416928', '#527c2c', '#356434', '#498043', '#819836', '#6e8e31'])
      const along = (t: number, k = 0, s = 0): V => [
        a + cos(u) * dist * t - sin(u) * k,
        b + r * ((3.2 + high * 1.65) * t - (5.05 - high * 2.2) * t * t) + s,
        c + sin(u) * dist * t + cos(u) * k,
      ]
      for (let i = 0; i < 7; i++)
        g.rod('#9b9b45', along(i / 7), along((i + 1) / 7), 0.052 - i * 0.006, 0.05 - i * 0.006, 4)
      for (let i = 1; i < 24; i++) {
        const t = i / 25,
          l = (0.1 + 0.55 * sin(PI * t) ** 0.66) * r * rand(0.75, 1.12)
        for (const side of [-1, 1]) {
          const edge = t + 0.045 + rand(0, 0.05)
          const p = along(edge + 0.04, l * side, -l * rand(0.48, 1.28))
          const cc = tint(color, rand(0.76, 1.35))
          g.face(
            cc,
            along(t - 0.045),
            along(t + 0.019),
            along(edge + 0.02, l * 0.86 * side, -l * 0.48),
            p,
            tint(cc, 0.67),
          )
        }
      }
    }
  })
}

export function tree(g: Art, x: number, y: number, z: number, h: number, small = false) {
  const green = pick(['#336240', '#4a772f', '#49783d', '#245b46', '#749135'])
  g.rod('#594234', [x, y, z], [x + 0.1, y + h * 0.745, z], h * 0.061, h * 0.021)
  for (let i = 0; i < (small ? 6 : 14); i++) {
    const u = i * 2.399,
      r = rand(0.05, 0.39) * h,
      a = x + cos(u) * r,
      c = z + sin(u) * r,
      b = y + h - r * 0.69 - rand(0, h * 0.19)
    const sz = rand(0.16, 0.28) * h
    if (!small) g.rod('#50342a', [x, y + h * 0.39, z], [a, b, c], 0.105, 0.044)
    const base = tint(green, rand(0.6, 1.126))
    if (small) g.gem(base, a, b, c, sz, sz * 0.81, sz, 0, u)
    else g.orb(base, a, b, c, sz * 0.966, sz * 0.756, sz * 0.937, 0, u)
    for (let j = 0; j < (small ? 22 : 128); j++) {
      const angle = rand(0, TAU),
        s = rand(-0.7, 1),
        d = Math.sqrt(1 - s * s)
      const xx = a + sz * cos(angle) * d,
        zz = c + sz * sin(angle) * d,
        yy = b + s * sz * 0.79
      const k = sz * rand(0.054, 0.151)
      const col = tint(s > 0.66 ? '#95b42b' : green, (s + 1.48) * rand(0.48, 1.11))
      const dx = rand(-0.65, 0.65),
        slope = rand(0.22, 0.74)
      if (!small && j % 9 === 0) g.gem(col, xx, yy, zz, 1.398 * k, 0.856 * k, k * 1.1, 0.2, angle, dx)
      for (let l = 0; l < (small ? 1 : 3); l++) {
        const center = xx + k * l * 0.65,
          level = yy + k * l * dx * 0.858
        g.face(
          col,
          [center - k, level - dx * k, zz],
          [center - k * 0.18, level + k * slope, zz - k * 0.59],
          [center + k, level + k * dx, zz + 0.056],
          [center + k * 0.132, level - k * slope * 0.84, zz + k * 0.28],
          tint(col, 0.78),
        )
      }
    }
  }
}

export function parasol(g: Art, x: number, y: number, z: number, r: number, c: string) {
  g.shade(x, y + 0.021, z, r * 1.32, r * 1.25, 0.67)
  g.cyl(wood, x, y + 1.29, z, 0.045, 2.58)
  g.cyl(brass, x, y + 2.66, z, 0.062, 0.21, 0.015)
  const edge = (i: number, offset = 0): V => [x + r * cos((i * PI) / 6), y + 2.15 + offset, z + r * sin((i * PI) / 6)]
  for (let i = 0; i < 12; i++) {
    const color = i % 2 === 0 ? c : cream
    g.face(color, [x, y + 2.64, z], edge(i + 1), edge(i))
    g.face(color, edge(i), edge(i + 1), edge(i + 1, -0.12), edge(i, -0.12))
    g.rod(brass, edge(i), [x, y + 2.64, z], 0.013)
  }
}

// The nearer bank sits outside the playable promenade. Offset its leaves with
// the camera to create parallax without hiding the passing sampans.
const frames: T.Group[] = []
export function foreground(camera: T.PerspectiveCamera, x: number, zoom: number, t: number) {
  if (!frames.length) {
    for (const side of [-1, 1]) {
      const g = new Art()
      for (let j = 0; j < 38; j++) {
        const u = rand(0.1, 1.51)
        const r = rand(0.36, 1.11),
          root = rand(0.12, 0.61)
        const c = pick(['#196454', '#5f9b32', '#266b4a', '#2d743d', '#81a433', '#297543'])
        const point = (k: number, w: number): V => [
          side * (root - k * r * cos(u) + sin(u) * w),
          k * r * sin(u) + 0.21 * sin(k * 2.92) - cos(u) * w,
          -0.24 * k + 0.16 * sin(k * PI) + j * 0.006 - w * 0.52,
        ]
        for (let l = 0; l < 5; l++) {
          const a = l * 0.2,
            b = a + 0.2,
            w = 0.134 * r
          for (const i of [-1, 1]) {
            g.face(
              tint(c, i === 1 ? 0.82 : 1.18),
              point(a, 0),
              point(b, 0),
              point(b, i * w * sin(PI * b)),
              point(a, i * w * sin(PI * a)),
            )
          }
        }
      }
      for (let j = 0; j < 6; j++) blooms(g, side * rand(-0.45, 0.068), rand(-0.046, 0.28), 0.07, 0.328, 0.822)
      const obj = g.finish(scene, false)
      animated(obj, 2)
      frames.push(obj)
    }
  }
  frames.forEach((obj, i) => {
    const s = i === 0 ? -1 : 1
    const k = clamp((1.7 - zoom) / 0.74) * clamp((camera.aspect - 0.78) / 0.65)
    obj.visible = k > 0.02
    const size = 2.219
    obj.scale.setScalar(1.139 * k)
    obj.position.set(
      s * (size * camera.aspect - 0.055) + 0.124 * sin(x * 0.474),
      -size - 0.053 + 0.042 * sin(0.197 * x + s),
      -8,
    )
    obj.position.applyQuaternion(camera.quaternion).add(camera.position)
    obj.quaternion.copy(camera.quaternion)
    obj.rotateZ(0.041 * sin(t * 1.125 + i))
  })
}
