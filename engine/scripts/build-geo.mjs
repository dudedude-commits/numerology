// GeoNames cities1000 (CC BY 4.0, снимок 2020 из npm-пакета cities-with-1000) → компактная база src/geo/cities.json
// Поля: [id, name, ruName, country, region, lat, lon, tzIndex, population, extraNames]
// Usage: node scripts/build-geo.mjs <cities1000.txt> <admin1.json>
import fs from 'node:fs'
const [, , src, admin1Path] = process.argv
const ICAO = { А:'A',Б:'B',В:'V',Г:'G',Д:'D',Е:'E',Ё:'E',Ж:'ZH',З:'Z',И:'I',Й:'I',К:'K',Л:'L',М:'M',Н:'N',О:'O',П:'P',Р:'R',С:'S',Т:'T',У:'U',Ф:'F',Х:'KH',Ц:'TS',Ч:'CH',Ш:'SH',Щ:'SHCH',Ъ:'',Ы:'Y',Ь:'',Э:'E',Ю:'IU',Я:'IA' }
const tr = (s) => [...s.toUpperCase()].map((c) => ICAO[c] ?? c).join('')
function lev(a, b) { const m = a.length, n = b.length; const d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]); for (let j = 1; j <= n; j++) d[0][j] = j
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[m][n] }
// экзонимы, которые не выводятся транслитерацией (geonameid → русское название)
const OVERRIDE = { 551487: 'Казань', 703845: 'Кривой Рог', 2886242: 'Кёльн', 5391959: 'Сан-Франциско', 5368361: 'Лос-Анджелес', 1819729: 'Гонконг', 1799962: 'Нанкин', 5150529: 'Кливленд', 569696: 'Чебоксары', 4791259: 'Вирджиния-Бич', 4335045: 'Новый Орлеан', 2825297: 'Штутгарт', 2128295: 'Саппоро', 2038180: 'Чанчунь', 1784658: 'Чжэнчжоу', 105343: 'Джидда', 4990729: 'Детройт', 6077243: 'Монреаль', 2147714: 'Сидней', 3172394: 'Неаполь', 2925533: 'Франкфурт-на-Майне', 2657896: 'Цюрих', 2267057: 'Лиссабон', 264371: 'Афины', 727011: 'София', 3530597: 'Мехико', 5809844: 'Сиэтл', 3435910: 'Буэнос-Айрес', 993800: 'Йоханнесбург', 4699066: 'Хьюстон', 4887398: 'Чикаго', 4560349: 'Филадельфия', 5308655: 'Финикс', 4930956: 'Бостон', 6167865: 'Торонто', 6173331: 'Ванкувер', 2158177: 'Мельбурн', 3128760: 'Барселона', 3173435: 'Милан', 2911298: 'Гамбург', 2996944: 'Лион', 2995469: 'Марсель', 2660646: 'Женева', 658225: 'Хельсинки', 3143244: 'Осло', 2618425: 'Копенгаген', 3054643: 'Будапешт', 792680: 'Белград', 3186886: 'Загреб', 4164138: 'Майами', 5419384: 'Денвер', 4140963: 'Вашингтон', 5506956: 'Лас-Вегас', 5746545: 'Портленд', 4259418: 'Индианаполис', 4684888: 'Даллас', 4726206: 'Сан-Антонио', 5391811: 'Сан-Диего', 2673730: 'Стокгольм', 2711537: 'Гётеборг', 524901: 'Москва', 703448: 'Киев', 625144: 'Минск', 706483: 'Харьков', 698740: 'Одесса', 709930: 'Днепр', 709717: 'Донецк', 687700: 'Запорожье', 702550: 'Львов', 593116: 'Вильнюс', 456172: 'Рига', 588409: 'Таллин', 611717: 'Тбилиси', 616052: 'Ереван', 587084: 'Баку', 1526384: 'Алматы', 1526273: 'Астана', 1512569: 'Ташкент', 1528675: 'Бишкек', 1221874: 'Душанбе', 162183: 'Ашхабад', 618426: 'Кишинёв', 2950159: 'Берлин', 2643743: 'Лондон', 2988507: 'Париж', 3169070: 'Рим', 5128581: 'Нью-Йорк', 281184: 'Иерусалим', 1850147: 'Токио', 1816670: 'Пекин', 2867714: 'Мюнхен', 3067696: 'Прага', 756135: 'Варшава', 2761369: 'Вена', 745044: 'Стамбул', 292223: 'Дубай', 3117735: 'Мадрид', 2759794: 'Амстердам', 625665: 'Могилёв', 627907: 'Гомель', 620127: 'Витебск', 627904: 'Гродно', 629634: 'Брест', 1518980: 'Шымкент', 1609350: 'Бангкок', 1275339: 'Мумбаи', 360630: 'Каир' }
const NON_RU = /[іїєўґәүөңһқғұҳҷӣӯ'ʼ’]/i
const admin1 = Object.fromEntries(JSON.parse(fs.readFileSync(admin1Path, 'utf8')).map((x) => [x.code, x.name]))
const ruRegions = JSON.parse(fs.readFileSync(new URL('./ru-regions.json', import.meta.url), 'utf8'))
const tzs = [], tzIdx = new Map()
const rows = []
for (const line of fs.readFileSync(src, 'utf8').split('\n')) {
  const f = line.split('\t'); if (f.length < 18) continue
  const [id, name, ascii, alt, lat, lon, , , cc, , a1, , , , pop, , , tz] = f
  const alts = alt.split(',')
  const cyr = alts.filter((x) => /^[А-ЯЁа-яё][А-ЯЁа-яё\s\-.]*$/.test(x) && !NON_RU.test(x) && !/ъ(?![еёюя])/i.test(x) && !/ськ|цьк|ький|ьке/.test(x) && !/\s[а-яё]{1,5}$/.test(x))
  const latin = [ascii].map((x) => x.toUpperCase().replace(/[^A-Z]/g, '').replace(/Y/g, 'I').replace(/J/g, 'I')).filter(Boolean)
  let ru = ''
  if (cyr.length) {
    // 1) «поддержка»: сколько других кириллических вариантов почти совпадают (≤2 правки) — русская норма обычно
    //    встречается в нескольких близких написаниях, а сербские/болгарские формы стоят особняком;
    // 2) близость ICAO-транслитерации к латинскому имени; 3) дефис в составных (Лос-Анджелес); 4) «э» после гласной (Сиэтл).
    const nk = (c) => c.toLowerCase().replace(/[\s-]+/g, ' ')
    const scored = cyr.map((c) => {
      const t = tr(c).replace(/[^A-Z]/g, '').replace(/Y/g, 'I')
      const support = cyr.filter((d) => d !== c && lev(nk(c), nk(d)) <= 2).length
      return { c, support, dist: Math.min(...latin.map((A) => lev(t, A) / Math.max(A.length, 1))), hy: c.split('-').length, e: /[аеиоуыюя]э/i.test(c) ? 1 : 0 }
    })
    const W = Number(process.env.GEO_W ?? 0.07)
    scored.sort((x, y) => (x.dist - W * Math.min(x.support, 3)) - (y.dist - W * Math.min(y.support, 3)) || y.hy - x.hy || y.e - x.e || y.c.length - x.c.length)
    ru = scored[0].c
    // если победил вариант с пробелом, а есть такой же с дефисом — берём дефисный
    const hyph = cyr.find((d) => d.includes('-') && d.replace(/-/g, ' ') === ru)
    if (hyph) ru = hyph
  }
  if (OVERRIDE[id]) ru = OVERRIDE[id]
  if (!tzIdx.has(tz)) { tzIdx.set(tz, tzs.length); tzs.push(tz) }
  const region = cc === 'RU' ? (ruRegions[a1] ?? admin1[`${cc}.${a1}`] ?? '') : (admin1[`${cc}.${a1}`] ?? '')
  const extra = cyr.filter((c) => c !== ru).slice(0, 4)
  rows.push([Number(id), name, ru, cc, region, Number(Number(lat).toFixed(4)), Number(Number(lon).toFixed(4)), tzIdx.get(tz), Number(pop) || 0, extra.join('|'), a1])
}
rows.sort((a, b) => b[8] - a[8])
fs.mkdirSync('src/geo', { recursive: true })
fs.writeFileSync('src/geo/cities.json', JSON.stringify({ source: 'GeoNames cities1000 (снимок 2020-03), CC BY 4.0, https://www.geonames.org', fields: ['id', 'name', 'ruName', 'country', 'region', 'lat', 'lon', 'tz', 'population', 'altRu', 'admin1Code'], timeZones: tzs, rows }))
console.log(rows.length, 'городов,', tzs.length, 'поясов,', (fs.statSync('src/geo/cities.json').size / 1e6).toFixed(1), 'МБ; с русским именем:', rows.filter((r) => r[2]).length)
console.log(rows.filter((r) => r[3] === 'RU').slice(0, 12).map((r) => r[2] + '/' + r[4]).join(', '))
