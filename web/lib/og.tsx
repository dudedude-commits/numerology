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

export async function ogCard({ kicker, title, text, glyph, brand = 'Зеркало неба' }: { brand?: string; kicker: string; title: string; text?: string; glyph?: string }) {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '64px 72px', color: '#ece4f2', fontFamily: 'Golos',
        background: 'radial-gradient(ellipse 70% 60% at 78% 30%, rgba(200,190,255,0.28), transparent 70%), radial-gradient(ellipse 60% 50% at 15% 100%, rgba(255,140,90,0.22), transparent 70%), #0d0812' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 26, color: '#b4a8c2' }}>
          <span style={{ fontFamily: 'Unbounded, UnboundedKZ', color: '#ece4f2' }}>{brand}</span>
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

/** Карточка «личный год»: og — для ссылок в мессенджерах, story — 1080×1920 для сторис. */
export async function yearCard({ n, brand, kicker, title, ask, story }: { n: number | null; brand: string; kicker: string; title: string; ask: string; story: boolean }) {
  const size = story ? { width: 1080, height: 1920 } : OG_SIZE
  const display = 'Unbounded, UnboundedKZ'
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', alignItems: story ? 'center' : 'stretch', textAlign: story ? 'center' : 'left', padding: story ? '260px 90px 300px' : '56px 72px', color: '#ece4f2', fontFamily: 'Golos',
        background: 'radial-gradient(ellipse 80% 45% at 60% 38%, rgba(200,190,255,0.30), transparent 70%), radial-gradient(ellipse 70% 40% at 15% 100%, rgba(255,140,90,0.24), transparent 70%), #0d0812' }}>
        <div style={{ display: 'flex', justifyContent: story ? 'center' : 'space-between', fontSize: story ? 40 : 26, color: '#b4a8c2' }}>
          {!story && <span style={{ fontFamily: display, color: '#ece4f2' }}>{brand}</span>}
          <span>{kicker}</span>
        </div>
        <div style={{ display: 'flex', flexDirection: story ? 'column' : 'row', alignItems: 'center' }}>
          <div style={{ display: 'flex', fontFamily: display, fontSize: story ? 520 : n === null ? 170 : 330, lineHeight: 1, color: '#ffe4b4', marginRight: story ? 0 : 64, letterSpacing: n === null ? -10 : 0 }}>{n ?? '1–9'}</div>
          <div style={{ display: 'flex', ...(story ? {} : { flex: 1 }), fontFamily: display, fontSize: story ? 62 : 50, lineHeight: 1.2, letterSpacing: -1, marginTop: story ? 40 : 0 }}>{title}</div>
        </div>
        <div style={{ display: 'flex', flexDirection: story ? 'column' : 'row', alignItems: 'center', justifyContent: 'space-between', fontSize: story ? 42 : 28, color: '#b4a8c2' }}>
          <span>{ask}</span>
          <span style={{ fontFamily: display, color: '#ece4f2', marginTop: story ? 28 : 0 }}>zerkaloneba.com</span>
        </div>
      </div>
    ),
    { ...size, fonts: await loadFonts(), headers: { 'cache-control': 'public, max-age=604800' } },
  )
}
