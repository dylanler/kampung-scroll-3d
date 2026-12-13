import { controls, state } from './hud'
import { world } from './town'
import { render } from './render'

world()
let last = 0,
  clock = 0
function frame(now: number) {
  const elapsed = last && !document.hidden ? (now - last) / 1000 : 0
  last = now
  const dt = Math.min(0.12, elapsed)
  clock += dt
  controls(Math.min(elapsed, 0.52))
  render(state.x, state.zoom, state.day, clock, dt)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
