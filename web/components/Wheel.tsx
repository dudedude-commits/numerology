'use client'
import { useMemo, useRef, useState } from 'react'
import type { Sky, SkyPoint } from '@/lib/sky'
import { SIGN_RU_LIST } from '@/lib/sky'

/** Гравированное колесо натальной карты: Асцендент слева, как принято. Знаки — шрифт Noto Sans Symbols. */
const SIGN_G = ['♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓'].map((g) => g + '︎')
const BODY_G: Record<string, string> = { sun: '☉', moon: '☽', mercury: '☿', venus: '♀', mars: '♂', jupiter: '♃', saturn: '♄', uranus: '♅', neptune: '♆', pluto: '♇', trueNode: '☊', meanLilith: '⚸', chiron: '⚷' }
const HIDE = new Set(['meanLilith'])

const R = { out: 468, band: 402, tick: 394, planet: 334, deg: 296, inner: 262, house: 150 }
const rad = (d: number) => (d * Math.PI) / 180

function spread(ps: SkyPoint[], minGap = 8.5) {
  const s = [...ps].sort((a, b) => a.lon - b.lon).map((p) => ({ p, a: p.lon }))
  for (let it = 0; it < 30; it++) {
    let moved = false
    for (let i = 0; i < s.length; i++) {
      const a = s[i], b = s[(i + 1) % s.length]
      let gap = b.a - a.a; if (i === s.length - 1) gap += 360
      if (gap < minGap) { const push = (minGap - gap) / 2; a.a -= push; b.a += push; moved = true }
    }
    if (!moved) break
  }
  return s
}

export default function Wheel({ sky, live = true, delay = 0, className = '' }: { sky: Sky; live?: boolean; delay?: number; className?: string }) {
  const asc = sky.asc ?? 0
  // экранный угол: долгота растёт против часовой; ASC слева
  const P = (lon: number, r: number) => { const a = rad(180 - (lon - asc)); return [r * Math.cos(a), r * Math.sin(a)] as const }
  const pts = useMemo(() => sky.points.filter((p) => !HIDE.has(p.id)), [sky])
  const placed = useMemo(() => spread(pts), [pts])
  const [focus, setFocus] = useState<string | null>(null)
  const [tip, setTip] = useState<{ x: number; y: number; p: SkyPoint } | null>(null)
  const box = useRef<HTMLDivElement>(null)
  const byId = Object.fromEntries(pts.map((p) => [p.id, p]))
  const d = (s: number) => ({ ['--d' as string]: `${(delay + s).toFixed(2)}s` }) as React.CSSProperties

  const ticks: string[] = []
  for (let i = 0; i < 360; i++) {
    const len = i % 10 === 0 ? 14 : i % 5 === 0 ? 9 : 4
    const [x1, y1] = P(i, R.band), [x2, y2] = P(i, R.band - len)
    ticks.push(`M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`)
  }
  const stars = useMemo(() => Array.from({ length: 90 }, (_, i) => {
    const a = (i * 137.508) % 360, rr = R.out + 14 + ((i * 53) % 46)
    return { x: rr * Math.cos(rad(a)), y: rr * Math.sin(rad(a)), s: 0.6 + ((i * 7) % 10) / 10 }
  }), [])

  return (
    <div ref={box} className={`wheel-wrap ${className}`}>
      <svg className={`wheel ${live ? 'live' : ''} ${focus ? 'focus' : ''}`} viewBox="-540 -540 1080 1080" role="img"
        aria-label={`Натальная карта: ${pts.map((p) => `${p.name} ${p.deg}`).join(', ')}`} style={{ width: '100%', height: '100%' }}>
        <g className="orbit">
          <g className="stars rise" style={d(1.2)}>{stars.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.s} opacity={0.25 + (i % 5) * 0.08} />)}</g>
        </g>
        <circle className="engr draw" pathLength={1} r={R.out} strokeWidth={1.2} style={d(0)} />
        <circle className="engr-2 draw" pathLength={1} r={R.out - 8} strokeWidth={0.6} style={d(0.15)} />
        <circle className="engr draw" pathLength={1} r={R.band} strokeWidth={1} style={d(0.3)} />
        <path className="engr-2 rise" d={ticks.join('')} strokeWidth={0.7} style={d(0.9)} />
        {SIGN_G.map((g, i) => {
          const [x1, y1] = P(i * 30, R.band), [x2, y2] = P(i * 30, R.out - 8)
          const [tx, ty] = P(i * 30 + 15, (R.band + R.out - 8) / 2)
          return (
            <g key={i} className="rise" style={d(0.8 + i * 0.06)}>
              <path className="engr-2" d={`M${x1} ${y1}L${x2} ${y2}`} strokeWidth={0.8} />
              <text className="sign" x={tx} y={ty} fontSize={38} textAnchor="middle" dominantBaseline="central">
                <title>{SIGN_RU_LIST[i]}</title>{g}
              </text>
            </g>
          )
        })}
        <circle className="engr-3 draw" pathLength={1} r={R.inner} strokeWidth={0.8} style={d(0.5)} />
        <circle className="engr-3 draw" pathLength={1} r={R.house} strokeWidth={0.8} style={d(0.6)} />
        {sky.cusps?.map((c, i) => {
          const axis = i === 0 || i === 3 || i === 6 || i === 9
          const [x1, y1] = P(c, R.house), [x2, y2] = P(c, axis ? R.out + 6 : R.band)
          const next = sky.cusps![(i + 1) % 12]; const mid = c + (((next - c) % 360) + 360) % 360 / 2
          const [hx, hy] = P(mid, R.house + 18)
          return (
            <g key={i}>
              <path className={`${axis ? 'engr' : 'engr-3'} draw`} pathLength={1} d={`M${x1} ${y1}L${x2} ${y2}`} strokeWidth={axis ? 1.3 : 0.8} style={d(1.1 + i * 0.05)} />
              <text className="hnum rise" x={hx} y={hy} textAnchor="middle" dominantBaseline="central" style={d(1.6 + i * 0.04)}>{i + 1}</text>
            </g>
          )
        })}
        {sky.asc !== null && (() => { const [x, y] = P(sky.asc!, R.out + 26); return <text className="axis-l rise" x={x} y={y} textAnchor="middle" dominantBaseline="central" style={d(1.9)}>ASC</text> })()}
        {sky.mc !== null && (() => { const [x, y] = P(sky.mc!, R.out + 26); return <text className="axis-l rise" x={x} y={y} textAnchor="middle" dominantBaseline="central" style={d(1.95)}>MC</text> })()}

        {sky.aspects.filter((a) => a.nature !== 'neutral' && byId[a.a] && byId[a.b]).map((a, i) => {
          const [x1, y1] = P(byId[a.a].lon, R.inner - 4), [x2, y2] = P(byId[a.b].lon, R.inner - 4)
          // нить слегка провисает к центру
          const mx = (x1 + x2) * 0.44, my = (y1 + y2) * 0.44
          const on = focus && (a.a === focus || a.b === focus)
          return <path key={i} className={`asp ${a.nature} draw ${on ? 'on' : ''}`} pathLength={1} d={`M${x1.toFixed(1)} ${y1.toFixed(1)}Q${mx.toFixed(1)} ${my.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`} style={d(2.6 + i * 0.12)} />
        })}

        {placed.map(({ p, a }, i) => {
          const [gx, gy] = P(a, R.planet), [dx, dy] = P(a, R.deg)
          const [t1x, t1y] = P(p.lon, R.tick), [t2x, t2y] = P(p.lon, R.tick - 18)
          const [t3x, t3y] = P(p.lon, R.inner), [t4x, t4y] = P(p.lon, R.inner - 8)
          const on = focus === p.id || (focus && sky.aspects.some((x) => (x.a === focus && x.b === p.id) || (x.b === focus && x.a === p.id)))
          const show = (e: React.PointerEvent | React.FocusEvent) => {
            setFocus(p.id)
            const bx = box.current!.getBoundingClientRect()
            const tr = (e.currentTarget as SVGGElement).getBoundingClientRect()
            setTip({ x: tr.left - bx.left + tr.width / 2, y: tr.top - bx.top, p })
          }
          const hide = () => { setFocus(null); setTip(null) }
          return (
            <g key={p.id} className={`planet rise ${on ? 'on' : ''}`} style={d(2 + i * 0.09)} tabIndex={0}
              onPointerEnter={show} onPointerLeave={hide} onFocus={show} onBlur={hide} aria-label={`${p.name}: ${p.deg}${p.house ? `, ${p.house} дом` : ''}`}>
              <circle className="hit" cx={gx} cy={gy} r={26} />
              <path className="engr" d={`M${t1x} ${t1y}L${t2x} ${t2y}M${t3x} ${t3y}L${t4x} ${t4y}`} strokeWidth={1} />
              <text className="g" x={gx} y={gy} textAnchor="middle" dominantBaseline="central">{BODY_G[p.id] ?? '•'}</text>
              <text className="d" x={dx} y={dy} textAnchor="middle" dominantBaseline="central">{Math.floor(((p.lon % 30) + 30) % 30)}°{p.retro ? ' R' : ''}</text>
            </g>
          )
        })}
      </svg>
      {tip && (
        <div className="tip" style={{ left: Math.max(8, tip.x - 100), top: tip.y - 8, transform: 'translateY(-100%)' }}>
          <b>{tip.p.name}</b>
          {tip.p.deg}{tip.p.house ? `, ${tip.p.house}-й дом` : ''}{tip.p.retro ? ', ретроградно' : ''}
        </div>
      )}
    </div>
  )
}
