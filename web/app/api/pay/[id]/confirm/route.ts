import { NextResponse } from 'next/server'
import { getOrder, updateOrder } from '@/lib/orders'
import { notifyOwner, paymentMode, PRICE_KZT } from '@/lib/payments'
import { getDict, toLang } from '@/i18n'

/**
 * test   — проводит тестовую оплату сразу;
 * manual — клиент сообщает «я оплатил(а)» (и имя, как оно видно в Kaspi), заказ ждёт подтверждения владельцем на /admin.
 */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = (await params).id
  const mode = paymentMode()
  const E = getDict(toLang(new URL(req.url).searchParams.get('lang'))).api
  if (mode === 'gateway') return NextResponse.json({ error: E.gatewayAuto }, { status: 400 })
  const body = await req.json().catch(() => ({})) as { payerName?: string }
  const payerName = typeof body.payerName === 'string' ? body.payerName.trim().slice(0, 60) : undefined
  const before = await getOrder(id)
  if (!before) return NextResponse.json({ error: E.orderNotFound }, { status: 404 })
  const now = new Date().toISOString()
  const o = await updateOrder(id, (x) => x.status === 'paid' ? x : ({
    ...x, status: mode === 'test' ? 'paid' : 'awaiting_confirmation',
    payment: { ...(x.payment ?? { provider: mode, createdAt: now }), claimedAt: now, payerName: payerName || x.payment?.payerName, paidAt: mode === 'test' ? now : undefined },
  }))
  if (mode === 'manual' && before.status !== 'awaiting_confirmation' && before.status !== 'paid') {
    const origin = process.env.PUBLIC_URL || new URL(req.url).origin
    const t = new Date(now).toLocaleTimeString('ru-RU', { timeZone: 'Asia/Almaty', hour: '2-digit', minute: '2-digit' })
    await notifyOwner(`Заявлена оплата ${PRICE_KZT} ₸ в ${t} (Алматы)${payerName ? `, плательщик в Kaspi: ${payerName}` : ''}${before.lang && before.lang !== 'ru' ? `, язык сайта: ${before.lang}` : ''}. Сверьте в Kaspi Pay и подтвердите: ${origin}/admin`)
  }
  return NextResponse.json({ status: o!.status })
}
