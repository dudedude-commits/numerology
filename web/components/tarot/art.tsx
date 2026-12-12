/**
 * Собственные гравюры карт таро: тонкая серебряная линия на тёмном воске.
 * Всё рисуется кодом (SVG), без сторонних изображений и без копий существующих колод.
 * viewBox карты: 0 0 300 500. Центр рисунка: (150, 235).
 */
import type { ReactNode } from 'react'
import type { TarotCardData, TarotSuit } from './types'

const W = 300, H = 500, CX = 150, CY = 235

const ROMAN = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI']

/* ---------- геометрия ---------- */
const P = (pts: [number, number][]) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ')
function starPath(cx: number, cy: number, r1: number, r2: number, n: number, rot = -Math.PI / 2) {
  const pts: [number, number][] = []
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 ? r2 : r1, a = rot + (i * Math.PI) / n
    pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)])
  }
  return P(pts) + 'Z'
}
function rays(cx: number, cy: number, r1: number, r2: number, n: number, wavy = false): ReactNode {
  return Array.from({ length: n }, (_, i) => {
    const a = (i * 2 * Math.PI) / n
    const x1 = cx + r1 * Math.cos(a), y1 = cy + r1 * Math.sin(a)
    const len = i % 2 && wavy ? r2 * 0.92 : r2
    const x2 = cx + len * Math.cos(a), y2 = cy + len * Math.sin(a)
    if (wavy && i % 2) {
      const mx = (x1 + x2) / 2 + 5 * Math.cos(a + Math.PI / 2), my = (y1 + y2) / 2 + 5 * Math.sin(a + Math.PI / 2)
      return <path key={i} d={`M${x1} ${y1} Q${mx} ${my} ${x2} ${y2}`} />
    }
    return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} />
  })
}
/** Штриховка внутри круга — как резцом по металлу. */
function hatchCircle(cx: number, cy: number, r: number, step = 5, angle = -35): ReactNode {
  const lines: ReactNode[] = []
  for (let d = -r + step / 2; d < r; d += step) {
    const h = Math.sqrt(r * r - d * d)
    lines.push(<line key={d} x1={cx - h} y1={cy + d} x2={cx + h} y2={cy + d} />)
  }
  return <g className="hatch" transform={`rotate(${angle} ${cx} ${cy})`}>{lines}</g>
}
const crescent = (cx: number, cy: number, r: number, k = 0.55) =>
  `M${cx} ${cy - r} A${r} ${r} 0 1 0 ${cx} ${cy + r} A${r * k} ${r} 0 1 1 ${cx} ${cy - r}Z`
function waves(x: number, y: number, w: number, rows = 3, amp = 4, gap = 9): ReactNode {
  return Array.from({ length: rows }, (_, r) => {
    let d = `M${x} ${y + r * gap}`
    for (let i = 0; i < w; i += 20) d += ` q5 ${-amp} 10 0 t10 0`
    return <path key={r} d={d} />
  })
}
const rose = (cx: number, cy: number, r: number) => (
  <g>
    {Array.from({ length: 5 }, (_, i) => {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5
      return <circle key={i} cx={cx + r * 0.55 * Math.cos(a)} cy={cy + r * 0.55 * Math.sin(a)} r={r * 0.5} />
    })}
    <circle cx={cx} cy={cy} r={r * 0.28} />
  </g>
)

/* ---------- эмблемы мастей ---------- */
export function SuitEmblem({ suit, x, y, s = 1 }: { suit: TarotSuit; x: number; y: number; s?: number }) {
  const t = `translate(${x} ${y}) scale(${s})`
  switch (suit) {
    case 'wands': // посох с почками
      return (
        <g transform={t}>
          <path d="M-3 32 L-2 -30 Q0 -36 2 -30 L3 32 Z" />
          <path d="M-2 -14 q-8 -4 -10 -12 M2 -2 q8 -4 10 -12 M-2 12 q-7 -2 -9 -9" />
          <circle cx={-12} cy={-27} r={2.2} /><circle cx={12} cy={-15} r={2.2} /><circle cx={-11} cy={2} r={2} />
        </g>
      )
    case 'cups': // кубок
      return (
        <g transform={t}>
          <path d="M-16 -26 Q-16 2 0 6 Q16 2 16 -26 Z" />
          <path d="M-16 -26 Q0 -20 16 -26" />
          <path d="M0 6 L0 20 M-11 26 Q0 18 11 26 Z" />
          <path d="M-9 -14 Q0 -9 9 -14" className="thin" />
        </g>
      )
    case 'swords': // меч остриём вверх
      return (
        <g transform={t}>
          <path d="M0 -34 L4 -26 L4 14 L-4 14 L-4 -26 Z" />
          <path d="M-14 14 L14 14 M-14 14 q-3 3 0 5 M14 14 q3 3 0 5" />
          <path d="M-2 18 L-2 28 L2 28 L2 18 M0 28 m-4 3 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0" />
          <line x1={0} y1={-24} x2={0} y2={10} className="thin" />
        </g>
      )
    case 'pentacles': // монета с пентаграммой
      return (
        <g transform={t}>
          <circle r={24} /><circle r={19} className="thin" />
          <path d={starPath(0, 0, 17, 6.5, 5)} />
        </g>
      )
  }
}

/* Расположение очков на младших картах 1–10 (в координатах карты) */
const PIPS: Record<number, [number, number][]> = {
  1: [[CX, CY]],
  2: [[CX, CY - 70], [CX, CY + 70]],
  3: [[CX, CY - 85], [CX, CY], [CX, CY + 85]],
  4: [[CX - 48, CY - 60], [CX + 48, CY - 60], [CX - 48, CY + 60], [CX + 48, CY + 60]],
  5: [[CX - 50, CY - 70], [CX + 50, CY - 70], [CX, CY], [CX - 50, CY + 70], [CX + 50, CY + 70]],
  6: [[CX - 50, CY - 80], [CX + 50, CY - 80], [CX - 50, CY], [CX + 50, CY], [CX - 50, CY + 80], [CX + 50, CY + 80]],
  7: [[CX - 50, CY - 85], [CX + 50, CY - 85], [CX, CY - 42], [CX - 50, CY], [CX + 50, CY], [CX - 50, CY + 85], [CX + 50, CY + 85]],
  8: [[CX - 50, CY - 90], [CX + 50, CY - 90], [CX - 50, CY - 30], [CX + 50, CY - 30], [CX - 50, CY + 30], [CX + 50, CY + 30], [CX - 50, CY + 90], [CX + 50, CY + 90]],
  9: [[CX - 52, CY - 90], [CX + 52, CY - 90], [CX - 52, CY - 30], [CX + 52, CY - 30], [CX, CY], [CX - 52, CY + 30], [CX + 52, CY + 30], [CX - 52, CY + 90], [CX + 52, CY + 90]],
  10: [[CX - 52, CY - 95], [CX + 52, CY - 95], [CX, CY - 62], [CX - 52, CY - 32], [CX + 52, CY - 32], [CX - 52, CY + 32], [CX + 52, CY + 32], [CX, CY + 62], [CX - 52, CY + 95], [CX + 52, CY + 95]],
}
const PIP_SCALE: Record<number, number> = { 1: 2.6, 2: 1.35, 3: 1.15, 4: 1.1, 5: 1, 6: 0.95, 7: 0.9, 8: 0.82, 9: 0.8, 10: 0.74 }

function MinorArt({ suit, n }: { suit: TarotSuit; n: number }) {
  if (n <= 10) {
    return (
      <g>
        {n === 1 && <>{hatchCircle(CX, CY, 78, 6)}{rays(CX, CY, 84, 100, 24)}</>}
        {PIPS[n].map(([x, y], i) => <SuitEmblem key={i} suit={suit} x={x} y={y} s={PIP_SCALE[n]} />)}
      </g>
    )
  }
  // фигурные карты: эмблема масти и знак ранга
  const mark: Record<number, ReactNode> = {
    11: <path d={`M${CX - 10} ${CY - 120} Q${CX + 30} ${CY - 150} ${CX + 22} ${CY - 92} Q${CX + 6} ${CY - 108} ${CX - 10} ${CY - 120} Z M${CX - 10} ${CY - 120} L${CX + 18} ${CY - 98}`} />, // перо
    12: <path d={`M${CX - 26} ${CY - 92} L${CX - 26} ${CY - 122} Q${CX} ${CY - 150} ${CX + 26} ${CY - 122} L${CX + 26} ${CY - 92} Z M${CX - 26} ${CY - 112} L${CX + 26} ${CY - 112} M${CX} ${CY - 112} L${CX} ${CY - 92}`} />, // шлем
    13: <path d={`M${CX - 28} ${CY - 92} L${CX - 32} ${CY - 124} L${CX - 14} ${CY - 108} L${CX} ${CY - 132} L${CX + 14} ${CY - 108} L${CX + 32} ${CY - 124} L${CX + 28} ${CY - 92} Z`} />, // венец
    14: <path d={`M${CX - 34} ${CY - 92} L${CX - 38} ${CY - 128} L${CX - 18} ${CY - 110} L${CX - 9} ${CY - 136} L${CX} ${CY - 114} L${CX + 9} ${CY - 136} L${CX + 18} ${CY - 110} L${CX + 38} ${CY - 128} L${CX + 34} ${CY - 92} Z M${CX} ${CY - 136} l0 -10 M${CX - 5} ${CY - 142} l10 0`} />, // корона
  }
  return (
    <g>
      <ellipse cx={CX} cy={CY + 20} rx={92} ry={108} className="thin" />
      {hatchCircle(CX, CY + 20, 70, 6, 30)}
      {mark[n]}
      <SuitEmblem suit={suit} x={CX} y={CY + 20} s={2.2} />
      {n === 12 && <path d={`M${CX - 80} ${CY + 120} q40 -18 80 0 t80 0`} />}
      {n === 13 && rose(CX - 70, CY + 110, 9)}
      {n === 13 && rose(CX + 70, CY + 110, 9)}
      {n === 14 && <path d={`M${CX - 70} ${CY + 128} L${CX + 70} ${CY + 128} M${CX - 60} ${CY + 128} L${CX - 60} ${CY + 112} M${CX + 60} ${CY + 128} L${CX + 60} ${CY + 112}`} />}
    </g>
  )
}

/* ---------- старшие арканы ---------- */
function MajorArt({ n }: { n: number }) {
  switch (n) {
    case 0: // Шут: край обрыва, посох с узелком, солнце, роза
      return (<g>
        <circle cx={220} cy={120} r={22} />{rays(220, 120, 28, 40, 16)}
        <path d="M60 330 L150 330 L175 345 L185 400" />{hatchCircle(110, 360, 28, 5)}
        <path d="M90 300 L190 170" /><circle cx={196} cy={162} r={13} />{hatchCircle(196, 162, 12, 4)}
        {rose(110, 230, 14)}<path d="M110 244 Q104 270 112 300" />
      </g>)
    case 1: // Маг: знак бесконечности, стол, четыре орудия
      return (<g>
        <path d="M150 120 C125 95 95 95 95 120 C95 145 125 145 150 120 C175 95 205 95 205 120 C205 145 175 145 150 120 Z" />
        <path d="M150 150 L150 210 M140 150 L160 150" />
        <path d="M60 300 L240 300 M70 300 L70 350 M230 300 L230 350" />
        <SuitEmblem suit="wands" x={88} y={268} s={0.75} /><SuitEmblem suit="cups" x={130} y={276} s={0.75} />
        <SuitEmblem suit="swords" x={172} y={268} s={0.75} /><SuitEmblem suit="pentacles" x={213} y={280} s={0.7} />
        {rays(150, 120, 70, 82, 24)}
      </g>)
    case 2: // Жрица: две колонны, покров, полумесяц
      return (<g>
        <rect x={70} y={110} width={30} height={240} /><rect x={200} y={110} width={30} height={240} />
        <g className="hatch">{Array.from({ length: 24 }, (_, i) => <line key={i} x1={72} y1={114 + i * 10} x2={98} y2={114 + i * 10} />)}</g>
        <text x={85} y={240} className="glyph">B</text><text x={215} y={240} className="glyph">J</text>
        <path d="M100 150 Q150 190 200 150 M100 190 Q150 230 200 190" className="thin" />
        <path d={crescent(150, 300, 30, 0.6)} />
        <circle cx={150} cy={160} r={14} /><path d="M136 160 L164 160 M150 146 L150 174" />
      </g>)
    case 3: // Императрица: знак Венеры, колосья, звёздный венец
      return (<g>
        <circle cx={150} cy={210} r={48} />{hatchCircle(150, 210, 40, 5)}
        <path d="M150 258 L150 320 M122 292 L178 292" />
        {Array.from({ length: 12 }, (_, i) => { const a = Math.PI + (i * Math.PI) / 11; return <path key={i} d={starPath(150 + 82 * Math.cos(a), 205 + 82 * Math.sin(a), 6, 2.4, 6)} /> })}
        {[70, 230].map((x) => <g key={x}><path d={`M${x} 350 L${x} 260`} />{Array.from({ length: 5 }, (_, i) => <path key={i} d={`M${x} ${270 + i * 14} q-9 -6 -10 -14 M${x} ${270 + i * 14} q9 -6 10 -14`} />)}</g>)}
      </g>)
    case 4: // Император: трон-куб, рога овна, держава
      return (<g>
        <rect x={90} y={200} width={120} height={130} />{hatchCircle(150, 265, 50, 6, 0)}
        <path d="M90 200 L110 180 L230 180 L210 200 M210 330 L230 310 L230 180" />
        <path d="M90 200 C60 200 55 160 80 155 C100 152 102 175 88 178" />
        <path d="M210 200 C240 200 245 160 220 155 C200 152 198 175 212 178" />
        <circle cx={150} cy={135} r={22} /><path d="M128 135 L172 135 M150 113 L150 95 M142 103 L158 103" />
      </g>)
    case 5: // Иерофант: тройной крест и скрещённые ключи
      return (<g>
        <path d="M150 100 L150 330 M130 130 L170 130 M122 155 L178 155 M114 180 L186 180" />
        <path d="M80 330 L220 230 M80 230 L220 330" />
        <circle cx={80} cy={330} r={12} /><circle cx={80} cy={230} r={12} />
        <path d="M212 236 L222 226 M226 240 L216 230 M212 324 L222 334 M226 320 L216 330" />
        {rays(150, 100, 16, 30, 12)}
      </g>)
    case 6: // Влюблённые: солнце, крылья, два сплетённых кольца
      return (<g>
        <circle cx={150} cy={115} r={20} />{rays(150, 115, 26, 42, 20, true)}
        <path d="M150 170 C110 150 70 170 60 210 C90 195 120 195 150 210 C180 195 210 195 240 210 C230 170 190 150 150 170 Z" />
        <circle cx={128} cy={280} r={38} /><circle cx={172} cy={280} r={38} />
        <path d="M95 345 L205 345" className="thin" />
      </g>)
    case 7: // Колесница: звёздный полог, повозка, колёса
      return (<g>
        <path d="M70 130 Q150 100 230 130 L230 150 Q150 120 70 150 Z" />
        {[95, 125, 150, 175, 205].map((x, i) => <path key={i} d={starPath(x, 126 + (i % 2) * 4, 5, 2, 6)} />)}
        <path d="M80 150 L80 290 M220 150 L220 290" />
        <rect x={80} y={210} width={140} height={80} />{hatchCircle(150, 250, 34, 5)}
        <circle cx={105} cy={315} r={26} /><circle cx={195} cy={315} r={26} />
        {rays(105, 315, 0, 26, 8)}{rays(195, 315, 0, 26, 8)}
        <path d={starPath(150, 250, 16, 6, 8)} />
      </g>)
    case 8: // Сила: бесконечность, грива-солнце, гирлянда
      return (<g>
        <path d="M150 110 C130 90 105 90 105 110 C105 130 130 130 150 110 C170 90 195 90 195 110 C195 130 170 130 150 110 Z" />
        <circle cx={150} cy={250} r={46} />{rays(150, 250, 50, 84, 28, true)}
        <path d="M130 240 q5 -6 10 0 M160 240 q5 -6 10 0 M138 268 Q150 278 162 268" />
        {Array.from({ length: 9 }, (_, i) => { const a = Math.PI * 0.15 + (i * Math.PI * 0.7) / 8; return <circle key={i} cx={150 + 108 * Math.cos(a)} cy={250 + 108 * Math.sin(a)} r={5} /> })}
      </g>)
    case 9: // Отшельник: фонарь со звездой, посох
      return (<g>
        <path d="M190 110 L190 360" />
        <path d="M115 175 L155 175 L160 190 L160 255 L110 255 L110 190 Z M112 175 L135 150 L158 175 M135 150 L135 138" />
        <path d={starPath(135, 222, 18, 8, 6)} />{rays(135, 222, 40, 60, 12)}
        <path d="M80 360 Q150 330 230 360" className="thin" />
      </g>)
    case 10: // Колесо Фортуны
      return (<g>
        <circle cx={150} cy={235} r={95} /><circle cx={150} cy={235} r={75} /><circle cx={150} cy={235} r={22} />
        {rays(150, 235, 22, 75, 8)}
        {['☿', '☉', '♄', '☽'].map((g, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 2; return <text key={i} x={150 + 85 * Math.cos(a)} y={240 + 85 * Math.sin(a)} className="glyph">{g}</text> })}
        {hatchCircle(150, 235, 20, 4)}
      </g>)
    case 11: // Справедливость: весы и меч
      return (<g>
        <path d="M150 100 L156 112 L156 330 L144 330 L144 112 Z" /><path d="M125 330 L175 330 M150 330 L150 350" />
        <path d="M80 175 L220 175 M150 160 L150 175" />
        <path d="M80 175 L60 235 L100 235 Z M220 175 L200 235 L240 235 Z" className="thin" />
        <path d="M55 235 Q80 255 105 235 M195 235 Q220 255 245 235" />
      </g>)
    case 12: // Повешенный: живой тау-крест, нимб внизу
      return (<g>
        <path d="M80 120 L220 120 M110 120 L110 340 M190 120 L190 340" />
        {[95, 130, 170, 205].map((x) => <path key={x} d={`M${x} 120 q-6 -10 0 -18 q6 8 0 18`} />)}
        <path d="M150 120 L150 210 M150 210 L125 250 L175 250 Z" />
        <circle cx={150} cy={290} r={26} />{rays(150, 290, 30, 48, 18)}
      </g>)
    case 13: // Смерть (обновление): восходящее солнце между башнями и белая роза
      return (<g>
        <path d="M70 330 L70 220 L95 220 L95 330 M205 330 L205 220 L230 220 L230 330" />
        <path d="M70 220 L82 205 L95 220 M205 220 L217 205 L230 220" />
        <path d="M110 300 A40 40 0 0 1 190 300" />{rays(150, 300, 48, 72, 18)}
        <path d="M60 300 L240 300" />{waves(70, 318, 160, 3, 3, 9)}
        {rose(150, 165, 26)}<path d="M150 192 L150 225" />
      </g>)
    case 14: // Умеренность: два кубка, поток между ними
      return (<g>
        <path d={starPath(150, 120, 14, 6, 6)} /><path d="M120 150 L180 150 L150 200 Z" className="thin" />
        <g transform="translate(95 260) rotate(-20)"><SuitEmblem suit="cups" x={0} y={0} s={1.3} /></g>
        <g transform="translate(205 240) rotate(20)"><SuitEmblem suit="cups" x={0} y={0} s={1.3} /></g>
        <path d="M108 232 C140 190 170 190 196 214" /><path d="M112 238 C142 200 168 200 192 220" className="thin" />
        {waves(70, 330, 160, 2, 3, 9)}
      </g>)
    case 15: // Дьявол (привязанности): перевёрнутая пентаграмма и цепь
      return (<g>
        <circle cx={150} cy={160} r={50} /><path d={starPath(150, 160, 46, 18, 5, Math.PI / 2)} />
        {Array.from({ length: 6 }, (_, i) => <ellipse key={i} cx={150} cy={232 + i * 22} rx={9} ry={14} transform={`rotate(${i % 2 ? 90 : 0} 150 ${232 + i * 22})`} />)}
        <path d="M80 360 L220 360 M100 345 L200 345" />
      </g>)
    case 16: // Башня: молния, корона, искры
      return (<g>
        <path d="M115 350 L125 160 L175 160 L185 350 Z" /><g className="hatch">{Array.from({ length: 18 }, (_, i) => <line key={i} x1={122} y1={175 + i * 10} x2={178} y2={175 + i * 10} />)}</g>
        <path d="M120 160 L118 135 L132 148 L150 125 L168 148 L182 135 L180 160" />
        <path d="M220 90 L170 150 L195 150 L150 210" />
        <rect x={140} y={200} width={20} height={34} />
        {[[85, 220], [95, 280], [210, 250], [220, 300], [80, 330]].map(([x, y], i) => <path key={i} d={starPath(x, y, 6, 2, 4)} />)}
      </g>)
    case 17: // Звезда
      return (<g>
        <path d={starPath(150, 175, 62, 22, 8)} /><path d={starPath(150, 175, 40, 16, 8, -Math.PI / 2 + Math.PI / 8)} className="thin" />
        {[[70, 120], [230, 120], [60, 210], [240, 210], [90, 280], [210, 280], [150, 90]].map(([x, y], i) => <path key={i} d={starPath(x, y, 11, 4, 8)} />)}
        {waves(70, 320, 160, 4, 4, 10)}
      </g>)
    case 18: // Луна: лик, капли, две башни, тропа
      return (<g>
        <circle cx={150} cy={145} r={44} /><path d={crescent(150, 145, 44, 0.45)} />{hatchCircle(150, 145, 40, 5)}
        {rays(150, 145, 50, 66, 24, true)}
        {[[110, 215], [150, 225], [190, 215], [130, 245], [170, 245]].map(([x, y], i) => <path key={i} d={`M${x} ${y - 7} q5 7 0 10 q-5 -3 0 -10`} />)}
        <path d="M60 330 L60 250 L85 250 L85 330 M215 330 L215 250 L240 250 L240 330" />
        <path d="M150 360 C140 330 165 310 150 280" />{waves(70, 345, 160, 2, 3, 9)}
      </g>)
    case 19: // Солнце: лик, прямые и волнистые лучи, подсолнухи
      return (<g>
        <circle cx={150} cy={190} r={52} />{hatchCircle(150, 190, 46, 5)}
        {rays(150, 190, 60, 100, 32, true)}
        {[90, 150, 210].map((x) => <g key={x}><circle cx={x} cy={330} r={14} />{rays(x, 330, 14, 22, 12)}<path d={`M${x} 344 L${x} 365`} /></g>)}
      </g>)
    case 20: // Суд: труба с флагом, лучи, восстающие из волн
      return (<g>
        <path d="M60 150 Q100 110 150 130 Q200 110 240 150" className="thin" />{rays(150, 140, 22, 46, 16)}
        <path d="M100 175 L200 230 L205 222 L104 168 Z M200 226 L220 210 L225 250 Z" />
        <rect x={130} y={190} width={36} height={26} transform="rotate(29 148 203)" /><path d="M148 192 L148 214 M138 203 L158 203" transform="rotate(29 148 203)" />
        {[100, 150, 200].map((x) => <path key={x} d={`M${x - 14} 330 Q${x} 290 ${x + 14} 330`} />)}
        {waves(70, 330, 160, 3, 3, 10)}
      </g>)
    case 21: // Мир: венок-овал, ленты, четыре стихии по углам
      return (<g>
        <ellipse cx={150} cy={235} rx={70} ry={105} />
        {Array.from({ length: 28 }, (_, i) => { const a = (i * 2 * Math.PI) / 28; const x = 150 + 70 * Math.cos(a), y = 235 + 105 * Math.sin(a); return <path key={i} d={`M${x} ${y} l${8 * Math.cos(a + 0.8)} ${8 * Math.sin(a + 0.8)}`} /> })}
        <path d="M130 130 q20 -14 40 0 M130 340 q20 14 40 0" />
        <path d={starPath(150, 235, 30, 12, 4)} />{hatchCircle(150, 235, 26, 4)}
        <SuitEmblem suit="wands" x={62} y={115} s={0.55} /><SuitEmblem suit="cups" x={238} y={115} s={0.55} />
        <SuitEmblem suit="swords" x={62} y={355} s={0.55} /><SuitEmblem suit="pentacles" x={238} y={355} s={0.55} />
      </g>)
    default:
      return null
  }
}

/* ---------- рамка ---------- */
function Frame() {
  const corner = (x: number, y: number, sx: number, sy: number) => (
    <path d={`M${x} ${y + 26 * sy} L${x} ${y} L${x + 26 * sx} ${y} M${x + 6 * sx} ${y + 6 * sy} m0 0 a4 4 0 1 0 0.1 0`} />
  )
  return (
    <g>
      <rect x={10} y={10} width={W - 20} height={H - 20} rx={14} className="thin" />
      <rect x={18} y={18} width={W - 36} height={H - 36} rx={8} />
      {corner(26, 26, 1, 1)}{corner(W - 26, 26, -1, 1)}{corner(26, H - 26, 1, -1)}{corner(W - 26, H - 26, -1, -1)}
      <line x1={40} y1={70} x2={W - 40} y2={70} className="thin" />
      <line x1={40} y1={H - 80} x2={W - 40} y2={H - 80} className="thin" />
    </g>
  )
}

/** Лицевая сторона карты: гравюра, нарисованная кодом, или рисунок колоды 1909 года (imageSrc) в той же рамке. */
export function CardFace({ card, className, imageSrc }: { card: TarotCardData; className?: string; imageSrc?: string }) {
  if (imageSrc) return <PhotoFace card={card} className={className} src={imageSrc} />
  const top = card.arcana === 'major' ? ROMAN[card.number] : card.rank ?? ''
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} role="img" aria-label={card.text.name} xmlns="http://www.w3.org/2000/svg">
      <style>{`
        .ink{fill:none;stroke:var(--silver,#aab5a6);stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
        .ink .thin{stroke-width:.9;stroke:var(--silver-2,#76816f)}
        .ink .hatch line{stroke-width:.6;stroke:var(--silver-3,#47503f)}
        .ink .glyph{fill:var(--silver,#aab5a6);stroke:none;font:20px var(--f-glyph,'Noto Sans Symbols',serif);text-anchor:middle}
        .cap{fill:var(--wax,#eadcc0);font-family:var(--f-display,'Oranienbaum',serif);text-anchor:middle}
      `}</style>
      <rect width={W} height={H} rx={16} fill="var(--soot-2,#1b1410)" />
      <g className="ink">
        <Frame />
        {card.arcana === 'major' ? <MajorArt n={card.number} /> : <MinorArt suit={card.suit!} n={card.number} />}
      </g>
      <text x={CX} y={54} className="cap" fontSize={22} letterSpacing={3}>{top}</text>
      <text x={CX} y={H - 44} className="cap" fontSize={card.text.name.length > 16 ? 21 : 25}>{card.text.name}</text>
    </svg>
  )
}

/** Рубашка карты: луна, звёзды, концентрические круги. */
export function CardBack({ className }: { className?: string }) {
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
      <rect width={W} height={H} rx={16} fill="var(--soot-3,#261d17)" />
      <g fill="none" stroke="var(--silver-2,#76816f)" strokeWidth={1.2} strokeLinecap="round">
        <rect x={10} y={10} width={W - 20} height={H - 20} rx={14} />
        <rect x={20} y={20} width={W - 40} height={H - 40} rx={8} strokeWidth={0.7} />
        <circle cx={CX} cy={H / 2} r={100} /><circle cx={CX} cy={H / 2} r={84} strokeWidth={0.7} />
        <path d={starPath(CX, H / 2, 70, 26, 8)} />
        <path d={crescent(CX, H / 2, 26, 0.5)} stroke="var(--silver,#aab5a6)" />
        {Array.from({ length: 8 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 4; return <circle key={i} cx={CX + 118 * Math.cos(a)} cy={H / 2 + 118 * Math.sin(a)} r={i % 2 ? 3 : 6} /> })}
        <path d={starPath(CX, 60, 9, 3.5, 8)} /><path d={starPath(CX, H - 60, 9, 3.5, 8)} />
        <g strokeWidth={0.5} stroke="var(--silver-3,#47503f)">
          {Array.from({ length: 22 }, (_, i) => <line key={i} x1={30} y1={40 + i * 20} x2={W - 30} y2={40 + i * 20 - 30} />)}
        </g>
      </g>
    </svg>
  )
}

/** Карта с рисунком оригинальной колоды 1909 года: рисунок в серебряной рамке, русское название внизу. */
function PhotoFace({ card, className, src }: { card: TarotCardData; className?: string; src: string }) {
  const id = `clip-${card.id}`
  const x = 24, y = 24, w = W - 48, h = 404
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} role="img" aria-label={card.text.name} xmlns="http://www.w3.org/2000/svg">
      <defs>
        <clipPath id={id}><rect x={x} y={y} width={w} height={h} rx={4} /></clipPath>
        <radialGradient id={`${id}-v`} cx="50%" cy="45%" r="70%">
          <stop offset="65%" stopColor="#120d0a" stopOpacity="0" />
          <stop offset="100%" stopColor="#120d0a" stopOpacity="0.45" />
        </radialGradient>
      </defs>
      <rect width={W} height={H} rx={16} fill="var(--soot-2,#1b1410)" />
      <image href={src} x={x} y={y} width={w} height={h} preserveAspectRatio="xMidYMid slice" clipPath={`url(#${id})`} />
      <rect x={x} y={y} width={w} height={h} rx={4} fill={`url(#${id}-v)`} />
      <g fill="none" stroke="var(--silver,#aab5a6)" strokeLinecap="round">
        <rect x={10} y={10} width={W - 20} height={H - 20} rx={14} strokeWidth={0.9} stroke="var(--silver-2,#76816f)" />
        <rect x={x - 4} y={y - 4} width={w + 8} height={h + 8} rx={6} strokeWidth={1.4} />
        <path d={`M40 ${H - 58} L110 ${H - 58} M${W - 40} ${H - 58} L${W - 110} ${H - 58}`} strokeWidth={0.8} stroke="var(--silver-2,#76816f)" />
      </g>
      <text x={CX} y={H - 30} textAnchor="middle" fill="var(--wax,#eadcc0)" fontFamily="var(--f-display,'Oranienbaum',serif)" fontSize={card.text.name.length > 16 ? 21 : 25}>{card.text.name}</text>
    </svg>
  )
}
