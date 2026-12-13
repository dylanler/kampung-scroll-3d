import {
  Art,
  PI,
  TAU,
  rand,
  pick,
  cos,
  sin,
  tint,
  wood,
  teak,
  cream,
  brass,
  red,
  lights,
  windows,
  texture,
  plaque,
  glow,
  type V,
} from './art'
import { blooms, pot } from './plants'

export function sign(
  g: Art,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  label: string,
  bg: string,
  fg = cream,
  vertical = false,
) {
  g.box(teak, x, y, z, w + 0.07, h + 0.07, 0.105)
  const W = vertical ? 180 : 832,
    H = vertical ? 672 : 176
  plaque(
    g,
    x,
    y,
    z + 0.06,
    w,
    h,
    texture(W, H, (ctx) => {
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, W, H)
      ctx.strokeStyle = fg
      ctx.lineWidth = 4
      ctx.strokeRect(7, 7, W - 14, H - 14)
      ctx.lineWidth = 1.5
      ctx.strokeRect(14, 14, W - 28, H - 28)
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = fg
      if (vertical) {
        ctx.font = 'bold ' + Math.min(122, 580 / label.length) + 'px Georgia,serif'
        for (let i = 0; i < label.length; i++)
          ctx.fillText(label[i], W / 2, 48 + ((i + 0.5) * (H - 96)) / label.length)
      } else {
        ctx.font = 'bold 108px Georgia,serif'
        ctx.fillText(label, W / 2, H * 0.535, W - 125)
        for (const dx of [41, W - 41]) ctx.fillText('✦', dx, H / 2, 35)
      }
    }),
  )
}

export function lantern(g: Art, x: number, y: number, z: number, s = 0.9) {
  g.with(
    x,
    y,
    z,
    0,
    () => {
      g.cyl(teak, 0, 0.45, 0, 0.013, 0.55)
      g.using(lights, () => {
        g.orb('#ff3717', 0, 0, 0, 0.274, 0.305, 0.274)
        g.cyl('#ff9e21', 0, -0.339, 0, 0.029, 0.15, 0.025)
      })
      for (const i of [-1, 1]) {
        g.cyl('#72141a', 0, i * 0.275, 0, 0.14, 0.088)
        g.cyl(brass, 0, i * 0.25, 0, 0.162, 0.036)
        for (let j = 0; j < 3; j++) {
          const y = i * (0.023 + j * 0.085)
          g.cyl('#d02a12', 0, y, 0, 0.273 * Math.sqrt(1 - (y * y) / 0.1) + 0.004, 0.01)
        }
      }
      g.cyl(red, 0, -0.49, 0, 0.053, 0.195, 0.036)
      glow(g, 0, 0, 0.235, 1.58 * s)
    },
    s,
  )
}

export function garland(g: Art, a: V, b: V, dip: number, count: number, kind: 'light' | 'lantern' | 'flag') {
  const p = (t: number): V => [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t - sin(PI * t) * dip,
    a[2] + (b[2] - a[2]) * t,
  ]
  for (let j = 0; j < count; j++) {
    const u = p(j / count),
      v = p((j + 1) / count)
    g.rod(teak, u, v, 0.014, 0.014, 4)
    if (kind === 'flag') {
      const c = pick([red, cream, '#f4ab23', '#30a696', '#ed6973'])
      g.face(c, u, v, [(u[0] + v[0]) / 2, u[1] - 0.36, (u[2] + v[2]) / 2 + 0.09])
    } else if (kind === 'light') {
      g.cyl(teak, u[0], u[1] - 0.045, u[2], 0.032, 0.105)
      g.using(lights, () => g.orb('#fff691', u[0], u[1] - 0.124, u[2], 0.067, 0.09, 0.067))
      glow(g, u[0], u[1] - 0.12, u[2] + 0.09, 0.95)
    } else if (j > 0) lantern(g, u[0], u[1] - 0.31, u[2], 0.59)
  }
}

const roofs = ['#af452a', '#c6552c', '#ca5830', '#b5482d', '#db6535', '#b64221', '#bf5435']
export function roof(
  g: Art,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  rise: number,
  detail = true,
  weathered = false,
) {
  const tone = weathered ? ['#5a3a2e', '#754838', '#8e593c', '#784739'] : roofs
  const n = detail ? Math.floor(w / 0.216) : 1,
    m = detail ? Math.max(3, Math.floor(d / 0.68)) : 1
  for (const sign of [-1, 1]) {
    const corner = (u: number, t: number, dy = 0): V => [
      x + w * (u - 0.5),
      y + rise * (1 - t) + dy,
      z + sign * d * 0.5 * t,
    ]
    for (let i = 0; i < n; i++) {
      const c = pick(tone)
      for (let j = 0; j < m; j++) {
        const a = i / n,
          b = (i + 1) / n,
          s = j / m,
          t = (j + 1) / m
        const k = tint(c, rand(0.76, 1.17))
        g.face(k, corner(a, s), corner(b, s), corner(b, t), corner(a, t), tint(k, 1.25))
        if (detail) {
          g.face(tint(k, 0.45), corner(a, t), corner(b, t), corner(b, t - 0.017, 0.005), corner(a, t - 0.017, 0.005))
        }
      }
      if (detail) g.rod(tint(c, 1.22), corner(i / n, 0, 0.023), corner(i / n, 1, 0.023), 0.05, 0.053, 6)
    }
    g.box(teak, x, y - 0.089, z + sign * d * 0.5, w, 0.186, 0.155)
    g.box(pick(tone), x, y + 0.014, z + sign * d * 0.5, w + 0.05, 0.054, 0.18)
    for (const i of [-1, 1]) {
      g.rod(teak, corner((i + 1) / 2, 0, -0.06), corner((i + 1) / 2, 1, -0.06), 0.116)
    }
  }
  g.box(pick(tone), x, y + rise + 0.05, z, w + 0.21, 0.22, 0.29)
  g.box(tint(pick(tone), 1.23), x, y + rise + 0.16, z, w + 0.25, 0.048, 0.32)
}

function rosette(g: Art, x: number, y: number, z: number, r: number, c: string) {
  for (let i = 0; i < 8; i++) {
    const t = (i * TAU) / 8
    g.gem(i % 2 ? cream : c, x + cos(t) * r * 0.6, y + sin(t) * r * 0.6, z, r * 0.42, r * 0.21, 0.046, 0, 0, t)
  }
  g.cyl(brass, x, y, z, 0.05, 0.1)
}

function tileBand(g: Art, y: number, z: number, c: string, accent: string) {
  const map = texture(1024, 64, (ctx) => {
    ctx.fillStyle = c
    ctx.fillRect(0, 0, 1024, 64)
    for (let j = 0; j < 16; j++) {
      ctx.save()
      ctx.translate(j * 64 + 32, 32)
      ctx.strokeStyle = cream
      ctx.lineWidth = 3
      ctx.strokeRect(-32, -32, 64, 64)
      ctx.rotate(PI / 4)
      ctx.strokeRect(-22, -22, 44, 44)
      for (let i = 0; i < 8; i++) {
        ctx.rotate(PI / 4)
        ctx.fillStyle = i % 2 ? cream : accent
        ctx.beginPath()
        ctx.ellipse(0, 13, 5, 11, 0, 0, TAU)
        ctx.fill()
      }
      ctx.fillStyle = brass
      ctx.beginPath()
      ctx.arc(0, 0, 7, 0, TAU)
      ctx.fill()
      ctx.restore()
    }
  })
  plaque(g, 0, y, z, 5.24, 0.32, map)
}

function shutter(
  g: Art,
  x: number,
  y: number,
  z: number,
  h: number,
  c: string,
  pale: string,
  arch: boolean,
  open: boolean,
) {
  g.box(pale, x, y, z, 1.374, h + 0.174, 0.138)
  g.box(teak, x, y, z + 0.04, 1.21, h, 0.114)
  g.using(windows, () => g.box('#ffb351', x, y, z + 0.101, 1.04, h - 0.16, 0.025))
  if (arch) {
    for (let j = 0; j < 12; j++) {
      const p = (a: number, r: number): V => [
        x + r * cos((a * PI) / 12),
        y + h * 0.5 + r * 0.69 * sin((a * PI) / 12),
        z + 0.08,
      ]
      g.face(pale, p(j, 0.68), p(j + 1, 0.68), p(j + 1, 0.53), p(j, 0.53))
      g.face(c, p(j, 0.53), p(j + 1, 0.53), p(0, 0))
      if (j % 2 === 0) g.rod(pale, p(j, 0.49), p(0, 0), 0.018)
    }
    g.box(pale, x, y + h * 0.5, z + 0.1, 1.46, 0.071, 0.214)
  }
  for (const i of [-1, 1]) {
    g.with(x + i * 0.548, y, z + 0.15, i * (open ? 1.16 : 0.018), () => {
      const mid = -i * 0.265
      g.box(c, mid, 0, 0, 0.531, h - 0.066, 0.067)
      for (const u of [-1, 1]) g.box(tint(c, 1.42), mid + u * 0.226, 0, 0.051, 0.066, h - 0.08, 0.057)
      const m = Math.floor(h / 0.105)
      for (let j = 1; j < m; j++)
        g.box(tint(c, j === m / 2 ? 1.62 : 1.22), mid, (j / m - 0.5) * (h - 0.06), 0.056, 0.41, 0.074, 0.065, 0.32)
      g.box(brass, -i * 0.47, -0.08, 0.09, 0.032, 0.124, 0.039)
    })
  }
  g.box(pale, x, y - h / 2 - 0.073, z + 0.04, 1.505, 0.136, 0.37)
  g.box(pale, x, y - h / 2 - 0.185, z + 0.02, 1.41, 0.093, 0.232)
}

export function awning(g: Art, x: number, y: number, z: number, w: number, d: number, tone: string, striped = true) {
  const count = Math.round(w / 0.34),
    sw = w / count
  for (let j = 0; j < count; j++) {
    const c = j % 2 === 0 && striped ? cream : tone,
      a = x - w / 2 + j * sw
    g.face(c, [a, y, z], [a + sw, y, z], [a + sw, y - 0.407, z + d], [a, y - 0.407, z + d])
    g.box(c, a + sw * 0.5, y - 0.48, z + d, sw, 0.16, 0.047)
    g.orb(c, a + sw * 0.5, y - 0.552, z + d, sw * 0.496, 0.1, 0.024)
  }
  for (const i of [-1, 1]) g.rod(teak, [x + i * w * 0.48, y - 0.92, z], [x + i * w * 0.48, y - 0.44, z + d], 0.026)
}

const shopTypes = [
  ['#e69861', '#6b2822', '#ffdb94', '#d24227', 'KEDAI REMPAH', 'REMPAH'],
  ['#94c6be', '#23675e', '#ffefd1', '#d64928', 'KEDAI KOPI', 'KOPI'],
  ['#ed8e82', '#325e59', '#ffe5b4', '#ba3022', 'NYONYA KUIH', 'KUIH'],
  ['#50bcaf', '#104e51', '#ffefce', '#c33123', 'KEDAI BATIK', 'BATIK'],
  ['#ffc35b', '#345549', '#fff4ca', '#258883', 'SIN HWA', 'KAYA'],
  ['#adcdb4', '#8f3628', '#fff6c7', '#d85135', 'RUMAH TEH', 'TEH'],
  ['#f19170', '#642d21', '#fce9bb', '#158980', 'SERI MELAKA', 'SERI'],
  ['#fee2ac', '#1c6063', '#fff9d7', '#559d85', 'KOPITIAM', 'KOPI'],
]

export function shop(g: Art, x: number, z: number, num: number) {
  const [wall, trim, pale, cloth, label, tag] = shopTypes[num % shopTypes.length]
  const h = [7, 7.47, 7.14, 7.86, 7.48, 7.1, 7.53, 7.56][num % 8]
  g.with(x, 1, z, 0, () => {
    // Party walls and the recessed, shaded five-foot way
    g.box(wall, 0, h * 0.5, -4.04, 5.36, h, 5.14)
    g.box(wall, 0, (h + 3.09) * 0.5, -0.746, 5.36, h - 3.09, 1.5)
    g.box(teak, 0, 3.07, -0.69, 5.35, 0.128, 1.8)
    g.box(pale, 0, 0.106, -0.56, 5.38, 0.21, 2.48)
    g.box(tint(trim, 0.75), 0, 0.1, 0.676, 5.35, 0.134, 0.105)
    g.box(tint(teak, 0.42), 0, 1.54, -1.431, 4.64, 2.69, 0.135)
    for (const i of [-1, 1]) {
      const u = 1.44 * i
      g.using(windows, () => g.box('#f69940', u, 1.72, -1.34, 1.2, 1.67, 0.066))
      for (let j = -2; j <= 2; j++) g.box(trim, u + j * 0.283, 1.703, -1.267, 0.054, 1.79, 0.111)
      for (const j of [1, 1.7, 2.49]) g.box(trim, u, j, -1.25, 1.29, 0.065, 0.126)
      g.box(wood, u, 0.575, -1.086, 1.465, 0.746, 0.655)
      g.box(tint(wood, 1.72), u, 0.961, -1.086, 1.5, 0.094, 0.732)
      for (let j = -2; j <= 2; j++) {
        const c = pick(['#c74e22', '#557e37', '#efb943', cream])
        g.cyl(c, u + 0.22 * j, 1.17, -0.93, 0.106, rand(0.27, 0.408), 0.084)
      }
      for (let j = 0; j < 4; j++)
        g.box(
          tint(trim, 1 + j * 0.18),
          i * (0.635 + j * 0.073),
          1.408,
          -1.287 + 0.088 * j,
          0.083,
          2.26,
          0.29,
          0,
          -i * 0.223,
        )
      const edge = i * 2.46
      g.box(wall, edge, h / 2, -0.078, 0.394, h, 0.476)
      for (const [yy, sz, w, c] of [
        [0.585, 1.13, 0.472, trim],
        [1.14, 0.091, 0.526, pale],
        [2.805, 0.192, 0.552, pale],
        [2.686, 0.092, 0.457, trim],
        [3.03, 0.274, 0.642, pale],
        [3.245, 0.135, 0.602, trim],
      ] as const)
        g.box(c, edge, yy, -0.068, w, sz, w + 0.028)
      for (let j = 0; j < 3; j++) g.box(pale, edge + 0.104 * (j - 1), 2, 0.188, 0.046, 1.36, 0.072)
      g.box(pale, edge, (h + 4.14) * 0.5, 0.116, 0.33, h - 4.14, 0.23)
      g.box(wall, edge, (h + 4.14) * 0.5, 0.239, 0.186, h - 4.51, 0.055)
      for (const y of [4.118, h - 0.59, h - 0.46]) g.box(pale, edge, y, 0.095, 0.506, 0.108, 0.398)
    }
    for (const [y, depth, height, c] of [
      [3.135, 0.6, 0.118, trim],
      [3.281, 0.54, 0.16, pale],
      [4.012, 0.449, 0.11, trim],
      [4.096, 0.527, 0.095, pale],
      [h - 0.291, 0.444, 0.148, pale],
      [h - 0.127, 0.59, 0.196, pale],
    ] as const)
      g.box(c, 0, y, 0.044, 5.369, height, depth)
    tileBand(g, 3.532, 0.071, trim, wall)
    tileBand(g, h - 0.512, 0.117, trim, cloth)
    for (const i of [-1, 0, 1]) {
      shutter(
        g,
        i * 1.5,
        (h + 3.864) * 0.5,
        0.012,
        h - 5.328,
        trim,
        pale,
        num % 3 !== 1,
        (num + i * 3) % 4 === 0 || (i === 0 && num % 3 === 0),
      )
      rosette(g, i * 1.5, 4.362, 0.092, 0.196, cloth)
      if ((i + num) % 3 === 0) {
        g.box(trim, i * 1.5, 4.564, 0.295, 1.196, 0.225, 0.312)
        blooms(g, i * 1.5, 4.724, 0.485, 0.71, 0.84)
      }
      for (const k of [-1, 1]) g.box(pale, i * 1.5 + k * 0.48, 4.416, 0.127, 0.126, 0.276, 0.136)
    }
    const top = h - 4.966
    if (num % 3 === 1)
      for (const i of [-1, 0, 1]) {
        for (const u of [-1, 0, 1]) rosette(g, i * 1.5 + u * 0.389, top + 4.08, 0.106, 0.15, trim)
        g.box(pale, i * 1.5, h - 1.108, 0.113, 1.5, 0.13, 0.274)
      }
    roof(g, 0, h + 0.076, -3.159, 5.37, 7.255, 1.51 + (num % 2) * 0.34)
    for (const side of [-1, 1]) {
      const a = side * 2.59
      g.face(wall, [a, h, 0.353], [a, h, -6.59], [a, h + 1.65, -3.159])
      g.rod(pale, [a, h + 1.795 + (num % 2) * 0.34, -3.159], [a, h + 0.136, 0.493], 0.097)
      for (let j = 0; j < 3; j++) g.box(pale, a, h + 0.129 + j * 0.086, 0.38 + j * 0.052, 0.186, 0.112, 0.188)
    }
    for (let j = -6; j <= 6; j++) g.box(trim, j * 0.39, h - 0.143, 0.305, 0.085, 0.254, 0.271, 0.22)
    const bg = num % 2 === 0 ? '#8c241a' : '#123c38'
    sign(g, 0, 3.658, 0.335, 3.337, 0.657, label, bg, '#ffdf8b')
    if (num % 3 !== 2) awning(g, 0, 3.165, 0.238, 4.31, 1.244, cloth, num % 4 !== 1)
    else {
      g.box(trim, 0, 2.98, 0.392, 4.562, 0.146, 0.738)
      for (let j = -11; j <= 11; j++) g.gem(brass, j * 0.185, 2.841, 0.692, 0.088, 0.154, 0.04)
    }
    if (num % 3 !== 0) {
      g.rod(teak, [-2.424, 5.418, 0.14], [-2.424, 5.418, 1.03], 0.051)
      sign(g, -2.415, 4.51, 0.916, 0.552, 1.581, tag, bg, '#ffdd84', true)
    }
    for (const i of [-1, 1]) {
      const a = i * 2.066
      g.box(teak, a, 3.25, 0.706, 0.068, 0.082, 1.23)
      lantern(g, a, 2.582, 1.281, 0.976)
      pot(g, a + 0.16 * i, 0.216, 0.294, rand(0.81, 1.17), i > 0 && num % 2 === 0)
    }
  })
}

export function deck(g: Art, x: number, z: number, w: number, d: number, h = 0.802) {
  const n = Math.floor(w / 0.292)
  for (let i = 0; i < n; i++) {
    g.box(
      tint('#ae7042', rand(0.72, 1.28)),
      x - w / 2 + ((i + 0.5) * w) / n,
      h - 0.061,
      z,
      w / n - 0.019,
      0.122,
      d + rand(-0.062, 0.062),
    )
  }
  for (const side of [-1, 1]) {
    g.box(teak, x, h - 0.186, z + side * (d * 0.5 - 0.288), w, 0.174, 0.173)
    for (let i = 0; i <= Math.ceil(w / 2); i++) {
      const a = x - w * 0.5 + 0.133 + (i * (w - 0.266)) / Math.ceil(w / 2),
        b = z + side * (d * 0.5 - 0.228)
      g.cyl(teak, a, h * 0.56, b, 0.117, h * 1.59)
      g.cyl('#ba885f', a, h * 1.37, b, 0.119, 0.06)
      for (let j = 0; j < 3; j++) g.cyl('#c39a5f', a, h + 0.047 * j, b, 0.131, 0.035)
    }
  }
}
