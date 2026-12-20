import * as T from 'three'
import { foreground } from './plants'
import { Reflector } from 'three/addons/objects/Reflector.js'
import {
  scene,
  wind,
  lights,
  windows,
  halos,
  clamp,
  PI,
  sin,
  cos,
  mix,
  motions,
  bank,
  animated,
  lanternPower,
  wetness,
  rimColor,
  rimStrength,
  causticStrength,
  mistColor,
  mistStrength,
} from './art'
import { updateAtmosphere, disposeAtmosphere } from './atmosphere'
import { getEggHitMeshes, checkProximityDiscovery } from './easterEggs'
import { MOOD_PRESETS, studio, type StudioPerfSnapshot } from './studioState'

const canvas = document.querySelector<HTMLCanvasElement>('#world')!
const renderer = new T.WebGLRenderer({
  canvas,
  antialias: false,
  powerPreference: 'high-performance',
  alpha: false,
  preserveDrawingBuffer: false,
})
renderer.outputColorSpace = T.SRGBColorSpace
renderer.toneMapping = T.ACESFilmicToneMapping
renderer.toneMappingExposure = studio.exposure
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFShadowMap
renderer.shadowMap.autoUpdate = false
renderer.info.autoReset = false

// Keep input and audio responsive even when the GPU cannot service every request.
const gl = renderer.getContext() as WebGL2RenderingContext
let fence: WebGLSync | null = null
function busy() {
  if (!fence) return false
  if (gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED) return true
  gl.deleteSync(fence)
  fence = null
  return false
}

// Rebalanced Chiaroscuro 3-Point + Hemisphere Lighting Rig
const skyLight = new T.HemisphereLight(0xffdfc8, 0x2c4b62, 0.92)
const sun = new T.DirectionalLight(0xffb463, 2.55)
sun.castShadow = true
sun.shadow.mapSize.set(2048, 2048)
Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 15, bottom: -15, near: 2, far: 82 })
sun.shadow.camera.updateProjectionMatrix()
sun.shadow.normalBias = 0.025
sun.shadow.bias = -0.00018
sun.shadow.radius = 2.2
// Complementary cool teal-indigo shadow fill for sculptural Black Myth contrast
const fill = new T.DirectionalLight(0x6ea6c4, 0.34)
fill.position.set(11, 8, -14)
scene.add(skyLight, sun, sun.target, fill)
for (const light of [skyLight, sun, fill]) light.layers.enableAll()

const camera = new T.PerspectiveCamera(31, 1, 0.5, 110)
const fog = new T.Fog(0xd89668, 42, 82)
scene.fog = fog

const time = { value: 0 },
  day = { value: 0.5 },
  offset = { value: 0 },
  aspect = { value: 1 },
  night = { value: 0 },
  rainUniform = { value: 0 },
  shaftsUniform = { value: 1.0 },
  stormFlash = { value: 0 },
  atmoUniform = { value: 1.0 }

const water = new Reflector(new T.PlaneGeometry(260, 55), {
  textureWidth: 768,
  textureHeight: 384,
  multisample: 0,
  clipBias: 0.001,
})
water.rotation.x = -PI / 2
water.position.z = 19
const river = water.material as T.ShaderMaterial
Object.assign(river.uniforms, {
  time,
  day,
  night,
  rain: rainUniform,
  lanternPower,
  camPos: { value: new T.Vector3() },
})
river.vertexShader =
  'varying vec3 vWorld;\n' +
  river.vertexShader.replace('#include <logdepthbuf_vertex>', 'vWorld = (modelMatrix*vec4(position,1.)).xyz;')

const noise = `
float hash(vec2 p){
 vec3 v=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);
}
float noise(vec2 p){
 vec2 f=fract(p),i=floor(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
`

river.fragmentShader = `
uniform sampler2D tDiffuse;
uniform float time, day, night, rain, lanternPower;
uniform vec3 camPos;
varying vec3 vWorld;
varying vec4 vUv;
${noise}
void main(){
 vec2 p=vWorld.xz;
 float chop = 1.0 + rain * 0.85;
 vec2 q=p*vec2(.95,4.1);
 float a=noise(q+vec2(time*.54*chop,time*.52*chop));
 float b=noise(q*2.85+vec2(-time*.39*chop,time*.76*chop));
 float c=noise(q*.34+time*.14);
 float wave=a*.44+b*.29+c*.27;

 // Subtle perturbed surface normal for realistic Fresnel grazing reflection
 vec3 wNorm = normalize(vec3((a - 0.5) * 0.14 * chop, 1.0, (b - 0.5) * 0.22 * chop));
 vec3 vDir = normalize(camPos - vWorld);
 float fresnel = pow(1.0 - clamp(dot(vDir, wNorm), 0.0, 1.0), 2.8);

 vec2 uv=vUv.xy/vUv.w;
 vec2 bend=vec2((b*.4+a*.6-.5)*(.017 + rain * .012),(wave-.5)*(.095 + rain * .035));
 vec3 reflection=texture2D(tDiffuse, clamp(uv+bend, 0.002, 0.998)).rgb;

 float bankZ=5.+1.15*sin(p.x*.142+.25)+.54*sin(p.x*.27);
 float dist=p.y-bankZ;
 float shallows=smoothstep(0.,3.4,dist+wave-.5);
 // Contact darkening right beside the heritage masonry river wall
 float wallAO = smoothstep(0.0, 1.45, dist);

 // Deep Sungai Melaka emerald-jade palette (rich, grounded, never swimming-pool cyan)
 vec3 base=mix(vec3(.006,.068,.076),vec3(.014,.132,.138),shallows);
 base=mix(base,vec3(.004,.024,.048),night);
 base=mix(base,vec3(.012,.042,.056),rain*0.55);
 base*=0.55 + 0.45 * wallAO;

 float reflWeight = clamp(0.42 + 0.48 * fresnel - 0.14 * shallows + 0.18 * night, 0.24, 0.88);
 vec3 reflTint = mix(vec3(.92,.91,.84), vec3(.78,.86,.98), rain * 0.65);
 vec3 rgb=mix(base, reflection * reflTint, reflWeight);
 rgb*=.82+.34*wave+.10*c;

 // Elongated shimmering warm amber/crimson lantern columns dancing across the water at dusk & night
 float lampCycle = abs(mod(p.x + 1.13 + 4.5, 9.0) - 4.5);
 float shopCycle = abs(mod(p.x + 0.565 + 2.676, 5.352) - 2.676);
 float lampStreak = exp(-lampCycle * lampCycle * 1.45) * exp(-max(0.0, dist) * 0.14);
 float shopStreak = exp(-shopCycle * shopCycle * 1.8) * exp(-max(0.0, dist) * 0.22);
 float shimmer = smoothstep(0.32, 0.88, noise(vec2(p.x * 2.2, p.y * 5.8 - time * 1.85)));
 vec3 lanternRefl = mix(vec3(1.15, 0.42, 0.12), vec3(1.35, 0.72, 0.22), shimmer);
 rgb += lanternRefl * (lampStreak * 0.42 + shopStreak * 0.26) * (0.45 + 0.85 * shimmer) * min(1.5, lanternPower);

 // Crisp water ripples & golden sun/moon reflection path
 float ripple=noise(q*vec2(2.6,5.2)+vec2(.78*time,.73*time)+wave);
 float glint=smoothstep(.835,.962,ripple*.47+wave*.53);
 float shine=smoothstep(.695,.775,a*.5+b*.39+c*.11)*smoothstep(.43,.83,ripple);
 float path=pow(max(0.,1.-abs(uv.x-.64)*2.8),2.2);
 vec3 specCol = mix(vec3(1.75,1.18,.56),vec3(.42,.74,.96),night);
 specCol = mix(specCol, vec3(.65,.78,.88), rain * 0.65);
 rgb+=specCol*(glint*(.85+path*3.4)+shine*(.35+path*1.25));

 // Gentle masonry shore foam lap
 float foam = (1.0 - smoothstep(0.0, 0.55, abs(dist - 0.12))) * smoothstep(0.45, 0.82, ripple);
 rgb += mix(vec3(0.85, 0.78, 0.68), vec3(0.35, 0.48, 0.58), night) * foam * 0.22;

 // Monsoon raindrop concentric pockmarks when Ribut Monsun is active
 if (rain > 0.05) {
   vec2 rCell = floor(p * 1.9);
   vec2 rUv = fract(p * 1.9) - 0.5;
   float rSeed = hash(rCell);
   float rT = fract(time * 1.45 + rSeed * 6.0);
   float ring = smoothstep(0.045, 0.0, abs(length(rUv) - rT * 0.42)) * (1.0 - rT);
   rgb += vec3(0.55, 0.72, 0.82) * ring * rain * 0.42;
 }

 gl_FragColor=vec4(rgb,1.);
}`

scene.add(water)
animated(water)

const reflect = water.onBeforeRender
let refresh = true
water.onBeforeRender = function (...args) {
  if (refresh) {
    water.getReflectionCamera(camera).layers.set(0)
    water.getReflectionCamera(camera).layers.enable(1)
    renderer.autoClear = true
    reflect.apply(water, args)
    renderer.autoClear = false
  }
}

const skyUniforms = {
  time,
  day,
  offset,
  aspect,
  night,
  rain: rainUniform,
  shafts: shaftsUniform,
  stormFlash,
  atmo: atmoUniform,
}
const quadVert = `
varying vec2 pos;
void main(){
 pos=uv;
 gl_Position=vec4(position.xy,1.,1.);
}`

const sky = new T.Mesh(
  new T.PlaneGeometry(2, 2),
  new T.ShaderMaterial({
    depthWrite: false,
    uniforms: skyUniforms,
    vertexShader: quadVert,
    fragmentShader: `
 ${noise}
 uniform float time,day,offset,aspect,night,rain,shafts,stormFlash,atmo;
 varying vec2 pos;
 float fbm(vec2 p){return .55*noise(p)+.27*noise(p*2.26)+.13*noise(p*4.63)+.05*noise(p*10.);}
 void main(){
  vec2 uv=vec2(pos.x,1.-pos.y);
  float dusk=min(1.,day*2.);
  float y=uv.y;

  // Deep Straits twilight-to-crimson Senja sky with rich cerulean-indigo zenith contrast
  vec3 topMorning = vec3(.075,.42,.92);
  vec3 botMorning = vec3(.72,1.06,1.12);
  vec3 topSenja   = vec3(.14,.16,.38);
  vec3 botSenja   = vec3(1.52,.62,.24);
  vec3 topNight   = vec3(.012,.024,.095);
  vec3 botNight   = vec3(.17,.14,.28);

  vec3 top = mix(topMorning, topSenja, dusk);
  vec3 bottom = mix(botMorning, botSenja, dusk);
  top = mix(top, topNight, night);
  bottom = mix(bottom, botNight, night);

  // Monsoon squall dramatic slate-emerald overcast
  top = mix(top, vec3(.055,.105,.155), rain * 0.85);
  bottom = mix(bottom, vec3(.24,.34,.38), rain * 0.82);

  vec3 col = mix(top, bottom, smoothstep(-.02, .29, y));
  vec2 p = vec2(uv.x * aspect + offset * .004, y);
  vec2 cloudUV = p * vec2(3.8, 15.5) + vec2(.028 * time * (1.0 + rain * 1.4), 42.);
  float clouds = fbm(cloudUV) + .14 * fbm(cloudUV * vec2(4., 8.));
  vec3 cloudSun = mix(vec3(1.95, 1.32, .82), vec3(.17, .17, .34), night);
  cloudSun = mix(cloudSun, vec3(.26, .34, .40), rain * 0.8);
  float cloudMask = smoothstep(.52 - rain * .14, .74 - rain * .08, clouds) * (.72 + rain * .2);
  col = mix(col, cloudSun, cloudMask);

  // Celestial body (low crimson-amber Melaka sun or silver crescent moon)
  vec2 sunPos = vec2(.61 - offset * .0008, .115 - .025 * abs(day - .5) * 2.);
  vec2 toSun = (uv - sunPos) * vec2(aspect, 1.);
  float solar = length(toSun);
  vec3 glowCol = mix(vec3(1.75, .74, .21), vec3(.22, .36, .62), night);
  col += glowCol * exp(-9.5 * solar) * (1.0 - rain * 0.78);
  // Crisp solar disc by day/dusk, crescent moon cutout at night
  float disc = 1.0 - smoothstep(.031, .034, solar);
  if (night > 0.35) {
    float bite = 1.0 - smoothstep(.026, .030, length((uv - (sunPos + vec2(0.011, -0.008))) * vec2(aspect, 1.)));
    col += vec3(1.6, 1.8, 2.2) * max(0.0, disc - bite) * (1.0 - rain * 0.9);
  } else {
    col += vec3(2.8, 2.35, 1.45) * disc * (1.0 - rain * 0.88);
  }

  // Subtle volumetric crepuscular god-rays slanting down from the sun
  if (shafts > 0.05 && rain < 0.75) {
    float ang = atan(toSun.y, toSun.x);
    float ray = 0.5 + 0.5 * sin(ang * 14.0 + time * 0.12) * sin(ang * 7.0 - 0.8);
    float rayMask = pow(ray, 2.6) * exp(-solar * 3.4) * smoothstep(0.0, 0.22, y) * (1.0 - smoothstep(0.32, 0.55, y));
    col += vec3(1.35, 0.78, 0.32) * rayMask * shafts * atmo * (1.0 - night * 0.82) * (1.0 - rain) * 0.38;
  }

  // Distant monsoon storm sheet-lightning shimmer
  col += vec3(0.55, 0.72, 0.98) * stormFlash * rain * (0.35 + 0.65 * cloudMask);

  // Twinkling tropical stars at Malam
  float stars = hash(floor(p * 572.));
  float twinkle = 0.65 + 0.35 * sin(time * 2.8 + stars * 80.0);
  col += night * (1.0 - rain) * step(.9988, stars) * pow(stars, 8.) * .88 * twinkle;

  // Layered Bukit Cina & Straits silhouette hills with atmospheric perspective
  for(int i=0;i<3;i++){
    float t=float(i);
    float x=(p.x+t*3.34+offset*t*.002)*4.;
    float h=.224+t*.04-.094*fbm(vec2(x,3.))-.057*noise(vec2(x*.56,1.))-.006*noise(vec2(x*69.,0.));
    vec3 tint=mix(vec3(.13,.31,.29),vec3(.028,.044,.138),night);
    tint=mix(tint,vec3(.09,.15,.19),rain*0.65);
    col=mix(col,mix(bottom*0.72,tint,.56+t*.18),smoothstep(h,h+.005,y));
  }

  // Small swiftlets gliding above the heritage roofline
  for(int i=0;i<8;i++){
    float n=float(i);
    vec2 bird=vec2((uv.x-.5)*aspect-.129+n*.031+.014*sin(9.*n)-.1*sin(time*.113)+.003*offset,
                   y-.097+.022*sin(n*4.7+time*.42)-n*.002);
    float u=abs(bird.x)*(.69+.72*hash(vec2(n,6.)));
    float h=bird.y+sin(u*191.)*(.0028+.0021*sin(time*5.+n));
    col=mix(col,vec3(.09,.04,.03),(.92-.82*night)*(1.-rain*0.7)*(1.-smoothstep(.00029,.0018,abs(h)))*(1.-smoothstep(.006,.013,u)));
  }
  gl_FragColor=vec4(col,1.);
 }`,
  }),
)
sky.frustumCulled = false
sky.renderOrder = 1000
scene.add(sky)
animated(sky)

// Linear HDR render target + static architecture depth-cached plate
const frame = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, depthBuffer: true })
const plate = new T.WebGLRenderTarget(1, 1, {
  type: T.HalfFloatType,
  depthTexture: new T.DepthTexture(1, 1),
})
const platePass = new T.Scene()
platePass.add(
  new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      vertexShader: quadVert,
      uniforms: { image: { value: plate.texture }, zBuffer: { value: plate.depthTexture } },
      depthFunc: T.AlwaysDepth,
      fragmentShader: `
    varying vec2 pos;
    uniform sampler2D image, zBuffer;
    void main(){
      gl_FragDepth=texture2D(zBuffer,pos).r;
      gl_FragColor=texture2D(image,pos);
    }
  `,
    }),
  ),
)

const outScene = new T.Scene()
const outCamera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
const grade = new T.ShaderMaterial({
  uniforms: {
    frame: { value: frame.texture },
    size: { value: new T.Vector2() },
    night,
    bloomScale: { value: 1.05 },
    gradeTint: { value: new T.Vector3(1.03, 0.99, 0.95) },
  },
  vertexShader: quadVert,
  fragmentShader: `
 uniform sampler2D frame;
 uniform vec2 size;
 uniform float night, bloomScale;
 uniform vec3 gradeTint;
 varying vec2 pos;
 ${noise}
 void main(){
  // Gentle edge softening only at top/bottom margins — keeps heritage signage & carved gables razor-sharp!
  float band=smoothstep(.38,.55,abs(pos.y-.47));
  vec2 r=(.42+1.65*band)*vec2(1./size.x,1./size.y);
  vec3 center=texture2D(frame,pos).rgb;
  vec3 acc=vec3(0.),bright=vec3(0.);
  for(int i=0;i<5;i++){
    float theta=float(i)*2.4;
    vec2 d=vec2(cos(theta),sin(theta))*sqrt((float(i)+1.)/5.);
    acc+=texture2D(frame,pos+r*d).rgb;
    vec3 glow=texture2D(frame,pos+d*vec2(8./size.x,8./size.y)).rgb;
    bright+=max(glow-1.08,0.);
  }
  vec3 col=mix(center,acc*.2,.16+band*.32);
  col+=bright*(.048*bloomScale);
  col*=gradeTint;
  // Subtle cinematic vignette framing the scroll
  float vig = 1.045 - .34 * dot(pos - .5, pos - .5);
  col *= vig;
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  // Subtle analog filmic micro-grain
  gl_FragColor.rgb+=.014*(hash(pos*size)-.5);
 }`,
})
outScene.add(new T.Mesh(new T.PlaneGeometry(2, 2), grade))

// Adaptive DPR & Frame-Time Governor
type QualityTier = StudioPerfSnapshot['qualityTier']
const TIERS: { name: QualityTier; cap: number }[] = [
  { name: 'ultra', cap: 2.0 },
  { name: 'high', cap: 1.5 },
  { name: 'balanced', cap: 1.25 },
  { name: 'performance', cap: 1.0 },
]
let tierIndex = 0
let currentDpr = 1
let slowSeconds = 0
let fastSeconds = 0
let smoothFrameMs = 16.6
let perfAccum = 0
let perfFrames = 0
let lastPerfPush = 0
let lastNow = performance.now()

const cached = { x: Infinity, zoom: 0, tod: -1, ver: -1, tier: -1 }
const pixels = new T.Vector2()

function applyViewportSize() {
  const w = window.innerWidth || 1280
  const h = window.innerHeight || 720
  camera.aspect = aspect.value = w / h
  const nativeDpr = Math.min(2, window.devicePixelRatio || 1)
  const budgetCap = Math.sqrt(3200000 / Math.max(1, w * h))
  currentDpr = clamp(Math.min(nativeDpr, TIERS[tierIndex].cap, budgetCap), 0.75, 2)
  renderer.setPixelRatio(currentDpr)
  renderer.setSize(w, h, false)
  renderer.getDrawingBufferSize(pixels)
  frame.setSize(pixels.x, pixels.y)
  plate.setSize(pixels.x, pixels.y)
  cached.x = Infinity
  grade.uniforms.size.value.copy(pixels)
  const refScale = Math.min(0.5, 680 / Math.max(1, pixels.x))
  water.getRenderTarget().setSize(
    Math.max(128, Math.floor(pixels.x * refScale)),
    Math.max(64, Math.floor(pixels.y * refScale)),
  )
}
applyViewportSize()
window.addEventListener('resize', applyViewportSize)

const shadowState = { x: 999, day: -1, ver: -1 }
canvas.addEventListener('webglcontextrestored', () => {
  fence = null
  cached.x = shadowState.x = Infinity
})

// Hoisted zero-GC scratch objects (ZERO per-frame allocations!)
const _tmp = new T.Color()
const _focus = new T.Vector3()
const _camOffset = new T.Vector3()
const _raycaster = new T.Raycaster()
const _ndc = new T.Vector2()
const _gradeVec = new T.Vector3()

function palette(color: T.Color, morning: number, sunset: number, midnight: number) {
  color
    .set(morning)
    .lerp(_tmp.set(sunset), Math.min(1, day.value * 2))
    .lerp(_tmp.set(midnight), night.value)
}

function publishPerf(now: number, force = false) {
  if (!force && now - lastPerfPush < 250) return
  lastPerfPush = now
  const info = renderer.info
  const fps = smoothFrameMs > 0.1 ? Math.round(Math.min(120, 1000 / smoothFrameMs)) : 60
  window.__STUDIO_PERF__ = {
    fps,
    frameMs: Number(smoothFrameMs.toFixed(1)),
    drawCalls: info.render.calls,
    triangles: info.render.triangles,
    geometries: info.memory.geometries,
    textures: info.memory.textures,
    dpr: Number(currentDpr.toFixed(2)),
    qualityTier: TIERS[tierIndex].name,
    easterEggsFound: studio.getEggCount(),
    mood: studio.mood,
  }
}

let prevX = 0
let smoothPanVel = 0

export function render(x: number, zoom: number, tod: number, t: number, dt: number) {
  const now = performance.now()
  const rawFrameMs = Math.min(120, Math.max(1, now - lastNow))
  lastNow = now
  smoothFrameMs = smoothFrameMs * 0.88 + rawFrameMs * 0.12

  // Adaptive DPR Governor (hysteresis prevents thrashing)
  perfAccum += rawFrameMs
  perfFrames++
  if (perfFrames >= 24) {
    const avg = perfAccum / perfFrames
    perfAccum = 0
    perfFrames = 0
    if (avg > 23 && tierIndex < TIERS.length - 1) {
      slowSeconds += (avg * 24) / 1000
      fastSeconds = 0
      if (slowSeconds > 1.2) {
        tierIndex++
        slowSeconds = 0
        applyViewportSize()
      }
    } else if (avg < 13.5 && tierIndex > 0) {
      fastSeconds += (avg * 24) / 1000
      slowSeconds = 0
      if (fastSeconds > 3.5) {
        tierIndex--
        fastSeconds = 0
        applyViewportSize()
      }
    } else {
      slowSeconds = Math.max(0, slowSeconds - 0.3)
      fastSeconds = Math.max(0, fastSeconds - 0.3)
    }
  }

  if (busy()) {
    publishPerf(now)
    return
  }

  renderer.info.reset()

  const preset = MOOD_PRESETS[studio.mood]
  const atmo = studio.atmosphere
  const dusk = clamp(tod * 2)
  const moon = clamp(tod * 2 - 1)
  const rain = preset.rain

  day.value = tod
  night.value = moon
  time.value = t
  offset.value = x
  wind.value = t * (1 + rain * 0.85)
  rainUniform.value = rain
  shaftsUniform.value = preset.shafts
  atmoUniform.value = atmo

  // Occasional subtle monsoon lightning pulse
  const flashWave = Math.pow(Math.max(0, sin(t * 0.61) * sin(t * 3.7 + 1.4) * sin(t * 9.3)), 14)
  stormFlash.value = rain * flashWave * 1.4

  for (const tick of motions) tick(t, dt)
  checkProximityDiscovery(x, zoom, tod, t)

  // Subtle velocity-coupled camera look-ahead & idle breathing
  const instVel = dt > 0.001 ? clamp((x - prevX) / dt, -24, 24) : 0
  prevX = x
  smoothPanVel += (instVel - smoothPanVel) * (1 - Math.exp(-dt * 6))
  const lookAhead = smoothPanVel * 0.08 * studio.feel

  const dist = 46.69 / zoom
  const level = clamp((zoom - 1) / 1.32)
  const bankOffset = (bank(x) - 5) * 0.58
  const arch = clamp((x - 42) / 12)
  const pitch = 0.263 - 0.032 * level
  const yaw = 0.254 - 0.723 * arch - lookAhead * 0.018

  _focus.set(x + lookAhead * 0.35, 2.948 - 0.46 * level, 2.74 + bankOffset - 1.056 * level + 2.14 * arch)
  _camOffset.set(sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch)).multiplyScalar(dist)
  camera.position.copy(_focus).add(_camOffset)
  camera.lookAt(_focus)
  camera.updateProjectionMatrix()
  ;(river.uniforms.camPos.value as T.Vector3).copy(camera.position)

  foreground(camera, x, zoom, t)
  updateAtmosphere(x, tod, t, dt, currentDpr)

  // Height-aware atmospheric depth & fog (pushed back for crisp heritage skyline silhouettes)
  fog.near = dist + 10.5 * preset.fogScale
  fog.far = dist + 44 * preset.fogScale + (1 - atmo) * 14
  palette(fog.color, 0xbfe3ec, 0xd89668, 0x26294a)
  if (rain > 0) fog.color.lerp(_tmp.set(0x3a4f59), rain * 0.72)

  // True Golden-Crimson Senja Chiaroscuro lighting balance
  palette(skyLight.color, 0xdff5ff, 0xffd5bc, 0x5c73bd)
  palette(skyLight.groundColor, 0x7c97a8, 0x33536b, 0x292542)
  if (rain > 0) {
    skyLight.color.lerp(_tmp.set(0x7c98a8), rain * 0.65)
    skyLight.groundColor.lerp(_tmp.set(0x1f333e), rain * 0.55)
  }
  skyLight.intensity = mix(1.18, 0.88, dusk) * (1 - moon * 0.44) * (1 - rain * 0.16)

  palette(sun.color, 0xfff0cc, 0xffa64d, 0x7cb4ff)
  if (rain > 0) sun.color.lerp(_tmp.set(0xa5c3d6), rain * 0.7)
  sun.intensity = (2.55 - dusk * 0.12) * (1 - moon * 0.66) * (1 - rain * 0.52) + stormFlash.value * 1.1

  fill.color.set(0x6ea6c4).lerp(_tmp.set(0x3b5882), moon)
  fill.intensity = (0.34 + dusk * 0.08 - moon * 0.16) * (1 + rain * 0.25)

  // Ramp warm lantern glow & shophouse windows dramatically starting at Senja!
  lanternPower.value = (0.09 + dusk * 0.52 + moon * moon * 1.95 + rain * 0.42) * clamp(atmo, 0.35, 1.65)
  wetness.value = clamp(preset.wetness * clamp(atmo, 0.4, 1.4), 0.05, 1.0)
  causticStrength.value = (0.28 * (1 - moon * 0.55) * (1 - rain * 0.6) + moon * 0.12) * clamp(atmo, 0.2, 1.5)
  mistColor.value.copy(fog.color)
  mistStrength.value = clamp((0.18 + rain * 0.22 + (1 - dusk) * 0.08) * atmo, 0, 0.46)

  // Complementary Fresnel rim tint per time of day & mood
  palette(rimColor.value, 0xfff2c6, 0xffa245, 0x6ba6ff)
  if (rain > 0) rimColor.value.lerp(_tmp.set(0x8cd0e8), rain * 0.75)
  rimStrength.value = preset.rimStrength * clamp(atmo, 0.3, 1.5)

  renderer.toneMappingExposure = studio.exposure
  grade.uniforms.bloomScale.value = preset.bloomScale * clamp(atmo, 0.35, 1.6)
  _gradeVec.set(preset.tint[0], preset.tint[1], preset.tint[2])
  ;(grade.uniforms.gradeTint.value as T.Vector3).copy(_gradeVec)

  // Tightly updated dramatic diagonal shadows
  const s = shadowState
  if (Math.abs(x - s.x) > 1.8 || Math.abs(s.day - tod) > 0.012 || s.ver !== studio.sceneVersion) {
    // Low diagonal golden-hour sun casts sculptural shadows across the promenade
    sun.position.set(x - 24 + dusk * 6, 28 - dusk * 13.5, 15.5)
    sun.target.position.set(x, 0, 0)
    renderer.shadowMap.needsUpdate = true
    s.x = x
    s.day = tod
    s.ver = studio.sceneVersion
  }

  const winVal = 0.24 + dusk * 0.62 + moon * 1.68 + rain * 0.3
  lights.color.setRGB(
    (1.0 + dusk * 0.8 + moon * 1.15 + rain * 0.3 + 0.08 * sin(t * 5.324)) * 1.04,
    (0.88 + dusk * 0.72 + moon * 1.02 + rain * 0.25 + 0.07 * sin(t * 5.324)) * 0.96,
    (0.7 + dusk * 0.55 + moon * 0.78 + rain * 0.2) * 0.82,
  )
  windows.color.setRGB(winVal * 1.12, winVal * 0.82, winVal * 0.46)
  halos.opacity = clamp((0.26 + dusk * 0.38 + moon * 0.34 + rain * 0.14 + sin(t * 4.281) * 0.03) * atmo, 0, 0.96)

  // Refresh static architecture plate & water reflection whenever camera, time, mood, or tier changes
  refresh =
    cached.x !== x ||
    cached.zoom !== zoom ||
    cached.tod !== tod ||
    cached.ver !== studio.sceneVersion ||
    cached.tier !== tierIndex ||
    Math.abs(smoothPanVel) > 0.01
  if (refresh) {
    camera.layers.set(0)
    renderer.setRenderTarget(plate)
    renderer.render(scene, camera)
    cached.x = x
    cached.zoom = zoom
    cached.tod = tod
    cached.ver = studio.sceneVersion
    cached.tier = tierIndex
  }

  renderer.setRenderTarget(frame)
  renderer.render(platePass, outCamera)
  camera.layers.set(1)
  camera.layers.enable(2)
  renderer.autoClear = false
  renderer.render(scene, camera)
  renderer.autoClear = true
  renderer.setRenderTarget(null)
  renderer.render(outScene, outCamera)

  fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
  publishPerf(now, !window.__STUDIO_PERF__)
}

export function raycastWorld(clientX: number, clientY: number) {
  const rect = canvas.getBoundingClientRect()
  _ndc.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1)
  _raycaster.setFromCamera(_ndc, camera)
  _raycaster.layers.enableAll()

  // 1. Check Easter egg interactive proxies first
  const eggHits = _raycaster.intersectObjects(getEggHitMeshes(), false)
  if (eggHits.length > 0) {
    const id = eggHits[0].object.userData.eggId as string | undefined
    if (id) return { kind: 'egg' as const, id, point: eggHits[0].point }
  }

  // 2. Check river water plane for interactive ripple / sampan proximity
  const waterHits = _raycaster.intersectObject(water, false)
  if (waterHits.length > 0) {
    return { kind: 'water' as const, point: waterHits[0].point }
  }

  return null
}

export function capturePostcard(filename = 'hikayat-sungai-melaka.png') {
  // Force a synchronous clean frame right before reading canvas pixels
  renderer.setRenderTarget(null)
  renderer.render(outScene, outCamera)
  const link = document.createElement('a')
  link.download = filename
  link.href = canvas.toDataURL('image/png')
  link.click()
}

export function disposeRenderer() {
  window.removeEventListener('resize', applyViewportSize)
  disposeAtmosphere()
  frame.dispose()
  plate.dispose()
  renderer.dispose()
}
