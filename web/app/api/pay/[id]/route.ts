import { NextResponse } from 'next/server'
import QRCode from 'qrcode'
import { getOrder, updateOrder } from '@/lib/orders'
import { createInvoice, paymentMode, PRICE_KZT } from '@/lib/payments'
import { getDict, toLang } from '@/i18n'

type Ctx = { params: Promise<{ id: string }> }

/** Статус оплаты (опрашивается страницей разбора). */
export async function GET(req: Request, { params }: Ctx) {
  const o = await getOrder((await params).id)
  if (!o) return NextResponse.json({ error: getDict(toLang(new URL(req.url).searchParams.get('lang'))).api.orderNotFound }, { status: 404 })
  return NextResponse.json({ status: o.status })
}

/** Выставить счёт: вернуть QR (SVG) и ссылку на оплату. */
export async function POST(req: Request, { params }: Ctx) {
  const id = (await params).id
  const lang = toLang(new URL(req.url).searchParams.get('lang'))
  const o = await getOrder(id)
  if (!o) return NextResponse.json({ error: getDict(lang).api.orderNotFound }, { status: 404 })
  if (o.status === 'paid') return NextResponse.json({ status: 'paid' })
  const origin = new URL(req.url).origin
  try {
    const inv = await createInvoice(o, origin, lang)
    await updateOrder(id, (x) => ({ ...x, status: x.status === 'awaiting_confirmation' ? x.status : 'pending', payment: { provider: inv.provider, externalId: inv.externalId, payUrl: inv.payUrl, createdAt: new Date().toISOString() } }))
    const qrSvg = inv.qrImageUrl ? null : inv.payUrl ? await QRCode.toString(inv.payUrl, { type: 'svg', margin: 0, color: { dark: '#120d0a', light: '#00000000' }, errorCorrectionLevel: 'M' }) : null
    return NextResponse.json({ mode: paymentMode(), amount: PRICE_KZT, payUrl: inv.payUrl, qrSvg, qrImageUrl: inv.qrImageUrl ?? null, note: inv.note, merchant: process.env.MERCHANT_NAME || 'ИП BATASH', support: (process.env.SUPPORT_WHATSAPP || '77714294626').replace(/\D/g, ''), status: o.status === 'awaiting_confirmation' ? o.status : 'pending' })
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 503 })
  }
}
