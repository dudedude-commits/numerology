'use client'
import { useEffect, useRef } from 'react'

/**
 * Живой дым на весь экран (WebGL): многослойные завихрения, тёплый свет снизу, холодный лиловый сверху.
 * Рука (курсор/палец) разгоняет дым; над созвездием карты ([data-constellation]) дым всегда реже.
 */
const FRAG = `precision highp float;
uniform vec2 r; uniform float t; uniform vec2 m; uniform vec3 c; uniform float k;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float v=0., a=.5; mat2 R=mat2(.8,.6,-.6,.8); for(int j=0;j<6;j++){ v+=a*n(p); p=R*p*2.02; a*=.5; } return v; }
void main(){
  vec2 uv = gl_FragCoord.xy / r; float asp = r.x / r.y; vec2 p = uv * vec2(asp, 1.) * 2.2;
  vec2 q = vec2(fbm(p + vec2(0., t*.04)), fbm(p + vec2(5.2, 1.3 - t*.035)));
  vec2 w = vec2(fbm(p + 3.*q + vec2(1.7, 9.2) + t*.02), fbm(p + 3.*q + vec2(8.3, 2.8) - t*.025));
  float s = fbm(p + 3.5*w);
  float dens = smoothstep(.25, .95, s);
  float dc = length((uv - c.xy) * vec2(asp, 1.));
  dens *= mix(.3, 1., smoothstep(c.z * .35, c.z * 1.25, dc));
  float dm = length((uv - m) * vec2(asp, 1.));
  dens *= mix(.08, 1., smoothstep(.03, .2, dm));
  vec3 cool = vec3(.33,.24,.42), warm = vec3(.95,.62,.38);
  float light = smoothstep(.95, -.1, uv.y) * .7 + .3;
  vec3 col = mix(cool, warm, clamp(w.x*w.x*1.4, 0., 1.) * light) * (.35 + .9*s);
  gl_FragColor = vec4(col * dens * k, dens * .95 * k);
}`
const VERT = 'attribute vec2 a; void main(){ gl_Position = vec4(a,0.,1.); }'

export default function Smoke({ strength = 1 }: { strength?: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const cv = ref.current!
    // Слабое устройство или режим экономии трафика: статичный фон вместо шейдера (бережём INP и батарею)
    const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } }
    const weak = (nav.hardwareConcurrency ?? 8) <= 4 || (nav.deviceMemory ?? 8) <= 4 || !!nav.connection?.saveData
    const gl = weak ? null : cv.getContext('webgl', { premultipliedAlpha: false, antialias: false })
    if (!gl) { cv.classList.add('smoke-fallback'); return }
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    const mobile = matchMedia('(pointer: coarse)').matches
    const minDt = mobile ? 1000 / 30 : 0 // на телефонах 30 кадров в секунду
    let visible = true, last = 0
    const sh = (tp: number, src: string) => { const s = gl.createShader(tp)!; gl.shaderSource(s, src); gl.compileShader(s); return s }
    const pr = gl.createProgram()!; gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr); gl.useProgram(pr)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const loc = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
    const U = (k: string) => gl.getUniformLocation(pr, k)
    const resize = () => { const s = Math.min(devicePixelRatio, 1.5) * 0.6; cv.width = Math.round(innerWidth * s); cv.height = Math.round(innerHeight * s) }
    resize(); addEventListener('resize', resize)
    let mx = -1, my = -1, tmx = -1, tmy = -1
    const move = (e: PointerEvent) => { tmx = e.clientX / innerWidth; tmy = 1 - e.clientY / innerHeight; if (mx < 0) { mx = tmx; my = tmy } }
    addEventListener('pointermove', move, { passive: true })
    let cx = 0.6, cy = 0.55, cr = 0.35, raf = 0
    const frame = (ms: number) => {
      if (!visible || document.hidden) { raf = 0; return } // пауза вне экрана и на скрытой вкладке
      if (minDt && ms - last < minDt) { raf = requestAnimationFrame(frame); return }
      last = ms
      mx += (tmx - mx) * 0.07; my += (tmy - my) * 0.07
      const el = document.querySelector('[data-constellation]') as HTMLElement | null
      if (el) {
        const b = el.getBoundingClientRect()
        cx = (b.left + b.width / 2) / innerWidth; cy = 1 - (b.top + b.height / 2) / innerHeight; cr = (Math.min(b.width, b.height) / 2) / innerHeight
      } else cr = 0
      gl.viewport(0, 0, cv.width, cv.height)
      gl.uniform2f(U('r'), cv.width, cv.height); gl.uniform1f(U('t'), ms / 1000); gl.uniform2f(U('m'), mx, my)
      gl.uniform3f(U('c'), cx, cy, cr); gl.uniform1f(U('k'), strength)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      if (!reduce) raf = requestAnimationFrame(frame)
    }
    const wake = () => { if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame) }
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake() })
    io.observe(cv)
    document.addEventListener('visibilitychange', wake)
    // первый кадр — после того как браузер нарисовал страницу (не мешаем LCP)
    const idle = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback
    if (idle) idle(() => wake(), { timeout: 600 }); else setTimeout(wake, 200)
    return () => { cancelAnimationFrame(raf); io.disconnect(); document.removeEventListener('visibilitychange', wake); removeEventListener('resize', resize); removeEventListener('pointermove', move) }
  }, [strength])
  return <canvas ref={ref} className="smoke" aria-hidden />
}
