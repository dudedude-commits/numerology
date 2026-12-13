import 'server-only'
import { promises as fs } from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import type { Order } from './orders'

/**
 * Telegram-бот владельца: уведомление о каждом «Я оплатил(а)» с кнопками «Подтвердить» / «Не пришло».
 * Бот не может написать первым и не знает человека по @username, поэтому привязка такая:
 * владелец открывает на /admin ссылку t.me/<бот>?start=<код> и жмёт «Start»; бот запоминает
 * только этот chat_id (файл .data/telegram.json) и дальше принимает нажатия кнопок только от него.
 * Код — производная от ADMIN_TOKEN, сам пароль в Telegram не уходит.
 * Обновления приходят вебхуком на PUBLIC_URL/api/telegram/webhook (сайт открыт через Cloudflare Tunnel),
 * Telegram подписывает их заголовком X-Telegram-Bot-Api-Secret-Token.
 */
const FILE = path.join(process.cwd(), '.data', 'telegram.json')
const token = () => process.env.TELEGRAM_BOT_TOKEN || ''
export const telegramEnabled = () => !!token()

export async function tg<T = unknown>(method: string, body: Record<string, unknown> = {}): Promise<T | null> {
  if (!token()) return null
  try {
    const r = await fetch(`https://api.telegram.org/bot${token()}/${method}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
    const j = await r.json() as { ok: boolean; result?: T }
    return j.ok ? (j.result ?? null) : null
  } catch { return null }
}

/** chat_id владельца: из TELEGRAM_CHAT_ID или из привязки через /start. */
export async function ownerChat(): Promise<string | null> {
  if (process.env.TELEGRAM_CHAT_ID) return process.env.TELEGRAM_CHAT_ID
  try { return (JSON.parse(await fs.readFile(FILE, 'utf8')) as { chatId?: string }).chatId ?? null } catch { return null }
}
/** Копия chat_id для контейнера social (ему видна только папка .data/ig): туда же идут отчёты Instagram. */
const IG_COPY = path.join(process.cwd(), '.data', 'ig', 'owner-chat.json')
async function saveOwnerChat(chatId: string) {
  await fs.mkdir(path.dirname(FILE), { recursive: true })
  await fs.writeFile(FILE, JSON.stringify({ chatId, boundAt: new Date().toISOString() }))
  await fs.mkdir(path.dirname(IG_COPY), { recursive: true }).then(() => fs.writeFile(IG_COPY, JSON.stringify({ chatId }))).catch(() => {})
}
/** Отвязать бота (кнопка на /admin): следующий /start с кодом привяжет заново. */
export async function unbindOwner() {
  await Promise.all([fs.rm(FILE, { force: true }), fs.rm(IG_COPY, { force: true })])
}

/** Одноразовый по смыслу код привязки: виден только на /admin. */
export function bindCode(): string | null {
  const a = process.env.ADMIN_TOKEN
  return a ? crypto.createHmac('sha256', a).update('telegram-bind').digest('hex').slice(0, 16) : null
}
export function webhookSecret(): string {
  return process.env.TELEGRAM_WEBHOOK_SECRET || crypto.createHash('sha256').update(`${token()}|webhook`).digest('hex').slice(0, 48)
}
const same = (a: string, b: string) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b))

export const COMMANDS = [
  { command: 'pending', description: 'Ждут подтверждения оплаты' },
  { command: 'stats', description: 'Заказы и выручка' },
  { command: 'last', description: 'Последние 10 заказов' },
  { command: 'help', description: 'Что умеет бот' },
]
export async function setupWebhook(origin: string) {
  const ok = await tg<boolean>('setWebhook', { url: `${origin}/api/telegram/webhook`, secret_token: webhookSecret(), allowed_updates: ['message', 'callback_query'], drop_pending_updates: true })
  await tg('setMyCommands', { commands: COMMANDS })
  const me = await tg<{ username: string }>('getMe')
  return { ok: !!ok, username: me?.username ?? null }
}

/** Состояние вебхука для /admin: куда смотрит и была ли ошибка доставки (например, Cloudflare Access не пустил). */
export interface WebhookInfo { url: string; pending_update_count: number; last_error_date?: number; last_error_message?: string }
export const webhookInfo = () => tg<WebhookInfo>('getWebhookInfo')

/** Пробное сообщение владельцу (кнопка на /admin). */
export async function sendTest() {
  const chat = await ownerChat()
  if (!chat) return false
  return !!(await tg('sendMessage', { chat_id: chat, text: 'Проверка связи: бот сайта на месте. Команды: /pending, /stats, /last, /help.' }))
}
export async function botUsername() { return (await tg<{ username: string }>('getMe'))?.username ?? null }

const describe = (o: Order, amount: number, time: string) =>
  `Заявлена оплата ${amount.toLocaleString('ru-RU')} ₸ в ${time} (Алматы)\nКлиент: ${o.input.fullName}${o.payment?.payerName ? `\nИмя в Kaspi: ${o.payment.payerName}` : ''}${o.lang && o.lang !== 'ru' ? `\nЯзык сайта: ${o.lang}` : ''}\nЗаказ ${o.id}\n\nСверьте поступление в Kaspi Pay.`

/** Уведомление владельцу о заявленной оплате: с кнопками, если бот привязан. */
export async function notifyClaim(o: Order, amount: number, time: string, adminUrl: string) {
  const chat = await ownerChat()
  if (!chat) return
  await tg('sendMessage', {
    chat_id: chat, text: describe(o, amount, time), disable_web_page_preview: true,
    reply_markup: { inline_keyboard: [[{ text: '✅ Подтвердить', callback_data: `c:${o.id}` }, { text: '✖️ Не пришло', callback_data: `r:${o.id}` }], ...(adminUrl.startsWith('https://') ? [[{ text: 'Открыть /admin', url: adminUrl }]] : [])] },
  })
}

interface Update {
  message?: { chat: { id: number }; text?: string }
  callback_query?: { id: string; from: { id: number }; data?: string; message?: { chat: { id: number }; message_id: number; text?: string } }
}

/** Обработка вебхука. decide — то же действие, что кнопки на /admin. */
export async function handleUpdate(secretHeader: string | null, u: Update, decide: (id: string, action: 'confirm' | 'reject') => Promise<Order | null>) {
  if (!token() || !secretHeader || !same(secretHeader, webhookSecret())) return false
  const owner = await ownerChat()
  if (u.message?.text?.startsWith('/start')) {
    const chat = String(u.message.chat.id), code = u.message.text.split(/\s+/)[1] ?? '', want = bindCode()
    if (owner && owner === chat) await tg('sendMessage', { chat_id: chat, text: 'Бот уже привязан к вам. Сюда будут приходить заявленные оплаты.' })
    else if (!owner && want && same(code, want)) {
      await saveOwnerChat(chat)
      await tg('sendMessage', { chat_id: chat, text: 'Готово: бот привязан. Каждое «Я оплатил(а)» придёт сюда с кнопками «Подтвердить» и «Не пришло».' })
    } else await tg('sendMessage', { chat_id: chat, text: 'Это служебный бот сайта. Привязать его может только владелец по ссылке со страницы /admin.' })
    return true
  }
  const cmd = u.message?.text?.match(/^\/(\w+)/)?.[1]
  if (cmd && u.message) {
    const chat = String(u.message.chat.id)
    if (!owner || chat !== owner) { await tg('sendMessage', { chat_id: chat, text: 'Это служебный бот сайта.' }); return true }
    await ownerCommand(chat, cmd)
    return true
  }
  const q = u.callback_query
  if (q) {
    if (!owner || String(q.from.id) !== owner) { await tg('answerCallbackQuery', { callback_query_id: q.id, text: 'Нет доступа' }); return true }
    const [k, id] = (q.data ?? '').split(':')
    if ((k === 'c' || k === 'r') && id) {
      const o = await decide(id, k === 'c' ? 'confirm' : 'reject')
      const res = !o ? 'Заказ не найден' : k === 'c' ? '✅ Подтверждено: клиенту ответ открылся' : '✖️ Отмечено «не пришло»: клиент снова видит оплату'
      await tg('answerCallbackQuery', { callback_query_id: q.id, text: res })
      if (q.message) await tg('editMessageText', { chat_id: q.message.chat.id, message_id: q.message.message_id, text: `${q.message.text ?? ''}\n\n${res}` })
    }
    return true
  }
  return true
}

const fmtAlmaty = (iso?: string) => iso ? new Date(iso).toLocaleString('ru-RU', { timeZone: 'Asia/Almaty', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—'
const STATUS: Record<Order['status'], string> = { new: 'смотрит разбор', pending: 'открыл оплату', awaiting_confirmation: 'ждёт подтверждения', paid: 'оплачено', failed: 'ошибка' }

/** Команды владельца в чате бота. */
async function ownerCommand(chat: string, cmd: string) {
  const { listOrders } = await import('./orders')
  const send = (text: string, extra: Record<string, unknown> = {}) => tg('sendMessage', { chat_id: chat, text, disable_web_page_preview: true, ...extra })
  if (cmd === 'pending') {
    const xs = (await listOrders(1000)).filter((o) => o.status === 'awaiting_confirmation')
    if (!xs.length) { await send('Никто не ждёт подтверждения.'); return }
    for (const o of xs.slice(0, 10)) {
      await send(describe(o, o.amountKzt, fmtAlmaty(o.payment?.claimedAt)), { reply_markup: { inline_keyboard: [[{ text: '✅ Подтвердить', callback_data: `c:${o.id}` }, { text: '✖️ Не пришло', callback_data: `r:${o.id}` }]] } })
    }
    if (xs.length > 10) await send(`…и ещё ${xs.length - 10}. Остальные — на /admin.`)
    return
  }
  if (cmd === 'stats') {
    const { periods, money } = await import('./stats')
    const ps = periods(await listOrders(100000))
    await send(['Заказы · открыли оплату · заявили · оплачено · выручка', ...ps.map((p) => `${p.label}: ${p.orders} · ${p.opened} · ${p.claimed} · ${p.paid} · ${money(p.revenue)}`)].join('\n'))
    return
  }
  if (cmd === 'last') {
    const xs = await listOrders(10)
    await send(xs.length ? xs.map((o) => `${fmtAlmaty(o.createdAt)} · ${o.input.fullName} · ${STATUS[o.status]}`).join('\n') : 'Заказов пока нет.')
    return
  }
  await send(['Служебный бот сайта «Зеркало неба».', 'Сам присылает каждое «Я оплатил(а)» с кнопками «Подтвердить» / «Не пришло».', '', ...COMMANDS.map((c) => `/${c.command} — ${c.description}`)].join('\n'))
}
