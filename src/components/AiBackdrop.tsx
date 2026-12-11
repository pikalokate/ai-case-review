import { useEffect, useRef, type RefObject } from 'react'

// A soft studio seen by a camera that flies around by itself: it turns, rises and falls, and comes closer and moves away.
// The camera path and the room (gradient wall, floor that fades into the wall, soft lamps, vignette) follow the glass cube's studio;
// the cube and the pedestal are left out. The shader needs hex values, so the colours live here.
const WALL_LOW = '#aeaeb1'
const WALL_HIGH = '#d9d9db'
const FLOOR_FAR = '#b4b3b6'
const FLOOR_NEAR = '#c9bcb6'
const GLOW = '#ff9a6e'
const HALO = '#f0c9b4'
const LAMP_WARM = '#ffe2d2'
const LAMP_COOL = '#dfe3ff'

// How much faster than the cube's own camera the studio moves.
const SPEED = 2.1
// Once the page has settled into the band, the studio slows down to this share of its speed.
const CALM = 0.4

const rgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

const VERT = `attribute vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }`
const FRAG = `precision highp float;
uniform vec2 uRes;
uniform float uYaw, uPitch, uDist, uT, uSettled;
uniform vec3 uLook;
uniform vec3 uWallLow, uWallHigh, uFloorFar, uFloorNear, uGlow, uHalo, uWarm, uCool;
const float FLOOR_Y = -1.9;

vec3 orbit(vec3 p, vec2 yaw, vec2 pitch) {
  vec3 q = vec3(p.x, pitch.x * p.y - pitch.y * p.z, pitch.y * p.y + pitch.x * p.z);
  return vec3(yaw.x * q.x + yaw.y * q.z, q.y, yaw.x * q.z - yaw.y * q.x);
}
float softbox(vec3 r, vec3 c, vec3 up, vec2 size, float softness) {
  float facing = dot(r, c);
  if (facing <= 0.0) return 0.0;
  vec3 side = normalize(cross(up, c));
  vec3 top = cross(c, side);
  vec2 q = abs(vec2(dot(r, side), dot(r, top)) / facing);
  vec2 inside = 1.0 - smoothstep(size - softness, size, q);
  return inside.x * inside.y;
}
// the lamps drift around the room on their own paths, grow and shrink, and brighten and dim
vec3 lampDir(float a, float h) { return normalize(vec3(cos(a), h, sin(a))); }
vec3 wall(vec3 d, vec3 toCentre) {
  vec3 c = mix(uWallLow, uWallHigh, smoothstep(-0.35, 0.55, d.y));
  float t = uT;
  c += uWarm * (0.22 + 0.16 * sin(t * 0.53)) * softbox(d, lampDir(-2.6 + 0.6 * sin(t * 0.21), 0.4 + 0.2 * sin(t * 0.33)), vec3(0.0, 1.0, 0.0), vec2(0.75 + 0.2 * sin(t * 0.41), 0.6), 0.7);
  c += uCool * (0.22 + 0.14 * sin(t * 0.47 + 2.0)) * softbox(d, lampDir(-0.55 + 0.7 * sin(t * 0.17 + 1.0), 0.35 + 0.25 * sin(t * 0.29 + 1.5)), vec3(0.0, 1.0, 0.0), vec2(0.8, 0.55 + 0.15 * sin(t * 0.37)), 0.75);
  c += vec3(0.38 + 0.12 * sin(t * 0.61 + 4.0)) * softbox(d, lampDir(1.2 + 0.9 * sin(t * 0.13 + 3.0), 1.5 + 0.6 * sin(t * 0.23)), vec3(0.0, 0.0, -1.0), vec2(0.85, 0.65), 0.8);
  c += uHalo * 0.35 * exp(-7.0 * (1.0 - dot(d, toCentre)));
  return c;
}
vec3 glowOn(vec3 p) {
  vec3 v = vec3(0.9 * sin(uT * 0.31), 0.3 + 0.4 * sin(uT * 0.43), 0.9 * cos(uT * 0.27)) - p;
  float d2 = dot(v, v);
  return uGlow * max(v.y, 0.0) * inversesqrt(d2) / (d2 + 1.2) * 1.5;
}
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float aspect = uRes.x / uRes.y;
  float viewHeight = max(8.1, 8.4 / aspect) * uDist / 17.15;
  vec2 screen = (uv - vec2(0.5, 0.45)) * vec2(aspect, 1.0) * viewHeight;
  vec2 yaw = vec2(cos(uYaw), sin(uYaw));
  vec2 pitch = vec2(cos(uPitch), sin(uPitch));
  vec3 look = uLook;
  vec3 o = orbit(vec3(0.0, 0.0, uDist), yaw, pitch) + look;
  vec3 d = normalize(orbit(vec3(screen, 0.0), yaw, pitch) + look - o);
  // slow waves bend the view, so the light and the horizon ripple softly instead of sliding as flat bands
  d.y += 0.07 * sin(d.x * 2.6 + uT * 0.7) + 0.05 * sin(d.z * 3.4 - uT * 0.55) + 0.03 * sin((d.x + d.z) * 5.0 + uT * 0.9);
  d.x += 0.04 * sin(d.y * 3.0 + uT * 0.6);
  d = normalize(d);
  vec3 centre = vec3(0.0, 1.39, 0.0);
  vec3 back = wall(d, normalize(centre - o));
  vec3 col = back;
  if (d.y < -0.0001) {
    float t = (FLOOR_Y - o.y) / d.y;
    if (t > 0.0) {
      vec3 p = o + d * t;
      float r2 = dot(p.xz, p.xz);
      vec3 f = mix(uFloorFar, uFloorNear, exp(-r2 / 18.0)) + glowOn(p);
      col = mix(f, back, smoothstep(24.0, 90.0, t));
    }
  }
  // settled in the band: a soft white light always glows behind the orb, drifting and rippling slowly, so the band never turns flat grey
  vec2 q = (uv - vec2(0.5 + 0.12 * sin(uT * 0.21), 0.68 + 0.08 * sin(uT * 0.17))) * vec2(aspect * 0.55, 1.5);
  q.y += 0.12 * sin(q.x * 2.2 + uT * 0.35);
  float white = exp(-dot(q, q) * 1.6);
  col = mix(col, vec3(1.0, 0.985, 0.975), uSettled * 0.9 * white);
  vec2 edge = (uv - 0.5) * vec2(aspect * 0.8, 1.0);
  col *= 1.0 - 0.22 * smoothstep(0.2, 1.3, length(edge));
  gl_FragColor = vec4(min(col, vec3(1.0)), 1.0);
}`

/** `settled` (0 full page … 1 settled in the band) lets the studio calm down once the page has opened. `pace` slows the whole studio (1 = normal). */
export function AiBackdrop({ className, settled, pace: slow = 1 }: { className?: string; settled?: RefObject<number>; pace?: number }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const gl = canvas?.getContext('webgl', { antialias: false, alpha: false })
    if (!canvas || !gl) return
    const sh = (type: number, src: string) => {
      const s = gl.createShader(type)!
      gl.shaderSource(s, src)
      gl.compileShader(s)
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error('AiBackdrop shader:', gl.getShaderInfoLog(s))
      return s
    }
    const prog = gl.createProgram()!
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT))
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG))
    gl.bindAttribLocation(prog, 0, 'a')
    gl.linkProgram(prog)
    gl.useProgram(prog)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    const u = (n: string) => gl.getUniformLocation(prog, n)
    gl.uniform3fv(u('uWallLow'), rgb(WALL_LOW))
    gl.uniform3fv(u('uWallHigh'), rgb(WALL_HIGH))
    gl.uniform3fv(u('uFloorFar'), rgb(FLOOR_FAR))
    gl.uniform3fv(u('uFloorNear'), rgb(FLOOR_NEAR))
    gl.uniform3fv(u('uGlow'), rgb(GLOW))
    gl.uniform3fv(u('uHalo'), rgb(HALO))
    gl.uniform3fv(u('uWarm'), rgb(LAMP_WARM))
    gl.uniform3fv(u('uCool'), rgb(LAMP_COOL))
    const uRes = u('uRes'), uYaw = u('uYaw'), uPitch = u('uPitch'), uDist = u('uDist'), uLook = u('uLook'), uT = u('uT'), uSettled = u('uSettled')

    let raf = 0
    let last = performance.now()
    let yaw = 0
    let clock = 0
    let pace = SPEED
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      // ease the pace toward its target, so slowing down never looks like a jump
      pace += (SPEED * (1 - (1 - CALM) * (settled?.current ?? 0)) - pace) * (1 - Math.exp(-dt * 1.5))
      clock += dt * pace * slow
      const c = clock
      // the camera keeps turning, but at a changing pace; several slow waves that never line up, so the flight doesn't repeat
      yaw += (0.35 + 0.25 * Math.sin(c * 0.23)) * dt * pace * slow
      const w = Math.min(1, clock / 1.5)
      const pitch = -0.3 + w * (-0.27 + 0.1 * Math.sin(c * 0.62 - 0.216) + 0.06 * Math.sin(c * 1.37 + 1) + 0.3)
      const dist = 9.2 + w * (15 + 4 * Math.sin(c * 0.48 - Math.PI / 2) + 2 * Math.sin(c * 1.09 + 2) - 9.2)
      const px = Math.min(devicePixelRatio || 1, 1.5)
      const w2 = Math.max(1, Math.round(canvas.clientWidth * px)), h2 = Math.max(1, Math.round(canvas.clientHeight * px))
      if (canvas.width !== w2 || canvas.height !== h2) { canvas.width = w2; canvas.height = h2 }
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.uniform2f(uRes, canvas.width, canvas.height)
      gl.uniform1f(uYaw, yaw)
      gl.uniform1f(uPitch, pitch)
      gl.uniform1f(uDist, dist)
      gl.uniform3f(uLook, 0.7 * Math.sin(c * 0.29), 0.8 + 0.5 * Math.sin(c * 0.37), 0.5 * Math.sin(c * 0.41 + 1))
      gl.uniform1f(uT, c)
      gl.uniform1f(uSettled, settled?.current ?? 0)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [settled, slow])

  return <canvas ref={ref} aria-hidden="true" className={className} />
}
