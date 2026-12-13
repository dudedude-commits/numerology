import { NextResponse } from 'next/server'
import { adminFromRequest, decideOrder } from '@/lib/admin'

/** Владелец подтверждает (или отклоняет) оплату заказа. Форма со страницы /admin. */
export async function POST(req: Request) {
  const f = await req.formData()
  if (!(await adminFromRequest(String(f.get('token') ?? '')))) return NextResponse.json({ error: 'Нет доступа' }, { status: 403 })
  const id = String(f.get('id') ?? ''), action = String(f.get('action') ?? 'confirm') === 'reject' ? 'reject' : 'confirm'
  const o = await decideOrder(id, action)
  if (!o) return NextResponse.json({ error: 'Заказ не найден' }, { status: 404 })
  const back = String(f.get('back') ?? '')
  return NextResponse.redirect(new URL(back.startsWith('/admin') ? back : '/admin', req.url), 303)
}
