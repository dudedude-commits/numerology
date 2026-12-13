import 'server-only'
import crypto from 'node:crypto'
import { cookies } from 'next/headers'

/** Доступ владельца: ADMIN_TOKEN из переменных окружения. Без него админка выключена. */
export function isAdmin(given: string | null | undefined) {
  const token = process.env.ADMIN_TOKEN ?? ''
  const g = given ?? ''
  return !!token && g.length === token.length && crypto.timingSafeEqual(Buffer.from(g), Buffer.from(token))
}

/**
 * Сессия владельца в cookie: после входа пароль больше не ходит в адресе и формах.
 * Значение — HMAC от ADMIN_TOKEN, поэтому смена пароля разлогинивает все устройства.
 */
export const ADMIN_COOKIE = 'zk_admin'
export const ADMIN_COOKIE_MAX_AGE = 60 * 60 * 24 * 30
export function sessionValue(): string | null {
  const a = process.env.ADMIN_TOKEN
  return a ? crypto.createHmac('sha256', a).update('admin-session-v1').digest('base64url') : null
}
export function isSession(v: string | null | undefined) {
  const want = sessionValue(), g = v ?? ''
  return !!want && g.length === want.length && crypto.timingSafeEqual(Buffer.from(g), Buffer.from(want))
}
/** Для страниц и маршрутов: вошёл ли владелец (cookie) — или передан пароль (старые ссылки ?token=, формы). */
export async function adminFromRequest(token?: string | null) {
  if (token && isAdmin(token)) return true
  return isSession((await cookies()).get(ADMIN_COOKIE)?.value)
}

/** Решение владельца по заявленной оплате (кнопки на /admin и в Telegram). */
export async function decideOrder(id: string, action: 'confirm' | 'reject') {
  const { updateOrder } = await import('./orders')
  const now = new Date().toISOString()
  return updateOrder(id, (x) => action === 'reject'
    ? (x.status === 'paid' ? x : { ...x, status: 'pending', payment: x.payment && { ...x.payment, claimedAt: undefined } })
    : { ...x, status: 'paid', payment: { ...(x.payment ?? { provider: 'manual', createdAt: now }), paidAt: x.payment?.paidAt ?? now } })
}
