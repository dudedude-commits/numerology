import 'server-only'
import { ImageResponse } from 'next/og'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

/** OG-картинки 1200×630 в стиле сайта: ночь, лиловая дымка, звёздный акцент. Шрифты с кириллицей и казахскими буквами лежат в assets/og (OFL). */
export const OG_SIZE = { width: 1200, height: 630 }
let fonts: Promise<{ name: string; data: Buffer; weight: 300 | 400; style: 'normal' }[]> | null = null
const loadFonts = () => (fonts ??= Promise.all([
  readFile(join(process.cwd(), 'assets/og/Unbounded-Light.ttf')).then((data) => ({ name: 'Unbounded', data, weight: 300 as const, style: 'normal' as const })),
  // Ә Ғ Қ Ң Ө Ұ Ү Һ, которых нет в Unbounded (scripts/build-kz-font.py)
  readFile(join(process.cwd(), 'assets/og/UnboundedKZ-Light.ttf')).then((data) => ({ name: 'UnboundedKZ', data, weight: 300 as const, style: 'normal' as const })),
  readFile(join(process.cwd(), 'assets/og/GolosText-Regular.ttf')).then((data) => ({ name: 'Golos', data, weight: 400 as const, style: 'normal' as const })),
]))

const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : s)

export async function ogCard({ kicker, title, text, glyph }: { kicker: string; title: string; text?: string; glyph?: string }) {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '64px 72px', color: '#ece4f2', fontFamily: 'Golos',
        background: 'radial-gradient(ellipse 70% 60% at 78% 30%, rgba(200,190,255,0.28), transparent 70%), radial-gradient(ellipse 60% 50% at 15% 100%, rgba(255,140,90,0.22), transparent 70%), #0d0812' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 26, color: '#b4a8c2' }}>
          <span style={{ fontFamily: 'Unbounded, UnboundedKZ', color: '#ece4f2' }}>Зеркало</span>
          <span>{kicker}</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {glyph && /^[\d°]+$/.test(glyph) && <div style={{ fontFamily: 'Unbounded, UnboundedKZ', fontSize: 72, color: '#ffe4b4', marginBottom: 12 }}>{glyph}</div>}
          <div style={{ fontFamily: 'Unbounded, UnboundedKZ', fontSize: title.length > 40 ? 58 : 76, lineHeight: 1.08, letterSpacing: -2 }}>{clip(title, 70)}</div>
          {text && <div style={{ fontSize: 30, lineHeight: 1.4, color: '#b4a8c2', marginTop: 28, maxWidth: 980 }}>{clip(text, 150)}</div>}
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts: await loadFonts() },
  )
}
