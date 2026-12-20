import * as T from 'three'
import { scene, animated, bank, rand, sin, cos, PI, TAU, clamp } from './art'
import { MOOD_PRESETS, studio } from './studioState'

// Zero-GC scratch objects for all atmospheric updates
const _m4 = new T.Matrix4()
const _pos = new T.Vector3()
const _quat = new T.Quaternion()
const _scale = new T.Vector3()
const _euler = new T.Euler()
const _col = new T.Color()

// 1. Tropical Sun Motes + Bioluminescent Riverbank Fireflies (Kelip-kelip)
const MOTE_COUNT = 340
const moteGeo = new T.BufferGeometry()
const motePos = new Float32Array(MOTE_COUNT * 3)
const moteSeed = new Float32Array(MOTE_COUNT * 3)
for (let i = 0; i < MOTE_COUNT; i++) {
  const x = rand(-74, 74)
  const isFirefly = i % 2 === 0
  const z = isFirefly ? bank(x) + rand(-3.5, 4.2) : rand(-4.5, 13.5)
  const y = isFirefly ? rand(1.15, 6.2) : rand(1.8, 10.5)
  motePos[i * 3] = x
  motePos[i * 3 + 1] = y
  motePos[i * 3 + 2] = z
  moteSeed[i * 3] = rand(0, TAU) // phase
  moteSeed[i * 3 + 1] = rand(0.6, 1.55) // size/speed
  moteSeed[i * 3 + 2] = isFirefly ? 1 : 0 // type: 1=firefly, 0=sun mote
}
moteGeo.setAttribute('position', new T.BufferAttribute(motePos, 3))
moteGeo.setAttribute('aSeed', new T.BufferAttribute(moteSeed, 3))

const moteUniforms = {
  uTime: { value: 0 },
  uNight: { value: 0 },
  uFirefly: { value: 0.45 },
  uAtmo: { value: 1.0 },
  uRain: { value: 0 },
  uPixelRatio: { value: 1 },
}

const moteMat = new T.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  blending: T.AdditiveBlending,
  uniforms: moteUniforms,
  vertexShader: `
    attribute vec3 aSeed;
    uniform float uTime, uNight, uFirefly, uAtmo, uRain, uPixelRatio;
    varying float vAlpha;
    varying vec3 vColor;
    void main() {
      float phase = aSeed.x;
      float spd = aSeed.y;
      float kind = aSeed.z;
      vec3 p = position;
      p.x += sin(uTime * 0.42 * spd + phase) * (0.45 + 0.55 * kind);
      p.y += sin(uTime * 0.78 * spd + phase * 1.7) * (0.28 + 0.34 * kind);
      p.z += cos(uTime * 0.51 * spd + phase * 1.3) * 0.35;

      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      gl_Position = projectionMatrix * mv;

      float pulse = 0.5 + 0.5 * sin(uTime * (2.2 * spd) + phase * 3.1);
      float fireflyVis = kind * (0.25 + 0.95 * uFirefly) * (0.35 + 0.65 * pulse * pulse) * (1.0 - 0.75 * uRain);
      float moteVis = (1.0 - kind) * (1.0 - 0.72 * uNight) * (1.0 - 0.8 * uRain) * (0.45 + 0.55 * pulse);

      vAlpha = clamp((fireflyVis * 0.85 + moteVis * 0.42) * uAtmo, 0.0, 1.0);
      vColor = mix(vec3(1.0, 0.86, 0.54), vec3(0.76, 1.0, 0.42), kind * (0.45 + 0.55 * uNight));

      float sz = (kind > 0.5 ? 24.0 : 18.0) * spd * uPixelRatio;
      gl_PointSize = clamp(sz / max(1.0, -mv.z * 0.14), 2.0, 18.0);
    }
  `,
  fragmentShader: `
    varying float vAlpha;
    varying vec3 vColor;
    void main() {
      vec2 d = gl_PointCoord - 0.5;
      float r2 = dot(d, d);
      if (r2 > 0.25) discard;
      float core = exp(-r2 * 22.0);
      float halo = smoothstep(0.25, 0.0, r2) * 0.45;
      gl_FragColor = vec4(vColor * (1.1 + core * 0.8), (core + halo) * vAlpha);
    }
  `,
})
const motePoints = new T.Points(moteGeo, moteMat)
motePoints.frustumCulled = false

// 2. Monsoon Rain Curtain (InstancedMesh following camera X, zero GC)
const RAIN_COUNT = 260
const rainGeo = new T.BoxGeometry(0.022, 1.18, 0.022)
const rainMat = new T.MeshBasicMaterial({
  color: 0xd8f0ff,
  transparent: true,
  opacity: 0,
  depthWrite: false,
  blending: T.AdditiveBlending,
})
const rainMesh = new T.InstancedMesh(rainGeo, rainMat, RAIN_COUNT)
rainMesh.frustumCulled = false
const rainX = new Float32Array(RAIN_COUNT)
const rainY = new Float32Array(RAIN_COUNT)
const rainZ = new Float32Array(RAIN_COUNT)
const rainSpeed = new Float32Array(RAIN_COUNT)
for (let i = 0; i < RAIN_COUNT; i++) {
  rainX[i] = rand(-28, 28)
  rainY[i] = rand(0, 20)
  rainZ[i] = rand(-6, 22)
  rainSpeed[i] = rand(18, 29)
}

// 3. Drifting River Pelita / Lotus Lanterns glowing warmly along Sungai Melaka
const PELITA_COUNT = 14
const pelitaGeo = new T.SphereGeometry(0.14, 8, 6)
const pelitaMat = new T.MeshBasicMaterial({
  color: 0xffb347,
  transparent: true,
  opacity: 0.9,
})
const pelitaMesh = new T.InstancedMesh(pelitaGeo, pelitaMat, PELITA_COUNT)
pelitaMesh.frustumCulled = false
const pelitaHaloGeo = new T.PlaneGeometry(0.85, 0.85)
const pelitaHaloCanvas = document.createElement('canvas')
pelitaHaloCanvas.width = 64
pelitaHaloCanvas.height = 64
{
  const ctx = pelitaHaloCanvas.getContext('2d')!
  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  grad.addColorStop(0, 'rgba(255,215,120,0.95)')
  grad.addColorStop(0.4, 'rgba(255,140,40,0.38)')
  grad.addColorStop(1, 'rgba(255,100,20,0)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 64, 64)
}
const pelitaHaloTex = new T.CanvasTexture(pelitaHaloCanvas)
const pelitaHaloMat = new T.MeshBasicMaterial({
  map: pelitaHaloTex,
  transparent: true,
  depthWrite: false,
  blending: T.AdditiveBlending,
  side: T.DoubleSide,
  opacity: 0.65,
})
const pelitaHaloMesh = new T.InstancedMesh(pelitaHaloGeo, pelitaHaloMat, PELITA_COUNT)
pelitaHaloMesh.frustumCulled = false

const pelitaBaseX = new Float32Array(PELITA_COUNT)
const pelitaZ = new Float32Array(PELITA_COUNT)
const pelitaPhase = new Float32Array(PELITA_COUNT)
const pelitaSpd = new Float32Array(PELITA_COUNT)
for (let i = 0; i < PELITA_COUNT; i++) {
  pelitaBaseX[i] = -68 + (i / PELITA_COUNT) * 136 + rand(-3, 3)
  pelitaZ[i] = rand(7.6, 13.8)
  pelitaPhase[i] = rand(0, TAU)
  pelitaSpd[i] = rand(0.32, 0.56)
}

// 4. Pooled Celebration / Ember / Petal / Ripple Burst Particles (zero GC)
const BURST_POOL = 96
const burstGeo = new T.OctahedronGeometry(0.11, 0)
const burstMat = new T.MeshBasicMaterial({
  color: 0xffffff,
  transparent: true,
  opacity: 0.95,
  depthWrite: false,
})
const burstMesh = new T.InstancedMesh(burstGeo, burstMat, BURST_POOL)
burstMesh.frustumCulled = false
const bx = new Float32Array(BURST_POOL)
const by = new Float32Array(BURST_POOL)
const bz = new Float32Array(BURST_POOL)
const bvx = new Float32Array(BURST_POOL)
const bvy = new Float32Array(BURST_POOL)
const bvz = new Float32Array(BURST_POOL)
const blife = new Float32Array(BURST_POOL)
const bmax = new Float32Array(BURST_POOL)
const bgrav = new Float32Array(BURST_POOL)
let burstCursor = 0

export type BurstStyle = 'ember' | 'petal' | 'gold' | 'ripple'

const EMBER_COLORS = [0xff5518, 0xff9d2e, 0xffe46b]
const PETAL_COLORS = [0xf2385a, 0xff85a1, 0xffd166, 0xfff3c4]
const GOLD_COLORS = [0xffdf73, 0xffae33, 0xfff6cc, 0x52e0c4]
const RIPPLE_COLORS = [0x88ffe8, 0xfff2b8, 0x54d4c6]

export function triggerBurst(x: number, y: number, z: number, style: BurstStyle, count = 24) {
  const palette =
    style === 'ember'
      ? EMBER_COLORS
      : style === 'petal'
        ? PETAL_COLORS
        : style === 'ripple'
          ? RIPPLE_COLORS
          : GOLD_COLORS
  for (let i = 0; i < count; i++) {
    const idx = burstCursor % BURST_POOL
    burstCursor++
    const angle = (i / count) * TAU + rand(-0.3, 0.3)
    const speed =
      style === 'ripple' ? rand(1.1, 2.4) : style === 'ember' ? rand(0.6, 1.8) : rand(1.2, 3.3)
    bx[idx] = x + rand(-0.35, 0.35)
    by[idx] = y + rand(-0.1, 0.3)
    bz[idx] = z + rand(-0.35, 0.35)
    bvx[idx] = cos(angle) * speed
    bvy[idx] =
      style === 'ripple'
        ? rand(0.35, 0.9)
        : style === 'ember'
          ? rand(2.2, 4.6)
          : style === 'petal'
            ? rand(2.4, 4.8)
            : rand(1.8, 4.2)
    bvz[idx] = sin(angle) * speed
    bmax[idx] = style === 'petal' ? rand(1.8, 3.1) : rand(0.95, 1.95)
    blife[idx] = bmax[idx]
    bgrav[idx] = style === 'ember' ? -0.6 : style === 'petal' ? 1.85 : 3.4
    _col.setHex(palette[i % palette.length])
    burstMesh.setColorAt(idx, _col)
  }
  if (burstMesh.instanceColor) burstMesh.instanceColor.needsUpdate = true
}

let initialized = false
export function initAtmosphere() {
  if (initialized) return
  initialized = true
  animated(motePoints, 2)
  animated(rainMesh, 2)
  animated(pelitaMesh, 2)
  animated(pelitaHaloMesh, 2)
  animated(burstMesh, 2)
  scene.add(motePoints, rainMesh, pelitaMesh, pelitaHaloMesh, burstMesh)
  // Hide burst instances initially
  _scale.setScalar(0)
  _m4.compose(_pos.set(0, -50, 0), _quat, _scale)
  for (let i = 0; i < BURST_POOL; i++) {
    burstMesh.setMatrixAt(i, _m4)
    _col.setHex(0xffdf73)
    burstMesh.setColorAt(i, _col)
  }
  burstMesh.instanceMatrix.needsUpdate = true
  if (burstMesh.instanceColor) burstMesh.instanceColor.needsUpdate = true
}

export function updateAtmosphere(camX: number, tod: number, t: number, dt: number, dpr: number) {
  if (!initialized) initAtmosphere()
  const preset = MOOD_PRESETS[studio.mood]
  const moon = clamp(tod * 2 - 1)
  const atmo = studio.atmosphere

  // Update sun motes & fireflies
  moteUniforms.uTime.value = t
  moteUniforms.uNight.value = moon
  moteUniforms.uFirefly.value = clamp(preset.fireflies * 0.65 + moon * 0.85, 0, 1.4)
  moteUniforms.uAtmo.value = atmo
  moteUniforms.uRain.value = preset.rain
  moteUniforms.uPixelRatio.value = dpr

  // Update Monsoon Rain Curtain
  const rainVis = preset.rain * clamp(atmo, 0.2, 1.5)
  rainMesh.visible = rainVis > 0.02
  if (rainMesh.visible) {
    rainMat.opacity = clamp(0.32 * rainVis, 0, 0.52)
    _euler.set(0, 0, -0.19)
    _quat.setFromEuler(_euler)
    _scale.set(1, 0.85 + 0.35 * rainVis, 1)
    for (let i = 0; i < RAIN_COUNT; i++) {
      rainY[i] -= rainSpeed[i] * dt
      rainX[i] -= 3.6 * dt
      if (rainY[i] < 0) {
        rainY[i] = 19.5 + (i % 5) * 0.6
        rainX[i] = ((i * 7.31) % 56) - 28
      }
      _pos.set(camX + rainX[i], rainY[i], rainZ[i])
      _m4.compose(_pos, _quat, _scale)
      rainMesh.setMatrixAt(i, _m4)
    }
    rainMesh.instanceMatrix.needsUpdate = true
  }

  // Update Floating River Pelita Lanterns (radiant at dusk & night)
  const pelitaGlow = clamp((tod - 0.28) * 1.65, 0, 1) * clamp(atmo, 0.25, 1.5)
  pelitaMesh.visible = pelitaGlow > 0.03
  pelitaHaloMesh.visible = pelitaMesh.visible
  if (pelitaMesh.visible) {
    pelitaMat.opacity = clamp(0.28 + pelitaGlow * 0.72, 0, 1)
    pelitaHaloMat.opacity = clamp(pelitaGlow * 0.68, 0, 0.88)
    _euler.set(-PI / 2, 0, 0)
    _quat.setFromEuler(_euler)
    for (let i = 0; i < PELITA_COUNT; i++) {
      const x = ((pelitaBaseX[i] + t * pelitaSpd[i] + 74) % 148) - 74
      const ph = pelitaPhase[i]
      const z = pelitaZ[i] + 0.38 * sin(t * 0.35 + ph)
      const bob = 0.09 + 0.03 * sin(t * 2.1 + ph)
      const flicker = 0.88 + 0.14 * sin(t * 5.8 + ph * 2.1)
      _pos.set(x, bob, z)
      _scale.set(1.0 * flicker, 0.78 * flicker, 1.0 * flicker)
      _m4.compose(_pos, _quat, _scale)
      pelitaMesh.setMatrixAt(i, _m4)

      _pos.set(x, 0.05, z)
      _scale.setScalar((0.95 + 0.45 * moon) * flicker)
      _m4.compose(_pos, _quat, _scale)
      pelitaHaloMesh.setMatrixAt(i, _m4)
    }
    pelitaMesh.instanceMatrix.needsUpdate = true
    pelitaHaloMesh.instanceMatrix.needsUpdate = true
  }

  // Update Pooled Burst Particles
  let anyActive = false
  for (let i = 0; i < BURST_POOL; i++) {
    if (blife[i] > 0) {
      anyActive = true
      blife[i] -= dt
      if (blife[i] <= 0) {
        blife[i] = 0
        _scale.setScalar(0)
        _m4.compose(_pos.set(0, -50, 0), _quat, _scale)
        burstMesh.setMatrixAt(i, _m4)
      } else {
        bvy[i] -= bgrav[i] * dt
        bvx[i] *= 1 - 0.8 * dt
        bvz[i] *= 1 - 0.8 * dt
        bx[i] += bvx[i] * dt
        by[i] += bvy[i] * dt
        bz[i] += bvz[i] * dt
        const k = clamp(blife[i] / bmax[i])
        _pos.set(bx[i], by[i], bz[i])
        _euler.set(t * 3.1 + i, t * 2.3 + i * 0.7, t * 1.9)
        _quat.setFromEuler(_euler)
        _scale.setScalar(0.45 + 0.95 * sin(k * PI))
        _m4.compose(_pos, _quat, _scale)
        burstMesh.setMatrixAt(i, _m4)
      }
    }
  }
  burstMesh.visible = anyActive
  if (anyActive) burstMesh.instanceMatrix.needsUpdate = true
}

export function disposeAtmosphere() {
  moteGeo.dispose()
  moteMat.dispose()
  rainGeo.dispose()
  rainMat.dispose()
  pelitaGeo.dispose()
  pelitaMat.dispose()
  pelitaHaloGeo.dispose()
  pelitaHaloTex.dispose()
  pelitaHaloMat.dispose()
  burstGeo.dispose()
  burstMat.dispose()
}
