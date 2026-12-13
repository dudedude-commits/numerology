// Общие функции: рендер слайдов HTML → PNG (Playwright), даты по-русски.
import { createRequire } from 'node:module'
import { mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { dirname, join } from 'node:path'

export const HERE = dirname(fileURLToPath(import.meta.url))
export const ROOT = join(HERE, '..')
// Playwright берём глобальный (в облачной среде он предустановлен), иначе локальный: npm i -D playwright
const { chromium } = createRequire(import.meta.url)('playwright')
const CHROMIUM_ARGS = ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--allow-file-access-from-files', '--no-sandbox']
const TEMPLATE = pathToFileURL(join(HERE, 'templates/slide.html')).href

const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря']
const WD = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота']
export function ruDate(iso) {
  const [y, m, d] = iso.split('-').map(Number)
  return { day: `${d} ${MONTHS[m - 1]}`, weekday: WD[new Date(Date.UTC(y, m - 1, d)).getUTCDay()] }
}
export function addDays(iso, n) {
  const t = new Date(iso + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10)
}
/** Сегодня по времени Казахстана (UTC+5) */
export const todayKZ = () => new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10)

/** slides: массив объектов для window.render; сохраняет 01.png, 02.png … в outDir */
export async function renderSlides(slides, outDir, { format = 'png' } = {}) {
  mkdirSync(outDir, { recursive: true })
  const browser = await chromium.launch({ args: CHROMIUM_ARGS })
  const page = await browser.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 1 })
  const files = []
  for (const [i, s] of slides.entries()) {
    await page.goto(TEMPLATE)
    const webgl = await page.evaluate((d) => window.render(d), s)
    const over = await page.evaluate(() => { const m = document.querySelector('.s'); return m.scrollHeight - m.clientHeight })
    if (over > 2) console.warn(`  ! слайд ${i + 1}: текст не помещается на ${over}px`)
    if (!webgl && i === 0) console.warn('WebGL недоступен — фон без дыма')
    const f = join(outDir, String(i + 1).padStart(2, '0') + (format === 'jpeg' ? '.jpg' : '.png'))
    await page.screenshot({ path: f, type: format, ...(format === 'jpeg' ? { quality: 92 } : {}) })
    files.push(f)
  }
  await browser.close()
  return files
}
export const fileUrl = (p) => pathToFileURL(p).href
export function writeJson(p, o) { writeFileSync(p, JSON.stringify(o, null, 2) + '\n') }
