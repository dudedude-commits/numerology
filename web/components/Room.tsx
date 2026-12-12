'use client'
import { useEffect, useRef } from 'react'

/**
 * Комната: дым, поднимающийся от свечи, и общая дымка (WebGL, половинное разрешение).
 * Здесь же — мерцание свечи: переменная --flicker на <html> подсвечивает зеркало и стены.
 */
const FRAG = `
precision mediump float;
uniform vec2 r; uniform float t; uniform vec2 c; uniform float f;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i = floor(p), u = fract(p); u = u*u*(3.0-2.0*u);
  return mix(mix(h(i), h(i+vec2(1,0)), u.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), u.x), u.y); }
float fbm(vec2 p){ float v = 0.0, a = 0.5; mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int k = 0; k < 5; k++) { v += a * n(p); p = m * p; a *= 0.5; } return v; }
void main(){
  vec2 uv = gl_FragCoord.xy / r; float asp = r.x / r.y;
  vec2 p = vec2(uv.x * asp, uv.y);
  vec2 cc = vec2(c.x * asp, c.y);
  // общая дымка
  vec2 q = vec2(fbm(p * 1.4 + vec2(0.0, -t * 0.02)), fbm(p * 1.4 + vec2(5.2, 1.3 - t * 0.025)));
  float haze = fbm(p * 1.8 + 2.2 * q + vec2(t * 0.01, -t * 0.03));
  haze = smoothstep(0.3, 0.9, haze) * 0.8;
  // столб дыма от свечи: поднимается, расширяется, закручивается
  float up = max(p.y - cc.y, 0.0);
  float sway = 0.08 * sin(up * 5.0 - t * 0.6) * up + 0.06 * (fbm(vec2(up * 2.0, t * 0.15)) - 0.5);
  float dx = p.x - cc.x - sway;
  float w = 0.025 + up * 0.28;
  float col = exp(-dx * dx / (w * w)) * smoothstep(0.0, 0.05, up) * smoothstep(1.25, 0.15, up);
  float wisp = fbm(vec2(dx * 6.0, up * 3.0 - t * 0.35) + q * 1.5);
  col *= smoothstep(0.2, 0.8, wisp) * 2.2;
  float s = clamp(haze * 0.6 + col, 0.0, 1.0);
  vec3 smoke = mix(vec3(0.20, 0.165, 0.14), vec3(0.42, 0.33, 0.25), col);
  float glow = exp(-length((p - cc) * vec2(1.0, 1.4)) * 3.2) * 0.22 * f;
  vec3 color = smoke * s + vec3(0.95, 0.62, 0.30) * glow * (0.4 + s);
  gl_FragColor = vec4(color, clamp(s * 0.85 + glow, 0.0, 1.0));
}`
const VERT = `attribute vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }`

export default function Room() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const cv = ref.current!
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    const gl = cv.getContext('webgl', { premultipliedAlpha: false, antialias: false, alpha: true })
    const root = document.documentElement
    let raf = 0, flick = 1, target = 1, last = 0
    const findCandle = () => document.querySelector('[data-candle]') as HTMLElement | null

    let draw: ((time: number, cx: number, cy: number) => void) | null = null
    if (gl) {
      const sh = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); return s }
      const pr = gl.createProgram()!
      gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr); gl.useProgram(pr)
      const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b)
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
      const loc = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
      const uR = gl.getUniformLocation(pr, 'r'), uT = gl.getUniformLocation(pr, 't'), uC = gl.getUniformLocation(pr, 'c'), uF = gl.getUniformLocation(pr, 'f')
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
      draw = (time, cx, cy) => {
        gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT)
        gl.uniform2f(uR, cv.width, cv.height); gl.uniform1f(uT, time); gl.uniform2f(uC, cx, cy); gl.uniform1f(uF, flick)
        gl.drawArrays(gl.TRIANGLES, 0, 3)
      }
    }
    const resize = () => { const k = Math.min(devicePixelRatio, 1.5) * 0.5; cv.width = Math.round(innerWidth * k); cv.height = Math.round(innerHeight * k) }
    resize(); addEventListener('resize', resize)

    const frame = (ms: number) => {
      const time = ms / 1000
      // мерцание: случайные цели со сглаживанием, изредка — «вздох» пламени
      if (ms - last > 90) { last = ms; target = 0.82 + Math.random() * 0.22 - (Math.random() < 0.03 ? 0.25 : 0) }
      flick += (target - flick) * 0.18
      root.style.setProperty('--flicker', flick.toFixed(3))
      const el = findCandle()
      let cx = 0.3, cy = 0.2
      if (el) {
        const rc = el.getBoundingClientRect()
        cx = (rc.left + rc.width / 2) / innerWidth
        cy = 1 - (rc.top + rc.height * 0.08) / innerHeight
        root.style.setProperty('--lx', `${(cx * 100).toFixed(1)}%`); root.style.setProperty('--ly', `${((1 - cy) * 100).toFixed(1)}%`)
      }
      draw?.(time, cx, cy)
      if (!reduce) raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', resize) }
  }, [])
  return (
    <>
      <div className="room" aria-hidden><canvas ref={ref} /></div>
      <div className="room-light" aria-hidden />
      <div className="grain" aria-hidden />
    </>
  )
}
