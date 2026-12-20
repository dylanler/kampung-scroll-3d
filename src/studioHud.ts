import { EASTER_EGGS, MOOD_ORDER, MOOD_PRESETS, studio, type EasterEggDef } from './studioState'
import { ambience } from './sound'
import { capturePostcard } from './render'
import { triggerEasterEggById } from './easterEggs'

interface StudioHudHooks {
  syncDay: (d: number) => void
  jumpToX: (x: number) => void
}

let toastTimer = 0

export function initStudioHud(hooks: StudioHudHooks) {
  const root = document.querySelector<HTMLElement>('#scroll')!
  const tools = document.querySelector<HTMLElement>('.tools')!

  // 1. Subtle minimal corner Studio button matching the repo's exact circular enamel styling
  const studioBtn = document.createElement('button')
  studioBtn.id = 'studio-toggle'
  studioBtn.title = 'Studio Director & Photo Mode (F2)'
  studioBtn.setAttribute('aria-label', 'Studio Director & Photo Mode (F2)')
  studioBtn.setAttribute('aria-pressed', 'false')
  studioBtn.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-width="1.75" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h10m4 0h2M4 12h4m4 0h8M4 17h12m4 0h0"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="17" r="2"/></svg>`
  tools.appendChild(studioBtn)

  // 2. Hidden-by-default Studio Director Drawer + Photo Mode Restore Pill + Easter Egg Toast
  root.insertAdjacentHTML(
    'beforeend',
    `
<aside id="studio-panel" class="studio-panel" aria-label="Studio Director Controls" hidden>
  <div class="studio-head">
    <div>
      <div class="studio-kicker">Studio Nusantara Director</div>
      <h2>Melaka Atmospheric Suite</h2>
    </div>
    <button id="studio-close" class="studio-icon-btn" aria-label="Close Studio Panel" title="Close (F2)">✕</button>
  </div>

  <section class="studio-section">
    <div class="studio-label">Cinematic Mood Preset</div>
    <div class="studio-moods">
      ${MOOD_ORDER.map(
        (id) =>
          `<button class="mood-btn" data-mood="${id}"><strong>${MOOD_PRESETS[id].name}</strong><span>${MOOD_PRESETS[id].subtitle}</span></button>`,
      ).join('')}
    </div>
  </section>

  <section class="studio-section studio-sliders">
    <label class="studio-slider-row">
      <span>Exposure <b id="val-exposure">1.04</b></span>
      <input id="sl-exposure" type="range" min="0.72" max="1.45" step="0.01" value="${studio.exposure}"/>
    </label>
    <label class="studio-slider-row">
      <span>Atmosphere & Glow <b id="val-atmo">100%</b></span>
      <input id="sl-atmo" type="range" min="0.2" max="1.5" step="0.02" value="${studio.atmosphere}"/>
    </label>
    <label class="studio-slider-row">
      <span>Camera Feel & Glide <b id="val-feel">1.0×</b></span>
      <input id="sl-feel" type="range" min="0.4" max="1.8" step="0.05" value="${studio.feel}"/>
    </label>
    <label class="studio-slider-row">
      <span>Soundscape Volume <b id="val-vol">78%</b></span>
      <input id="sl-vol" type="range" min="0" max="1" step="0.02" value="${studio.volume}"/>
    </label>
  </section>

  <section class="studio-section studio-actions">
    <button id="btn-cruise" class="studio-pill" aria-pressed="false">▶ River Cruise (Space)</button>
    <button id="btn-photo" class="studio-pill" aria-pressed="false">◎ Photo Mode (P)</button>
    <button id="btn-shot" class="studio-pill">⤓ Postcard PNG</button>
  </section>

  <section class="studio-section">
    <div class="studio-label-row">
      <span class="studio-label">Melaka Secrets Discovered</span>
      <span id="egg-counter" class="egg-badge">0 / ${EASTER_EGGS.length}</span>
    </div>
    <ul id="egg-list" class="egg-list"></ul>
  </section>

  <div class="studio-perf" id="studio-perf-bar">60 FPS · 16.6ms · DPR 1.0 · ultra</div>
</aside>

<button id="photo-exit" class="photo-exit" hidden>Exit Photo Mode (P)</button>
<div id="egg-toast" class="egg-toast" role="status" aria-live="polite" hidden></div>
`,
  )

  const panel = document.querySelector<HTMLElement>('#studio-panel')!
  const closeBtn = document.querySelector<HTMLButtonElement>('#studio-close')!
  const moodBtns = [...document.querySelectorAll<HTMLButtonElement>('.mood-btn')]
  const slExposure = document.querySelector<HTMLInputElement>('#sl-exposure')!
  const slAtmo = document.querySelector<HTMLInputElement>('#sl-atmo')!
  const slFeel = document.querySelector<HTMLInputElement>('#sl-feel')!
  const slVol = document.querySelector<HTMLInputElement>('#sl-vol')!
  const valExposure = document.querySelector<HTMLElement>('#val-exposure')!
  const valAtmo = document.querySelector<HTMLElement>('#val-atmo')!
  const valFeel = document.querySelector<HTMLElement>('#val-feel')!
  const valVol = document.querySelector<HTMLElement>('#val-vol')!
  const btnCruise = document.querySelector<HTMLButtonElement>('#btn-cruise')!
  const btnPhoto = document.querySelector<HTMLButtonElement>('#btn-photo')!
  const btnShot = document.querySelector<HTMLButtonElement>('#btn-shot')!
  const photoExit = document.querySelector<HTMLButtonElement>('#photo-exit')!
  const eggCounter = document.querySelector<HTMLElement>('#egg-counter')!
  const eggList = document.querySelector<HTMLElement>('#egg-list')!
  const eggToast = document.querySelector<HTMLElement>('#egg-toast')!
  const perfBar = document.querySelector<HTMLElement>('#studio-perf-bar')!

  function renderPanelState() {
    panel.hidden = !studio.panelOpen || studio.photoMode
    studioBtn.setAttribute('aria-pressed', String(studio.panelOpen))
    root.classList.toggle('photo-mode', studio.photoMode)
    photoExit.hidden = !studio.photoMode

    moodBtns.forEach((b) => b.classList.toggle('active', b.dataset.mood === studio.mood))
    slExposure.value = String(studio.exposure)
    valExposure.textContent = studio.exposure.toFixed(2)
    slAtmo.value = String(studio.atmosphere)
    valAtmo.textContent = `${Math.round(studio.atmosphere * 100)}%`
    slFeel.value = String(studio.feel)
    valFeel.textContent = `${studio.feel.toFixed(1)}×`
    slVol.value = String(studio.volume)
    valVol.textContent = `${Math.round(studio.volume * 100)}%`

    btnCruise.setAttribute('aria-pressed', String(studio.autoCruise))
    btnCruise.textContent = studio.autoCruise ? '❚❚ Pause Cruise (Space)' : '▶ River Cruise (Space)'
    btnPhoto.setAttribute('aria-pressed', String(studio.photoMode))

    const foundCount = studio.getEggCount()
    eggCounter.textContent = `${foundCount} / ${EASTER_EGGS.length}`
    eggList.innerHTML = EASTER_EGGS.map((egg) => {
      const found = studio.discovered.has(egg.id)
      return `<li class="${found ? 'found' : ''}" data-egg-x="${egg.chapterX}">
        <span class="egg-dot">${found ? '✦' : '◇'}</span>
        <div>
          <strong>${found ? egg.title : 'Undiscovered Secret'}</strong>
          <small>${found ? egg.lore : egg.hint}</small>
        </div>
      </li>`
    }).join('')
  }

  function showEggToast(egg: EasterEggDef, newlyFound: boolean, total: number) {
    eggToast.innerHTML = `
      <span class="toast-seal">✦</span>
      <div>
        <div class="toast-kicker">${newlyFound ? `Secret Discovered · ${total}/${EASTER_EGGS.length}` : `Heritage Keepsake · ${total}/${EASTER_EGGS.length}`}</div>
        <strong>${egg.title}</strong>
        <p>${egg.lore}</p>
      </div>
    `
    eggToast.hidden = false
    eggToast.classList.add('show')
    if (newlyFound) ambience.playDiscoveryChime()
    window.clearTimeout(toastTimer)
    toastTimer = window.setTimeout(() => {
      eggToast.classList.remove('show')
      window.setTimeout(() => {
        if (!eggToast.classList.contains('show')) eggToast.hidden = true
      }, 360)
    }, 4600)
  }

  studio.onChange(renderPanelState)
  studio.onEgg(showEggToast)

  // Button & slider bindings
  function togglePanel() {
    studio.photoMode = false
    studio.panelOpen = !studio.panelOpen
    studio.notify(false)
  }
  function togglePhotoMode(force?: boolean) {
    studio.photoMode = force !== undefined ? force : !studio.photoMode
    studio.notify(false)
  }

  studioBtn.addEventListener('click', togglePanel)
  closeBtn.addEventListener('click', () => {
    studio.panelOpen = false
    studio.notify(false)
  })
  photoExit.addEventListener('click', () => togglePhotoMode(false))

  moodBtns.forEach((b) =>
    b.addEventListener('click', () => {
      const id = b.dataset.mood as keyof typeof MOOD_PRESETS
      if (MOOD_PRESETS[id]) studio.setMood(id, hooks.syncDay)
    }),
  )

  slExposure.addEventListener('input', () => {
    studio.exposure = slExposure.valueAsNumber
    studio.notify(false)
  })
  slAtmo.addEventListener('input', () => {
    studio.atmosphere = slAtmo.valueAsNumber
    studio.notify(true)
  })
  slFeel.addEventListener('input', () => {
    studio.feel = slFeel.valueAsNumber
    studio.notify(false)
  })
  slVol.addEventListener('input', () => {
    studio.volume = slVol.valueAsNumber
    ambience.setVolume(studio.volume)
    studio.notify(false)
  })

  btnCruise.addEventListener('click', () => {
    studio.autoCruise = !studio.autoCruise
    studio.notify(false)
  })
  btnPhoto.addEventListener('click', () => togglePhotoMode())
  btnShot.addEventListener('click', () => {
    const wasOpen = studio.panelOpen
    studio.panelOpen = false
    studio.photoMode = true
    studio.notify(false)
    requestAnimationFrame(() => {
      capturePostcard(`hikayat-melaka-${studio.mood}.png`)
      studio.photoMode = false
      studio.panelOpen = wasOpen
      studio.notify(false)
    })
  })

  // Clicking an egg item in the journal glides camera smoothly to that chapter area
  eggList.addEventListener('click', (e) => {
    const li = (e.target as HTMLElement).closest<HTMLElement>('li[data-egg-x]')
    if (!li) return
    const xVal = Number(li.dataset.eggX)
    if (!Number.isNaN(xVal)) hooks.jumpToX(xVal)
  })

  // Secret Easter Egg #5 alternate trigger: tap the heritage seal 3 times!
  const seal = document.querySelector<HTMLElement>('.brand img')
  if (seal) {
    seal.style.pointerEvents = 'auto'
    seal.style.cursor = 'pointer'
    let sealTaps = 0
    let sealTimer = 0
    seal.addEventListener('click', () => {
      sealTaps++
      window.clearTimeout(sealTimer)
      if (sealTaps >= 3) {
        sealTaps = 0
        triggerEasterEggById('wau')
      } else {
        sealTimer = window.setTimeout(() => {
          sealTaps = 0
        }, 1200)
      }
    })
  }

  // Hotkeys: F2 (Studio Panel), P / H (Photo Mode), Space (Auto-Cruise), K (Kompang), W-A-U secret code
  let secretBuf = ''
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey) return
    if (e.key === 'F2') {
      e.preventDefault()
      togglePanel()
      return
    }
    if (e.target instanceof HTMLInputElement) return
    if (e.key === 'p' || e.key === 'P' || e.key === 'h' || e.key === 'H') {
      e.preventDefault()
      togglePhotoMode()
      return
    }
    if (e.key === 'Escape' && (studio.photoMode || studio.panelOpen)) {
      studio.photoMode = false
      studio.panelOpen = false
      studio.notify(false)
      return
    }
    if (e.code === 'Space') {
      e.preventDefault()
      studio.autoCruise = !studio.autoCruise
      studio.notify(false)
      return
    }
    if (e.key === 'k' || e.key === 'K') {
      triggerEasterEggById('kompang')
      return
    }
    if (e.key.length === 1 && /[a-z]/i.test(e.key)) {
      secretBuf = (secretBuf + e.key.toLowerCase()).slice(-5)
      if (secretBuf.endsWith('wau')) {
        secretBuf = ''
        triggerEasterEggById('wau')
      }
    }
  })

  // Live telemetry readout inside Studio panel (~2 Hz only when visible)
  window.setInterval(() => {
    if (panel.hidden) return
    const p = window.__STUDIO_PERF__
    if (!p) return
    perfBar.textContent = `${p.fps} FPS · ${p.frameMs}ms · ${p.drawCalls} draws · ${Math.round(p.triangles / 1000)}k tris · DPR ${p.dpr} · ${p.qualityTier}`
  }, 500)

  renderPanelState()
}
