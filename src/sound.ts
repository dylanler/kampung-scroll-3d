import { rand } from './art'
let audio: AudioContext, master: GainNode, sizzle: GainNode, river: GainNode
let on = false,
  x = 0,
  day = 0.5,
  beat = 0,
  nextBeat = 0,
  birdTime = 0,
  cupTime = 0
function noise(type: BiquadFilterType, frequency: number, level: number) {
  const source = audio.createBufferSource(),
    filter = audio.createBiquadFilter(),
    gain = audio.createGain()
  const buffer = audio.createBuffer(1, audio.sampleRate * 6, audio.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  source.buffer = buffer
  source.loop = true
  filter.type = type
  filter.frequency.value = frequency
  filter.Q.value = 0.73
  source.connect(filter).connect(gain).connect(master)
  gain.gain.value = level
  source.start()
  return gain
}
function tone(start: number, from: number, to: number, length: number, volume: number) {
  const osc = audio.createOscillator(),
    gain = audio.createGain()
  osc.frequency.setValueAtTime(from, start)
  osc.frequency.exponentialRampToValueAtTime(to, start + length * 0.76)
  gain.gain.setValueAtTime(0, start)
  gain.gain.linearRampToValueAtTime(volume, start + 0.007)
  gain.gain.exponentialRampToValueAtTime(0.00001, start + length)
  osc.connect(gain).connect(master)
  osc.start(start)
  osc.stop(start + length)
}
function schedule() {
  if (!on) return
  const now = audio.currentTime,
    near = (pos: number, w: number) => Math.exp(-(((x - pos) / w) ** 2))
  if (nextBeat < now) nextBeat = now
  while (nextBeat < now + 0.31) {
    const n = beat % 16,
      accent = [0, 3, 6, 10, 12].includes(n)
    if (accent || n % 2 === 0 || n === 15) {
      const k = accent ? 1 : 1.72
      const level = (0.009 + 0.078 * near(27, 12)) * (accent ? 1 : 0.5)
      tone(nextBeat, 230 * k, 119 * k, 0.239, level)
      tone(nextBeat, 372 * k, 255 * k, 0.107, level * 0.47)
      tone(nextBeat, 924, 588, 0.048, level * 0.19)
    }
    beat++
    nextBeat += 0.215
  }
  if (now > birdTime) {
    const base = rand(1470, 2220),
      gain = 0.019 * (1 - day * 0.91)
    for (let i = 0; i < 4; i++)
      tone(now + i * 0.137, base * rand(0.96, 1.42), base * (i % 2 ? 0.89 : 1.71), 0.157, gain)
    birdTime = now + rand(3.1, 8.6)
  }
  if (now > cupTime) {
    for (const dx of [0, 0.163]) {
      const k = rand(0.94, 1.14)
      for (const f of [1372, 2521, 3711]) tone(now + dx, k * f, k * f, 0.167, 0.014 * near(52, 9))
    }
    cupTime = now + rand(1.7, 5.84)
  }
  river.gain.setTargetAtTime(rand(0.102, 0.161), now, 0.349)
  sizzle.gain.setTargetAtTime(near(-27, 11) * rand(0.026, 0.074), now, 0.067)
  if (Math.random() < 0.41) tone(now, rand(364, 543), rand(670, 974), 0.082, 0.0042)
}
export const ambience = {
  async toggle() {
    if (!audio) {
      audio = new AudioContext()
      master = audio.createGain()
      master.gain.value = 0
      master.connect(audio.destination)
      river = noise('lowpass', 573, 0.121)
      noise('bandpass', 1687, 0.017)
      sizzle = noise('highpass', 3650, 0)
      window.setInterval(schedule, 146)
    }
    if (audio.state === 'suspended') await audio.resume()
    on = !on
    master.gain.setTargetAtTime(on ? 0.781 : 0, audio.currentTime, 0.119)
    schedule()
    return on
  },
  mix(position: number, value: number) {
    x = position
    day = value
  },
}
