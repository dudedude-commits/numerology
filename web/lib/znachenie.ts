import 'server-only'
import { essentialDignity, DIGNITY_RU, SIGNS, type Sign, type BodyId } from '@numerology/engine'
// Тексты толкований движка (русский оригинал). Берём исходные JSON напрямую: в exports движка их нет. После слияния перевода — textsFor(locale).
import C from '../../engine/src/texts/astro-classical.json'
import M from '../../engine/src/texts/astro-modern.json'
import N from '../../engine/src/texts/numerology.json'
import NUM_EXT from '@/content/seo/ru/numbers.json'
import ARC_EXT from '@/content/seo/ru/arcana.json'
import { PUBLISHED } from './seo-batches'
import type { Lang } from './seo'

/**
 * Справочник «Значения»: программные страницы из текстов движка и расширенных текстов (content/seo).
 * Страница просится в индекс, только если (1) её путь внесён в PUBLISHED после редакторской проверки
 * и (2) у неё не меньше MIN_UNIQUE_CHARS своего текста. Порог — страховка, а не критерий качества:
 * сотня тонких страниц на новом домене — прямой путь под фильтр за малополезный контент.
 */
export const MIN_UNIQUE_CHARS = Number(process.env.SEO_MIN_UNIQUE_CHARS ?? 1500)
/** Языки, на которых есть справочник и калькулятор (тексты пока только русские; kk/en — после перевода и вычитки). */
export const REF_LANGS: readonly Lang[] = ['ru']
export const ROOT = '/znachenie'

const c = C as any, m = M as any, n = N as any
const CLASSIC = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn'] as const
const OUTER = ['uranus', 'neptune', 'pluto'] as const

export const PLANETS: { id: BodyId; slug: string; ru: string; glyph: string }[] = [
  { id: 'sun', slug: 'solnce', ru: 'Солнце', glyph: '☉' },
  { id: 'moon', slug: 'luna', ru: 'Луна', glyph: '☽' },
  { id: 'mercury', slug: 'merkurij', ru: 'Меркурий', glyph: '☿' },
  { id: 'venus', slug: 'venera', ru: 'Венера', glyph: '♀' },
  { id: 'mars', slug: 'mars', ru: 'Марс', glyph: '♂' },
  { id: 'jupiter', slug: 'yupiter', ru: 'Юпитер', glyph: '♃' },
  { id: 'saturn', slug: 'saturn', ru: 'Сатурн', glyph: '♄' },
  { id: 'uranus', slug: 'uran', ru: 'Уран', glyph: '♅' },
  { id: 'neptune', slug: 'neptun', ru: 'Нептун', glyph: '♆' },
  { id: 'pluto', slug: 'pluton', ru: 'Плутон', glyph: '♇' },
]
export const SIGN_INFO: Record<Sign, { slug: string; ru: string; prep: string; glyph: string }> = {
  aries: { slug: 'ovne', ru: 'Овен', prep: 'Овне', glyph: '♈' },
  taurus: { slug: 'telce', ru: 'Телец', prep: 'Тельце', glyph: '♉' },
  gemini: { slug: 'bliznecah', ru: 'Близнецы', prep: 'Близнецах', glyph: '♊' },
  cancer: { slug: 'rake', ru: 'Рак', prep: 'Раке', glyph: '♋' },
  leo: { slug: 'lve', ru: 'Лев', prep: 'Льве', glyph: '♌' },
  virgo: { slug: 'deve', ru: 'Дева', prep: 'Деве', glyph: '♍' },
  libra: { slug: 'vesah', ru: 'Весы', prep: 'Весах', glyph: '♎' },
  scorpio: { slug: 'skorpione', ru: 'Скорпион', prep: 'Скорпионе', glyph: '♏' },
  sagittarius: { slug: 'strelce', ru: 'Стрелец', prep: 'Стрельце', glyph: '♐' },
  capricorn: { slug: 'kozeroge', ru: 'Козерог', prep: 'Козероге', glyph: '♑' },
  aquarius: { slug: 'vodolee', ru: 'Водолей', prep: 'Водолее', glyph: '♒' },
  pisces: { slug: 'rybah', ru: 'Рыбы', prep: 'Рыбах', glyph: '♓' },
}
const ASPECTS: { id: string; slug: string; ru: string; angle: number }[] = [
  { id: 'conjunction', slug: 'soedinenie', ru: 'Соединение', angle: 0 },
  { id: 'sextile', slug: 'sekstil', ru: 'Секстиль', angle: 60 },
  { id: 'square', slug: 'kvadrat', ru: 'Квадрат', angle: 90 },
  { id: 'trine', slug: 'trin', ru: 'Трин', angle: 120 },
  { id: 'opposition', slug: 'oppoziciya', ru: 'Оппозиция', angle: 180 },
]
export const NUMBERS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '11', '22', '33']

export type Section = { h: string; p: string[]; id?: string }
export type Link = { href: string; label: string }
export interface Entry {
  kind: 'planet-sign' | 'planet-house' | 'number' | 'arcana' | 'aspect'
  path: string
  /** H1 и основа title */
  h1: string
  title: string
  description: string
  /** Прямой ответ первой фразой: его берут сниппеты и ответы ИИ */
  answer: string
  sections: Section[]
  faq: { q: string; a: string }[]
  related: { h: string; links: Link[] }[]
  crumbs: [string, string][]
  source: string
  /** CTA: куда вести человека, чтобы узнать «своё» */
  cta: Link
  /** Длина текста, которая есть только на этой странице */
  uniqueChars: number
  index: boolean
  glyph: string
}

export const CATEGORIES = [
  { slug: 'planety-v-znakah', title: 'Планеты в знаках', lede: 'Что значит каждая планета в каждом из двенадцати знаков: Солнце в Овне, Луна в Раке, Венера в Скорпионе.' },
  { slug: 'planety-v-domah', title: 'Планеты в домах', lede: 'Двенадцать домов гороскопа — двенадцать сфер жизни. Что меняет планета, оказавшись в каждой из них.' },
  { slug: 'chisla', title: 'Числа в нумерологии', lede: 'Значения чисел от 1 до 9 и мастер-чисел 11, 22, 33: как число жизненного пути, выражения и души.' },
  { slug: 'arkany', title: 'Старшие арканы', lede: 'Двадцать два старших аркана Таро: их смысл в раскладе и в матрице судьбы.' },
  { slug: 'aspekty', title: 'Аспекты', lede: 'Соединение, секстиль, квадрат, трин и оппозиция: как планеты в карте говорят друг с другом.' },
] as const
export type CategorySlug = typeof CATEGORIES[number]['slug']

const HOME: [string, string] = ['Главная', '/']
const HUB: [string, string] = ['Значения', ROOT]
const cat = (slug: CategorySlug): [string, string] => [CATEGORIES.find((x) => x.slug === slug)!.title, `${ROOT}/${slug}`]
const len = (...s: (string | undefined | null)[]) => s.reduce((a, x) => a + (x ? x.length : 0), 0)
const finish = (e: Omit<Entry, 'index'>): Entry => ({ ...e, index: PUBLISHED.has(e.path) && e.uniqueChars >= MIN_UNIQUE_CHARS })
const houseOrd = (h: number) => `${h}-м доме`
const isOuter = (id: string) => (OUTER as readonly string[]).includes(id)
/** Адрес «планета в знаке»: у Урана, Нептуна и Плутона одна обзорная страница на все знаки (знак поколения, отдельно почти не ищут). */
const signHref = (p: (typeof PLANETS)[number], s: Sign) => isOuter(p.id) ? `${ROOT}/planety-v-znakah/${p.slug}-v-znakah#${SIGN_INFO[s].slug}` : `${ROOT}/planety-v-znakah/${p.slug}-v-${SIGN_INFO[s].slug}`
const NATAL_CTA: Link = { href: '/#ritual', label: 'Построить свою карту бесплатно' }

function dignityLine(p: (typeof PLANETS)[number], s: Sign): string | null {
  const d = essentialDignity(p.id, SIGNS.indexOf(s) * 30 + 15)
  const k = d.kinds.find((x) => x !== 'peregrine')
  if (!k) return null
  const why: Record<string, string> = {
    domicile: 'Это её собственный знак: планета действует свободно и в полную силу.',
    exaltation: 'Здесь планета «в почёте»: её лучшие качества проявляются ярче всего.',
    detriment: 'Это знак, противоположный её дому: планете неуютно, её качества приходится настраивать.',
    fall: 'Это знак, противоположный её экзальтации: силы планеты проявляются с трудом и требуют работы над собой.',
  }
  return `${p.ru} в ${SIGN_INFO[s].prep} — ${DIGNITY_RU[k as keyof typeof DIGNITY_RU]}. ${why[k]}`
}

function planetSign(p: (typeof PLANETS)[number], s: Sign): Entry {
  const si = SIGN_INFO[s]
  const isClassic = (CLASSIC as readonly string[]).includes(p.id)
  const combo: string = isClassic ? c.planetInSign[p.id]?.[s]?.text : m.planetInSign[p.id]?.[s]
  const planetText: string = isClassic ? c.planets[p.id].text : m.planets[p.id].text
  const sign = c.signs[s]
  const dig = dignityLine(p, s)
  const h1 = `${p.ru} в ${si.prep}`
  const path = `${ROOT}/planety-v-znakah/${p.slug}-v-${si.slug}`
  const sections: Section[] = [
    { h: `${p.ru} в карте`, p: [planetText, ...(isClassic && c.planets[p.id].themes ? [`Темы планеты в старинных трактатах: ${c.planets[p.id].themes.toLowerCase()}.`] : [])] },
    { h: `Знак ${si.ru}`, p: [sign.text, `Стихия и крест: ${sign.elementType.toLowerCase()}. Управитель знака — ${sign.ruler}.`] },
  ]
  if (dig) sections.push({ h: 'Сила планеты в этом знаке', p: [dig] })
  if (isClassic && c.strongWeak[p.id]) sections.push({ h: 'Сильные стороны и зона роста', p: [`Сильные стороны: ${c.strongWeak[p.id].strong.toLowerCase()}.`, `Зона роста: ${c.strongWeak[p.id].growth.toLowerCase()}.`] })
  if (!isClassic) sections.push({ h: 'Знак поколения', p: [m.generationalNote] })
  sections.push({ h: 'Как прочитать это в своей карте', p: [`Одно положение не описывает человека целиком. Смотрите, в каком доме стоит эта планета и какие аспекты к ней идут: они показывают, в какой сфере жизни и как именно проявится это положение.`] })
  const faq = [
    { q: `Что значит ${h1}?`, a: combo },
    { q: `Как узнать, в каком знаке у меня ${p.ru}?`, a: `Нужны дата рождения, а для точности ещё время и город. ${p.id === 'moon' ? 'Луна меняет знак каждые два-три дня, поэтому время рождения важно.' : 'Постройте натальную карту, и знак будет указан рядом с планетой.'} На главной странице карта строится бесплатно и без регистрации.` },
    ...(dig ? [{ q: `${h1} — сильное положение?`, a: dig }] : []),
  ]
  return finish({
    kind: 'planet-sign', path, h1, glyph: `${p.glyph}${si.glyph}`,
    title: `${h1}: значение в натальной карте — Зеркало`,
    description: `${h1} в натальной карте: ${combo.replace(/\.$/, '').toLowerCase()}. Сила планеты в знаке, сильные стороны и как это читать в своей карте.`.slice(0, 200),
    answer: `${h1} — ${combo.charAt(0).toLowerCase()}${combo.slice(1)}`,
    sections, faq,
    related: [
      { h: `${p.ru} в других знаках`, links: SIGNS.filter((x) => x !== s).map((x) => ({ href: `${ROOT}/planety-v-znakah/${p.slug}-v-${SIGN_INFO[x].slug}`, label: `${p.ru} в ${SIGN_INFO[x].prep}` })) },
      { h: `Другие планеты в ${si.prep}`, links: PLANETS.filter((x) => x.id !== p.id).map((x) => ({ href: signHref(x, s), label: `${x.ru} в ${si.prep}` })) },
      { h: `${p.ru} в домах`, links: Array.from({ length: 12 }, (_, i) => ({ href: `${ROOT}/planety-v-domah/${p.slug}-v-${i + 1}-dome`, label: `в ${i + 1} доме` })) },
    ],
    crumbs: [HOME, HUB, cat('planety-v-znakah'), [h1, path]],
    source: isClassic ? c.source : m.source,
    cta: NATAL_CTA,
    uniqueChars: len(combo, dig),
  })
}

function planetHouse(p: (typeof PLANETS)[number], h: number): Entry {
  const isClassic = (CLASSIC as readonly string[]).includes(p.id)
  const combo: string = isClassic ? c.planetInHouse[p.id]?.[String(h)]?.text : m.planetInHouse[p.id]?.[String(h)]
  const planetText: string = isClassic ? c.planets[p.id].text : m.planets[p.id].text
  const house = c.houses[String(h)]
  const h1 = `${p.ru} в ${h} доме`
  const path = `${ROOT}/planety-v-domah/${p.slug}-v-${h}-dome`
  const sections: Section[] = [
    { h: `${h}-й дом гороскопа`, p: [house.text, ...(house.lilly ? [`У Уильяма Лилли (XVII век): ${house.lilly.toLowerCase()}.`] : []), ...(house.joy ? [`Радость дома (планета, которой здесь особенно хорошо): ${house.joy}.`] : [])] },
    { h: `${p.ru} в карте`, p: [planetText] },
    { h: 'Как прочитать это в своей карте', p: [`Дом показывает, где проявится планета, а знак — как. Посмотрите, в каком знаке стоит эта планета и кто управляет ${h}-м домом: вместе они уточнят смысл.`] },
  ]
  const faq = [
    { q: `Что значит ${p.ru} в ${houseOrd(h)}?`, a: combo },
    { q: 'Как узнать, какая планета у меня в каком доме?', a: 'Для домов нужно точное время и место рождения: дома сдвигаются примерно на один знак каждые два часа. Постройте натальную карту на главной странице — дома посчитаются по системе Плацидуса.' },
  ]
  return finish({
    kind: 'planet-house', path, h1, glyph: p.glyph,
    title: `${h1} натальной карты: значение — Зеркало`,
    description: `${h1}: ${combo.replace(/\.$/, '').toLowerCase()}. Что значит ${h}-й дом и как читать это положение в своей карте.`.slice(0, 200),
    answer: `${p.ru} в ${houseOrd(h)}: ${combo.charAt(0).toLowerCase()}${combo.slice(1)}`,
    sections, faq,
    related: [
      { h: `${p.ru} в других домах`, links: Array.from({ length: 12 }, (_, i) => i + 1).filter((x) => x !== h).map((x) => ({ href: `${ROOT}/planety-v-domah/${p.slug}-v-${x}-dome`, label: `${p.ru} в ${x} доме` })) },
      { h: `Другие планеты в ${h} доме`, links: PLANETS.filter((x) => x.id !== p.id).map((x) => ({ href: `${ROOT}/planety-v-domah/${x.slug}-v-${h}-dome`, label: `${x.ru} в ${h} доме` })) },
      { h: `${p.ru} в знаках`, links: isOuter(p.id) ? [{ href: `${ROOT}/planety-v-znakah/${p.slug}-v-znakah`, label: `${p.ru} в знаках` }] : SIGNS.map((x) => ({ href: signHref(p, x), label: `в ${SIGN_INFO[x].prep}` })) },
    ],
    crumbs: [HOME, HUB, cat('planety-v-domah'), [h1, path]],
    source: isClassic ? c.source : m.source,
    cta: NATAL_CTA,
    uniqueChars: len(combo),
  })
}

function numberEntry(k: string): Entry {
  const v = n.numbers[k]
  const master = Number(k) > 9
  const h1 = `Число ${k} в нумерологии`
  const path = `${ROOT}/chisla/chislo-${k}`
  const roles = n.roles as Record<string, { title: string; intro: string }>
  const py: string | undefined = n.personalYear?.[k]
  const x = (NUM_EXT as unknown as Record<string, Record<string, string> | undefined>)[k]
  const sections: Section[] = x
    ? [
        { h: 'Символ числа', p: [x.symbol] },
        { h: 'В равновесии', p: [x.balance] },
        { h: 'Когда этого числа не хватает', p: [x.lack] },
        { h: 'Когда его слишком много', p: [x.excess] },
        ...(x.pair ? [{ h: `Чем ${k} отличается от ${[...k].reduce((a, d) => a + Number(d), 0)}`, p: [x.pair] }] : []),
        { h: 'В отношениях', p: [x.love] },
        { h: 'В деле', p: [x.work] },
        ...(x.kin ? [{ h: 'Если это число у близкого', p: [x.kin] }] : []),
        { h: 'Вопрос для себя', p: [x.question, ...(x.phrase ? [`Фраза для разговора: ${x.phrase}`] : [])] },
        ...(x.step ? [{ h: 'Маленький шаг', p: [x.step] }] : []),
      ]
    : [{ h: 'Ключевые слова', p: [v.keywords.charAt(0).toUpperCase() + v.keywords.slice(1) + '.'] }]
  sections.push({ h: 'Где встречается это число', p: Object.values(roles).map((r) => `${r.title} — ${r.intro.charAt(0).toLowerCase()}${r.intro.slice(1)}`) })
  if (py) sections.push({ h: `Личный год ${k}`, p: [py] })
  if (master && !x?.pair) sections.push({ h: 'Мастер-число', p: [`${k} — мастер-число: его не сокращают до одной цифры. Считается, что оно усиливает качества числа ${[...k].reduce((a, d) => a + Number(d), 0)} и требует больше ответственности.`] })
  sections.push({ h: 'Оговорка', p: [n.disclaimer] })
  return finish({
    kind: 'number', path, h1, glyph: k,
    title: `Число ${k} в нумерологии: значение числа судьбы ${k} — Зеркало`,
    description: `Значение числа ${k}: ${v.keywords}. Число ${k} как число жизненного пути, выражения и души, личный год ${k}. Рассчитайте своё число бесплатно.`.slice(0, 200),
    answer: v.text,
    sections,
    faq: [
      { q: `Что значит число судьбы ${k}?`, a: v.text },
      { q: 'Как рассчитать число судьбы по дате рождения?', a: 'Сократите до одной цифры отдельно день, месяц и год рождения, затем сложите и сократите ещё раз; 11, 22 и 33 не сокращаются. Например, 14.05.1990: день 1+4 = 5, месяц 5, год 1+9+9+0 = 19 → 10 → 1; 5+5+1 = 11 — мастер-число. Калькулятор на сайте считает это сразу.' },
    ],
    related: [{ h: 'Другие числа', links: NUMBERS.filter((x) => x !== k).map((x) => ({ href: `${ROOT}/chisla/chislo-${x}`, label: `Число ${x}` })) }],
    crumbs: [HOME, HUB, cat('chisla'), [`Число ${k}`, path]],
    source: n.source,
    cta: { href: '/chislo-sudby', label: 'Рассчитать своё число судьбы' },
    uniqueChars: len(v.text, py, ...(x ? [x.symbol, x.balance, x.lack, x.excess, x.pair, x.love, x.work, x.kin, x.question, x.phrase, x.step] : [])),
  })
}

function arcanaEntry(k: string): Entry {
  const line: string = n.arcana[k]
  const [name, meaning = ''] = line.split(' — ')
  const h1 = `${k} аркан — ${name}`
  const path = `${ROOT}/arkany/arkan-${k}`
  const x = (ARC_EXT as unknown as Record<string, Record<string, string> | undefined>)[k]
  return finish({
    kind: 'arcana', path, h1, glyph: k,
    title: `${k} аркан ${name}: значение в матрице судьбы — Зеркало`,
    description: `${k} аркан «${name}»: ${meaning.replace(/\.$/, '')}. Значение в матрице судьбы и в Таро.`.slice(0, 200),
    answer: `${k} аркан — ${name}: ${meaning}`,
    sections: [
      ...(x
        ? [
            { h: 'Образ карты', p: [x.essence] },
            { h: 'Когда аркан в ресурсе', p: [x.plus] },
            { h: 'Теневая сторона', p: [x.minus] },
            { h: 'В отношениях', p: [x.love] },
            { h: 'Дело и деньги', p: [x.work] },
            { h: 'Совет аркана', p: [x.advice] },
          ]
        : [{ h: 'Смысл аркана', p: [meaning.charAt(0).toUpperCase() + meaning.slice(1)] }]),
      { h: 'Аркан в матрице судьбы', p: [`В матрице судьбы арканы стоят в точках, рассчитанных по дню, месяцу и году рождения. Один и тот же аркан читается по-разному в зависимости от точки: личные качества, задача рода, предназначение. Например, у человека, родившегося ${k}-го числа, ${k} аркан стоит в точке личных качеств.`] },
    ],
    faq: [{ q: `Что значит ${k} аркан в матрице судьбы?`, a: `${name}: ${meaning}` }],
    related: [{ h: 'Другие арканы', links: Object.keys(n.arcana).filter((x) => x !== k).map((x) => ({ href: `${ROOT}/arkany/arkan-${x}`, label: `${x} — ${String(n.arcana[x]).split(' — ')[0]}` })) }],
    crumbs: [HOME, HUB, cat('arkany'), [`${k} аркан`, path]],
    source: n.source,
    cta: NATAL_CTA,
    uniqueChars: len(meaning, ...(x ? [x.essence, x.plus, x.minus, x.love, x.work, x.advice] : [])),
  })
}

function aspectEntry(a: (typeof ASPECTS)[number]): Entry {
  const v = c.aspects[a.id]
  const h1 = `${a.ru} в натальной карте`
  const path = `${ROOT}/aspekty/${a.slug}`
  return finish({
    kind: 'aspect', path, h1, glyph: `${a.angle}°`,
    title: `${a.ru} (${a.angle}°) в астрологии: значение аспекта — Зеркало`,
    description: `${a.ru} — аспект ${a.angle}°. ${v.text}`.slice(0, 200),
    answer: `${a.ru} — это угол ${a.angle}° между планетами. ${v.text}`,
    sections: [
      { h: 'По Птолемею', p: [v.ptolemy + '.'] },
      { h: 'Как читать', p: ['Смысл аспекта зависит от планет, которые он связывает: квадрат Венеры и Марса и квадрат Луны и Сатурна — очень разные истории. Смотрите также орбис: чем точнее угол, тем сильнее аспект.'] },
    ],
    faq: [{ q: `Что значит ${a.ru.toLowerCase()} в натальной карте?`, a: v.text }],
    related: [{ h: 'Другие аспекты', links: ASPECTS.filter((x) => x.id !== a.id).map((x) => ({ href: `${ROOT}/aspekty/${x.slug}`, label: `${x.ru} (${x.angle}°)` })) }],
    crumbs: [HOME, HUB, cat('aspekty'), [a.ru, path]],
    source: c.source,
    cta: NATAL_CTA,
    uniqueChars: len(v.text, v.ptolemy),
  })
}

function outerOverview(p: (typeof PLANETS)[number]): Entry {
  const h1 = `${p.ru} в знаках зодиака`
  const path = `${ROOT}/planety-v-znakah/${p.slug}-v-znakah`
  const items = SIGNS.map((s) => ({ s, t: m.planetInSign[p.id]?.[s] as string })).filter((x) => x.t)
  return finish({
    kind: 'planet-sign', path, h1, glyph: p.glyph,
    title: `${p.ru} в знаках зодиака: значение для поколения — Зеркало`,
    description: `${p.ru} в каждом из двенадцати знаков: что знак говорит о поколении и почему для вас лично важнее дом и аспекты ${p.ru === 'Плутон' ? 'Плутона' : p.ru === 'Уран' ? 'Урана' : 'Нептуна'}.`.slice(0, 200),
    answer: `${m.planets[p.id].text} ${m.generationalNote}`,
    sections: items.map(({ s, t }) => ({ h: `${p.ru} в ${SIGN_INFO[s].prep}`, p: [t], id: SIGN_INFO[s].slug })),
    faq: [],
    related: [
      { h: `${p.ru} в домах`, links: Array.from({ length: 12 }, (_, i) => ({ href: `${ROOT}/planety-v-domah/${p.slug}-v-${i + 1}-dome`, label: `в ${i + 1} доме` })) },
      { h: 'Другие планеты поколения', links: PLANETS.filter((x) => isOuter(x.id) && x.id !== p.id).map((x) => ({ href: `${ROOT}/planety-v-znakah/${x.slug}-v-znakah`, label: `${x.ru} в знаках` })) },
    ],
    crumbs: [HOME, HUB, cat('planety-v-znakah'), [`${p.ru} в знаках`, path]],
    source: m.source,
    cta: NATAL_CTA,
    uniqueChars: len(...items.map((x) => x.t)),
  })
}

let cache: Entry[] | null = null
export function allEntries(): Entry[] {
  if (cache) return cache
  const out: Entry[] = []
  for (const p of PLANETS) { if (isOuter(p.id)) out.push(outerOverview(p)); else for (const s of SIGNS) out.push(planetSign(p, s)) }
  for (const p of PLANETS) for (let h = 1; h <= 12; h++) out.push(planetHouse(p, h))
  for (const k of NUMBERS) out.push(numberEntry(k))
  for (const k of Object.keys(n.arcana)) out.push(arcanaEntry(k))
  for (const a of ASPECTS) out.push(aspectEntry(a))
  return (cache = out.filter((e) => e.answer && !/undefined/.test(e.answer)))
}
export const entriesOf = (category: CategorySlug) => allEntries().filter((e) => e.path.startsWith(`${ROOT}/${category}/`))
export const findEntry = (category: string, slug: string) => allEntries().find((e) => e.path === `${ROOT}/${category}/${slug}`)
export const lifePathEntryPath = (k: number) => `${ROOT}/chisla/chislo-${k}`
