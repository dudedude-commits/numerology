import { notFound } from 'next/navigation'
import Smoke from '@/components/Smoke'
import Bar from '@/components/Bar'
import ReadingView from '@/components/ReadingView'
import { getOrder, updateOrder } from '@/lib/orders'
import { donationMode } from '@/lib/payments'
import { getDict, toLang } from '@/i18n'

export const dynamic = 'force-dynamic'
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  return { title: getDict(toLang((await params).lang)).meta.readingTitle, robots: { index: false, follow: false } }
}

/** Разбор показывается на языке адреса: переключатель языка открывает тот же разбор на другом языке. */
export default async function ReadingPage({ params }: { params: Promise<{ lang: string; id: string }> }) {
  const p = await params, lang = toLang(p.lang)
  const o = await getOrder(p.id)
  if (!o) notFound()
  // Первое открытие оплаченного разбора: от него зависит гарантия возврата (24 часа, если не открывали).
  if (o.status === 'paid' && o.payment && !o.payment.openedAt) await updateOrder(o.id, (x) => ({ ...x, payment: x.payment && { ...x.payment, openedAt: x.payment.openedAt ?? new Date().toISOString() } }))
  const donate = donationMode()
  return (
    <>
      <Smoke strength={0.85} />
      <Bar lang={lang} />
      <main className="page">
        <ReadingView data={o} paid={donate || o.status === 'paid'} donate={donate} pay={{ id: o.id, status: o.status }} paidAt={o.payment?.paidAt} pdfId={o.id} lang={lang} />
      </main>
    </>
  )
}
