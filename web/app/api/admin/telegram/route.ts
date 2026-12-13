import { NextResponse } from 'next/server'
import { adminFromRequest } from '@/lib/admin'
import { setupWebhook, sendTest, unbindOwner } from '@/lib/telegram'

/** Кнопки блока Telegram на /admin: подключить (вебхук + команды), проверить связь, отвязать. */
export async function POST(req: Request) {
  const f = await req.formData()
  if (!(await adminFromRequest(String(f.get('token') ?? '')))) return NextResponse.json({ error: 'Нет доступа' }, { status: 403 })
  const op = String(f.get('op') ?? 'connect')
  let tg = 'fail'
  if (op === 'test') tg = (await sendTest()) ? 'sent' : 'fail'
  else if (op === 'unbind') { await unbindOwner(); tg = 'unbound' }
  else {
    const origin = (process.env.PUBLIC_URL || new URL(req.url).origin).replace(/\/+$/, '')
    tg = (await setupWebhook(origin)).ok ? 'ok' : 'fail'
  }
  return NextResponse.redirect(new URL(`/admin?tg=${tg}#telegram`, req.url), 303)
}
