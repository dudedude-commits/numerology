import { getOrder, updateOrder } from '@/lib/orders'
import { buildReadingPdf } from '@/lib/pdf'
import { sampleOrder } from '@/lib/sample'
import { donationMode } from '@/lib/payments'
import { getDict, toLang } from '@/i18n'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

/** PDF разбора: только оплаченный заказ (в режиме донатов — любой; или пример /primer). Язык — как на странице, с которой скачали. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const lang = toLang(new URL(req.url).searchParams.get('lang'))
  let data, name
  if (id === 'primer') { data = sampleOrder(lang); name = 'primer' }
  else {
    const o = await getOrder(id)
    if (!o) return new Response('Not found', { status: 404 })
    if (o.status !== 'paid' && !donationMode()) return new Response(getDict(lang).pdf.notPaid, { status: 403, headers: { 'content-type': 'text/plain; charset=utf-8' } })
    // скачивание считается открытием разбора (от этого зависит гарантия возврата)
    if (o.payment && !o.payment.openedAt) await updateOrder(o.id, (x) => ({ ...x, payment: x.payment && { ...x.payment, openedAt: x.payment.openedAt ?? new Date().toISOString() } }))
    data = { input: o.input, answers: o.answers }; name = o.input.fullName
  }
  const pdf = await buildReadingPdf(data, lang)
  const file = `${getDict(lang).pdf.docTitle} - ${name}.pdf`
  // запасное имя латиницей для старых браузеров; если имя без латиницы — просто reading.pdf
  const lat = name.normalize('NFKD').replace(/[^A-Za-z0-9 ]/g, '').trim()
  return new Response(new Uint8Array(pdf), {
    headers: {
      'content-type': 'application/pdf',
      'content-disposition': `attachment; filename="${lat ? `reading-${lat.replace(/ +/g, '-')}.pdf` : 'reading.pdf'}"; filename*=UTF-8''${encodeURIComponent(file)}`,
      'cache-control': 'private, no-store',
    },
  })
}
