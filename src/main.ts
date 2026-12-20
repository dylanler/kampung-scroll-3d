import { controls, state, syncDayTarget, jumpToX } from './hud'
import { world } from './town'
import { render, disposeRenderer } from './render'
import { initStudioHud } from './studioHud'
import { ambience } from './sound'

world()
initStudioHud({ syncDay: syncDayTarget, jumpToX })

let last = 0
let clock = 0
let rafId = 0

function frame(now: number) {
  const rawElapsed = last && !document.hidden ? (now - last) / 1000 : 0
  last = now
  const dt = Math.min(0.05, Math.max(0, rawElapsed))
  clock += dt
  controls(dt)
  render(state.x, state.zoom, state.day, clock, dt)
  rafId = requestAnimationFrame(frame)
}

rafId = requestAnimationFrame(frame)

window.addEventListener('beforeunload', () => {
  cancelAnimationFrame(rafId)
  disposeRenderer()
  ambience.dispose()
})
