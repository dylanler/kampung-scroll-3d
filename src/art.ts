import * as T from 'three'

export const PI = Math.PI,
  TAU = PI * 2
export type V = [number, number, number]
export const sin = Math.sin,
  cos = Math.cos
let seed = 2927
export function rand(a = 0, b = 1) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return a + ((b - a) * seed) / 4294967296
}
export function pick<A>(arr: A[]) {
  return arr[Math.floor(rand() * arr.length)]
}
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const bank = (x: number) => 5 + 1.15 * sin(x * 0.142 + 0.25) + 0.54 * sin(x * 0.27)
export const scene = new T.Scene()
export const motions: ((time: number, dt: number) => void)[] = []
export const standard = new T.MeshStandardMaterial({
  roughness: 0.84,
  metalness: 0,
  vertexColors: true,
  side: T.DoubleSide,
})
export const foliage = standard.clone()
export const lights = new T.MeshBasicMaterial({ vertexColors: true })
export const windows = new T.MeshBasicMaterial({ vertexColors: true })
const shadowMat = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: 0.68, vertexColors: true })
export const wind = { value: 0 }
export const lanternPower = { value: 0 }
export function animated(group: T.Object3D, layer = 1) {
  group.traverse((obj) => obj.layers.set(layer))
}
// Fine pigment grain on painted surfaces, with broader variations in the limewash.
for (const mat of [standard, foliage]) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.wind = wind
    s.uniforms.lanternPower = lanternPower
    s.vertexShader =
      'varying vec3 vPigment,vTown; uniform float wind;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vPigment = position; vTown=(modelMatrix*vec4(position,1.)).xyz;
      ${
        mat === foliage
          ? `transformed.x += .075*sin(wind*1.24 + position.x*1.55 + position.y*.7)*smoothstep(3.,9.,position.y);
        transformed.y += .095*sin(wind*1.62+position.z*1.4+position.x)*smoothstep(2.,8.,position.y);`
          : ''
      }
    `,
      )
    s.fragmentShader =
      `
      varying vec3 vPigment,vTown; uniform float lanternPower;
      float grain(vec3 p){
        p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);
      }
    ` +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
      diffuseColor.rgb *= .92 + .11*grain(floor(vPigment*48.))+.05*grain(floor(vPigment*12.));
    `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
      // Spill on the five-foot way, around the food stalls and along the quay.
      float lampX = mod(vTown.x+1.13+4.5,9.)-4.5;
      float shore = 4.37+1.15*sin(vTown.x*.142+.25)+.54*sin(vTown.x*.27);
      vec3 spot = vec3(lampX, vTown.y-2.35, vTown.z-shore);
      vec3 shop = vec3(mod(vTown.x+.565+2.676,5.352)-2.676,vTown.y-2.85,vTown.z);
      float pool = .78/(1.+dot(spot,spot)) + 1.24/(.79+dot(shop,shop));
      outgoingLight += diffuseColor.rgb*vec3(1.,.471,.142)*pool*lanternPower;
      #include <opaque_fragment>
    `,
        )
  }
  mat.customProgramCacheKey = () => (mat === foliage ? 'leaves' : 'walls')
}
type Paint = string | number | T.Color
const colors = new Map<Paint, T.Color>()
export function col(c: Paint) {
  if (c instanceof T.Color) return c
  let t = colors.get(c)
  if (!t) {
    t = new T.Color(c)
    colors.set(c, t)
  }
  return t
}
export const tint = (c: Paint, f: number) => col(c).clone().multiplyScalar(f)
const cube = new T.BoxGeometry(),
  ball = new T.SphereGeometry(1, 9, 6),
  bead = new T.SphereGeometry(1, 6, 4),
  pebble = new T.IcosahedronGeometry(1, 0)
const cylinders = new Map<string, T.BufferGeometry>()
const ringGeo = new Map<number, T.BufferGeometry>()
const transform = new T.Matrix4(),
  normalTransform = new T.Matrix3(),
  v = new T.Vector3(),
  n = new T.Vector3(),
  rot = new T.Quaternion(),
  euler = new T.Euler(),
  scale = new T.Vector3()
const axisY = new T.Vector3(0, 1, 0)
const basic = new T.MeshBasicMaterial({ vertexColors: true })
type Data = { p: number[]; n: number[]; c: number[]; i: number[] }
// Batch scenery at construction time. A village block needs only one draw per material.
export class Art {
  data = new Map<T.Material, Data>()
  matrix = new T.Matrix4()
  material: T.Material = standard
  with(x: number, y: number, z: number, angle: number, draw: () => void, sz = 1) {
    const old = this.matrix
    this.matrix = old.clone().multiply(transform.makeRotationY(angle).scale(v.setScalar(sz)).setPosition(x, y, z))
    draw()
    this.matrix = old
  }
  using(m: T.Material, draw: () => void) {
    const old = this.material
    this.material = m
    draw()
    this.material = old
  }
  unlit(draw: () => void) {
    this.using(basic, draw)
  }
  private batch() {
    let d = this.data.get(this.material)
    if (!d) {
      d = { p: [], n: [], c: [], i: [] }
      this.data.set(this.material, d)
    }
    return d
  }
  shape(
    geo: T.BufferGeometry,
    c: Paint,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rx = 0,
    ry = 0,
    rz = 0,
    q?: T.Quaternion,
  ) {
    transform
      .compose(v.set(x, y, z), q ?? rot.setFromEuler(euler.set(rx, ry, rz, 'YXZ')), scale.set(w, h, d))
      .premultiply(this.matrix)
    normalTransform.getNormalMatrix(transform)
    const { position, normal } = geo.attributes
    const buf = this.batch(),
      start = buf.p.length / 3,
      k = col(c)
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i).applyMatrix4(transform)
      n.fromBufferAttribute(normal, i).applyNormalMatrix(normalTransform)
      buf.p.push(v.x, v.y, v.z)
      buf.n.push(n.x, n.y, n.z)
      buf.c.push(k.r, k.g, k.b)
      if (!geo.index) buf.i.push(start + i)
    }
    if (geo.index) for (let i = 0; i < geo.index.count; i++) buf.i.push(start + geo.index.array[i])
  }
  box(c: Paint, x: number, y: number, z: number, w: number, h: number, d: number, rx = 0, ry = 0, rz = 0) {
    this.shape(cube, c, x, y, z, w, h, d, rx, ry, rz)
  }
  orb(c: Paint, x: number, y: number, z: number, w: number, h = w, d = w, rx = 0, ry = 0, rz = 0) {
    this.shape(Math.max(w, h, d) < 0.159 ? bead : ball, c, x, y, z, w, h, d, rx, ry, rz)
  }
  gem(c: Paint, x: number, y: number, z: number, w: number, h = w, d = w, rx = 0, ry = 0, rz = 0) {
    this.shape(pebble, c, x, y, z, w, h, d, rx, ry, rz)
  }
  rod(c: Paint, a: V, b: V, r: number, r2 = r, sides = 7) {
    v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    const len = v.length()
    if (len < 0.00001) return
    rot.setFromUnitVectors(axisY, v.normalize())
    const open = r <= 0.045 && sides < 9
    if (open) sides = Math.min(5, sides)
    const ratio = Math.round((100 * r2) / r) / 100,
      key = ratio + ':' + sides + ':' + open
    let g = cylinders.get(key)
    if (!g) {
      g = new T.CylinderGeometry(ratio, 1, 1, sides, 1, open)
      cylinders.set(key, g)
    }
    this.shape(g, c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, r, len, r, 0, 0, 0, rot)
  }
  cyl(c: Paint, x: number, y: number, z: number, r: number, h: number, rt = r, sides = 10) {
    this.rod(c, [x, y - h / 2, z], [x, y + h / 2, z], r, rt, sides)
  }
  ring(c: Paint, x: number, y: number, z: number, r: number, t: number, rx = 0, ry = 0, rz = 0) {
    const f = Math.round((100 * t) / r) / 100
    let g = ringGeo.get(f)
    if (!g) {
      g = new T.TorusGeometry(1, f, 5, 18)
      ringGeo.set(f, g)
    }
    this.shape(g, c, x, y, z, r, r, r, rx, ry, rz)
  }
  face(c: Paint, a: V, b: V, d: V, e?: V, endColor?: Paint) {
    const buf = this.batch(),
      i = buf.p.length / 3
    v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    n.set(d[0] - a[0], d[1] - a[1], d[2] - a[2])
      .crossVectors(v, n)
      .transformDirection(this.matrix)
    const corners = e ? [a, b, d, e] : [a, b, d]
    for (let j = 0; j < corners.length; j++) {
      v.fromArray(corners[j]).applyMatrix4(this.matrix)
      const k = col(endColor !== undefined && j >= 2 ? endColor : c)
      buf.p.push(v.x, v.y, v.z)
      buf.n.push(n.x, n.y, n.z)
      buf.c.push(k.r, k.g, k.b)
    }
    buf.i.push(i, i + 1, i + 2)
    if (e) buf.i.push(i, i + 2, i + 3)
  }
  shade(x: number, y: number, z: number, w: number, d: number, opacity = 0.8) {
    this.using(shadowMat, () => {
      const buf = this.batch(),
        i = buf.p.length / 3
      for (let j = 0; j <= 14; j++) {
        const a = (j * TAU) / 14
        v.set(x + (j ? w * cos(a) : 0), y, z + (j ? d * sin(a) : 0)).applyMatrix4(this.matrix)
        buf.p.push(v.x, v.y, v.z)
        buf.n.push(0, 1, 0)
        buf.c.push(0.032, 0.015, 0.024, j ? 0 : opacity)
        if (j > 1) buf.i.push(i, i + j, i + j - 1)
      }
    })
  }
  finish(parent: T.Object3D = scene, shadow = true) {
    const group = new T.Group()
    for (const [mat, b] of this.data) {
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(b.p, 3))
      g.setAttribute('normal', new T.Float32BufferAttribute(b.n, 3))
      g.setAttribute('color', new T.Float32BufferAttribute(b.c, mat === shadowMat ? 4 : 3))
      g.setIndex(b.i)
      const mesh = new T.Mesh(g, mat)
      mesh.castShadow = shadow && (mat === standard || mat === foliage)
      mesh.receiveShadow = shadow
      if (mat === foliage || mat === lights) animated(mesh)
      group.add(mesh)
    }
    this.data.clear()
    parent.add(group)
    return group
  }
}
export function texture(w: number, h: number, paint: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  paint(canvas.getContext('2d')!)
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}
const planes = new T.PlaneGeometry()
export function plaque(
  g: Art,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  map: T.Texture,
  ry = 0,
  rx = 0,
) {
  const plane = new T.Mesh(
    planes,
    new T.MeshStandardMaterial({ map, roughness: 0.91, side: T.DoubleSide, alphaTest: 0.4 }),
  )
  plane.receiveShadow = true
  plane.rotation.set(rx, ry, 0, 'YXZ')
  plane.scale.set(w, h, 1)
  plane.position.set(x, y, z)
  plane.applyMatrix4(g.matrix)
  scene.add(plane)
}
const haloMap = texture(128, 128, (ctx) => {
  const f = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  f.addColorStop(0, '#fff')
  f.addColorStop(0.09, '#ffffff9c')
  f.addColorStop(0.34, '#ffffff41')
  f.addColorStop(1, '#ffffff00')
  ctx.fillStyle = f
  ctx.fillRect(0, 0, 128, 128)
})
export const halos = new T.SpriteMaterial({
  map: haloMap,
  blending: T.AdditiveBlending,
  opacity: 0.5,
  color: 0xff9c39,
  depthWrite: false,
  transparent: true,
})
export function glow(g: Art, x: number, y: number, z: number, size: number) {
  const sp = new T.Sprite(halos)
  sp.position.set(x, y, z).applyMatrix4(g.matrix)
  sp.scale.setScalar(size)
  animated(sp)
  scene.add(sp)
}
export const dark = '#352330',
  wood = '#85462d',
  teak = '#572e26',
  cream = '#ffedc1',
  brass = '#edaa45',
  teal = '#176061',
  red = '#d83820'
