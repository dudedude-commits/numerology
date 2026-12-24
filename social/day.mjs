// Пост дня: «Число и карта дня» — карусель из 4 слайдов + подпись.
// Запуск: node day.mjs [YYYY-MM-DD] [--days N]   (по умолчанию: завтра по Казахстану, 1 день)
// Результат: out/day/<дата>/01..04.png, caption.txt, post.json
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { dailyTarot } from '../engine/dist/index.js'
import { HERE, ROOT, ruDate, addDays, todayKZ, renderSlides, fileUrl, writeJson } from './lib.mjs'

// Сид «аккаунта»: колода тасуется для аккаунта, за 78 дней подряд каждая карта выпадает ровно раз
export const ACCOUNT_SEED = '2026-12-12'
const forecast = JSON.parse(readFileSync(join(ROOT, 'engine/src/texts/forecast.json'), 'utf8'))
const numer = JSON.parse(readFileSync(join(ROOT, 'engine/src/texts/numerology.json'), 'utf8'))
// Банк вариантов текстов числа дня (пишут GPT/Gemini, см. TASK-texts.md); если нет — базовые тексты движка
const bankPath = join(HERE, 'content/day-numbers.ru.json')
const bank = existsSync(bankPath) ? JSON.parse(readFileSync(bankPath, 'utf8')) : null

/** Общее (универсальное) число дня: сумма всех цифр даты, 11 и 22 не сворачиваем */
export function dayNumber(iso) {
  const digits = iso.replace(/-/g, '').split('').map(Number)
  const steps = [digits.join('+')]
  let n = digits.reduce((a, b) => a + b, 0)
  steps.push(String(n))
  while (n > 9 && n !== 11 && n !== 22) { n = String(n).split('').map(Number).reduce((a, b) => a + b, 0); steps.push(String(n)) }
  return { n, calc: steps.join(' = ') }
}

export function buildDay(iso) {
  const { n, calc } = dayNumber(iso)
  const base = forecast.personalDay[String(n)]
  const [title, rest] = base.split(/:\s*/)
  const dayIdx = Math.floor(Date.parse(iso) / 864e5)
  const variants = bank?.[String(n)] ?? []
  const v = variants.length ? variants[dayIdx % variants.length] : null
  const numberTitle = v?.title ?? title
  const numberText = v?.text ?? (rest[0].toUpperCase() + rest.slice(1))
  const keywords = numer.numbers[String(n)]?.keywords
  const t = dailyTarot({ birthDate: ACCOUNT_SEED, date: iso })
  const c = { ...t.card.text, id: t.card.id, arcana: t.card.arcana }
  const img = join(ROOT, 'web/public/tarot/1909', c.id + '.webp')
  const { day, weekday } = ruDate(iso)
  const common = { topRight: `${day} · ${weekday}`, seed: iso, handle: '@zerkaloneba' }
  const slides = [
    { ...common, type: 'dayCover', number: n, numberTitle, cardName: c.name, cardImg: fileUrl(img), page: '1/4', swipe: true },
    { ...common, type: 'number', number: n, numberTitle, calc, numberText, numberMore: v?.more ?? (keywords ? `Ключевые слова числа ${n}: ${keywords}.` : ''), page: '2/4', swipe: true, warm: .6 },
    { ...common, type: 'card', cardName: c.name, cardImg: fileUrl(img), keywords: c.keywords, essence: c.essence, advice: c.advice, page: '3/4', swipe: true, warm: .4 },
    { ...common, type: 'closing', question: c.question, affirmation: c.affirmation, disclaimer: 'Развлекательный контент, без научного подтверждения. Не предсказание и не замена совету врача, юриста или финансиста.', page: '4/4', warm: 1.2 },
  ]
  const caption = [
    `${day}, ${weekday}. Число дня — ${n}, карта дня — «${c.name}».`,
    '',
    `✦ ${numberTitle}. ${numberText}`,
    `Как считаем: ${calc}.`,
    '',
    `✦ ${c.name}. ${c.essence}`,
    `Совет: ${c.advice}`,
    '',
    `Вопрос дня: ${c.question}`,
    '',
    'Это общее число для всех. Личное число дня и свою карту считаем по вашей дате рождения на zerkaloneba.com (ссылка в шапке профиля).',
    '',
    'Развлекательный контент, без научного подтверждения. Для самоанализа, не предсказание.',
    '',
    `#числодня #картадня #нумерология #таро ${c.arcana === 'major' ? '#старшиеарканы' : '#таросовет'} #зеркалонеба #нумерологияказахстан`,
  ].join('\n')
  return { date: iso, number: n, calc, card: { id: c.id, name: c.name }, slides, caption }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2)
  const start = args.find((a) => /^\d{4}-\d{2}-\d{2}$/.test(a)) ?? addDays(todayKZ(), 1)
  const di = args.indexOf('--days'); const days = di >= 0 ? +args[di + 1] : 1
  for (let k = 0; k < days; k++) {
    const iso = addDays(start, k)
    const post = buildDay(iso)
    const out = join(HERE, 'out/day', iso)
    const files = await renderSlides(post.slides, out)
    writeFileSync(join(out, 'caption.txt'), post.caption + '\n')
    writeJson(join(out, 'post.json'), { kind: 'day', date: iso, publishAt: `${iso}T08:00:00+05:00`, caption: post.caption, files: files.map((f) => f.slice(out.length + 1)) })
    console.log(`${iso}: число ${post.number}, карта «${post.card.name}» → ${out}`)
  }
}
