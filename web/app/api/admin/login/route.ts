import { NextResponse } from 'next/server'
import { isAdmin, sessionValue, ADMIN_COOKIE, ADMIN_COOKIE_MAX_AGE } from '@/lib/admin'

/** За Cloudflare Tunnel запрос приходит по http, но с x-forwarded-proto: https; по IP в домашней сети — обычный http. */
const isHttps = (req: Request) => new URL(req.url).protocol === 'https:' || req.headers.get('x-forwarded-proto') === 'https'

/** Вход на /admin: пароль проверяется один раз, дальше владелец узнаётся по cookie (30 дней). */
export async function POST(req: Request) {
  const f = await req.formData()
  if (!isAdmin(String(f.get('token') ?? ''))) return NextResponse.redirect(new URL('/admin?err=1', req.url), 303)
  const res = NextResponse.redirect(new URL('/admin', req.url), 303)
  res.cookies.set(ADMIN_COOKIE, sessionValue()!, { httpOnly: true, secure: isHttps(req), sameSite: 'lax', path: '/', maxAge: ADMIN_COOKIE_MAX_AGE })
  return res
}

/** Старые закладки /admin?token=… : один раз ставим cookie и убираем пароль из адреса. */
export async function GET(req: Request) {
  const t = new URL(req.url).searchParams.get('token')
  if (!isAdmin(t)) return NextResponse.redirect(new URL('/admin?err=1', req.url), 303)
  const res = NextResponse.redirect(new URL('/admin', req.url), 303)
  res.cookies.set(ADMIN_COOKIE, sessionValue()!, { httpOnly: true, secure: isHttps(req), sameSite: 'lax', path: '/', maxAge: ADMIN_COOKIE_MAX_AGE })
  return res
}
