import { yearCard } from '@/lib/og'
import { GOD } from '@/lib/god'
import { getDict, type Lang } from '@/i18n'

/** Картинки личного года (адреса строит godImage из lib/god.ts). Точка в адресе — чтобы proxy.ts не добавлял язык. */
export async function GET(_req: Request, ctx: { params: Promise<{ file: string }> }) {
  const m = (await ctx.params).file.match(/^god-2027-(ru|kk|en)(?:-([1-9]))?(-story)?\.png$/)
  if (!m) return new Response('Not found', { status: 404 })
  const lang = m[1] as Lang, n = m[2] ? Number(m[2]) : null, t = GOD[lang]
  return yearCard({ n, brand: getDict(lang).meta.siteName, kicker: t.kicker, title: n ? t.yearTitle[n - 1] : t.h1, ask: t.ask, story: !!m[3] })
}
