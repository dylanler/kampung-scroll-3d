import { rand, clamp } from './art'
import { MOOD_PRESETS, studio } from './studioState'

let audio: AudioContext | null = null
let master: GainNode | null = null
let limiter: DynamicsCompressorNode | null = null
let wetSend: GainNode | null = null
let sizzle: GainNode | null = null
let sizzlePan: StereoPannerNode | null = null
let river: GainNode | null = null
let cicada: GainNode | null = null
let rainGain: GainNode | null = null
let kompangPan: StereoPannerNode | null = null
let cupPan: StereoPannerNode | null = null

let on = false
let hidden = false
let userVolume = studio.volume
let x = 0
let day = 0.5
let beat = 0
let nextBeat = 0
let birdTime = 0
let cupTime = 0
let thunderTime = 0
let kompangBoostUntil = 0
let schedulerId = 0

function makeNoiseBuffer(ctx: AudioContext, seconds = 6, pink = false) {
  const len = Math.floor(ctx.sampleRate * seconds)
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  let b0 = 0,
    b1 = 0,
    b2 = 0
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1
    if (pink) {
      b0 = 0.99765 * b0 + white * 0.099046
      b1 = 0.963 * b1 + white * 0.2965164
      b2 = 0.57 * b2 + white * 1.0526913
      data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.18
    } else {
      data[i] = white
    }
  }
  return buffer
}

function noiseBed(
  ctx: AudioContext,
  dest: AudioNode,
  type: BiquadFilterType,
  frequency: number,
  q: number,
  level: number,
  pink = false,
) {
  const source = ctx.createBufferSource()
  const filter = ctx.createBiquadFilter()
  const gain = ctx.createGain()
  source.buffer = makeNoiseBuffer(ctx, 6, pink)
  source.loop = true
  filter.type = type
  filter.frequency.value = frequency
  filter.Q.value = q
  gain.gain.value = level
  source.connect(filter).connect(gain).connect(dest)
  source.start()
  return gain
}

function tone(
  start: number,
  from: number,
  to: number,
  length: number,
  volume: number,
  wave: OscillatorType = 'sine',
  dest?: AudioNode,
  sendReverb = false,
) {
  if (!audio || !limiter) return
  const osc = audio.createOscillator()
  const gain = audio.createGain()
  osc.type = wave
  osc.frequency.setValueAtTime(Math.max(20, from), start)
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), start + length * 0.78)
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.linearRampToValueAtTime(volume, start + Math.min(0.012, length * 0.15))
  gain.gain.exponentialRampToValueAtTime(0.00008, start + length)
  const target = dest ?? limiter
  osc.connect(gain).connect(target)
  if (sendReverb && wetSend) gain.connect(wetSend)
  osc.start(start)
  osc.stop(start + length + 0.02)
}

function ensureContext() {
  if (audio) return audio
  audio = new AudioContext()

  // Warm studio master bus: EQ -> Limiter -> Master Gain -> Destination
  const warmLow = audio.createBiquadFilter()
  warmLow.type = 'lowshelf'
  warmLow.frequency.value = 180
  warmLow.gain.value = 2.4

  const airHigh = audio.createBiquadFilter()
  airHigh.type = 'highshelf'
  airHigh.frequency.value = 5200
  airHigh.gain.value = -1.8

  limiter = audio.createDynamicsCompressor()
  limiter.threshold.value = -14
  limiter.knee.value = 18
  limiter.ratio.value = 4.5
  limiter.attack.value = 0.006
  limiter.release.value = 0.18

  master = audio.createGain()
  master.gain.value = 0

  // Subtle stereo riverfront feedback-delay ambience
  wetSend = audio.createGain()
  wetSend.gain.value = 0.28
  const delayL = audio.createDelay(0.6)
  const delayR = audio.createDelay(0.6)
  delayL.delayTime.value = 0.19
  delayR.delayTime.value = 0.27
  const fbL = audio.createGain()
  const fbR = audio.createGain()
  fbL.gain.value = 0.32
  fbR.gain.value = 0.3
  const damp = audio.createBiquadFilter()
  damp.type = 'lowpass'
  damp.frequency.value = 2100
  const wetPanL = audio.createStereoPanner()
  const wetPanR = audio.createStereoPanner()
  wetPanL.pan.value = -0.58
  wetPanR.pan.value = 0.58

  wetSend.connect(damp)
  damp.connect(delayL)
  damp.connect(delayR)
  delayL.connect(fbL).connect(delayR)
  delayR.connect(fbR).connect(delayL)
  delayL.connect(wetPanL).connect(limiter)
  delayR.connect(wetPanR).connect(limiter)

  limiter.connect(warmLow).connect(airHigh).connect(master).connect(audio.destination)

  // Spatial buses for iconic river landmarks
  kompangPan = audio.createStereoPanner()
  kompangPan.connect(limiter)
  cupPan = audio.createStereoPanner()
  cupPan.connect(limiter)
  sizzlePan = audio.createStereoPanner()
  sizzlePan.connect(limiter)

  // Layered Malaysian riverfront environmental beds
  river = noiseBed(audio, limiter, 'lowpass', 520, 0.72, 0.11, true)
  noiseBed(audio, limiter, 'bandpass', 1550, 0.9, 0.012, true)
  sizzle = noiseBed(audio, sizzlePan, 'highpass', 3450, 0.75, 0, false)
  cicada = noiseBed(audio, limiter, 'bandpass', 4850, 5.2, 0.004, false)
  rainGain = noiseBed(audio, limiter, 'bandpass', 1950, 0.55, 0, true)

  schedulerId = window.setInterval(schedule, 140)
  return audio
}

function updateMasterGain() {
  if (!audio || !master) return
  const target = on && !hidden ? clamp(userVolume, 0, 1) * 0.85 : 0
  master.gain.setTargetAtTime(target, audio.currentTime, 0.11)
}

function panFor(landmarkX: number) {
  return clamp((landmarkX - x) / 28, -0.82, 0.82)
}

function schedule() {
  if (!on || hidden || !audio || !river || !sizzle || !cicada || !rainGain) return
  const now = audio.currentTime
  const near = (pos: number, w: number) => Math.exp(-(((x - pos) / w) ** 2))
  const preset = MOOD_PRESETS[studio.mood]

  if (kompangPan) kompangPan.pan.setTargetAtTime(panFor(27), now, 0.18)
  if (cupPan) cupPan.pan.setTargetAtTime(panFor(52), now, 0.18)
  if (sizzlePan) sizzlePan.pan.setTargetAtTime(panFor(-27), now, 0.18)

  // Kenduri Kompang rhythm + occasional bronze gong pulse
  if (nextBeat < now) nextBeat = now
  const boosted = now < kompangBoostUntil
  const stepSec = boosted ? 0.145 : 0.215
  while (nextBeat < now + 0.3) {
    const n = beat % 16
    const accent = [0, 3, 6, 10, 12].includes(n)
    if (accent || n % 2 === 0 || n === 15) {
      const k = accent ? 1 : 1.72
      const proximity = boosted ? Math.max(0.55, near(27, 20)) : near(27, 13)
      const level = (0.008 + 0.084 * proximity) * (accent ? 1 : 0.5)
      tone(nextBeat, 232 * k, 118 * k, 0.24, level, 'triangle', kompangPan ?? undefined, true)
      tone(nextBeat, 376 * k, 255 * k, 0.11, level * 0.45, 'sine', kompangPan ?? undefined)
      tone(nextBeat, 924, 588, 0.05, level * 0.18, 'sine', kompangPan ?? undefined)
      if (n === 0 && (proximity > 0.2 || boosted)) {
        // Warm Malay bronze gong resonance on bar 1
        tone(nextBeat, 116, 111, 1.35, level * 0.55, 'sine', kompangPan ?? undefined, true)
        tone(nextBeat, 232, 224, 0.65, level * 0.18, 'triangle', kompangPan ?? undefined, true)
      }
    }
    beat++
    nextBeat += stepSec
  }

  // Morning / Senja tropical birdsong & hornbill calls
  if (now > birdTime) {
    const rainQuiet = 1 - preset.rain * 0.78
    const gain = 0.018 * (1 - day * 0.88) * rainQuiet
    if (gain > 0.002) {
      const base = rand(1470, 2260)
      for (let i = 0; i < 4; i++) {
        tone(
          now + i * 0.135,
          base * rand(0.96, 1.42),
          base * (i % 2 ? 0.88 : 1.72),
          0.16,
          gain,
          'sine',
          undefined,
          true,
        )
      }
    }
    birdTime = now + rand(3.2, 8.4)
  }

  // Kopitiam porcelain cup clinks
  if (now > cupTime) {
    const proximity = near(52, 10)
    if (proximity > 0.06) {
      for (const dx of [0, 0.163]) {
        const k = rand(0.94, 1.14)
        for (const f of [1372, 2521, 3711]) {
          tone(now + dx, k * f, k * f, 0.17, 0.015 * proximity, 'sine', cupPan ?? undefined, true)
        }
      }
    }
    cupTime = now + rand(1.7, 5.4)
  }

  // Distant Straits monsoon thunder rumble when Ribut Monsun is active
  if (preset.rain > 0.3 && now > thunderTime) {
    tone(now, rand(58, 76), rand(32, 44), rand(1.8, 3.1), 0.065 * preset.rain, 'sawtooth', undefined, true)
    thunderTime = now + rand(6.5, 13.5)
  }

  // Smooth river lapping, satay sizzle, twilight cicada chorus, and monsoon rain
  river.gain.setTargetAtTime(rand(0.095, 0.155) + preset.rain * 0.05, now, 0.35)
  sizzle.gain.setTargetAtTime(near(-27, 11) * rand(0.028, 0.078) * (1 - preset.rain * 0.45), now, 0.08)
  const cicadaLevel = (0.002 + 0.016 * clamp((day - 0.35) * 1.6)) * (1 - preset.rain * 0.75) * rand(0.75, 1.25)
  cicada.gain.setTargetAtTime(cicadaLevel, now, 0.45)
  rainGain.gain.setTargetAtTime(preset.rain * rand(0.085, 0.125), now, 0.35)

  // Gentle wooden boat hull creak / water droplet
  if (Math.random() < 0.38) {
    tone(now, rand(364, 543), rand(670, 974), 0.082, 0.004, 'sine', undefined, true)
  }
}

document.addEventListener('visibilitychange', () => {
  hidden = document.hidden
  updateMasterGain()
})

// Pelog-inspired Malaysian pentatonic frequencies for chimes & cues
const PELOG = [293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99]

export const ambience = {
  async toggle() {
    const ctx = ensureContext()
    if (ctx.state === 'suspended') await ctx.resume()
    on = !on
    updateMasterGain()
    if (on) schedule()
    return on
  },
  async unlockIfEnabled() {
    if (audio && audio.state === 'suspended' && on) {
      await audio.resume()
    }
  },
  isEnabled() {
    return on
  },
  setVolume(v: number) {
    userVolume = clamp(v, 0, 1)
    updateMasterGain()
  },
  mix(position: number, value: number) {
    x = position
    day = value
  },
  playChapterCue(chapterIdx: number) {
    if (!on || !audio) return
    const now = audio.currentTime
    const f = PELOG[chapterIdx % PELOG.length]
    tone(now, f, f * 1.005, 0.36, 0.045, 'triangle', undefined, true)
    tone(now + 0.06, f * 1.5, f * 1.5, 0.28, 0.024, 'sine', undefined, true)
  },
  playDiscoveryChime() {
    if (!on || !audio) return
    const now = audio.currentTime
    const notes = [392.0, 440.0, 523.25, 659.25, 783.99]
    notes.forEach((freq, idx) => {
      const start = now + idx * 0.085
      tone(start, freq, freq * 1.003, 0.72, 0.068, 'triangle', undefined, true)
      tone(start, freq * 2, freq * 2.004, 0.42, 0.022, 'sine', undefined, true)
    })
  },
  playCatMeow() {
    if (!on || !audio) return
    const now = audio.currentTime
    tone(now, 520, 740, 0.16, 0.055, 'triangle', undefined, true)
    tone(now + 0.14, 740, 460, 0.26, 0.05, 'triangle', undefined, true)
    // Gentle purr rumble
    tone(now + 0.38, 92, 86, 0.45, 0.03, 'sawtooth')
  },
  playSataySizzle() {
    if (!on || !audio) return
    const now = audio.currentTime
    if (sizzle) {
      sizzle.gain.setTargetAtTime(0.16, now, 0.03)
      sizzle.gain.setTargetAtTime(0.05, now + 0.6, 0.2)
    }
    for (let i = 0; i < 6; i++) {
      tone(now + i * 0.045, rand(1800, 3200), rand(900, 1400), 0.04, 0.018, 'square')
    }
  },
  playKingfisher() {
    if (!on || !audio) return
    const now = audio.currentTime
    for (let i = 0; i < 5; i++) {
      tone(now + i * 0.075, 2950 - i * 110, 3680 - i * 90, 0.085, 0.038, 'sine', undefined, true)
    }
  },
  playKompangBurst() {
    if (!on || !audio) return
    const now = audio.currentTime
    kompangBoostUntil = now + 4.2
    // Celebratory gong & roll
    tone(now, 114, 108, 1.8, 0.09, 'sine', kompangPan ?? undefined, true)
    for (let i = 0; i < 6; i++) {
      tone(now + i * 0.08, 260 + (i % 2) * 140, 145, 0.16, 0.07, 'triangle', kompangPan ?? undefined, true)
    }
  },
  playWauShimmer() {
    if (!on || !audio) return
    const now = audio.currentTime
    // Traditional Wau Bulan bamboo hum (dengung) + celestial pelog arpeggio
    tone(now, 146.8, 152, 1.9, 0.055, 'sawtooth', undefined, true)
    const arpeggio = [293.66, 392.0, 523.25, 587.33, 783.99, 1046.5]
    arpeggio.forEach((f, i) => {
      tone(now + i * 0.11, f, f * 1.006, 0.95, 0.055, 'sine', undefined, true)
    })
  },
  playBoatBell() {
    if (!on || !audio) return
    const now = audio.currentTime
    tone(now, 880, 874, 0.58, 0.048, 'sine', undefined, true)
    tone(now, 1760, 1742, 0.32, 0.02, 'triangle', undefined, true)
    tone(now + 0.18, 880, 874, 0.65, 0.042, 'sine', undefined, true)
  },
  dispose() {
    if (schedulerId) window.clearInterval(schedulerId)
    audio?.close()
    audio = null
  },
}
