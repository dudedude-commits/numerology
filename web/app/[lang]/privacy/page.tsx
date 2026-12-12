import LegalView from '@/components/LegalView'
import { toLang } from '@/i18n'
import { merchant, privacy } from '@/lib/legal'
import { buildMetadata } from '@/lib/seo'

export const dynamic = 'force-dynamic' // реквизиты из окружения хостинга, а не сборки
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const lang = toLang((await params).lang), doc = privacy(lang, merchant(lang))
  return buildMetadata({ lang, path: '/privacy', title: doc.title, description: doc.intro.slice(0, 155).replace(/\s+\S*$/, '') + '…' })
}

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const lang = toLang((await params).lang)
  return <LegalView lang={lang} doc={privacy(lang, merchant(lang))} />
}
