import { notFound } from 'next/navigation'
import Smoke from '@/components/Smoke'
import Bar from '@/components/Bar'
import ReadingView from '@/components/ReadingView'
import { getOrder } from '@/lib/orders'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Ваш разбор — Зеркало', robots: { index: false } }

export default async function ReadingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const o = await getOrder(id)
  if (!o) notFound()
  return (
    <>
      <Smoke strength={0.85} />
      <Bar />
      <main className="page">
        <ReadingView data={o} paid={o.status === 'paid'} pay={{ id: o.id, status: o.status }} />
      </main>
    </>
  )
}
