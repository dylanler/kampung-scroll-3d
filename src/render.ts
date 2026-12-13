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
} from './art'

const canvas = document.querySelector<HTMLCanvasElement>('#world')!
const renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false })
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
renderer.toneMapping = T.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.01
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFShadowMap
renderer.shadowMap.autoUpdate = false
const skyLight = new T.HemisphereLight(0xfff4e4, 0xffc2a1, 1.69)
const sun = new T.DirectionalLight(0xffe0aa, 2.374)
sun.castShadow = true
sun.shadow.mapSize.set(2048, 2048)
Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 15, bottom: -15, near: 1, far: 90 })
sun.shadow.camera.updateProjectionMatrix()
sun.shadow.normalBias = 0.025
sun.shadow.bias = -0.00019
sun.shadow.radius = 2
const fill = new T.DirectionalLight(0xffcf84, 0.549)
fill.position.set(7, 7, -14)
scene.add(skyLight, sun, sun.target, fill)
for (const light of [skyLight, sun, fill]) light.layers.enableAll()
const camera = new T.PerspectiveCamera(31, 1, 0.5, 100)
const fog = new T.Fog(0xffdfa6, 32, 58)
scene.fog = fog
const time = { value: 0 },
  day = { value: 0.5 },
  offset = { value: 0 },
  aspect = { value: 1 },
  night = { value: 0 }
const water = new Reflector(new T.PlaneGeometry(260, 55), {
  textureWidth: 768,
  textureHeight: 384,
  multisample: 0,
  clipBias: 0.001,
})
water.rotation.x = -PI / 2
water.position.z = 19
const river = water.material as T.ShaderMaterial
Object.assign(river.uniforms, { time, day, night })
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
uniform float time, day, night;
varying vec3 vWorld;
varying vec4 vUv;
${noise}
void main(){
 vec2 p=vWorld.xz;
 vec2 q=p*vec2(.926,3.99);
 float a=noise(q+vec2(time*.54,time*.52));
 float b=noise(q*2.8+vec2(-time*.37,time*.74));
 float c=noise(q*.33+time*.13);
 float wave=a*.44+b*.29+c*.27;
 vec2 uv=vUv.xy/vUv.w;
 vec2 bend=vec2((b*.4+a*.6-.5)*.018,(wave-.5)*.104);
 vec3 reflection=texture2D(tDiffuse,uv+bend).rgb;
 float bank=5.+1.15*sin(p.x*.142+.25)+.54*sin(p.x*.27);
 float dist=p.y-bank;
 float shallows=smoothstep(0.,3.,dist+wave-.55);
 vec3 base=mix(vec3(.008,.139,.122),vec3(.021,.274,.262),shallows);
 base=mix(base,vec3(.006,.054,.082),night);
 vec3 rgb=mix(base,reflection*vec3(.82,.86,.74),.59-.28*shallows+.044*a+night*.17);
 rgb*=.78+.43*wave+.11*c;
 float ripple=noise(q*vec2(2.5,5.1)+vec2(.78*time,.73*time)+wave);
 float glint=smoothstep(.838,.964,ripple*.47+wave*.53);
 float shine=smoothstep(.697,.773,a*.5+b*.39+c*.11)*smoothstep(.431,.83,ripple);
 float path=pow(max(0.,1.-abs(uv.x-.67)*3.),2.);
 rgb+=mix(vec3(1.8,1.42,.77),vec3(.34,.74,.89),night)*(glint*(1.+path*4.)+shine*(.4+path*1.38));
 rgb+=smoothstep(.89,.941,b)*smoothstep(.74,.97,a)*.174;
 gl_FragColor=vec4(rgb,1.);
}`
scene.add(water)
animated(water)
// The reflected shore is static from a fixed camera. Distort it every frame
// with the live wave field, refreshing the reflection when its view changes.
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
const skyUniforms = { time, day, offset, aspect, night }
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
 uniform float time,day,offset,aspect,night;
 varying vec2 pos;
 float fbm(vec2 p){return .55*noise(p)+.27*noise(p*2.26)+.13*noise(p*4.63)+.05*noise(p*10.);}
 void main(){
  vec2 uv=vec2(pos.x,1.-pos.y);
  float dusk=min(1.,day*2.);
  float y=uv.y;
  vec3 top=mix(vec3(.091,.518,1.1),vec3(1.218,.432,.199),dusk);
  vec3 bottom=mix(vec3(.695,1.185,1.245),vec3(2.06,1.049,.396),dusk);
  top=mix(top,vec3(.009,.019,.082),night);
  bottom=mix(bottom,vec3(.23,.173,.283),night);
  vec3 col=mix(top,bottom,smoothstep(-.02,.265,y));
  vec2 p=vec2(uv.x*aspect+offset*.004,y);
  vec2 cloudUV=p*vec2(4.,17.)+vec2(.025*time,42.);
  float clouds=fbm(cloudUV)+.124*fbm(cloudUV*vec2(4.,8.));
  col=mix(col,mix(vec3(2.19,1.681,1.108),vec3(.194,.18,.37),night),smoothstep(.547,.731,clouds)*.72);
  float solar=length((uv-vec2(.602-offset*.0008,.106-.031*abs(day-.5)*2.))*vec2(aspect,1.));
  col+=mix(vec3(1.868,.888,.227),vec3(.09,.132,.24),night)*exp(-10.7*solar);
  col+=vec3(3.,3.,1.96)*(1.-smoothstep(.034,.035,solar));
  float stars=hash(floor(p*572.));
  col+=night*step(.9989,stars)*pow(stars,8.)*.792;
  for(int i=0;i<3;i++){
    float t=float(i);
    float x=(p.x+t*3.34+offset*t*.002)*4.;
    float h=.219+t*.04-.094*fbm(vec2(x,3.))-.057*noise(vec2(x*.56,1.))-.006*noise(vec2(x*69.,0.));
    vec3 tint=mix(vec3(.161,.365,.308),vec3(.03,.048,.148),night);
    col=mix(col,mix(bottom,tint,.48+t*.206),smoothstep(h,h+.006,y));
  }
  // Small swiftlets glide above the roofline in a loose flock.
  for(int i=0;i<8;i++){
    float n=float(i);
    vec2 bird=vec2((uv.x-.5)*aspect-.129+n*.031+.014*sin(9.*n)-.1*sin(time*.113)+.003*offset,
                   y-.097+.022*sin(n*4.7+time*.42)-n*.002);
    float u=abs(bird.x)*(.69+.72*hash(vec2(n,6.)));
    float h=bird.y+sin(u*191.)*(.0028+.0021*sin(time*5.+n));
    col=mix(col,vec3(.132,.057,.036),(.94-.86*night)*(1.-smoothstep(.00029,.0018,abs(h)))*(1.-smoothstep(.006,.013,u)));
  }
  gl_FragColor=vec4(col,1.);
 }`,
  }),
)
sky.frustumCulled = false
sky.renderOrder = 1000
scene.add(sky)
animated(sky)

// Composite in linear space before the ACES output transform.
const frame = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, depthBuffer: true })
// Reuse the opaque architecture and its depth while the view is still.
// Dynamic geometry is depth-tested against this layer, even under the bridge.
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
  uniforms: { frame: { value: frame.texture }, size: { value: new T.Vector2() }, night },
  vertexShader: quadVert,
  fragmentShader: `
 uniform sampler2D frame;
 uniform vec2 size;
 uniform float night;
 varying vec2 pos;
 ${noise}
 void main(){
  float band=smoothstep(.328,.536,abs(pos.y-.463));
  vec2 r=(.735+2.67*band)*vec2(1./size.x,1./size.y);
  vec3 center=texture2D(frame,pos).rgb;
  vec3 acc=vec3(0.),bright=vec3(0.);
  for(int i=0;i<5;i++){
    float theta=float(i)*2.4;
    vec2 d=vec2(cos(theta),sin(theta))*sqrt((float(i)+1.)/5.);
    acc+=texture2D(frame,pos+r*d).rgb;
    vec3 glow=texture2D(frame,pos+d*vec2(9./size.x,9./size.y)).rgb;
    bright+=max(glow-1.22,0.);
  }
  vec3 col=mix(center,acc*.2,.65+band*.33);
  col+=bright*.043;
  col*=1.049-.367*dot(pos-.5,pos-.5);
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb+=.022*(hash(pos*size)-.5);
 }`,
})
outScene.add(new T.Mesh(new T.PlaneGeometry(2, 2), grade))
const cached = { x: Infinity, zoom: 0, tod: -1 }
const pixels = new T.Vector2()
function resize() {
  const w = window.innerWidth,
    h = window.innerHeight
  camera.aspect = aspect.value = w / h
  const scale = Math.min(2, Math.max(1.16, window.devicePixelRatio), Math.sqrt(3500000 / (w * h)))
  renderer.setPixelRatio(scale)
  renderer.setSize(w, h, false)
  renderer.getDrawingBufferSize(pixels)
  frame.setSize(pixels.x, pixels.y)
  plate.setSize(pixels.x, pixels.y)
  cached.x = Infinity
  grade.uniforms.size.value.copy(pixels)
  const refScale = Math.min(0.52, 720 / pixels.x)
  water.getRenderTarget().setSize(Math.floor(pixels.x * refScale), Math.floor(pixels.y * refScale))
}
resize()
window.addEventListener('resize', resize)
const shadowState = { x: 999, day: -1 }
canvas.addEventListener('webglcontextrestored', () => {
  fence = null
  cached.x = shadowState.x = Infinity
})
const tmp = new T.Color()
function palette(color: T.Color, morning: number, sunset: number, midnight: number) {
  color
    .set(morning)
    .lerp(tmp.set(sunset), Math.min(1, day.value * 2))
    .lerp(tmp.set(midnight), night.value)
}
export function render(x: number, zoom: number, tod: number, t: number, dt: number) {
  if (busy()) return
  const dusk = clamp(tod * 2),
    moon = clamp(tod * 2 - 1)
  day.value = tod
  night.value = moon
  time.value = t
  offset.value = x
  wind.value = t
  for (const tick of motions) tick(t, dt)
  const dist = 46.69 / zoom
  const level = clamp((zoom - 1) / 1.32)
  const bankOffset = (bank(x) - 5) * 0.58
  const arch = clamp((x - 42) / 12)
  const pitch = 0.263 - 0.032 * level
  const yaw = 0.254 - 0.723 * arch
  const focus = new T.Vector3(x, 2.948 - 0.46 * level, 2.74 + bankOffset - 1.056 * level + 2.14 * arch)
  camera.position
    .copy(focus)
    .add(new T.Vector3(sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch)).multiplyScalar(dist))
  camera.lookAt(focus)
  camera.updateProjectionMatrix()
  foreground(camera, x, zoom, t)
  fog.near = dist + 4.6
  fog.far = dist + 23
  palette(fog.color, 0xcbedf2, 0xffca88, 0x51446c)
  palette(skyLight.color, 0xe1f7ff, 0xffefed, 0x778cd2)
  palette(skyLight.groundColor, 0xd4d9e8, 0xffbb99, 0xdf8377)
  skyLight.intensity = mix(1.674, 1.53, dusk) * (1 - moon * 0.463)
  palette(sun.color, 0xfff3d7, 0xffbe6d, 0x99caff)
  sun.intensity = (2.789 - dusk * 0.24) * (1 - moon * 0.618)
  fill.intensity = 0.66 + dusk * 0.362 - moon * 0.768
  lanternPower.value = 0.048 + dusk * 0.062 + moon * moon * 1.912
  const s = shadowState
  if (Math.abs(x - s.x) > 2 || Math.abs(s.day - tod) > 0.012) {
    sun.position.set(x - 23 + dusk * 4, 31 - dusk * 11, 17)
    sun.target.position.set(x, 0, 0)
    renderer.shadowMap.needsUpdate = true
    s.x = x
    s.day = tod
  }
  lights.color.setScalar(0.86 + tod * 0.833 + moon + 0.086 * sin(t * 5.324))
  windows.color.setScalar(0.22 + tod * 0.52 + moon * 1.838)
  halos.opacity = 0.23 + tod * 0.683 + sin(t * 4.281) * 0.029
  refresh = cached.x !== x || cached.zoom !== zoom || cached.tod !== tod
  if (refresh) {
    camera.layers.set(0)
    renderer.setRenderTarget(plate)
    renderer.render(scene, camera)
    cached.x = x
    cached.zoom = zoom
    cached.tod = tod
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
}
