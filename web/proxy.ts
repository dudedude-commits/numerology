import { NextResponse, type NextRequest } from 'next/server'

/**
 * Языковые адреса. Снаружи: русский без префикса (/primer), казахский /kz/primer, английский /en/primer.
 * Внутри все страницы лежат в app/[lang]: /primer → /ru/primer, /kz/primer → /kk/primer (rewrite, адрес не меняется).
 * Прямые /ru/… и /kk/… уводятся редиректом на канонические адреса. Язык по Accept-Language не угадываем.
 */
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl
  const seg = pathname.split('/')[1]
  const rest = pathname.slice(seg.length + 1) || ''
  const url = req.nextUrl.clone()

  if (seg === 'ru' || seg === 'kk') {
    url.pathname = (seg === 'kk' ? '/kz' : '') + (rest || (seg === 'kk' ? '' : '/'))
    return NextResponse.redirect(url, 308)
  }
  let res: NextResponse
  if (seg === 'kz') { url.pathname = `/kk${rest}`; res = NextResponse.rewrite(url) }
  else if (seg === 'en') res = NextResponse.next()
  else { url.pathname = `/ru${pathname === '/' ? '' : pathname}`; res = NextResponse.rewrite(url) }
  // запоминаем выбранный язык (для писем, уведомлений и будущих страниц без префикса), без редиректов
  const lang = seg === 'kz' ? 'kk' : seg === 'en' ? 'en' : 'ru'
  if (req.cookies.get('lang')?.value !== lang) res.cookies.set('lang', lang, { path: '/', maxAge: 60 * 60 * 24 * 365, sameSite: 'lax' })
  return res
}

export const config = {
  // всё, кроме API, служебных файлов Next, админки и файлов с расширением (картинки, иконки, robots, sitemap)
  matcher: ['/((?!api|admin|_next|.*\\..*).*)'],
}
