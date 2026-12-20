import * as T from 'three'
import { Art, PI, sin, cos, bank, scene, motions, animated, lights, glow, brass, cream, red, teal, dark } from './art'
import { triggerBurst } from './atmosphere'
import { studio, type EasterEggId } from './studioState'
import { ambience } from './sound'

export interface InteractiveTarget {
  id: EasterEggId
  mesh: T.Object3D
  x: number
  y: number
  z: number
  radius: number
  onInteract: () => void
}

const targets: InteractiveTarget[] = []
let built = false

// External callbacks wired from life.ts
let kompangBoostFn: ((sec: number) => void) | null = null
export function registerKompangBoost(fn: (sec: number) => void) {
  kompangBoostFn = fn
}

// State for interactive secondary animations
let oyenJumpUntil = 0
let kingfisherSwoopStart = -10
let wauGrandFlightUntil = 0
let currentClock = 0

function makeHitProxy(x: number, y: number, z: number, radius: number, id: EasterEggId): T.Mesh {
  const m = new T.Mesh(
    new T.SphereGeometry(radius, 8, 6),
    new T.MeshBasicMaterial({ visible: false }),
  )
  m.position.set(x, y, z)
  m.userData.eggId = id
  m.updateMatrix()
  m.matrixAutoUpdate = false
  scene.add(m)
  return m
}

function buildOyenCat() {
  const x = -55.35
  const z = bank(x) + 1.32
  const y = 1.14
  const root = new T.Group()
  root.position.set(x, y, z)
  root.rotation.y = 0.58
  scene.add(root)

  const body = new Art()
  // Woven ikan bilis basket beside Oyen
  body.cyl('#b78344', -0.44, 0.14, -0.08, 0.2, 0.26, 0.26)
  body.ring('#dfad62', -0.44, 0.27, -0.08, 0.25, 0.025, PI / 2)
  for (let i = 0; i < 6; i++) {
    body.orb('#c4cdd3', -0.44 + cos(i) * 0.1, 0.27, -0.08 + sin(i) * 0.1, 0.075, 0.028, 0.032, 0, i)
  }
  // Seated plump orange kampung cat (Oyen!)
  body.shade(0, 0.015, 0, 0.34, 0.26, 0.72)
  body.orb('#ec7e24', 0, 0.18, 0, 0.18, 0.17, 0.22)
  body.orb('#fff2d4', 0, 0.15, 0.13, 0.11, 0.12, 0.1) // cream bib
  // Front paws
  body.orb('#f3943c', -0.075, 0.06, 0.18, 0.055, 0.05, 0.075)
  body.orb('#f3943c', 0.075, 0.06, 0.18, 0.055, 0.05, 0.075)
  // Cute head with pointed ears & dark eyes
  body.orb('#f0862b', 0, 0.38, 0.12, 0.145, 0.135, 0.135)
  body.orb('#fff2d4', 0, 0.345, 0.225, 0.065, 0.045, 0.04)
  body.orb('#e55d52', 0, 0.365, 0.26, 0.024, 0.018, 0.018) // pink nose
  for (const s of [-1, 1]) {
    body.gem('#e8751d', s * 0.092, 0.51, 0.1, 0.055, 0.088, 0.045, 0, 0, -s * 0.2)
    body.gem('#f6b19a', s * 0.086, 0.5, 0.128, 0.028, 0.048, 0.02)
    body.orb(dark, s * 0.056, 0.4, 0.242, 0.021, 0.025, 0.015)
    body.orb('#fffbe0', s * 0.061, 0.408, 0.256, 0.008)
  }
  // Tabby forehead stripes
  body.box('#b84c12', 0, 0.48, 0.18, 0.022, 0.052, 0.03)
  body.box('#b84c12', -0.04, 0.47, 0.17, 0.018, 0.042, 0.03)
  body.box('#b84c12', 0.04, 0.47, 0.17, 0.018, 0.042, 0.03)
  const catBody = body.finish(root)

  // Articulated swaying tail
  const tailArt = new Art()
  tailArt.rod('#e8761f', [0, 0, 0], [0, 0.16, -0.18], 0.038, 0.03)
  tailArt.rod('#f49b3f', [0, 0.16, -0.18], [0, 0.34, -0.15], 0.03, 0.022)
  tailArt.orb('#fff1d0', 0, 0.355, -0.145, 0.026)
  const tail = tailArt.finish(root)
  tail.position.set(0, 0.12, -0.18)

  animated(root, 2)
  motions.push((t) => {
    const happy = t < oyenJumpUntil ? Math.abs(sin((oyenJumpUntil - t) * 14)) * 0.28 : 0
    root.position.y = y + happy
    catBody.scale.set(1, 1 + 0.032 * sin(t * 2.6), 1)
    tail.rotation.z = 0.28 * sin(t * 3.1)
    tail.rotation.x = 0.12 * cos(t * 2.2)
  })

  const trigger = () => {
    oyenJumpUntil = currentClock + 1.35
    triggerBurst(x, y + 0.55, z, 'gold', 22)
    ambience.playCatMeow()
    studio.discoverEgg('oyen')
  }
  const hit = makeHitProxy(x, y + 0.35, z, 1.05, 'oyen')
  targets.push({ id: 'oyen', mesh: hit, x, y: y + 0.35, z, radius: 1.05, onInteract: trigger })
}

function buildSataySecret() {
  // Aligns right over the glowing Satay grill in Pasar Malam (i=2 -> x=-26.614, z=0.347)
  const x = -26.614
  const y = 2.25
  const z = 0.35
  const trigger = () => {
    triggerBurst(x, y + 0.25, z, 'ember', 32)
    ambience.playSataySizzle()
    studio.discoverEgg('satay')
  }
  const hit = makeHitProxy(x, y, z, 1.65, 'satay')
  targets.push({ id: 'satay', mesh: hit, x, y, z, radius: 1.65, onInteract: trigger })
}

function buildKingfisher() {
  const perchX = 8.95
  const perchZ = bank(perchX) + 1.46
  const perchY = 1.62
  const root = new T.Group()
  root.position.set(perchX, perchY, perchZ)
  scene.add(root)

  const bird = new Art()
  // Iridescent Malayan Kingfisher (Raja Udang)
  bird.orb('#0c96a8', 0, 0.18, 0, 0.11, 0.13, 0.18) // turquoise back
  bird.orb('#e86d24', 0, 0.13, 0.05, 0.095, 0.1, 0.12) // copper chest
  bird.orb('#07b7c4', 0, 0.31, 0.08, 0.092, 0.09, 0.1) // turquoise crown
  bird.rod('#1f1a1c', [0, 0.3, 0.15], [0, 0.27, 0.38], 0.025, 0.005) // long spear bill
  bird.orb(dark, -0.055, 0.32, 0.13, 0.015)
  bird.orb(dark, 0.055, 0.32, 0.13, 0.015)
  bird.gem('#0d5f78', 0, 0.13, -0.22, 0.06, 0.025, 0.16, 0.25) // tail
  bird.using(lights, () => {
    bird.orb('#6cf8ff', 0, 0.22, -0.04, 0.045, 0.03, 0.08) // subtle iridescent sheen
  })
  bird.finish(root)

  // Animated flapping wings
  const wings: T.Group[] = []
  for (const s of [-1, 1]) {
    const wg = new Art()
    wg.face('#0c8ea6', [0, 0, 0.06], [s * 0.36, 0.04, -0.04], [s * 0.28, -0.02, -0.18], [0, 0, -0.12], '#29e2e0')
    const w = wg.finish(root)
    w.position.set(s * 0.08, 0.2, 0)
    wings.push(w)
  }

  animated(root, 2)
  motions.push((t) => {
    const swoopT = t - kingfisherSwoopStart
    if (swoopT >= 0 && swoopT < 3.6) {
      const u = swoopT / 3.6
      const arc = sin(u * PI)
      const ang = u * PI * 2
      root.position.set(
        perchX + sin(ang) * 3.8,
        perchY + arc * 1.9 + sin(t * 9) * 0.12,
        perchZ + (1 - cos(ang)) * 1.9,
      )
      root.rotation.y = Math.atan2(cos(ang) * 3.8, sin(ang) * 1.9)
      const flap = sin(t * 28) * 0.72
      wings[0].rotation.z = flap
      wings[1].rotation.z = -flap
    } else {
      root.position.set(perchX, perchY + 0.025 * sin(t * 3.4), perchZ)
      root.rotation.y = 0.4 + 0.45 * sin(t * 0.9)
      wings[0].rotation.z = -0.35 + 0.04 * sin(t * 3.4)
      wings[1].rotation.z = 0.35 - 0.04 * sin(t * 3.4)
    }
  })

  const trigger = () => {
    kingfisherSwoopStart = currentClock
    triggerBurst(perchX, perchY + 0.3, perchZ, 'ripple', 24)
    ambience.playKingfisher()
    studio.discoverEgg('kingfisher')
  }
  const hit = makeHitProxy(perchX, perchY + 0.2, perchZ, 1.15, 'kingfisher')
  targets.push({ id: 'kingfisher', mesh: hit, x: perchX, y: perchY + 0.2, z: perchZ, radius: 1.15, onInteract: trigger })
}

function buildKompangSecret() {
  const x = 25.15
  const y = 2.0
  const z = 2.63
  const trigger = () => {
    kompangBoostFn?.(4.2)
    triggerBurst(x, y + 0.7, z, 'petal', 34)
    ambience.playKompangBurst()
    studio.discoverEgg('kompang')
  }
  const hit = makeHitProxy(x, y, z, 2.2, 'kompang')
  targets.push({ id: 'kompang', mesh: hit, x, y, z, radius: 2.2, onInteract: trigger })
}

function buildWauBulan() {
  const root = new T.Group()
  scene.add(root)
  const g = new Art()

  // Ornate Malaysian Wau Bulan (Crescent Moon Kite)
  // Spine & bamboo bow
  g.rod(brass, [0, -1.25, 0], [0, 1.18, 0], 0.032)
  g.rod(brass, [-1.55, 0.32, 0], [1.55, 0.32, 0], 0.028)

  // Sweeping batik upper wings (crimson, teal, gold, cream)
  for (const s of [-1, 1]) {
    g.face(red, [0, 0.95, 0], [s * 0.95, 0.72, 0.02], [s * 1.62, 0.38, 0.04], [s * 0.45, 0.14, 0], '#f29e2e')
    g.face(teal, [0, 0.56, 0.015], [s * 0.78, 0.52, 0.03], [s * 1.24, 0.36, 0.05], [s * 0.35, 0.22, 0.015], '#39b8a8')
    // Lower crescent moon tail (Bulan)
    g.face('#f0a828', [0, -0.35, 0], [s * 0.52, -0.45, 0.02], [s * 1.08, -0.92, 0.04], [s * 0.32, -1.08, 0.01], red)
    g.face(cream, [0, -0.58, 0.02], [s * 0.42, -0.66, 0.03], [s * 0.76, -0.96, 0.04], [0, -0.98, 0.02])
    // Wingtip gold tassels
    g.rod(brass, [s * 1.58, 0.36, 0.04], [s * 1.68, -0.25, 0.06], 0.018)
    g.orb(cream, s * 1.68, -0.28, 0.06, 0.055)
  }
  // Luminous golden batik heart motif
  g.using(lights, () => {
    g.orb('#ffe27a', 0, 0.42, 0.05, 0.24, 0.24, 0.06)
    g.orb('#ff9d3b', 0, -0.78, 0.05, 0.18, 0.15, 0.05)
  })
  glow(g, 0, 0.3, 0.18, 3.2)
  g.finish(root, false)

  // Flowing tail ribbons
  const ribbonArt = new Art()
  ribbonArt.face('#ffcf5c', [-0.08, 0, 0], [0.08, 0, 0], [0.16, -1.5, 0.22], [-0.04, -1.5, 0.22], red)
  const ribbon = ribbonArt.finish(root, false)
  ribbon.position.set(0, -1.12, 0)

  animated(root, 2)
  root.scale.setScalar(0.95)

  // Dynamic hitbox attached to Wau Bulan
  const hit = new T.Mesh(
    new T.SphereGeometry(2.1, 8, 6),
    new T.MeshBasicMaterial({ visible: false }),
  )
  hit.userData.eggId = 'wau'
  root.add(hit)

  motions.push((t) => {
    currentClock = t
    const grand = t < wauGrandFlightUntil
    const x = grand
      ? 52 - ((wauGrandFlightUntil - t) / 14) * 108 + 54 * Math.sin(t * 0.25) * 0.08
      : 51.8 + 4.4 * sin(t * 0.34)
    const y = grand ? 10.6 + 1.5 * sin(t * 1.4) : 10.2 + 0.85 * sin(t * 0.72)
    const z = grand ? 3.5 + 2.2 * cos(t * 0.7) : -1.2 + 1.6 * cos(t * 0.42)
    root.position.set(x, y, z)
    root.rotation.set(0.18 + 0.08 * sin(t * 1.3), -0.25 + 0.18 * cos(t * 0.5), 0.15 * sin(t * 0.85))
    ribbon.rotation.z = 0.22 * sin(t * 3.8)
    ribbon.rotation.x = 0.18 * cos(t * 2.9)
    const targetEntry = targets.find((tg) => tg.id === 'wau')
    if (targetEntry) {
      targetEntry.x = x
      targetEntry.y = y
      targetEntry.z = z
    }
  })

  const trigger = () => {
    wauGrandFlightUntil = currentClock + 14
    triggerBurst(root.position.x, root.position.y, root.position.z, 'gold', 34)
    ambience.playWauShimmer()
    studio.discoverEgg('wau')
  }
  targets.push({ id: 'wau', mesh: hit, x: 51.8, y: 10.2, z: -1.2, radius: 2.2, onInteract: trigger })
}

function buildBiawak() {
  // Iconic Biawak Sungai Melaka (water monitor lizard!) gliding lazily along the river wall
  const root = new T.Group()
  scene.add(root)
  const g = new Art()
  // Olive-charcoal patterned torso & snout
  g.orb('#3b4a33', 0, 0.08, 0, 0.42, 0.12, 0.18)
  g.orb('#4d5e3d', 0.36, 0.1, 0, 0.2, 0.09, 0.11) // neck & head
  g.rod('#384730', [0.46, 0.1, 0], [0.68, 0.09, 0], 0.072, 0.032) // snout
  g.orb('#d9c25b', 0.5, 0.14, 0.055, 0.018) // golden eye
  g.orb('#d9c25b', 0.5, 0.14, -0.055, 0.018)
  // Yellowish Malaysian monitor spots along the back
  for (let i = -2; i <= 2; i++) {
    g.orb('#9ea457', i * 0.14, 0.175, 0.05, 0.032, 0.018, 0.032)
    g.orb('#9ea457', i * 0.14, 0.175, -0.05, 0.032, 0.018, 0.032)
  }
  // Paddling limbs
  for (const sx of [-0.2, 0.22]) {
    for (const sz of [-1, 1]) {
      g.rod('#36432e', [sx, 0.06, sz * 0.12], [sx - 0.06, 0.03, sz * 0.32], 0.042, 0.025)
    }
  }
  g.finish(root, false)

  // Sinuous swimming tail
  const tail1 = new Art()
  tail1.rod('#3b4a33', [0, 0, 0], [-0.55, 0.01, 0], 0.09, 0.048)
  const tailA = tail1.finish(root, false)
  tailA.position.set(-0.36, 0.07, 0)

  const tail2 = new Art()
  tail2.rod('#465638', [0, 0, 0], [-0.52, 0.01, 0], 0.046, 0.014)
  const tailB = tail2.finish(tailA, false)
  tailB.position.set(-0.52, 0, 0)

  animated(root, 2)
  root.scale.setScalar(1.08)

  motions.push((t) => {
    const phase = t * 0.18
    const bx = -8 + sin(phase) * 14
    const dir = cos(phase) >= 0 ? 1 : -1
    const bz = bank(bx) + 1.55 + 0.35 * sin(t * 0.45)
    root.position.set(bx, 0.03 + 0.015 * sin(t * 2.8), bz)
    root.rotation.y = dir > 0 ? 0.08 * sin(t * 1.6) : PI + 0.08 * sin(t * 1.6)
    tailA.rotation.y = 0.28 * sin(t * 3.8)
    tailB.rotation.y = 0.38 * sin(t * 3.8 - 0.9)
  })
}

export function initEasterEggs() {
  if (built) return
  built = true
  buildOyenCat()
  buildSataySecret()
  buildKingfisher()
  buildKompangSecret()
  buildWauBulan()
  buildBiawak()
}

export function getEggHitMeshes(): T.Object3D[] {
  return targets.map((t) => t.mesh)
}

export function triggerEasterEggById(id: EasterEggId) {
  const found = targets.find((t) => t.id === id)
  found?.onInteract()
}

// Gentle proximity zoom discovery so curious explorers zooming closely into details also discover secrets
const proxCooldown = new Map<EasterEggId, number>()
export function checkProximityDiscovery(camX: number, zoom: number, day: number, t: number) {
  currentClock = t
  if (zoom < 1.82) return
  for (const tg of targets) {
    if (studio.discovered.has(tg.id)) continue
    if (tg.id === 'wau') continue // Wau is discovered via click, WAU code, or seal 3x
    const dist = Math.abs(camX - tg.x)
    const limit = tg.id === 'satay' ? 2.4 : 2.8
    const nightGate = tg.id === 'satay' ? day >= 0.35 : true
    if (dist < limit && nightGate) {
      const prev = proxCooldown.get(tg.id) ?? 0
      if (prev === 0) {
        proxCooldown.set(tg.id, t)
      } else if (t - prev > 1.1) {
        tg.onInteract()
        proxCooldown.delete(tg.id)
      }
    } else {
      proxCooldown.delete(tg.id)
    }
  }
}
