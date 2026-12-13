import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
const { chromium } = createRequire(import.meta.url)('playwright')
const items = [
  { f: 'avatar.png', w: 1080, h: 1080, glyph: '✦', ring: .34, gsize: 300, seed: 7 },
  ...[['highlight-chislo.png','9','Число дня'],['highlight-karta.png','XVII','Карта дня'],['highlight-numerologiya.png','∑','Нумерология'],['highlight-astrologiya.png','☉','Астрология'],['highlight-taro.png','0–XXI','Таро'],['highlight-o-nas.png','✦','О нас']]
    .map(([f, glyph, label], i) => ({ f, w: 1080, h: 1920, glyph, label, ring: .3, gsize: glyph.length > 3 ? 150 : 230, seed: 20 + i })),
]
const b = await chromium.launch(); const p = await b.newPage()
for (const it of items) {
  await p.setViewportSize({ width: it.w, height: it.h })
  await p.goto(pathToFileURL(new URL('profile.html', import.meta.url).pathname).href)
  await p.evaluate((d) => window.draw(d), it)
  await p.screenshot({ path: new URL(it.f, import.meta.url).pathname })
}
await b.close()
