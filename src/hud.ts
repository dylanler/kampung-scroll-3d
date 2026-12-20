import '@fontsource-variable/dm-sans'
import '@fontsource-variable/fraunces/standard.css'
import './style.css'
import { clamp } from './art'
import { ambience } from './sound'
import { studio, type EasterEggId } from './studioState'
import { raycastWorld } from './render'
import { triggerEasterEggById } from './easterEggs'
import { triggerBurst } from './atmosphere'
import { sampans } from './life'

const icon = (content: string, view = '0 0 24 24') =>
  `<svg viewBox="${view}" aria-hidden="true" stroke="currentColor" stroke-width="1.75" fill="none" stroke-linecap="round" stroke-linejoin="round">${content}</svg>`
const path = (d: string) => icon(`<path d="${d}"/>`)
const art = (d: string) => icon(`<path stroke-width="1.65" d="${d}"/>`, '0 0 36 32')
const chapters = [
  [
    'Jeti Sampan',
    'Jeti Sampan & Nelayan',
    art(
      'M2 16q16 6 32-1l-5 7q-10 4-21 0Zm6 1 3-8h13l4 8M11 9q4 3 3 9m5-9 2 9m3-16 6 6M27 5l-9 15M4 26q3 2 7 0 4 2 7 0 4 2 7 0 3 2 7 0',
    ),
  ],
  [
    'Pasar Malam',
    'Pasar Malam & Satay Corner',
    art(
      'M4 12 8 4h20l4 8v2q-4 5-7 0-4 5-7 0-4 5-7 0-4 5-7 0zm7 0 2-8m5 8V4m7 8-2-8M7 17v10h22V17M5 21h26m-21 6v2m16-2v2M11 18h3m6 0h4',
    ),
  ],
  [
    'Lorong Peranakan',
    'Lorong Peranakan Shophouses',
    art(
      'M2 28h32M5 28V9l6-4 7 4 7-4 6 4v19M3 9h30M5 19h26M18 9v19M8 16v-4h2v4zm5 0v-4h2v4zm8 0v-4h2v4zm5 0v-4h2v4zM8 28v-4q3-5 6 0v4m8 0v-4q3-5 6 0v4M5 6h2m22 0h2',
    ),
  ],
  [
    'Kenduri Kampung',
    'Kenduri Kampung & Kompang',
    art(
      'M2 16 15 4l13 12M6 14v11h18v-9m-18 4h18M8 25v4m14-4v4m-12-4-2 4m7-4-2 4m-4-2h5m5-19h8l7 9H26m5 0v8h-7m5 0v4M9 17l6-6 6 6M12 7l-4-4m10 4 4-4M10 20v5m4-5v5m5-5v5',
    ),
  ],
  [
    'Kopitiam',
    'Kopitiam & River Bridge',
    art('M5 9h21v5q0 9-10 9T5 14zM26 11q7-2 6 3t-8 5M3 25h27l-6 3H9zm7-19q-2-1 0-4m6 4q-2-1 0-4m6 4q-2-1 0-4'),
  ],
]
const clockIcons = [
  icon(
    '<circle fill="#f6bd50" cx="12" cy="12" r="5"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2m0-16-2 2M4 20l2-2"/>',
  ),
  icon(
    '<path fill="#e97c37" d="M5 15a7 7 0 0 1 14 0"/><path d="M12 2v3M2 8l2 2m18-2-2 2M2 15h20m-17 4h14m-10 3h6"/>',
  ),
  icon('<path fill="#748392" d="M20 16A9 9 0 0 1 8 4a9 9 0 1 0 12 12Z"/><path d="M17 3v6m-3-3h6m1 4v2m-1-1h2"/>'),
]
const speaker = 'M11 4 6 9H3v6h3l5 5z'
const soundOff = path(speaker + ' M16 10l5 5m0-5-5 5')
const soundOn = path(speaker + ' M15 8q4 4 0 8m3-11q7 7 0 14')
const expand = path('M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5')
const collapse = path('M9 4v5H4m11-5v5h5m0 6h-5v5m-6 0v-5H4')
const dragIcon = path(
  'M8 13V7a1.5 1.5 0 0 1 3 0v5-8a1.5 1.5 0 0 1 3 0v8-6a1.5 1.5 0 0 1 3 0v6-3a1.5 1.5 0 0 1 3 0v6c0 8-9 8-12 5l-5-6q-1-3 2-2l3 2',
)
const wheelIcon = icon('<rect x="5" y="2" width="14" height="20" rx="7"/><path d="M12 6v5"/>')
const endIcon = icon('<path stroke-width="1.3" d="m4 12 8-6 8 6-8 6zM8 12h8m-14 0h2m16 0h4"/>')
const times = ['Pagi', 'Senja', 'Malam']
const get = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!
const btn = (id: string, label: string, glyph: string) =>
  `<button id="${id}" aria-label="${label}" title="${label}">${glyph}</button>`

get('#scroll').insertAdjacentHTML(
  'beforeend',
  `
<div id="wash"></div>
<header>
 <div class="brand">
  <img alt="" width="60" height="60" src="/seal.svg"/>
  <div><h1>Hikayat Sungai Melaka</h1><div class="subtitle"><i></i>Living 3D Scroll<i></i></div></div>
 </div>
 <div class="tools">
  <div class="clock enamel">
   <div class="line"><div id="bead"></div></div>
   ${times.map((time, i) => `<div class="time">${clockIcons[i]}<span>${time}</span></div>`).join('')}
   <input type="range" id="sunlight" aria-label="Time of day, Pagi to Malam" min="0" max="1" step=".005" value=".5"/>
  </div>
  ${btn('sound', 'Enable sound', soundOff)}
  ${btn('screen', 'Enter fullscreen', expand)}
 </div>
</header>
<div class="zoom enamel">
 ${btn('closer', 'Zoom in', path('M4 12h16M12 4v16'))}
 <b></b>
 ${btn('further', 'Zoom out', path('M4 12h16'))}
</div>
<footer>
 <nav aria-label="River chapters">
  <div class="rail">
    ${endIcon}<div class="thread"><div class="travel"></div>
    ${chapters.map((_, i) => `<em style="left:${25 * i}%"></em>`).join('')}
    <div class="pin"></div></div>${endIcon}
    <input id="position" aria-label="Scroll along the river" type="range" min="-54" max="54" step=".025" value="0"/>
  </div>
  <div class="locations">
    ${chapters.map(([name, label, picture], i) => `<button data-index="${i}" aria-label="${label}" title="${label}">${picture}<span>${name}</span></button>`).join('')}
  </div>
 </nav>
 <div class="hints">
   <span>${dragIcon} Drag to pan</span><i></i><span>${wheelIcon} Scroll to zoom</span><i></i><span><kbd>A</kbd><kbd>D</kbd> Navigate</span>
 </div>
 <div class="touch">Swipe to pan <i></i> Pinch to zoom</div>
</footer>
<div class="sr" role="status"></div>
`,
)
const sound = get('#sound'),
  screen = get('#screen'),
  timeline = get<HTMLInputElement>('#position'),
  sunlight = get<HTMLInputElement>('#sunlight')
const clock = get('.clock'),
  rail = get('.rail')
const canvas = get('#world')
const locations = [...document.querySelectorAll<HTMLButtonElement>('.locations button')]
const markers = [...document.querySelectorAll<HTMLElement>('.time')]
export const state = { x: 0, zoom: 1, day: 0.5 }
const target = { ...state }
const keys = new Set<string>()
let active = -1,
  velocity = 0,
  previous = 0,
  cruiseDir = 1
export function syncDayTarget(d: number) {
  target.day = clamp(d, 0, 1)
  sunlight.valueAsNumber = target.day
  updateUI()
}
export function jumpToX(xVal: number) {
  studio.autoCruise = false
  velocity = 0
  target.x = clamp(xVal, -54, 54)
  target.zoom = 1.45
  studio.notify(false)
}
function label(btn: HTMLElement, title: string) {
  btn.title = title
  btn.setAttribute('aria-label', title)
}
sound.addEventListener('click', async () => {
  const enabled = await ambience.toggle()
  sound.innerHTML = enabled ? soundOn : soundOff
  sound.setAttribute('aria-pressed', String(enabled))
  label(sound, enabled ? 'Mute sound' : 'Enable sound')
})
if (!document.fullscreenEnabled) screen.hidden = true
screen.addEventListener('click', async () => {
  if (document.fullscreenElement) await document.exitFullscreen()
  else await document.documentElement.requestFullscreen()
})
document.addEventListener('fullscreenchange', () => {
  const on = !!document.fullscreenElement
  screen.innerHTML = on ? collapse : expand
  label(screen, on ? 'Exit fullscreen' : 'Enter fullscreen')
})
function changeZoom(delta: number) {
  target.zoom = clamp(target.zoom * Math.exp(delta), 0.81, 2.83)
}
get('#closer').onclick = () => changeZoom(0.243)
get('#further').onclick = () => changeZoom(-0.243)
function jump(i: number) {
  studio.autoCruise = false
  velocity = 0
  target.x = i * 27 - 54
  target.zoom = 1
  ambience.playChapterCue(i)
  studio.notify(false)
}
locations.forEach((button, i) => button.addEventListener('click', () => jump(i)))
timeline.oninput = () => {
  target.x = state.x = timeline.valueAsNumber
  velocity = 0
  updateUI()
}
sunlight.oninput = () => {
  const v = sunlight.valueAsNumber
  target.day = v < 0.046 ? 0 : v > 0.954 ? 1 : Math.abs(v - 0.5) < 0.044 ? 0.5 : v
  updateUI()
}
sunlight.onchange = () => {
  sunlight.valueAsNumber = target.day
}
function updateUI() {
  get('#scroll').classList.toggle('night', target.day > 0.789)
  get('#scroll').classList.toggle('morning', target.day < 0.269)
  const i = Math.round((state.x + 54) / 27),
    clockIndex = Math.round(target.day * 2)
  if (active !== i) {
    active = i
    locations.forEach((b, j) => b.setAttribute('aria-current', j === i ? 'location' : 'false'))
    get('.sr').textContent = chapters[i][1]
    timeline.setAttribute('aria-valuetext', chapters[i][1])
  }
  markers.forEach((m, j) => m.classList.toggle('selected', clockIndex === j))
  sunlight.setAttribute('aria-valuetext', times[clockIndex])
  clock.style.setProperty('--clock', target.day * 100 + '%')
  rail.style.setProperty('--travel', ((state.x + 54) / 108) * 100 + '%')
  timeline.valueAsNumber = state.x
  get<HTMLButtonElement>('#closer').disabled = target.zoom >= 2.83
  get<HTMLButtonElement>('#further').disabled = target.zoom <= 0.81
}
const pointers = new Map<number, { x: number; y: number }>()
let downX = 0,
  downY = 0,
  movedDist = 0,
  tapPointerId = -1
function pinch() {
  const [a, b] = [...pointers.values()]
  return Math.hypot(a.x - b.x, a.y - b.y)
}
canvas.onpointerdown = (e) => {
  if (e.button !== 0) return
  void ambience.unlockIfEnabled()
  canvas.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
  if (pointers.size === 1) {
    downX = e.clientX
    downY = e.clientY
    movedDist = 0
    tapPointerId = e.pointerId
  } else {
    tapPointerId = -1
  }
  velocity = 0
  target.x = state.x
  previous = e.timeStamp
  canvas.classList.add('dragging')
}
canvas.onpointermove = (e) => {
  const pt = pointers.get(e.pointerId)
  if (!pt) return
  if (e.pointerId === tapPointerId) {
    movedDist = Math.max(movedDist, Math.hypot(e.clientX - downX, e.clientY - downY))
  }
  const multi = pointers.size > 1,
    dist = multi ? pinch() : 1
  const dx = ((pt.x - e.clientX) * 25.924) / innerHeight / state.zoom
  pt.x = e.clientX
  pt.y = e.clientY
  if (multi) {
    if (dist > 4 && pinch() > 4) changeZoom(Math.log(pinch() / dist))
  } else {
    if (movedDist > 5 && studio.autoCruise) {
      studio.autoCruise = false
      studio.notify(false)
    }
    target.x = state.x = clamp(state.x + dx, -54, 54)
    velocity = 0.6 * velocity + 0.4 * clamp((dx * 1000) / Math.max(10, e.timeStamp - previous), -36, 36)
    previous = e.timeStamp
    updateUI()
  }
}
canvas.onlostpointercapture = (e) => {
  const wasTap = e.pointerId === tapPointerId && movedDist < 7 && pointers.size === 1
  pointers.delete(e.pointerId)
  if (e.timeStamp - previous > 128 || pointers.size) velocity = 0
  if (!pointers.size) canvas.classList.remove('dragging')
  if (wasTap) {
    const hit = raycastWorld(e.clientX, e.clientY)
    if (hit?.kind === 'egg') {
      triggerEasterEggById(hit.id as EasterEggId)
    } else if (hit?.kind === 'water') {
      let boatHit = false
      for (const s of sampans) {
        const d = Math.hypot(s.root.position.x - hit.point.x, s.root.position.z - hit.point.z)
        if (d < 4.1) {
          s.boostUntil = performance.now() / 1000 + 3.0
          boatHit = true
        }
      }
      if (boatHit) {
        ambience.playBoatBell()
        triggerBurst(hit.point.x, 0.25, hit.point.z, 'ripple', 20)
      } else {
        triggerBurst(hit.point.x, 0.14, hit.point.z, 'ripple', 10)
      }
    }
  }
}
canvas.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault()
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
      target.x = clamp(target.x + (e.deltaX * 0.028) / state.zoom, -54, 54)
      velocity = 0
    } else changeZoom(-clamp(e.deltaY * (e.deltaMode ? 0.049 : 0.00128), -0.26, 0.26))
  },
  { passive: false },
)
canvas.ondblclick = () => {
  target.zoom = target.zoom > 1.5 ? 1 : 2.2
}
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey) return
  if (e.target instanceof HTMLInputElement && e.key.startsWith('Arrow')) return
  if (e.key === '+' || e.key === '=') changeZoom(0.155)
  if (e.key === '-') changeZoom(-0.155)
  if (e.key === '0') target.zoom = 1
  if (e.key >= '1' && e.key <= '5' && e.key.length === 1) jump(Number(e.key) - 1)
  if (!e.repeat && ['ArrowLeft', 'KeyA', 'ArrowRight', 'KeyD'].includes(e.code)) {
    velocity = 0
    const dir = e.code === 'KeyD' || e.code === 'ArrowRight' ? 1 : -1
    target.x = clamp(state.x + (dir * 1.1) / state.zoom, -54, 54)
  }
  keys.add(e.code)
})
window.addEventListener('keyup', (e) => keys.delete(e.code))
window.addEventListener('blur', () => keys.clear())
export function controls(dt: number) {
  const feel = studio.feel
  if (!pointers.size) {
    const dir = Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft'))
    if (dir) {
      velocity = 0
      if (studio.autoCruise) {
        studio.autoCruise = false
        studio.notify(false)
      }
    }
    if (studio.autoCruise) {
      target.x += dt * 3.1 * feel * cruiseDir
      if (target.x >= 53.6) {
        target.x = 53.6
        cruiseDir = -1
      } else if (target.x <= -53.6) {
        target.x = -53.6
        cruiseDir = 1
      }
    } else {
      target.x = clamp(target.x + dt * (velocity + (dir * 12 * feel) / state.zoom), -54, 54)
      velocity *= Math.exp(-dt * (6.6 / Math.sqrt(feel)))
      if (Math.abs(velocity) < 0.02) velocity = 0
    }
  }
  const before = state.x
  for (const key of ['x', 'zoom', 'day'] as const) {
    const factor = key === 'x' ? 5.72 * feel : 10.45
    state[key] += (target[key] - state[key]) * (1 - Math.exp(-dt * factor))
    if (Math.abs(target[key] - state[key]) < 0.00065) state[key] = target[key]
  }
  if (before !== state.x || state.zoom !== target.zoom) updateUI()
  ambience.mix(state.x, state.day)
}
updateUI()
