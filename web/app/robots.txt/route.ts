import { SITE_URL, LIVE_LANGS, pathFor } from '@/lib/seo'

/**
 * robots.txt обычным текстом: так можно добавить Clean-param для Яндекса (объект Next его не умеет).
 * Личные разборы (/r), оплата (/pay), админка и API закрыты: там данные людей.
 * ИИ-ботов (GPTBot, ClaudeBot, PerplexityBot, Google-Extended, YandexAdditional) НЕ закрываем —
 * иначе сайт не попадёт в ответы ИИ-поиска. Решение можно поменять здесь.
 */
const PRIVATE = ['/api/', '/admin', '/pay/', '/r/']

export const dynamic = 'force-static'

export function GET() {
  const disallow = LIVE_LANGS.flatMap((l) => PRIVATE.map((p) => (l === 'ru' ? p : pathFor(l, p))))
  const block = disallow.map((d) => `Disallow: ${d}`).join('\n')
  const body = [
    'User-agent: *', 'Allow: /', block, '',
    'User-agent: Yandex', 'Allow: /', block,
    // параметры калькуляторов и рекламных меток не создают новых страниц
    'Clean-param: d /chislo-sudby',
    'Clean-param: d&m&n /god-2027',
    'Clean-param: d&m&n /kz/god-2027',
    'Clean-param: d&m&n /en/god-2027',
    'Clean-param: utm_source&utm_medium&utm_campaign&utm_content&utm_term&yclid&gclid&fbclid',
    '',
    `Sitemap: ${SITE_URL}/sitemap.xml`, '',
  ].join('\n')
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } })
}
