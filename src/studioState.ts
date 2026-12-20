export type MoodId = 'senja' | 'subuh' | 'malam' | 'monsun'

export interface MoodPreset {
  id: MoodId
  name: string
  subtitle: string
  day: number
  exposure: number
  fogScale: number
  wetness: number
  rain: number
  fireflies: number
  shafts: number
  rimStrength: number
  bloomScale: number
  tint: [number, number, number]
}

export const MOOD_PRESETS: Record<MoodId, MoodPreset> = {
  senja: {
    id: 'senja',
    name: 'Senja Emas',
    subtitle: 'Golden Melaka Dusk',
    day: 0.5,
    exposure: 1.04,
    fogScale: 1.0,
    wetness: 0.24,
    rain: 0,
    fireflies: 0.45,
    shafts: 1.0,
    rimStrength: 0.52,
    bloomScale: 1.05,
    tint: [1.03, 0.99, 0.95],
  },
  subuh: {
    id: 'subuh',
    name: 'Subuh Embun',
    subtitle: 'Misty Straits Dawn',
    day: 0.08,
    exposure: 1.02,
    fogScale: 0.88,
    wetness: 0.34,
    rain: 0,
    fireflies: 0.12,
    shafts: 0.85,
    rimStrength: 0.44,
    bloomScale: 0.85,
    tint: [0.97, 1.02, 1.04],
  },
  malam: {
    id: 'malam',
    name: 'Malam Tanglung',
    subtitle: 'Lantern Festival Night',
    day: 0.96,
    exposure: 1.12,
    fogScale: 1.08,
    wetness: 0.3,
    rain: 0,
    fireflies: 1.0,
    shafts: 0.22,
    rimStrength: 0.62,
    bloomScale: 1.45,
    tint: [0.97, 0.98, 1.06],
  },
  monsun: {
    id: 'monsun',
    name: 'Ribut Monsun',
    subtitle: 'Monsoon River Squall',
    day: 0.64,
    exposure: 0.98,
    fogScale: 0.72,
    wetness: 0.95,
    rain: 1.0,
    fireflies: 0.15,
    shafts: 0.18,
    rimStrength: 0.68,
    bloomScale: 1.15,
    tint: [0.89, 0.98, 1.05],
  },
}

export const MOOD_ORDER: MoodId[] = ['senja', 'subuh', 'malam', 'monsun']

export type EasterEggId = 'oyen' | 'satay' | 'kingfisher' | 'kompang' | 'wau'

export interface EasterEggDef {
  id: EasterEggId
  title: string
  lore: string
  hint: string
  chapterX: number
}

export const EASTER_EGGS: EasterEggDef[] = [
  {
    id: 'oyen',
    title: 'Oyen si Kucing Jeti',
    lore: 'The orange kampung cat guarding the ikan bilis basket on Jeti Nelayan.',
    hint: 'Spot an orange whisker lounging near Jeti Sampan.',
    chapterX: -54,
  },
  {
    id: 'satay',
    title: 'Rahsia Kuah Kacang',
    lore: 'Charcoal embers stoked high at Abang Satay’s Pasar Malam stall since 1962.',
    hint: 'Tap the glowing charcoal grill at Pasar Malam.',
    chapterX: -27,
  },
  {
    id: 'kingfisher',
    title: 'Raja Udang Sungai Melaka',
    lore: 'An iridescent Malayan kingfisher skimming the emerald tide by Lorong Peranakan.',
    hint: 'Find a turquoise jewel perched on the Peranakan timber deck.',
    chapterX: 8.5,
  },
  {
    id: 'kompang',
    title: 'Paluan Kompang Diraja',
    lore: 'A joyful kenduri kompang roll welcoming guests beneath the bunga manggar.',
    hint: 'Join the drummers at Kenduri Kampung (or press K).',
    chapterX: 27,
  },
  {
    id: 'wau',
    title: 'Wau Bulan Nusantara',
    lore: 'A luminous crescent moon-kite soaring above the kopitiam bridge on Straits winds.',
    hint: 'Tap the moon-kite over Kopitiam, type WAU, or tap the heritage seal 3×.',
    chapterX: 52,
  },
]

const STORAGE_KEY = 'hikayat_melaka_eggs_v1'

function loadDiscovered(): Set<EasterEggId> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return new Set()
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return new Set()
    const valid = new Set<EasterEggId>(EASTER_EGGS.map((e) => e.id))
    return new Set(parsed.filter((id): id is EasterEggId => typeof id === 'string' && valid.has(id as EasterEggId)))
  } catch {
    return new Set()
  }
}

function saveDiscovered(set: Set<EasterEggId>) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify([...set]))
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export interface StudioPerfSnapshot {
  fps: number
  frameMs: number
  drawCalls: number
  triangles: number
  geometries: number
  textures: number
  dpr: number
  qualityTier: 'ultra' | 'high' | 'balanced' | 'performance'
  easterEggsFound: number
  mood: MoodId
}

declare global {
  interface Window {
    __STUDIO_PERF__?: StudioPerfSnapshot
  }
}

type Listener = () => void
type EggListener = (egg: EasterEggDef, newlyFound: boolean, totalFound: number) => void

const listeners = new Set<Listener>()
const eggListeners = new Set<EggListener>()

export const studio = {
  mood: 'senja' as MoodId,
  exposure: 1.04,
  atmosphere: 1.0,
  feel: 1.0,
  volume: 0.78,
  autoCruise: false,
  photoMode: false,
  panelOpen: false,
  sceneVersion: 1,
  discovered: loadDiscovered(),
  onChange(fn: Listener) {
    listeners.add(fn)
    return () => listeners.delete(fn)
  },
  onEgg(fn: EggListener) {
    eggListeners.add(fn)
    return () => eggListeners.delete(fn)
  },
  notify(invalidatePlate = false) {
    if (invalidatePlate) this.sceneVersion++
    for (const fn of listeners) fn()
  },
  setMood(id: MoodId, syncDay?: (d: number) => void) {
    const preset = MOOD_PRESETS[id]
    this.mood = id
    this.exposure = preset.exposure
    syncDay?.(preset.day)
    this.notify(true)
  },
  discoverEgg(id: EasterEggId): boolean {
    const def = EASTER_EGGS.find((e) => e.id === id)
    if (!def) return false
    const newlyFound = !this.discovered.has(id)
    if (newlyFound) {
      this.discovered.add(id)
      saveDiscovered(this.discovered)
    }
    for (const fn of eggListeners) fn(def, newlyFound, this.discovered.size)
    this.notify(false)
    return newlyFound
  },
  getEggCount() {
    return this.discovered.size
  },
}
