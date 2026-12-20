import * as T from 'three'
import {
  Art,
  PI,
  TAU,
  rand,
  pick,
  cos,
  sin,
  tint,
  wood,
  teak,
  dark,
  cream,
  brass,
  red,
  teal,
  scene,
  motions,
  animated,
  lights,
  halos,
  type V,
} from './art'
import { blooms } from './plants'
import { registerKompangBoost } from './easterEggs'

let kompangBoostUntil = 0
let lifeClock = 0
registerKompangBoost((sec: number) => {
  kompangBoostUntil = Math.max(kompangBoostUntil, lifeClock + sec)
})

export interface SampanHandle {
  root: T.Group
  boostUntil: number
}
export const sampans: SampanHandle[] = []

const shirts = [
  '#dc4431',
  '#f2b235',
  '#318fa0',
  '#ed8149',
  '#f9e9bd',
  '#69273f',
  '#416386',
  '#73b79b',
  '#ef6580',
  '#138482',
]
const sarongs = ['#243047', '#339283', '#692637', '#272138', '#603a31', '#562647']
type Hat = 'songkok' | 'straw' | 'scarf' | 'bun' | 'hair'
export function person(
  g: Art,
  x: number,
  y: number,
  z: number,
  angle: number,
  size = 1,
  hat: Hat = pick(['songkok', 'hair', 'bun', 'scarf', 'straw'] as Hat[]),
  pose: 'sit' | 'walk' | 'stand' | 'drum' | 'row' = 'stand',
  stride = 0,
) {
  const shirt = pick(shirts),
    legs = pick(sarongs),
    skin = pick(['#c67b50', '#d48b5c', '#a15736', '#edac77', '#e2975d'])
  const sit = pose === 'sit' || pose === 'row',
    long = !sit && (hat === 'scarf' || hat === 'bun')
  g.with(
    x,
    y,
    z,
    angle,
    () => {
      if (!sit) g.shade(0, 0.035, 0, 0.544, 0.374, 1)
      if (long) {
        g.cyl(legs, 0, 0.352, 0, 0.213, 0.608, 0.146)
        g.cyl(shirt, 0, 0.164, 0, 0.207, 0.054)
        g.cyl(brass, 0, 0.12, 0, 0.21, 0.016)
      }
      for (const i of [-1, 1]) {
        const spread = pose === 'walk' ? 0.183 * stride * i : 0
        const a = i * 0.092
        const knee: V = [a, sit ? 0.463 : 0.34, sit ? 0.292 : spread * 0.48 + 0.04]
        const foot: V = [a, sit ? 0.197 : 0.092, sit ? 0.273 : spread]
        if (!long) {
          g.rod(legs, [a, 0.635, 0], knee, 0.094, 0.077)
          g.rod(legs, knee, foot, 0.077, 0.06)
        }
        g.orb(dark, a, foot[1] - 0.042, foot[2] + 0.04, 0.082, 0.057, 0.126)
      }
      g.cyl(shirt, 0, 0.837, 0, 0.226, 0.5, 0.178)
      g.cyl(tint(shirt, 0.64), 0, 0.661, 0, 0.233, 0.08)
      g.cyl(cream, 0, 1.084, 0, 0.116, 0.065)
      g.orb(skin, 0, 1.283, 0.026, 0.203, 0.229, 0.208)
      g.orb('#271a22', 0, 1.367, -0.029, 0.219, 0.197, 0.215)
      for (const i of [-1, 1]) {
        g.orb(dark, i * 0.084, 1.295, 0.218, 0.019, 0.026, 0.012)
        g.orb(skin, i * 0.188, 1.265, 0.014, 0.049, 0.053, 0.047)
        const dz = pose === 'walk' ? -stride * i * 0.246 : pose === 'drum' || sit ? 0.26 : 0.052
        const elbow: V = [i * 0.266, 0.809, dz * 0.61]
        g.rod(shirt, [i * 0.159, 1.034, 0], elbow, 0.097, 0.071)
        g.orb(shirt, i * 0.17, 1.009, 0, 0.092, 0.093, 0.093)
        const hand: V = [
          i * (sit || pose === 'drum' ? 0.19 : 0.257),
          pose === 'row' ? 0.857 : pose === 'drum' ? 0.963 : 0.647,
          dz + 0.092,
        ]
        if (pose === 'drum' && i === 1) {
          const forearm = new Art()
          forearm.rod(skin, [0, 0, 0], [-0.133, 0.099, 0.263], 0.06, 0.053)
          forearm.orb(skin, -0.133, 0.099, 0.263, 0.068)
          const arm = forearm.finish()
          arm.position.set(...elbow).applyMatrix4(g.matrix)
          arm.scale.setScalar(size)
          animated(arm, 2)
          motions.push((t) => {
            lifeClock = t
            const excited = t < kompangBoostUntil ? 1.85 : 1.0
            const stroke = Math.max(0, sin(((TAU * t) / 0.43) * excited + x * 0.159))
            arm.rotation.set(-stroke * (excited > 1 ? 0.92 : 0.67), angle + stroke * 0.647, 0, 'YXZ')
          })
        } else {
          g.rod(skin, elbow, hand, 0.06, 0.053)
          g.orb(skin, ...hand, 0.064)
        }
      }
      if (hat === 'songkok') g.cyl('#1a1825', 0, 1.508, -0.003, 0.225, 0.201, 0.196)
      if (hat === 'bun') {
        g.orb(dark, 0, 1.341, -0.207, 0.134)
        g.orb('#f25632', 0.175, 1.419, -0.122, 0.059)
      }
      if (hat === 'scarf') {
        const c = pick(['#ffbf54', '#ed6d61', '#59a19a', '#ffc795', cream])
        g.orb(c, 0, 1.324, -0.073, 0.25, 0.282, 0.24)
        g.cyl(c, 0, 1.129, -0.068, 0.261, 0.243, 0.22)
        g.gem(c, 0, 1.08, 0.176, 0.21, 0.207, 0.07)
      }
      if (hat === 'straw') {
        g.cyl('#ad6b29', 0, 1.481, 0, 0.365, 0.036, 0.36, 15)
        g.cyl('#ebbb5a', 0, 1.585, 0, 0.369, 0.209, 0.037, 15)
      }
      if (pose === 'drum') {
        g.rod(wood, [0, 0.881, 0.214], [0, 0.881, 0.355], 0.226, 0.226, 14)
        g.rod(cream, [0, 0.881, 0.355], [0, 0.881, 0.372], 0.212, 0.212, 14)
      }
    },
    size,
  )
}

// Alternate leg and arm positions smoothly between mirrored strides.
export function walker(x: number, z: number, range: number, ground = 1) {
  const root = new T.Group()
  scene.add(root)
  const hat = pick(['hair', 'songkok', 'straw', 'bun', 'scarf'] as Hat[])
  const size = rand(0.78, 1.015)
  const left = new Art(),
    right = new Art()
  person(left, 0, 0, 0, 0, size, hat, 'walk', -1)
  person(right, 0, 0, 0, 0, size, hat, 'walk', 1)
  const model = left.finish(root),
    other = right.finish(new T.Group())
  // Geometry corresponds for all outfits of the same cut.
  model.children.forEach((child, i) => {
    const geo = (child as T.Mesh).geometry
    const alt = (other.children[i] as T.Mesh).geometry
    if (geo.attributes.position.count === alt.attributes.position.count) {
      geo.morphAttributes.position = [alt.attributes.position]
      ;(child as T.Mesh).updateMorphTargets()
    }
  })
  animated(root, 2)
  const phase = rand(0, TAU),
    speed = rand(0.57, 0.91)
  motions.push((t) => {
    const p = (t * speed) / range + phase,
      stride = t * speed * 7.84 + phase
    root.position.set(x + range * sin(p), ground + 0.028 * Math.abs(sin(stride)), z + 0.217 * cos(p))
    root.rotation.y = Math.atan2(cos(p) * range, -0.217 * sin(p))
    for (const child of model.children) {
      const m = (child as T.Mesh).morphTargetInfluences
      if (m) m[0] = 0.5 + 0.5 * sin(stride)
    }
  })
}

export function bicycle(g: Art, x: number, y: number, z: number, angle: number) {
  g.with(x, y, z, angle, () => {
    const c = pick(['#ab3624', teal, '#27232b'])
    g.shade(0, 0.028, 0, 1.27, 0.34)
    for (const i of [-1, 1]) {
      const a = i * 0.571
      g.ring(dark, a, 0.381, 0, 0.368, 0.036)
      g.ring('#dab990', a, 0.381, 0, 0.325, 0.013)
      for (let j = 0; j < 7; j++)
        g.rod(
          '#ddba8c',
          [a + 0.326 * cos((PI * j) / 7), 0.381 + 0.326 * sin((PI * j) / 7), 0],
          [a - 0.326 * cos((PI * j) / 7), 0.381 - 0.326 * sin((PI * j) / 7), 0],
          0.006,
          0.006,
          3,
        )
    }
    const frame: V[] = [
      [-0.571, 0.379, 0],
      [-0.207, 0.814, 0],
      [0.381, 0.81, 0],
      [0.571, 0.379, 0],
      [0.381, 0.81, 0],
      [0, 0.297, 0],
      [-0.571, 0.379, 0],
    ]
    for (let j = 0; j < frame.length - 1; j++) g.rod(c, frame[j], frame[j + 1], 0.034)
    g.rod(c, [0, 0.297, 0], [-0.25, 0.94, 0], 0.042)
    g.ring(teak, 0, 0.297, 0.05, 0.116, 0.023)
    g.orb(teak, -0.248, 0.961, 0, 0.158, 0.047, 0.102)
    g.rod(teak, [0.383, 0.814, 0], [0.328, 1.046, 0], 0.03)
    g.rod(dark, [0.328, 1.046, -0.206], [0.328, 1.046, 0.206], 0.033)
    g.cyl('#c98c46', 0.644, 0.911, 0, 0.12, 0.261, 0.193)
    blooms(g, 0.627, 1.055, 0.003, 0.208)
  })
}

const surface = new T.MeshBasicMaterial({
  color: 0xfffada,
  transparent: true,
  opacity: 0.65,
  depthWrite: false,
  side: T.DoubleSide,
})
export function sampan(
  x: number,
  z: number,
  angle: number,
  canopy: boolean,
  tone: string,
  moving = false,
  size = 1,
  cargo = true,
) {
  const g = new Art()
  const len = 3.11
  const hull = (u: number, width: number, h: number, side: number): V => [
    len * u,
    h + 0.535 * u ** 4,
    width * (1 - 0.934 * u ** 2) * side,
  ]
  for (const side of [-1, 1]) {
    for (let j = 0; j < 24; j++) {
      const a = j / 12 - 1,
        b = (j + 1) / 12 - 1
      const panel = (w1: number, h1: number, w2: number, h2: number, c: string) =>
        g.face(c, hull(a, w1, h1, side), hull(b, w1, h1, side), hull(b, w2, h2, side), hull(a, w2, h2, side))
      panel(0.46, -0.18, 0.662, 0.227, teak)
      panel(0.662, 0.227, 0.683, 0.273, cream)
      panel(0.683, 0.273, 0.73, 0.46, tone)
      panel(0.73, 0.46, 0.59, 0.46, wood)
      panel(0.59, 0.46, 0.51, 0.14, teak)
      g.rod('#f9b647', hull(a, 0.724, 0.458, side), hull(b, 0.724, 0.458, side), 0.029, 0.029, 5)
      g.rod(teak, hull(a, 0.59, 0.46, side), hull(b, 0.59, 0.46, side), 0.037, 0.037, 5)
      if (side === 1) {
        g.face(
          j % 2 ? wood : '#9d5730',
          hull(a, 0.539, 0.13, 1),
          hull(a, 0.539, 0.13, -1),
          hull(b, 0.539, 0.13, -1),
          hull(b, 0.539, 0.13, 1),
        )
      }
    }
    g.rod(tone, [len * side, 0.377, 0], [len * side * 1.031, 1.132, 0], 0.065, 0.05)
    g.rod(cream, [len * side * 1.03, 1.084, 0], [len * side * 1.042, 1.209, 0], 0.055, 0.052)
  }
  for (const a of [-1.89, -0.92, 0.31, 1.42, 2.12])
    g.box('#b77a46', a, 0.371, 0.012, 0.299, 0.073, 1.226 * (1 - (a * a) / 10))
  if (canopy) {
    for (let u = 0; u < 14; u++) {
      const a = -1.37 + u * 0.166
      const curve = (dx: number, j: number): V => [
        a + dx,
        0.483 + sin((PI * j) / 10) * 1.17,
        0.738 * cos((PI * j) / 10),
      ]
      for (let j = 0; j < 10; j++) {
        const c =
          u === 0 || u === 13 || u === 6
            ? teak
            : pick(
                moving ? ['#ffd985', '#edaf51', '#ecb044', '#efb457'] : ['#cd9657', '#b98445', '#ce9951', '#cea46b'],
              )
        g.face(c, curve(0, j), curve(0, j + 1), curve(0.167, j + 1), curve(0.167, j))
      }
    }
  } else if (cargo) {
    for (const a of [-0.89, -0.11, 0.673]) {
      const fruit = pick(
        x < 0 ? ['#f16b3a', '#92aa33', '#7eaa43', '#85a737'] : ['#e9871a', '#e0ac24', '#a5af33', '#5f832d'],
      )
      g.cyl('#b77939', a, 0.439, 0, 0.261, 0.277, 0.362)
      g.ring('#ffce75', a, 0.569, 0, 0.363, 0.029, PI / 2)
      for (let j = 0; j < 10; j++)
        g.orb(tint(fruit, rand(0.72, 1.38)), a + rand(-0.213, 0.203), rand(0.564, 0.684), rand(-0.198, 0.212), 0.097)
    }
  }
  if (moving && canopy) {
    g.cyl(wood, -1.237, 1.66, 0, 0.026, 0.719)
    g.face(red, [-1.237, 2.006, 0], [-1.237, 1.691, 0], [-1.919, 1.816, 0.107])
  }
  // Warm heritage bow lantern on river sampans so vessels shimmer along Sungai Melaka at Senja/Malam
  if (moving || canopy) {
    g.rod(teak, [-len * 0.86, 0.56, 0], [-len * 0.98, 1.18, 0], 0.024)
    g.using(lights, () => {
      g.orb('#ffcf6e', -len * 0.98, 1.04, 0, 0.105, 0.135, 0.105)
    })
  }
  if (cargo || moving) person(g, 1.405, -0.023, 0, 1.112, 0.931, 'straw', 'row')
  const root = g.finish()
  root.scale.setScalar(size)
  if (moving || canopy) {
    // Attach subtle lantern halo directly to boat root so it moves with the vessel
    const bowHalo = new T.Sprite(halos)
    bowHalo.position.set(-len * 0.98, 1.04, 0.14)
    bowHalo.scale.setScalar(1.18)
    bowHalo.updateMatrix()
    bowHalo.matrixAutoUpdate = false
    root.add(bowHalo)
  }
  const paddle = new Art()
  if (cargo || moving) {
    paddle.rod(teak, [0, 0.783, 0], [0, -1.146, 0], 0.038)
    paddle.orb(wood, 0, -0.94, 0, 0.126, 0.38, 0.042)
  }
  const oar = paddle.finish(root)
  oar.position.set(1.853, 0.75, 0.529)
  const foam = new Art()
  foam.using(surface, () => {
    for (const i of [-1, 1])
      for (let j = 0; j < 29; j++) {
        const a = rand(-1, 0.932)
        const p = (u: number, d: number): V => [len * u, 0.029, i * (d + 0.68 * (1 - u * u))]
        const width = rand(0.07, 0.34)
        foam.face(cream, p(a, width), p(a + 0.065, width), p(a + 0.025, width + 0.042))
      }
  })
  foam.shade(-0.012, 0.017, 0.067, 3.72, 1.247, 1)
  foam.shade(-0.045, 0.023, 0.062, 3.512, 1.124, 1)
  const wake = foam.finish(scene, false)
  animated(root, 2)
  animated(wake, 2)
  wake.scale.setScalar(size)
  const phase = rand(0, TAU)
  const handle: SampanHandle = { root, boostUntil: 0 }
  sampans.push(handle)
  motions.push((t) => {
    const boosted = t < handle.boostUntil ? 1 : 0
    const pos = moving ? ((x + 93 + t * 0.69) % 186) - 93 : x
    const turn = angle + (moving ? -0.115 * cos(pos * 0.142) : 0.026 * sin(t * 0.56 + phase))
    const bobExtra = boosted ? 0.065 * sin(t * 9.5) : 0
    root.position.set(
      pos,
      0.057 + 0.039 * sin(t * 1.9 + phase) + bobExtra,
      moving ? z + 0.716 * sin(pos * 0.142) + 3.247 * Math.exp(-(((pos + 54) / 10.722) ** 2)) : z,
    )
    root.rotation.set(0.042 * sin(t * 1.446 + phase), turn, 0.014 * cos(t * 1.46 + phase), 'YXZ')
    const oarSpeed = boosted ? 4.4 : 2.0
    oar.rotation.set(-0.553 + 0.119 * cos(t * oarSpeed + phase), 0.81, 0.49 * sin(t * oarSpeed + phase))
    wake.position.set(pos, 0.004 * sin(2 * t), root.position.z)
    wake.rotation.y = turn
  })
}
