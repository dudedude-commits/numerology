import 'server-only'
import crypto from 'node:crypto'

/** Доступ владельца: ADMIN_TOKEN из переменных окружения. Без него админка выключена. */
export function isAdmin(given: string | null | undefined) {
  const token = process.env.ADMIN_TOKEN ?? ''
  const g = given ?? ''
  return !!token && g.length === token.length && crypto.timingSafeEqual(Buffer.from(g), Buffer.from(token))
}

/** Решение владельца по заявленной оплате (кнопки на /admin и в Telegram). */
export async function decideOrder(id: string, action: 'confirm' | 'reject') {
  const { updateOrder } = await import('./orders')
  const now = new Date().toISOString()
  return updateOrder(id, (x) => action === 'reject'
    ? (x.status === 'paid' ? x : { ...x, status: 'pending', payment: x.payment && { ...x.payment, claimedAt: undefined } })
    : { ...x, status: 'paid', payment: { ...(x.payment ?? { provider: 'manual', createdAt: now }), paidAt: x.payment?.paidAt ?? now } })
}
