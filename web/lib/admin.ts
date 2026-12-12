import 'server-only'
import crypto from 'node:crypto'

/** Доступ владельца: ADMIN_TOKEN из переменных окружения. Без него админка выключена. */
export function isAdmin(given: string | null | undefined) {
  const token = process.env.ADMIN_TOKEN ?? ''
  const g = given ?? ''
  return !!token && g.length === token.length && crypto.timingSafeEqual(Buffer.from(g), Buffer.from(token))
}
