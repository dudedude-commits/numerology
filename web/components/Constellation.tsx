'use client'
import { useEffect, useRef, useState } from 'react'
import type { Sky, SkyPoint } from '@/lib/sky'
import { getDict, type Lang } from '@/i18n'

/**
 * Натальная карта как созвездие: планеты — звёзды, аспекты — нити (тёплые красные — напряжение,
 * лиловые — поддержка), кольцо градусов из звёздной пыли. ASC слева, зодиак против часовой стрелки.
 * Появляется один раз: пыль по кругу, звёзды, затем нити. Наведение на звезду подсвечивает её связи.
 */
const SIGNS = ['♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓'].map((g) => g + '︎')
const GLYPH: Record<string, string> = { sun: '☉', moon: '☽', mercury: '☿', venus: '♀', mars: '♂', jupiter: '♃', saturn: '♄', uranus: '♅', neptune: '♆', pluto: '♇', trueNode: '☊', chiron: '⚷' }
const HIDE = new Set(['meanLilith', 'trueLilith', 'meanNode'])

interface Star { p: SkyPoint; x: number; y: number; lx: number; ly: number }

export default function Constellation({ sky, className = '', label, lang = 'ru' }: { sky: Sky; className?: string; label?: string; lang?: Lang }) {
  const t = getDict(lang).sky
  const box = useRef<HTMLDivElement>(null)
  const cvRef = useRef<HTMLCanvasElement>(null)
  const [tip, setTip] = useState<{ x: number; y: number; p: SkyPoint } | null>(null)
  const focusRef = useRef<string | null>(null)

  useEffect(() => {
    const el = box.current!, cv = cvRef.current!, g = cv.getContext('2d')!
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    const css = getComputedStyle(document.documentElement)
    const GF = css.getPropertyValue('--f-glyph').trim() || 'sans-serif'
    const DF = css.getPropertyValue('--f-display').trim() || 'sans-serif'
    const pts = sky.points.filter((p) => !HIDE.has(p.id))
    const asc = sky.asc ?? 0
    let W = 0, H = 0, R = 0, cx = 0, cy = 0, stars: Star[] = [], dust: { x: number; y: number; a: number; s: number }[] = []
    const P = (lon: number, rr: number): [number, number] => { const a = Math.PI - ((lon - asc) * Math.PI) / 180; return [cx + rr * Math.cos(a), cy + rr * Math.sin(a)] }

    const layout = () => {
      const b = el.getBoundingClientRect(); W = b.width; H = b.height
      const D = Math.min(devicePixelRatio, 2); cv.width = W * D; cv.height = H * D; g.setTransform(D, 0, 0, D, 0, 0)
      R = Math.min(W, H) * 0.36; cx = W / 2; cy = H / 2
      // разнести близкие подписи
      const s = [...pts].sort((a, b2) => a.lon - b2.lon).map((p) => ({ p, a: p.lon }))
      for (let it = 0; it < 30; it++) for (let i = 0; i < s.length; i++) { const A = s[i], B = s[(i + 1) % s.length]; let gap = B.a - A.a; if (i === s.length - 1) gap += 360; if (gap < 8) { const d = (8 - gap) / 2; A.a -= d; B.a += d } }
      stars = s.map(({ p, a }) => { const [x, y] = P(p.lon, R * 0.78); const [lx, ly] = P(a, R * 0.92); return { p, x, y, lx, ly } })
      let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
      dust = Array.from({ length: Math.round((W * H) / 2600) }, () => ({ x: rnd() * W, y: rnd() * H, a: rnd() * 0.45, s: rnd() < 0.1 ? 1.5 : 0.7 }))
    }

    const by = Object.fromEntries(pts.map((p) => [p.id, p]))
    const t0 = performance.now()
    let raf = 0
    const draw = (ms: number) => {
      const t = reduce ? 99 : (ms - t0) / 1000
      const ring = Math.min(1, t / 1), starIn = Math.min(1, Math.max(0, (t - 0.5) / 0.8)), thread = Math.min(1, Math.max(0, (t - 1) / 1.1))
      const focus = focusRef.current
      g.clearRect(0, 0, W, H)
      for (const d of dust) { g.fillStyle = `rgba(230,220,255,${d.a * (0.75 + 0.25 * Math.sin(ms / 900 + d.x))})`; g.fillRect(d.x, d.y, d.s, d.s) }
      // кольцо градусов из пыли
      for (let i = 0; i < 360 * ring; i++) {
        const major = i % 30 === 0, five = i % 5 === 0
        const [x, y] = P(i, R * (major ? 1.04 : 1))
        g.fillStyle = major ? 'rgba(255,228,180,.9)' : `rgba(220,205,240,${five ? 0.55 : 0.25})`
        g.beginPath(); g.arc(x, y, major ? 1.8 : five ? 1 : 0.6, 0, 7); g.fill()
      }
      g.textAlign = 'center'; g.textBaseline = 'middle'
      g.globalAlpha = ring
      for (let i = 0; i < 12; i++) { const [x, y] = P(i * 30 + 15, R * 1.1); g.font = `${Math.max(13, R * 0.055)}px ${GF}`; g.fillStyle = 'rgba(220,205,240,.6)'; g.fillText(SIGNS[i], x, y) }
      // оси ASC–DSC и MC–IC
      for (const [l, k] of [[sky.asc, 'ASC'], [sky.mc, 'MC']] as const) {
        if (l === null) continue
        const [x1, y1] = P(l, R * 1.18), [x2, y2] = P(l + 180, R * 1.18)
        const gr = g.createLinearGradient(x1, y1, x2, y2); gr.addColorStop(0, 'rgba(255,228,180,.5)'); gr.addColorStop(0.5, 'rgba(255,228,180,.04)'); gr.addColorStop(1, 'rgba(255,228,180,.28)')
        g.strokeStyle = gr; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke()
        const [tx, ty] = P(l, R * 1.25); g.font = `400 ${Math.max(10, R * 0.03)}px ${DF}`; g.fillStyle = 'rgba(255,228,180,.75)'; g.fillText(k, tx, ty)
      }
      // нити аспектов: прорисовываются по длине
      sky.aspects.forEach((a, i) => {
        if (a.nature === 'neutral' || !by[a.a] || !by[a.b]) return
        const k = Math.min(1, Math.max(0, thread * sky.aspects.length * 0.35 - i * 0.35))
        if (k <= 0) return
        const [x1, y1] = P(by[a.a].lon, R * 0.78), [x2, y2] = P(by[a.b].lon, R * 0.78)
        const qx = ((x1 + x2) / 2) * 0.4 + cx * 0.6, qy = ((y1 + y2) / 2) * 0.4 + cy * 0.6
        const on = !focus || a.a === focus || a.b === focus
        g.globalAlpha = on ? 1 : 0.12
        g.strokeStyle = a.nature === 'tense' ? 'rgba(255,120,110,.8)' : 'rgba(200,190,255,.5)'
        g.lineWidth = (a.nature === 'tense' ? 1.2 : 0.85) * (focus && on ? 1.8 : 1)
        g.beginPath(); g.moveTo(x1, y1)
        const N = 40; for (let j = 1; j <= N * k; j++) { const u = j / N; g.lineTo((1 - u) * (1 - u) * x1 + 2 * (1 - u) * u * qx + u * u * x2, (1 - u) * (1 - u) * y1 + 2 * (1 - u) * u * qy + u * u * y2) }
        g.stroke()
      })
      g.globalAlpha = 1
      // звёзды
      stars.forEach((s, i) => {
        const k = Math.min(1, Math.max(0, starIn * stars.length * 0.4 - i * 0.4))
        if (k <= 0) return
        const linked = !focus || s.p.id === focus || sky.aspects.some((a) => (a.a === focus && a.b === s.p.id) || (a.b === focus && a.a === s.p.id))
        g.globalAlpha = k * (linked ? 1 : 0.3)
        const big = s.p.id === 'sun' || s.p.id === 'moon'
        const tw = 1 + 0.12 * Math.sin(ms / 600 + i * 1.7)
        const rr = (big ? R * 0.075 : R * 0.048) * tw
        const gl = g.createRadialGradient(s.x, s.y, 0, s.x, s.y, rr); gl.addColorStop(0, 'rgba(255,242,220,.95)'); gl.addColorStop(0.2, 'rgba(255,214,160,.35)'); gl.addColorStop(1, 'rgba(255,214,160,0)')
        g.fillStyle = gl; g.beginPath(); g.arc(s.x, s.y, rr, 0, 7); g.fill()
        g.strokeStyle = 'rgba(255,240,215,.35)'; g.lineWidth = 0.6; const sp = rr * 0.6
        g.beginPath(); g.moveTo(s.x - sp, s.y); g.lineTo(s.x + sp, s.y); g.moveTo(s.x, s.y - sp); g.lineTo(s.x, s.y + sp); g.stroke()
        g.font = `${Math.max(14, R * 0.055)}px ${GF}`; g.fillStyle = 'rgba(255,236,205,.92)'; g.fillText(GLYPH[s.p.id] ?? '', s.lx, s.ly)
      })
      g.globalAlpha = 1
      if (!reduce || focus !== null) raf = requestAnimationFrame(draw)
    }
    layout()
    const ro = new ResizeObserver(() => layout()); ro.observe(el)
    raf = requestAnimationFrame(draw)
    const hit = (e: PointerEvent) => {
      const b = el.getBoundingClientRect(); const x = e.clientX - b.left, y = e.clientY - b.top
      let best: Star | null = null, bd = 22
      for (const s of stars) { const d = Math.min(Math.hypot(s.x - x, s.y - y), Math.hypot(s.lx - x, s.ly - y)); if (d < bd) { bd = d; best = s } }
      focusRef.current = best?.p.id ?? null
      setTip(best ? { x: Math.min(Math.max(best.x, 95), W - 95), y: best.y, p: best.p } : null)
      if (reduce) raf = requestAnimationFrame(draw)
    }
    const leave = () => { focusRef.current = null; setTip(null) }
    el.addEventListener('pointermove', hit); el.addEventListener('pointerdown', hit); el.addEventListener('pointerleave', leave)
    return () => { cancelAnimationFrame(raf); ro.disconnect(); el.removeEventListener('pointermove', hit); el.removeEventListener('pointerdown', hit); el.removeEventListener('pointerleave', leave) }
  }, [sky])

  const desc = sky.points.filter((p) => !HIDE.has(p.id)).map((p) => `${p.name} ${p.deg}${p.house ? `, ${t.house(p.house)}` : ''}`).join('; ')
  return (
    <div ref={box} className={`constellation ${className}`} data-constellation role="img" aria-label={`${label ?? t.chart}: ${desc}`}>
      <canvas ref={cvRef} />
      {tip && (
        <div className="tip" style={{ left: tip.x, top: tip.y }}>
          <b>{tip.p.name}</b>
          {tip.p.deg}{tip.p.house ? `, ${t.house(tip.p.house)}` : ''}{tip.p.retro ? `, ${t.retro}` : ''}
        </div>
      )}
    </div>
  )
}
