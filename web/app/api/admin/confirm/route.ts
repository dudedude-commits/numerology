import { NextResponse } from 'next/server'
import { isAdmin, decideOrder } from '@/lib/admin'

/** Владелец подтверждает (или отклоняет) оплату заказа. Форма со страницы /admin. */
export async function POST(req: Request) {
  const f = await req.formData()
  const token = String(f.get('token') ?? '')
  if (!isAdmin(token)) return NextResponse.json({ error: 'Нет доступа' }, { status: 403 })
  const id = String(f.get('id') ?? ''), action = String(f.get('action') ?? 'confirm') === 'reject' ? 'reject' : 'confirm'
  const o = await decideOrder(id, action)
  if (!o) return NextResponse.json({ error: 'Заказ не найден' }, { status: 404 })
  return NextResponse.redirect(new URL(`/admin?token=${encodeURIComponent(token)}`, req.url), 303)
}
