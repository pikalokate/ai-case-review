import { useEffect, useRef } from 'react'

export const ORB_SHAPES = [
  'eclipse', 'amoeba', 'mitosis', 'dots', 'infinity', 'bloom', 'swarm',
  'wave', 'lava', 'knot', 'atom', 'helix', 'galaxy', 'ripple',
] as const
export const ORB_STATES = ['idle', 'thinking', 'listening', 'speaking', 'success', 'error'] as const
export const ORB_LOOKS = ['heat', 'aura', 'bands', 'halftone'] as const
export type OrbShape = (typeof ORB_SHAPES)[number]
export type OrbState = (typeof ORB_STATES)[number]
export type OrbLook = (typeof ORB_LOOKS)[number]
/** Heat ramp, coldest to hottest: glow, body, hot, core. Hex `#rrggbb`. */
export type OrbColors = readonly [string, string, string, string]

export const ORB_PALETTES = {
  ember: ['#6d28ff', '#ff3d9a', '#ff8a3d', '#fff3e0'],
  plasma: ['#4c1d95', '#2563eb', '#22d3ee', '#f0fdfa'],
  ocean: ['#1d4ed8', '#3b82f6', '#22d3ee', '#ecfeff'],
  ice: ['#0e7490', '#67e8f9', '#cffafe', '#ffffff'],
  aurora: ['#0d9488', '#22d3ee', '#a3e635', '#f7fee7'],
  acid: ['#16a34a', '#a3e635', '#fde047', '#fefce8'],
  sunset: ['#b91c1c', '#f97316', '#facc15', '#fffbeb'],
  magma: ['#450a0a', '#dc2626', '#fb923c', '#fef3c7'],
  rose: ['#be123c', '#fb7185', '#fda4af', '#fff1f2'],
  candy: ['#db2777', '#f472b6', '#60a5fa', '#eff6ff'],
  orchid: ['#7c3aed', '#c084fc', '#f0abfc', '#fdf4ff'],
  mono: ['#52525b', '#a1a1aa', '#e4e4e7', '#ffffff'],
} satisfies Record<string, OrbColors>

export interface MorphOrbProps {
  /** A built-in name, or your own function that places up to 16 blobs each frame. */
  shape?: OrbShape | OrbShapeFn
  state?: OrbState
  /** How the blob field is drawn. Looks cross-fade when this changes. */
  look?: OrbLook
  /** Four ramp stops, or 'auto' to build the ramp from the page's `--primary` (falls back to the text colour). */
  colors?: OrbColors | 'auto'
  /** Voice loudness 0–1. Omit it and listening/speaking animate on their own. */
  level?: number
  /** Blobs lean toward the cursor. */
  interactive?: boolean
  /** The page behind the orb. 'auto' (default) infers it from the inherited text colour. */
  theme?: 'dark' | 'light' | 'auto'
  speed?: number
  /** Halo size, 0–1. */
  glow?: number
  /** Film grain, 0–1. */
  grain?: number
  /** Side of the square canvas, px. */
  size?: number
  className?: string
}

const N = 16 // blobs per shape; must match the shader loop
/** Places blob `i` (0–15): centre x, y in −1…1, radius, weight (heat). */
export type OrbPut = (i: number, x: number, y: number, r: number, w: number) => void
type Put = OrbPut
type Path = (s: number) => [number, number]

const mix = (a: number, b: number, t: number) => a + (b - a) * t

// A head with a tapering tail along a curve. Weight is scaled by spacing so bunched-up blobs don't blow out to white.
function trail(put: Put, i0: number, n: number, path: Path, head: number, span: number, r: number, taper: number) {
  const step = span / (n - 1)
  for (let j = 0; j < n; j++) {
    const k = j / (n - 1)
    const [x, y] = path(head - step * j)
    const [x2, y2] = path(head - step * (j + 1))
    const rr = r * (1 - taper * k)
    // the head runs hot (weight 1.5) and the tail cools, so a trail spans the whole colour ramp
    put(i0 + j, x, y, rr, (1.5 - 1.1 * k) * Math.min(1, Math.hypot(x - x2, y - y2) / (rr * 1.77)))
  }
}

const ring: Path = (s) => [0.4 * Math.cos(s), 0.4 * Math.sin(s)]
const eight: Path = (s) => {
  const d = 1 + Math.sin(s) ** 2
  return [(0.52 * Math.cos(s)) / d, (0.52 * Math.sin(s) * Math.cos(s)) / d]
}
const trefoil: Path = (s) => [
  ((Math.sin(s) + 2 * Math.sin(2 * s)) / 3) * 0.5,
  ((Math.cos(s) - 2 * Math.cos(2 * s)) / 3) * 0.5,
]

// t = phase (already scaled by speed), e = energy 0 (idle) … 1 (thinking)
export type OrbShapeFn = (t: number, e: number, put: Put) => void
/** Exported so previews and tooling can lay out a shape without a GL context. */
export const ORB_SHAPE_FNS: Record<OrbShape, OrbShapeFn> = {
  eclipse(t, e, put) {
    put(0, 0, 0, 0.15, 0.85)
    trail(put, 1, 15, ring, t * 1.3, mix(1.4, 4.6, e), 0.11, 0.15)
  },
  mitosis(t, e, put) {
    const d = mix(0.25 + 0.02 * Math.sin(t * 1.3), 0.26 * (0.5 + 0.5 * Math.sin(t * 1.5)), e)
    const x = Math.cos(t * 0.35) * d
    const y = Math.sin(t * 0.35) * d
    put(0, x, y, 0.19, 1)
    put(1, -x, -y, 0.19, mix(0.5, 1, e))
  },
  infinity(t, e, put) {
    const span = mix(0.5, 1.5, e)
    trail(put, 0, 8, eight, t, span, 0.12, 0.4)
    trail(put, 8, 8, eight, t + Math.PI, span, 0.12, 0.4)
  },
  bloom(t, e, put) {
    put(0, 0, 0, 0.13, 0.8)
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3 + t * 0.25
      const open = 0.5 + 0.5 * Math.sin(t * 1.1 - k * 1.047 * e)
      const d = 0.14 + 0.26 * open
      put(1 + 2 * k, Math.cos(a) * d * 0.55, Math.sin(a) * d * 0.55, 0.11, 0.7)
      put(2 + 2 * k, Math.cos(a) * d, Math.sin(a) * d, 0.09, 0.5 + 0.5 * open)
    }
  },
  swarm(t, e, put) {
    const gather = e * (0.5 + 0.5 * Math.sin(t * 0.9))
    for (let k = 0; k < 14; k++) {
      const a = k * 2.399
      const R = (0.2 + 0.3 * ((k * 0.618) % 1)) * (1 - gather)
      put(k, R * Math.cos(t * (0.5 + 0.07 * k) + a), R * Math.sin(t * (0.4 + 0.09 * k) + a * 1.7), 0.075, 0.7 * (1 - 0.8 * gather))
    }
  },
  wave(t, e, put) {
    for (let k = 0; k < 7; k++) {
      const x = (k - 3) * 0.17
      const p = t * 2.2 - k * 0.75
      const y = mix(0.07, 0.24, e) * Math.sin(p)
      put(2 * k, x, y, 0.085, 0.75 + 0.25 * Math.sin(p))
      put(2 * k + 1, x, y * 0.45, 0.07, 0.45)
    }
  },
  lava(t, e, put) {
    put(0, 0, -0.5, 0.24, 0.75)
    put(1, 0, 0.5, 0.18, 0.55)
    for (let k = 0; k < 6; k++) {
      const y = 0.44 * Math.sin(t * (0.45 + 0.11 * k) + k * 1.7) * mix(0.7, 1, e)
      put(2 + k, 0.16 * Math.sin(k * 2.4 + t * 0.3), y, 0.12 + 0.04 * Math.sin(k * 1.3 + t * 0.7), 0.8)
    }
  },
  knot(t, e, put) {
    trail(put, 0, 16, trefoil, t * 1.2, mix(1.2, 2.6, e), 0.1, 0.35)
  },
  amoeba(t, e, put) {
    put(0, 0, 0, 0.2, 0.5)
    for (let k = 0; k < 5; k++) {
      const a = k * 1.257 + t * 0.3
      const d = 0.13 + 0.07 * Math.sin(t * 1.3 + k * 2.1) * (0.5 + e)
      put(1 + k, Math.cos(a) * d, Math.sin(a) * d, 0.14, 0.4)
    }
  },
  dots(t, e, put) {
    for (let k = 0; k < 3; k++) {
      const hop = Math.max(0, Math.sin(t * 3 - k * 0.9)) ** 2
      put(k, (k - 1) * 0.26, hop * mix(0.08, 0.2, e), 0.1, 0.6 + 0.4 * hop)
    }
  },
  atom(t, e, put) {
    put(0, 0, 0, 0.14, 0.9)
    for (let k = 0; k < 3; k++) {
      const c = Math.cos((k * Math.PI) / 3), s = Math.sin((k * Math.PI) / 3)
      // a flat ellipse tilted by k·60° reads as an orbit seen at an angle
      const orbit: Path = (a) => [0.46 * Math.cos(a) * c - 0.16 * Math.sin(a) * s, 0.46 * Math.cos(a) * s + 0.16 * Math.sin(a) * c]
      trail(put, 1 + k * 5, 5, orbit, t * (1.5 + 0.25 * k) + k * 2.1, mix(0.35, 0.9, e), 0.08, 0.3)
    }
  },
  helix(t, e, put) {
    for (let j = 0; j < 7; j++) {
      const p = t * 1.6 + j * mix(0.55, 0.9, e)
      const x = 0.24 * Math.sin(p), z = Math.cos(p), y = (j - 3) * 0.15
      // size and heat follow depth, so the strands appear to pass in front of each other
      put(2 * j, x, y, 0.075 * (1 + 0.3 * z), 0.65 + 0.35 * z)
      put(2 * j + 1, -x, y, 0.075 * (1 - 0.3 * z), 0.65 - 0.35 * z)
    }
  },
  galaxy(t, e, put) {
    put(0, 0, 0, 0.14, 1)
    for (let arm = 0; arm < 2; arm++) {
      for (let j = 0; j < 7; j++) {
        const a = t * 0.8 + arm * Math.PI + j * mix(0.35, 0.6, e)
        const R = 0.12 + 0.065 * j
        put(1 + arm * 7 + j, R * Math.cos(a), R * Math.sin(a), 0.095 - 0.007 * j, 0.85 - 0.09 * j)
      }
    }
  },
  ripple(t, _e, put) {
    const u = (t * 0.35) % 1
    const R = 0.1 + 0.42 * u
    put(0, 0, 0, 0.12, 0.7 + 0.5 * (1 - u) ** 3)
    for (let k = 0; k < 15; k++) {
      const a = (k / 15) * Math.PI * 2
      put(1 + k, R * Math.cos(a), R * Math.sin(a), 0.085, 0.9 * (1 - u) * Math.min(1, (R * 0.419) / 0.15))
    }
  },
}

const KEYS = ['speed', 'energy', 'gain', 'collapse', 'react'] as const
type Params = Record<(typeof KEYS)[number], number>
// collapse pulls every blob to the centre; react is how much `level` drives scale and heat
const STATES: Record<OrbState, Params> = {
  idle: { speed: 0.45, energy: 0, gain: 0.85, collapse: 0, react: 0.15 },
  thinking: { speed: 1.6, energy: 1, gain: 1.1, collapse: 0, react: 0.15 },
  listening: { speed: 0.6, energy: 0.25, gain: 1, collapse: 0.15, react: 1 },
  speaking: { speed: 1, energy: 0.6, gain: 1.05, collapse: 0, react: 1 },
  success: { speed: 0.3, energy: 0, gain: 1.25, collapse: 0.8, react: 0 },
  error: { speed: 0.2, energy: 0, gain: 0.6, collapse: 0.45, react: 0 },
}

const hex2 = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0')
function hslHex(h: number, s: number, l: number) {
  const a = s * Math.min(l, 1 - l)
  const f = (n: number) => {
    const k = (n + (((h % 360) + 360) % 360) / 30) % 12
    return hex2(l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))
  }
  return `#${f(0)}${f(8)}${f(4)}`
}

/** Builds a four-stop ramp around one colour: a deeper, cooler glow below it, a warmer hot stop and a pale core above. */
export function orbRamp(hex: string): OrbColors {
  const n = parseInt(hex.slice(1), 16)
  const r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255
  const max = Math.max(r, g, b), d = max - Math.min(r, g, b), l = max - d / 2
  const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0
  const h = d ? 60 * (max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4) : 0
  const tone = (shift: number, sat: number, light: number) => hslHex(h + shift, s < 0.08 ? 0 : sat, light) // greys stay grey
  return [tone(-28, Math.max(s, 0.6), Math.min(0.45, Math.max(0.2, l * 0.62))), hex, tone(28, s, Math.min(0.74, l + 0.14)), tone(40, s * 0.9, 0.95)]
}

let probe: CanvasRenderingContext2D | null | undefined
// Lets the browser parse any CSS colour (oklch, hsl, names) by painting one pixel with it.
function cssToHex(css: string) {
  probe ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  if (!probe) return null
  probe.clearRect(0, 0, 1, 1)
  probe.fillStyle = css
  probe.fillRect(0, 0, 1, 1)
  const [r = 0, g = 0, b = 0] = probe.getImageData(0, 0, 1, 1).data
  return `#${hex2(r / 255)}${hex2(g / 255)}${hex2(b / 255)}`
}
function autoRamp(el: Element): OrbColors {
  const cs = getComputedStyle(el)
  const raw = cs.getPropertyValue('--primary').trim()
  // shadcn themes store either a whole colour or bare HSL channels ("222 47% 11%")
  const css = !raw ? cs.color : CSS.supports('color', raw) ? raw : `hsl(${raw})`
  return orbRamp(cssToHex(css) ?? ORB_PALETTES.ember[1])
}
// Light text means a dark page. Cheaper and more reliable than hunting for a background through transparent parents.
function pageIsLight(el: Element) {
  const n = parseInt((cssToHex(getComputedStyle(el).color) ?? '#ffffff').slice(1), 16)
  return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) < 128 ? 1 : 0
}
const shapeFn = (shape: OrbShape | OrbShapeFn) => (typeof shape === 'function' ? shape : ORB_SHAPE_FNS[shape])

const VERT = `attribute vec2 a; varying vec2 v; void main(){ v = a; gl_Position = vec4(a, 0.0, 1.0); }`
const FRAG = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v;
uniform vec4 uB[${N}];
uniform vec3 uC[4];
uniform float uLook[${ORB_LOOKS.length}]; // one weight per look; they cross-fade, so several can be non-zero
uniform float uGrain, uGlow, uLight, uTime, uClock, uCells;
float field(vec2 p){
  float f = 0.0;
  for (int i = 0; i < ${N}; i++) {
    vec2 d = p - uB[i].xy;
    f += uB[i].w * exp(-dot(d, d) / (uB[i].z * uB[i].z));
  }
  return f;
}
vec3 ramp(float x){
  vec3 c = mix(uC[0], uC[1], smoothstep(0.35, 0.75, x));
  c = mix(c, uC[2], smoothstep(0.75, 1.15, x));
  return mix(c, uC[3], smoothstep(1.15, 1.7, x));
}
void main(){
  float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233)) + uTime) * 43758.5453) - 0.5;
  float f0 = field(v);
  vec3 tex = vec3(n * uGrain * 0.18); // in the solid looks grain is surface texture and edges stay clean
  vec4 col = vec4(0.0);

  if (uLook[0] > 0.001) { // heat: the field through the colour ramp, grain roughens the field itself
    float f = f0 * (1.0 + n * uGrain);
    float lo = mix(0.3, 0.02, uGlow);
    lo = mix(lo, max(lo, 0.2), uLight); // a faint halo looks dirty on white
    float a = smoothstep(lo, 0.55, f);
    // capped on light pages: a white core reads as a hole
    col += vec4(ramp(mix(f, min(f, 1.15), uLight)) * a, a) * uLook[0];
  }
  if (uLook[1] > 0.001) { // aura: all four colours swirling inside a soft silhouette
    float ang = atan(v.y, v.x);
    float t1 = 0.5 + 0.5 * sin(ang + uClock * 0.6 + f0 * 1.5 + v.x * 2.0);
    float t2 = 0.5 + 0.5 * sin(ang * 2.0 - uClock * 0.4 + v.y * 3.0);
    vec3 q = mix(mix(uC[0], uC[1], t1), uC[2], t2 * 0.7);
    q = mix(q, uC[3], smoothstep(0.9, 1.9, f0) * 0.8 * (1.0 - 0.8 * uLight));
    float a = smoothstep(0.3, 0.62, f0);
    col += vec4((q + tex) * a, a) * uLook[1];
  }
  if (uLook[2] > 0.001) { // bands: four flat layers with hard edges, like stacked paper
    vec3 q = mix(uC[0], uC[1], smoothstep(0.55, 0.58, f0));
    q = mix(q, uC[2], smoothstep(0.9, 0.93, f0));
    q = mix(q, uC[3], smoothstep(1.35, 1.38, f0) * (1.0 - uLight));
    float a = smoothstep(0.3, 0.33, f0);
    col += vec4((q + tex) * a, a) * uLook[2];
  }
  if (uLook[3] > 0.001) { // halftone: a dot grid, dot size follows the field at each cell
    vec2 g = v * uCells;
    vec2 id = floor(g) + 0.5;
    float fc = field(id / uCells);
    float a = smoothstep(0.0, -0.08, length(g - id) - min(fc * 0.42, 0.5));
    col += vec4(ramp(mix(fc, min(fc, 1.15), uLight)) * a, a) * uLook[3];
  }
  gl_FragColor = col * smoothstep(1.0, 0.85, length(v));
}`

function parseColors(colors: OrbColors, into: Float32Array) {
  colors.forEach((hex, i) => {
    for (let c = 0; c < 3; c++) into[i * 3 + c] = parseInt(hex.slice(1 + c * 2, 3 + c * 2), 16) / 255
  })
}

// Everything GL: compiles the shader once and returns a function that draws one frame from plain arrays.
function createPainter(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, antialias: false })
  if (!gl) return null
  const prog = gl.createProgram()
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
    const s = gl.createShader(type)
    if (!s) return null
    gl.shaderSource(s, src)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error('MorphOrb shader:', gl.getShaderInfoLog(s))
    gl.attachShader(prog, s)
  }
  gl.bindAttribLocation(prog, 0, 'a') // must precede link
  gl.linkProgram(prog)
  gl.useProgram(prog)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  const u = (name: string) => gl.getUniformLocation(prog, name)
  const uB = u('uB[0]'), uC = u('uC[0]'), uGrain = u('uGrain'), uGlow = u('uGlow'), uLight = u('uLight'), uTime = u('uTime'), uLook = u('uLook[0]'), uClock = u('uClock'), uCells = u('uCells')
  return {
    /** blobs: N×(x, y, radius, weight). colors: 4×rgb. looks: one weight per ORB_LOOKS entry. T: seconds. */
    paint(blobs: Float32Array, colors: Float32Array, looks: Float32Array, grain: number, glow: number, light: number, T: number, cells = 13) {
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.uniform4fv(uB, blobs)
      gl.uniform3fv(uC, colors)
      gl.uniform1fv(uLook, looks)
      gl.uniform1f(uGrain, grain)
      gl.uniform1f(uGlow, glow)
      gl.uniform1f(uLight, light)
      gl.uniform1f(uTime, T % 1)
      gl.uniform1f(uClock, T % 600)
      gl.uniform1f(uCells, cells) // halftone grid density across half the canvas
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    dispose: () => gl.deleteProgram(prog),
  }
}

let still: { canvas: HTMLCanvasElement; painter: NonNullable<ReturnType<typeof createPainter>> } | null | undefined
const stillBlobs = new Float32Array(N * 4)
const stillColors = new Float32Array(12)
const stillLooks = new Float32Array(ORB_LOOKS.length)

/**
 * Paints one frame of an orb into a 2D canvas through a single shared GL context.
 * For pickers and thumbnails, where a live `<MorphOrb>` per item would run out of WebGL contexts.
 */
export function drawOrbStill(
  target: HTMLCanvasElement,
  o: { shape: OrbShape | OrbShapeFn; look?: OrbLook; colors?: OrbColors; theme?: 'dark' | 'light'; t?: number; energy?: number; zoom?: number; glow?: number; grain?: number },
) {
  const ctx = target.getContext('2d')
  if (!ctx) return
  if (still === undefined) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 160
    const painter = createPainter(canvas)
    still = painter && { canvas, painter }
  }
  if (!still) return
  const t = o.t ?? 2.2, zoom = o.zoom ?? 1
  stillBlobs.fill(0)
  shapeFn(o.shape)(t, o.energy ?? 0.5, (i, x, y, r, w) => stillBlobs.set([x * zoom, y * zoom, Math.max(0.001, r * zoom), w * 1.15], i * 4))
  parseColors(o.colors ?? ORB_PALETTES.ember, stillColors)
  ORB_LOOKS.forEach((l, i) => (stillLooks[i] = l === (o.look ?? 'heat') ? 1 : 0))
  still.painter.paint(stillBlobs, stillColors, stillLooks, o.grain ?? 0, o.glow ?? 0.5, o.theme === 'light' ? 1 : 0, t, 8) // a coarser dot grid stays readable at thumbnail size
  ctx.clearRect(0, 0, target.width, target.height)
  ctx.drawImage(still.canvas, 0, 0, target.width, target.height)
}

export function MorphOrb({
  shape = 'eclipse',
  state = 'idle',
  look = 'heat',
  colors = ORB_PALETTES.ember,
  level,
  interactive = true,
  theme = 'auto',
  speed = 1,
  glow = 0.7,
  grain = 0.25,
  size = 240,
  className,
}: MorphOrbProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const props = { shape, state, look, colors, level, interactive, theme, speed, glow, grain, size }
  const latest = useRef(props)
  useEffect(() => {
    latest.current = props
  })

  useEffect(() => {
    const canvas = canvasRef.current
    const painter = canvas && createPainter(canvas)
    if (!canvas || !painter) return

    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    const tgt = new Float32Array(N * 4)
    const cur = new Float32Array(N * 4)
    const vel = new Float32Array(N * 4)
    const out = new Float32Array(N * 4)
    const colT = new Float32Array(12)
    const col = new Float32Array(12)
    const lookW = new Float32Array(ORB_LOOKS.length)
    let colSrc: OrbColors | 'auto' | null = null
    let tick = 0
    let autoLight = pageIsLight(canvas)
    const p = { ...STATES[latest.current.state] }
    let prevState = latest.current.state
    let ph = 0, lv = 0, light = 0, pulse = 0, shake = 0, first = true
    let mx = 9, my = 9, sx = 9, sy = 9 // cursor in orb space, starts far away
    let last = performance.now()
    let raf = 0

    const put: Put = (i, x, y, r, w) => {
      tgt[i * 4] = x
      tgt[i * 4 + 1] = y
      tgt[i * 4 + 2] = r
      tgt[i * 4 + 3] = w
    }
    const onMove = (e: PointerEvent) => {
      const b = canvas.getBoundingClientRect()
      mx = ((e.clientX - b.left) / b.width) * 2 - 1
      my = 1 - ((e.clientY - b.top) / b.height) * 2
    }
    window.addEventListener('pointermove', onMove)

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      const o = latest.current
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const T = now / 1000
      const ease = (rate: number) => (first ? 1 : 1 - Math.exp(-dt * rate))

      for (const key of KEYS) p[key] += (STATES[o.state][key] - p[key]) * ease(5)
      if (o.state !== prevState) {
        if (o.state === 'success') pulse = 1
        if (o.state === 'error' && !reduced) shake = 1
        prevState = o.state
      }
      pulse *= Math.exp(-dt * 3)
      shake *= Math.exp(-dt * 4)
      const voice = o.level ?? (o.state === 'speaking' ? Math.abs(Math.sin(T * 9) * Math.sin(T * 2.3)) : 0.5 + 0.5 * Math.sin(T * 2))
      lv += (voice - lv) * ease(12)
      const poll = tick++ % 12 === 0 // the 'auto' settings re-read the page a few times a second
      if (o.theme === 'auto' && poll) autoLight = pageIsLight(canvas)
      light += ((o.theme === 'auto' ? autoLight : o.theme === 'light' ? 1 : 0) - light) * ease(6)
      ph += dt * p.speed * o.speed * (reduced ? 0.25 : 1)

      tgt.fill(0)
      shapeFn(o.shape)(ph, p.energy, put)
      // Each blob rides a spring to its target: any shape melts into any other, with a little overshoot.
      // Stiffness varies per blob so they arrive one after another instead of as a block.
      for (let i = 0; i < N * 4; i++) {
        if (first) cur[i] = tgt[i]
        const k = 90 + 70 * ((i >> 2) / N)
        vel[i] += (k * (tgt[i] - cur[i]) - (reduced ? 2 : 1.3) * Math.sqrt(k) * vel[i]) * dt
        cur[i] += vel[i] * dt
      }

      if (o.colors !== colSrc || (o.colors === 'auto' && poll)) {
        colSrc = o.colors
        parseColors(o.colors === 'auto' ? autoRamp(canvas) : o.colors, colT)
      }
      for (let i = 0; i < 12; i++) col[i] += (colT[i] - col[i]) * ease(6)
      ORB_LOOKS.forEach((l, i) => (lookW[i] += ((o.look === l ? 1 : 0) - lookW[i]) * ease(6)))

      let total = 0
      for (let i = 0; i < N; i++) total += Math.max(0, cur[i * 4 + 3])
      // collapsed blobs stack up, so cap their combined heat
      const squash = mix(1, Math.min(1, 2.2 / Math.max(total, 0.001)), p.collapse)
      const scale = 1 + p.react * lv * 0.22 + pulse * 0.2
      const gain = (p.gain + p.react * lv * 0.35 + pulse * 0.5) * squash
      sx += (mx - sx) * ease(8)
      sy += (my - sy) * ease(8)
      const pull = o.interactive && !reduced ? 0.35 * Math.max(0, 1 - Math.hypot(sx, sy) / 2.2) : 0
      const jitter = Math.sin(T * 50) * 0.06 * shake
      for (let i = 0; i < N; i++) {
        const j = i * 4
        let x = cur[j] * (1 - p.collapse) * scale + jitter
        let y = cur[j + 1] * (1 - p.collapse) * scale
        const dx = sx - x, dy = sy - y
        const f = pull * Math.exp(-(dx * dx + dy * dy) / 0.6)
        x += dx * f
        y += dy * f
        out[j] = x
        out[j + 1] = y
        out[j + 2] = Math.max(0.001, cur[j + 2] * scale * (1 + p.collapse * 0.4))
        out[j + 3] = Math.max(0, cur[j + 3]) * gain // a spring can undershoot zero
      }
      first = false

      const px = Math.round(o.size * Math.min(devicePixelRatio, 2))
      if (canvas.width !== px) canvas.width = canvas.height = px
      painter.paint(out, col, lookW, o.grain, o.glow, light, T)
    }
    raf = requestAnimationFrame(frame)

    // No loseContext() here: React StrictMode remounts on the same canvas and would get the dead context back.
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onMove)
      painter.dispose()
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label={`Assistant is ${state}`}
      className={className}
      style={{ width: size, height: size }}
    />
  )
}

export default MorphOrb
