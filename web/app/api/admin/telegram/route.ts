import { NextResponse } from 'next/server'
import { isAdmin } from '@/lib/admin'
import { setupWebhook } from '@/lib/telegram'

/** Кнопка «Подключить бота» на /admin: регистрирует вебхук на адрес сайта. */
export async function POST(req: Request) {
  const f = await req.formData()
  const token = String(f.get('token') ?? '')
  if (!isAdmin(token)) return NextResponse.json({ error: 'Нет доступа' }, { status: 403 })
  const origin = (process.env.PUBLIC_URL || new URL(req.url).origin).replace(/\/+$/, '')
  const r = await setupWebhook(origin)
  return NextResponse.redirect(new URL(`/admin?token=${encodeURIComponent(token)}&tg=${r.ok ? 'ok' : 'fail'}`, req.url), 303)
}
