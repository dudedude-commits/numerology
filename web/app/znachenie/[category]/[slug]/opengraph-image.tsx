import { ogCard, OG_SIZE } from '@/lib/og'
import { findEntry, allEntries } from '@/lib/znachenie'

export const size = OG_SIZE
export const contentType = 'image/png'
export const alt = 'Значение в астрологии и нумерологии — Зеркало'
export function generateStaticParams() {
  return allEntries().map((e) => { const [, , category, slug] = e.path.split('/'); return { category, slug } })
}

export default async function Image({ params }: { params: Promise<{ category: string; slug: string }> }) {
  const { category, slug } = await params
  const e = findEntry(category, slug)
  return ogCard({ kicker: 'Значения', title: e?.h1 ?? 'Зеркало', text: e?.answer, glyph: e?.glyph })
}
