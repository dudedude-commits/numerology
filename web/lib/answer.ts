import 'server-only'
import { ASPECTS, BODY_RU, DOMICILE, SIGN_RU, DIGNITY_RU, type NatalChart } from '@numerology/engine'
import type { FullReport } from './engine'
import { label, type QuizAnswers, type Topic } from './quiz'

/**
 * Ответ на вопрос человека по его карте. Правила, а не «гадание»: тема вопроса → дома и планеты,
 * которые традиция связывает с этой темой → их положение, сила, аспекты и транзиты года.
 * Тексты написаны простым языком; каждый вывод опирается на конкретное положение в карте.
 */


interface TopicDef { title: string; about: string; houses: number[]; planets: string[] }
const TOPICS: Record<Topic, TopicDef> = {
  love: { title: 'любовь и отношения', about: 'о любви и отношениях', houses: [7, 5], planets: ['venus', 'moon'] },
  work: { title: 'работа и призвание', about: 'о работе и деле', houses: [10, 6], planets: ['sun', 'saturn', 'mars'] },
  money: { title: 'деньги и достаток', about: 'о деньгах', houses: [2, 8], planets: ['jupiter', 'venus'] },
  home: { title: 'дом и семья', about: 'о доме и семье', houses: [4], planets: ['moon'] },
  health: { title: 'силы и здоровье', about: 'о силах и самочувствии', houses: [6, 1], planets: ['sun', 'mars'] },
  travel: { title: 'дороги и перемены места', about: 'о дорогах и переменах', houses: [9, 3], planets: ['jupiter', 'mercury'] },
  purpose: { title: 'путь и предназначение', about: 'о вашем пути', houses: [1, 10], planets: ['sun', 'trueNode'] },
}

const HOUSE_THEME: Record<number, string> = {
  1: 'вами самими — характером, внешностью, первым впечатлением',
  2: 'деньгами, вещами и тем, что вы умеете зарабатывать',
  3: 'общением, учёбой, братьями и сёстрами, короткими поездками',
  4: 'домом, родителями, корнями и тем, где вы чувствуете опору',
  5: 'радостью, влюблённостью, творчеством и детьми',
  6: 'ежедневной работой, обязанностями и здоровьем',
  7: 'партнёрами и браком, договорами и людьми лицом к лицу',
  8: 'общими деньгами, кризисами и глубокими переменами',
  9: 'дальними дорогами, учёбой, верой и взглядами на жизнь',
  10: 'карьерой, положением и тем, каким вас видит мир',
  11: 'друзьями, единомышленниками и надеждами',
  12: 'тишиной, уединением и тем, что скрыто от глаз',
}
const PLANET_GIFT: Record<string, string> = {
  sun: 'Солнце даёт этой сфере свет и волю: здесь вам важно проявиться',
  moon: 'Луна делает её чувствительной: здесь многое решает настроение и ощущение безопасности',
  mercury: 'Меркурий приносит разговоры, документы и быстрые решения',
  venus: 'Венера смягчает и притягивает: здесь вам легче нравиться и договариваться',
  mars: 'Марс добавляет напора и споров: здесь вы действуете смело, иногда резко',
  jupiter: 'Юпитер расширяет: здесь возможностей больше, чем кажется',
  saturn: 'Сатурн требует терпения: результат приходит поздно, но надолго',
  uranus: 'Уран приносит внезапные повороты и желание свободы',
  neptune: 'Нептун окутывает туманом: здесь много мечты и легко обмануться',
  pluto: 'Плутон даёт глубину и силу перемен: всё здесь проживается всерьёз',
  trueNode: 'Северный узел указывает, куда вам стоит расти',
  meanLilith: 'Лилит отмечает место соблазнов и непрожитых желаний',
}
const PY_TEXT: Record<number, string> = {
  1: 'год начала: время запускать новое и решаться',
  2: 'год терпения и союзов: всё растёт медленно, важны договорённости',
  3: 'год общения и творчества: больше встреч и идей',
  4: 'год труда и порядка: время укреплять фундамент',
  5: 'год перемен: поездки, новые люди, неожиданные возможности',
  6: 'год дома и ответственности: семья, забота, обустройство',
  7: 'год размышлений: учёба, анализ, внимание к себе',
  8: 'год результатов: деньги, карьера, признание',
  9: 'год завершений: пора отпускать старое и подводить итоги',
  11: 'год озарений: сильная интуиция и встречи, которые меняют взгляд',
  22: 'год больших построек: можно заложить то, что прослужит долго',
}
const MINOR_PTS = new Set(['meanLilith', 'trueLilith', 'meanNode', 'trueNode'])
const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря']
const dateRu = (iso: string) => { const [, m, d] = iso.split('-').map(Number); return `${d} ${MONTHS[m - 1]}` }
const name = (id: string) => (id === 'asc' ? 'Асцендент' : id === 'mc' ? 'Середина неба' : (BODY_RU as Record<string, string>)[id] ?? id)
const signOfLon = (lon: number) => (['aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces'] as const)[Math.floor((((lon % 360) + 360) % 360) / 30)]
const inSign = (s: string) => ({ aries: 'в Овне', taurus: 'в Тельце', gemini: 'в Близнецах', cancer: 'в Раке', leo: 'во Льве', virgo: 'в Деве', libra: 'в Весах', scorpio: 'в Скорпионе', sagittarius: 'в Стрельце', capricorn: 'в Козероге', aquarius: 'в Водолее', pisces: 'в Рыбах' } as Record<string, string>)[s]

export interface Answer { topic: Topic; topicTitle: string; heard: string[]; paragraphs: string[]; basis: string[] }

export function answerQuiz(q: QuizAnswers, r: FullReport): Answer {
  const topic = q.focus
  const T = TOPICS[topic]
  const ch = r.chart as NatalChart
  const P = (id: string) => ch.points.find((p) => p.id === id)
  const paragraphs: string[] = []
  const basis: string[] = []
  const hasHouses = !!ch.houses
  const keyIds = new Set<string>(T.planets)

  // 1. Хозяин главного дома темы
  if (hasHouses) {
    const h = T.houses[0]
    const cusp = ch.houses!.cusps[h]
    const sign = signOfLon(cusp)
    const ruler = DOMICILE[sign]
    const rp = P(ruler)
    keyIds.add(ruler)
    let s = `Больше всего вас сейчас занимают мысли ${T.about}. В вашей карте эту тему ведёт ${h}-й дом: на его вершине ${SIGN_RU[sign]}, а управляет им ${name(ruler)}.`
    if (rp && rp.house) {
      s += rp.house === h
        ? ` ${name(ruler)} стоит в своём же доме: эта сфера живёт по собственным законам и мало зависит от других.`
        : ` ${name(ruler)} стоит ${inSign(rp.sign)}, в ${rp.house}-м доме, поэтому ${T.title} у вас тесно связаны с ${HOUSE_THEME[rp.house]}.`
      basis.push(`Хозяин ${h}-го дома: ${name(ruler)}, ${rp.formatted}, ${rp.house} дом`)
    }
    paragraphs.push(s)

    // 2. Планеты в домах темы
    const inside = ch.points.filter((p) => p.house && T.houses.includes(p.house) && PLANET_GIFT[p.id])
    if (inside.length) {
      const parts = inside.slice(0, 3).map((p) => `${PLANET_GIFT[p.id]} (${p.house}-й дом)`)
      paragraphs.push(`${parts.join('. ')}.`)
      inside.forEach((p) => basis.push(`${p.name} в ${p.house}-м доме, ${p.formatted}`))
    } else {
      paragraphs.push(`В ${T.houses.map((h) => `${h}-м`).join(' и ')} доме планет нет. Это не пустота: сфера спокойная, и всё решает её хозяин, о котором сказано выше.`)
    }
  } else {
    paragraphs.push(`Больше всего вас сейчас занимают мысли ${T.about}. Время рождения не указано, поэтому дома карты не строятся, и ответ опирается на планеты и их связи.`)
  }

  // 3. Главные планеты темы: сила и аспекты
  const kp = T.planets.map(P).filter(Boolean) as NonNullable<ReturnType<typeof P>>[]
  for (const p of kp.slice(0, 2)) {
    const asp = ch.aspects.filter((a) => ASPECTS[a.kind].major && (a.a === p.id || a.b === p.id) && !MINOR_PTS.has(a.a) && !MINOR_PTS.has(a.b))
    const soft = asp.filter((a) => ASPECTS[a.kind].nature === 'harmonious').map((a) => name(a.a === p.id ? a.b : a.a))
    const hard = asp.filter((a) => ASPECTS[a.kind].nature === 'tense').map((a) => name(a.a === p.id ? a.b : a.a))
    let s = `${p.name} у вас ${inSign(p.sign)}`
    const k = p.dignity?.kinds?.[0]
    if (k === 'domicile' || k === 'exaltation') s += `, ${DIGNITY_RU[k]}: она сильна и работает на вас`
    else if (k === 'detriment' || k === 'fall') s += `, ${DIGNITY_RU[k]}: ей неуютно, и в этой теме многое даётся через усилие`
    s += '.'
    if (soft.length) s += ` Её поддерживают ${soft.join(', ')}: здесь помощь приходит легко, через людей и удачные совпадения.`
    if (hard.length) s += ` Напряжение дают ${hard.join(', ')}: тут бывают споры с самим собой, и именно они двигают вас вперёд.`
    if (!soft.length && !hard.length) s += ' Сильных связей с другими планетами нет: в этой теме вы действуете самостоятельно, без подсказок со стороны.'
    paragraphs.push(s)
    basis.push(`${p.name}: ${p.formatted}${asp.length ? `, аспектов ${asp.length}` : ''}`)
  }

  // 4. Время: личный год и транзиты
  const year = r.annual.year
  const py = r.annual.personalYear
  let ys = `${year} год для вас по нумерологии — ${py}-й личный, ${PY_TEXT[py] ?? 'год особых чисел'}.`
  const ts = r.annual.transits.filter((t) => !MINOR_PTS.has(t.natal) && (keyIds.has(t.natal) || (q.hope === 'change' && ['asc', 'mc'].includes(t.natal))))
  const good = ts.filter((t) => ASPECTS[t.aspect].nature === 'harmonious').slice(0, 2)
  const hard = ts.filter((t) => ASPECTS[t.aspect].nature === 'tense').slice(0, 2)
  if (good.length) ys += ` Благоприятные окна: ${good.map((t) => `около ${dateRu(t.dateISO)} (${name(t.transiting)} и ваш${t.natal === 'moon' || t.natal === 'venus' ? 'а' : t.natal === 'sun' ? 'е' : ''} ${name(t.natal)})`).join(', ')}.`
  if (hard.length) ys += ` Время проверок: ${hard.map((t) => `около ${dateRu(t.dateISO)} (${name(t.transiting)} и ваш${t.natal === 'moon' || t.natal === 'venus' ? 'а' : t.natal === 'sun' ? 'е' : ''} ${name(t.natal)})`).join(', ')}; в эти недели лучше не рубить с плеча.`
  if (!good.length && !hard.length) ys += ' Медленные планеты в этом году эту тему почти не задевают: перемены зависят от ваших собственных шагов.'
  paragraphs.push(ys)
  basis.push(`Личный год ${year}: ${py}`)
  ts.slice(0, 4).forEach((t) => basis.push(`${dateRu(t.dateISO)}: ${name(t.transiting)} ${ASPECTS[t.aspect].ru} ${name(t.natal)}`))

  // 5. Что сказали вы — и что говорит карта
  paragraphs.push(...mirror(q, r, ch))

  // 6. Итог
  const lp = r.numerology.pythagorean.lifePath.value
  paragraphs.push(`Если сказать коротко: ${closing(topic, kp, ch)} Ваше число жизненного пути — ${lp}, и оно подсказывает, как действовать: ${LP_HINT[lp] ?? 'опираться на собственный опыт'}.`)
  const heard = (['focus', 'phase', 'decide', 'fear', 'hope'] as const).map((k) => label(k, q[k]))
  return { topic, topicTitle: T.title, heard, paragraphs, basis }
}

const LP_HINT: Record<number, string> = {
  1: 'самостоятельно и первым', 2: 'мягко, через союз и договор', 3: 'открыто, через слово и общение', 4: 'по плану, шаг за шагом',
  5: 'гибко, оставляя место переменам', 6: 'через заботу и ответственность', 7: 'обдуманно, доверяя внутреннему голосу',
  8: 'решительно, с расчётом на результат', 9: 'щедро, отпуская то, что отжило', 11: 'по наитию, слушая интуицию', 22: 'масштабно, думая на годы вперёд', 33: 'через служение и пример',
}
function closing(topic: Topic, kp: { id: string; dignity?: { score: number } }[], ch: NatalChart) {
  const score = kp.reduce((s, p) => s + (p.dignity?.score ?? 0), 0)
  const tense = ch.aspects.filter((a) => kp.some((p) => p.id === a.a || p.id === a.b) && ASPECTS[a.kind].nature === 'tense').length
  const soft = ch.aspects.filter((a) => kp.some((p) => p.id === a.a || p.id === a.b) && ASPECTS[a.kind].nature === 'harmonious').length
  const T = TOPICS[topic].title
  if (soft > tense && score >= 0) return `${T} — ваша сильная сторона, и судьба здесь скорее помогает, чем мешает.`
  if (tense > soft) return `${T} даются вам через преодоление; зато то, что вы здесь построите, будет по-настоящему вашим.`
  return `${T} у вас в равновесии: многое зависит от того, куда вы сами направите силы.`
}

const PHASE_PY: Record<QuizAnswers['phase'], { fits: number[]; yes: string; no: string }> = {
  start: { fits: [1, 3, 5, 11], yes: 'Вы чувствуете начало, и число года с вами согласно: это действительно время первых шагов.', no: 'Вы чувствуете начало, а число года просит не спешить: начатое сейчас лучше растить бережно, без рывков.' },
  stuck: { fits: [4, 7, 2], yes: 'Ощущение застоя совпадает с ритмом года: это не тупик, а пауза, в которой созревает решение.', no: 'Вам кажется, что всё застыло, но год у вас подвижный: движение уже идёт, просто пока под поверхностью.' },
  crisis: { fits: [9, 8, 22], yes: 'То, что рушится, по числу года и должно уйти: освобождается место для нового.', no: 'Сейчас тяжело, но год не про разрушение: то, что шатается, ещё можно укрепить.' },
  rise: { fits: [8, 1, 3, 22], yes: 'Подъём подтверждает и число года: сейчас усилия отдаются сторицей.', no: 'Вы идёте в гору, а год просит беречь силы: держите темп, но не бегите.' },
  end: { fits: [9, 7, 6], yes: 'Итоги подводит и сам год: хорошее время закрыть старые счёты и отпустить.', no: 'Вам хочется подвести черту, но год скорее открывает, чем закрывает: итоги станут стартом.' },
}
const FEAR_ADVICE: Record<QuizAnswers['fear'], string> = {
  mistake: 'Страх ошибиться понятен; карта говорит, что ошибки здесь исправимы, а бездействие стоит дороже.',
  alone: 'Страх одиночества подсказывает, что люди для вас — источник сил; не стесняйтесь просить о помощи.',
  late: 'Страх не успеть торопит; но у каждой темы в карте своё время, и ваше отмечено в датах выше.',
  lose: 'Страх потерять — знак того, что у вас уже есть ценное; берегите это, но не держите слишком крепко.',
  same: 'Страх, что ничего не изменится, — самый честный двигатель: начните с малого шага в ближайшее благоприятное окно.',
}
function mirror(q: QuizAnswers, r: FullReport, ch: NatalChart): string[] {
  const out: string[] = []
  const py = r.annual.personalYear
  const ph = PHASE_PY[q.phase]
  out.push(ph.fits.includes(py) ? ph.yes : ph.no)
  const el = ch.balance.elements
  const top = (Object.entries(el) as [string, number][]).sort((a, b) => b[1] - a[1])[0][0]
  const EL: Record<string, string> = { fire: 'огня', earth: 'земли', air: 'воздуха', water: 'воды' }
  const fit: Record<QuizAnswers['decide'], string[]> = { head: ['air', 'earth'], heart: ['water', 'fire'], fast: ['fire', 'air'], delay: ['earth', 'water'], others: ['air', 'water'] }
  const style = label('decide', q.decide).toLowerCase()
  out.push(fit[q.decide].includes(top)
    ? `Вы решаете так: «${style}». В карте больше всего стихии ${EL[top]}, и это ваш естественный способ — доверяйте ему.`
    : `Вы решаете так: «${style}», а в карте больше всего стихии ${EL[top]}. ${EL_HINT[top]} ${FEAR_ADVICE[q.fear]}`)
  if (!fit[q.decide].includes(top)) return out
  out.push(FEAR_ADVICE[q.fear])
  return out
}
const EL_HINT: Record<string, string> = {
  fire: 'Огонь просит действовать по вдохновению: лучшие решения приходят в движении, а не в раздумьях.',
  earth: 'Земля просит опоры на факты: запишите плюсы и минусы, и решение проявится само.',
  air: 'Воздух просит проговорить: обсудите вопрос вслух, и вы услышите свой ответ.',
  water: 'Вода просит прислушаться к чувству: если на душе тяжело от варианта, он не ваш.',
}
