// Сообщить Яндексу и Bing о новых/изменённых страницах (IndexNow) после выкладки.
// Запуск: NEXT_PUBLIC_SITE_URL=https://домен node scripts/indexnow.mjs [адрес ...]
// Без адресов берёт все адреса из sitemap.xml живого сайта. Лимит протокола — 10 000 адресов за запрос.
const site = (process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/+$/, '')
if (!site) { console.error('Нужен NEXT_PUBLIC_SITE_URL'); process.exit(1) }
// Ключ открытый: берём тот, что отдаёт сам сайт, тогда он всегда совпадает с keyLocation
const keyRes = await fetch(`${site}/indexnow.txt`)
const key = (await keyRes.text()).trim()
if (!keyRes.ok || !/^[a-zA-Z0-9-]{8,128}$/.test(key)) { console.error(`${site}/indexnow.txt не отдаёт ключ (${keyRes.status})`); process.exit(1) }

let urls = process.argv.slice(2)
if (!urls.length) {
  const xml = await (await fetch(`${site}/sitemap.xml`)).text()
  urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
}
const body = { host: new URL(site).host, key, keyLocation: `${site}/indexnow.txt`, urlList: urls.slice(0, 10000) }
for (const endpoint of ['https://yandex.com/indexnow', 'https://api.indexnow.org/indexnow']) {
  const r = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' }, body: JSON.stringify(body) })
  console.log(endpoint, r.status, r.status === 200 || r.status === 202 ? 'принято' : await r.text())
}
