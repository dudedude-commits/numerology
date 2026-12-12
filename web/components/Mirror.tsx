'use client'
import { useEffect, useRef, useState } from 'react'
import Wheel from './Wheel'
import type { Sky } from '@/lib/sky'

/** Овальное зеркало в потускневшей серебряной раме. Стекло запотело; пальцем или курсором туман стирается. */
export default function Mirror({ sky, caption, delay = 0.4, candle = true, fogLevel = 0.82, className = '' }:
  { sky: Sky | null; caption?: string; delay?: number; candle?: boolean; fogLevel?: number; className?: string }) {
  return (
    <div className={`mirror ${className}`}>
      <div className="mirror-glass">
        {sky && <Wheel sky={sky} delay={delay} />}
        <Fog level={fogLevel} />
        <div className="mirror-sheen" aria-hidden />
      </div>
      <Frame />
      {candle && <Candle />}
      {caption && <div className="mirror-caption">{caption}</div>}
    </div>
  )
}

function Fog({ level }: { level: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [hint, setHint] = useState(false)
  useEffect(() => {
    const cv = ref.current!, ctx = cv.getContext('2d')!
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    const W = 360, H = 460
    cv.width = W; cv.height = H
    // текстура тумана: мягкие пятна разной плотности
    const tex = document.createElement('canvas'); tex.width = W * 2; tex.height = H
    const tx = tex.getContext('2d')!
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    for (let i = 0; i < 260; i++) {
      const x = rnd() * W * 2, y = rnd() * H, r = 30 + rnd() * 120, a = 0.07 + rnd() * 0.15
      const g = tx.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, `rgba(196,186,166,${a})`); g.addColorStop(1, 'rgba(196,186,166,0)')
      tx.fillStyle = g; tx.fillRect(x - r, y - r, r * 2, r * 2)
    }
    // маска: где туман есть (альфа) — регенерирует, стирается пальцем
    const mask = document.createElement('canvas'); mask.width = W; mask.height = H
    const mx = mask.getContext('2d')!
    mx.fillStyle = '#000'; mx.fillRect(0, 0, W, H)
    let base = 1, raf = 0, wiped = 0
    const start = performance.now()
    const wipe = (x: number, y: number, r = 46) => {
      mx.globalCompositeOperation = 'destination-out'
      const g = mx.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, 'rgba(0,0,0,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)')
      mx.fillStyle = g; mx.fillRect(x - r, y - r, r * 2, r * 2)
      mx.globalCompositeOperation = 'source-over'
      wiped++
    }
    const onMove = (e: PointerEvent) => {
      const rc = cv.getBoundingClientRect()
      wipe(((e.clientX - rc.left) / rc.width) * W, ((e.clientY - rc.top) / rc.height) * H, e.pointerType === 'touch' ? 60 : 46)
    }
    cv.addEventListener('pointermove', onMove)
    cv.addEventListener('pointerdown', onMove)
    const hintT = setTimeout(() => { if (wiped < 5) setHint(true) }, 4200)
    const frame = (ms: number) => {
      const t = (ms - start) / 1000
      // туман постепенно рассеивается до своего уровня, затем «дышит»
      base = level - 0.52 * Math.min(1, t / 3.2) + 0.05 * Math.sin(t * 0.5)
      mx.globalCompositeOperation = 'source-over'
      mx.fillStyle = 'rgba(0,0,0,0.006)'; mx.fillRect(0, 0, W, H)
      ctx.globalCompositeOperation = 'source-over'
      ctx.clearRect(0, 0, W, H)
      ctx.globalAlpha = Math.max(0, base)
      const off = (t * 6) % W
      ctx.drawImage(tex, -off, 0); ctx.drawImage(tex, W * 2 - off, 0)
      ctx.globalAlpha = 1
      ctx.globalCompositeOperation = 'destination-in'
      ctx.drawImage(mask, 0, 0)
      if (wiped > 4) setHint(false)
      if (!reduce || t < 0.1) raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => { cancelAnimationFrame(raf); clearTimeout(hintT); cv.removeEventListener('pointermove', onMove); cv.removeEventListener('pointerdown', onMove) }
  }, [level])
  return (
    <>
      <canvas ref={ref} className="fog" aria-hidden />
      <div className={`mirror-hint ${hint ? 'on' : ''}`} aria-hidden>проведите по стеклу</div>
    </>
  )
}

function Frame() {
  // рама из потемневшего серебра: широкий обод, гравированные канавки, ряд бусин; блик свечи снизу слева
  const beads = Array.from({ length: 72 }, (_, i) => {
    const a = (i / 72) * Math.PI * 2
    return { x: 50 + 46.9 * Math.cos(a), y: 50 + 47.3 * Math.sin(a) }
  })
  const E = (rx: number, ry: number, stroke: string, w: number, extra: Record<string, unknown> = {}) =>
    <ellipse cx="50" cy="50" rx={rx} ry={ry} fill="none" stroke={stroke} strokeWidth={w} vectorEffect="non-scaling-stroke" {...extra} />
  return (
    <svg className="mirror-frame" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
      <defs>
        <linearGradient id="fr" x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0" stopColor="#c3c8bb" />
          <stop offset="0.22" stopColor="#6b7064" />
          <stop offset="0.48" stopColor="#3a3d34" />
          <stop offset="0.7" stopColor="#8c9285" />
          <stop offset="1" stopColor="#2a2c25" />
        </linearGradient>
        <radialGradient id="tarn" cx="0.25" cy="0.9" r="0.55">
          <stop offset="0" stopColor="#f3a650" stopOpacity="0.55" />
          <stop offset="1" stopColor="#f3a650" stopOpacity="0" />
        </radialGradient>
      </defs>
      {E(48.6, 49, 'url(#fr)', 22)}
      {E(48.6, 49, 'url(#tarn)', 22, { style: { opacity: 'var(--flicker)' } })}
      {E(51.5, 51.8, '#1b1c17', 2)}
      {E(50.9, 51.2, '#9ca293', 0.8, { strokeOpacity: 0.6 })}
      {E(45.9, 46.3, '#15160f', 3)}
      {E(45.2, 45.6, '#a9b3a6', 0.8, { strokeOpacity: 0.55 })}
      {E(48.6, 49, '#d8dccd', 0.5, { strokeOpacity: 0.35, strokeDasharray: '1 3' })}
      {beads.map((b, i) => <circle key={i} cx={b.x} cy={b.y} r="0.36" fill="#d2d6c8" fillOpacity={0.35 + (i % 4) * 0.1} />)}
    </svg>
  )
}

function Candle() {
  return (
    <div className="candle" aria-hidden>
      <svg viewBox="0 0 120 300">
        <defs>
          <radialGradient id="halo" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#f3a650" stopOpacity="0.55" />
            <stop offset="0.45" stopColor="#c4672a" stopOpacity="0.16" />
            <stop offset="1" stopColor="#c4672a" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="wax" x1="0" x2="1">
            <stop offset="0" stopColor="#6b5236" />
            <stop offset="0.28" stopColor="#d9bf8a" />
            <stop offset="0.55" stopColor="#c8a66c" />
            <stop offset="1" stopColor="#4a3726" />
          </linearGradient>
          <linearGradient id="fl" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#7a3d1a" stopOpacity="0.9" />
            <stop offset="0.25" stopColor="#f3a650" />
            <stop offset="0.75" stopColor="#ffe3b0" />
            <stop offset="1" stopColor="#fff4dc" stopOpacity="0" />
          </linearGradient>
        </defs>
        <circle cx="60" cy="58" r="58" fill="url(#halo)" style={{ opacity: 'var(--flicker)' as unknown as number }} />
        <g data-candle>
          <path className="flame" d="M60 22 C66 38 72 52 70 66 C68 78 52 78 50 66 C48 52 54 38 60 22 Z" fill="url(#fl)" />
          <path className="flame-core" d="M60 50 C63 58 64 66 62 71 C60 75 58 74 57 70 C56 64 58 58 60 50 Z" fill="#fff6e4" opacity="0.85" />
        </g>
        <path d="M60 74 L60 86" stroke="#2a1d12" strokeWidth="2" strokeLinecap="round" />
        {/* восковой столбик с наплывами */}
        <path d="M38 92 C44 86 52 88 60 86 C68 88 76 85 82 92 L84 292 L36 292 Z" fill="url(#wax)" />
        <path d="M44 90 C45 104 42 118 44 130 C45 137 49 137 49 129 C49 116 50 104 52 89 Z" fill="#e6cf9e" opacity="0.8" />
        <path d="M70 89 C72 98 73 110 71 116 C70 120 67 119 67 114 C67 106 66 98 66 88 Z" fill="#e6cf9e" opacity="0.65" />
        <ellipse cx="60" cy="91" rx="22" ry="4.5" fill="#f0dcae" opacity="0.7" />
        <path d="M36 292 L84 292" stroke="#1a120c" strokeWidth="3" />
      </svg>
    </div>
  )
}
