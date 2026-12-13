// Автопостинг Instagram на NAS: готовит слайды заранее и публикует по расписанию (время Астаны).
// Режимы (переменная IG_MODE): off — ничего не публикует, только готовит картинки (по умолчанию);
//                              on  — публикует. Включать после одобрения первой недели.
// Переменные: IG_TOKEN (долгоживущий токен Instagram), IG_PUBLIC_BASE (по умолчанию https://zerkaloneba.com/ig),
//             IG_DIR (по умолчанию /data/ig), TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID (необязательно: отчёты; без chat id — владелец бота с /admin).
// Запуск: node scheduler.mjs           — работает постоянно, проверка раз в минуту
//         node scheduler.mjs --check   — проверить токен и показать имя аккаунта
//         node scheduler.mjs --render 2026-12-14 — только подготовить картинки на дату
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import { HERE, addDays, renderSlides } from './lib.mjs'
import { buildDay } from './day.mjs'
import { buildArticle } from './article.mjs'
import { me, publish, refreshToken } from './ig.mjs'

const DIR = process.env.IG_DIR ?? '/data/ig'
const BASE = (process.env.IG_PUBLIC_BASE ?? 'https://zerkaloneba.com/ig').replace(/\/$/, '')
const MODE = process.env.IG_MODE ?? 'off'
const LATE_MIN = 180 // опоздали больше чем на 3 часа (NAS был выключен) — пропускаем, не публикуем задним числом
const statePath = join(DIR, 'state.json')
mkdirSync(join(DIR, 'media'), { recursive: true })

const load = () => (existsSync(statePath) ? JSON.parse(readFileSync(statePath, 'utf8')) : { published: {} })
const save = (s) => writeFileSync(statePath, JSON.stringify(s, null, 2))
const nowKZ = () => new Date(Date.now() + 5 * 3600e3) // «часы Астаны» в полях UTC
const isoKZ = () => nowKZ().toISOString().slice(0, 10)
const minutesKZ = () => { const d = nowKZ(); return d.getUTCHours() * 60 + d.getUTCMinutes() }
const toMin = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m }
const log = (...a) => console.log(new Date().toISOString(), ...a)

async function notify(text) {
  const { TELEGRAM_BOT_TOKEN: t } = process.env
  // чат: IG_TELEGRAM_CHAT_ID из .env, иначе владелец, привязанный к боту на /admin (сайт кладёт копию в ig/owner-chat.json)
  let c = process.env.TELEGRAM_CHAT_ID
  if (!c) try { c = JSON.parse(readFileSync(join(DIR, 'owner-chat.json'), 'utf8')).chatId } catch {}
  if (!t || !c) return
  await fetch(`https://api.telegram.org/bot${t}/sendMessage`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ chat_id: c, text, disable_web_page_preview: true }) }).catch(() => {})
}

const schedule = () => JSON.parse(readFileSync(join(HERE, 'schedule.json'), 'utf8'))

/** Задания на дату: пост дня + статьи из schedule.json */
function jobsFor(iso) {
  const s = schedule()
  const jobs = [{ key: `day-${iso}`, time: s.dayTimeOverrides?.[iso] ?? s.dayPostTime ?? '08:00', build: () => buildDay(iso) }]
  for (const a of s.articles.filter((x) => x.date === iso)) {
    const f = join(HERE, 'articles', a.slug + '.json')
    if (!existsSync(f)) { log(`нет статьи ${a.slug}.json`); continue }
    jobs.push({ key: `art-${a.slug}`, time: a.time ?? '19:00', build: () => buildArticle(JSON.parse(readFileSync(f, 'utf8')), a.slug) })
  }
  return jobs
}

async function ensureRendered(job) {
  const out = join(DIR, 'media', job.key)
  const capPath = join(out, 'caption.txt')
  if (existsSync(capPath)) return { out, caption: readFileSync(capPath, 'utf8'), files: readdirSync(out).filter((f) => f.endsWith('.jpg')).sort() }
  const { slides, caption } = job.build()
  await renderSlides(slides, out, { format: 'jpeg' })
  writeFileSync(capPath, caption)
  log(`готово: ${job.key}`)
  return { out, caption, files: readdirSync(out).filter((f) => f.endsWith('.jpg')).sort() }
}

async function token(state) {
  const env = process.env.IG_TOKEN
  if (!env && !state.token) throw new Error('Нет IG_TOKEN')
  const envHash = env ? createHash('sha256').update(env).digest('hex').slice(0, 16) : null
  if (env && state.envHash !== envHash) { state.token = env; state.envHash = envHash; state.refreshedAt = Date.now(); save(state) }
  if (Date.now() - (state.refreshedAt ?? 0) > 20 * 864e5) {
    try { state.token = (await refreshToken(state.token)).token; state.refreshedAt = Date.now(); save(state); log('токен продлён') }
    catch (e) { log(e.message); await notify(`⚠️ Instagram: не удалось продлить токен — ${e.message}`) }
  }
  if (!state.userId) { const m = await me(state.token); state.userId = m.user_id; state.username = m.username; save(state) }
  return state
}

async function tick() {
  const today = isoKZ(), m = minutesKZ()
  // Картинки готовим на сегодня и на завтра — чтобы было что посмотреть заранее
  for (const iso of [today, addDays(today, 1)]) for (const j of jobsFor(iso)) await ensureRendered(j).catch((e) => log(j.key, e.message))
  if (MODE !== 'on') return
  const state = load()
  for (const j of jobsFor(today)) {
    const late = m - toMin(j.time)
    const done = state.published[j.key]
    if (done && !(done.skipped && late <= LATE_MIN)) continue // пропуск снимается, если время поста перенесли позже
    if (late < 0) continue
    if (late > LATE_MIN) { state.published[j.key] = { skipped: true, at: new Date().toISOString() }; save(state); await notify(`Instagram: пропущен ${j.key} (опоздание ${late} мин)`); continue }
    try {
      await token(state)
      const r = await ensureRendered(j)
      const res = await publish({ userId: state.userId, token: state.token, imageUrls: r.files.map((f) => `${BASE}/${j.key}/${f}`), caption: r.caption })
      state.published[j.key] = { ...res, at: new Date().toISOString() }; save(state)
      log(`опубликовано ${j.key}: ${res.permalink}`); await notify(`✅ Instagram: ${j.key}\n${res.permalink}`)
    } catch (e) {
      state.errors = { ...(state.errors ?? {}), [j.key]: (state.errors?.[j.key] ?? 0) + 1 }; save(state)
      log(`ошибка ${j.key}: ${e.message}`)
      if (state.errors[j.key] >= 3) { state.published[j.key] = { failed: e.message, at: new Date().toISOString() }; save(state); await notify(`❌ Instagram: ${j.key} не вышел — ${e.message}`) }
    }
  }
}

const arg = process.argv[2]
if (arg === '--check') { const s = await token(load()); console.log(`OK: @${s.username} (id ${s.userId}), режим ${MODE}, картинки ${BASE}`) }
else if (arg === '--render') { for (const j of jobsFor(process.argv[3] ?? isoKZ())) console.log((await ensureRendered(j)).out) }
else {
  log(`планировщик запущен, режим ${MODE}`)
  for (;;) { await tick().catch((e) => log('tick', e.message)); await new Promise((r) => setTimeout(r, 60_000)) }
}
