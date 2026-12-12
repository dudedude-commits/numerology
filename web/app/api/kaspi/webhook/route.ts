import { NextResponse } from 'next/server'
import crypto from 'node:crypto'
import { updateOrder } from '@/lib/orders'

/**
 * Вебхук платёжного партнёра Kaspi (режим gateway). Формат зависит от партнёра, поэтому здесь
 * общий каркас: проверка подписи HMAC-SHA256 тела секретом KASPI_WEBHOOK_SECRET и отметка заказа.
 * Ожидаемое тело (уточнить по документации партнёра): { orderId, status: 'paid' | 'failed', ... }
 */
export async function POST(req: Request) {
  const secret = process.env.KASPI_WEBHOOK_SECRET
  if (!secret) return NextResponse.json({ error: 'Вебхук не настроен' }, { status: 503 })
  const raw = await req.text()
  const sig = req.headers.get('x-signature') ?? ''
  const expected = crypto.createHmac('sha256', secret).update(raw).digest('hex')
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return NextResponse.json({ error: 'Подпись неверна' }, { status: 401 })
  const body = JSON.parse(raw) as { orderId?: string; status?: string }
  if (!body.orderId) return NextResponse.json({ error: 'Нет orderId' }, { status: 400 })
  await updateOrder(body.orderId, (x) => ({ ...x, status: body.status === 'paid' ? 'paid' : 'failed', payment: { ...(x.payment ?? { provider: 'gateway', createdAt: new Date().toISOString() }), paidAt: body.status === 'paid' ? new Date().toISOString() : undefined } }))
  return NextResponse.json({ ok: true })
}
