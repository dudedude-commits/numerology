/**
 * Языки движка: русский (по умолчанию), казахский (кириллица, действующая норма) и английский.
 * Расчёты от языка не зависят; язык меняет только подписи и тексты трактовок.
 * Термины согласованы с глоссарием docs/i18n/glossary.md.
 */
import type { Sign, DignityKind } from './astro/zodiac.js'
import type { BodyId } from './astro/bodies.js'
import type { AspectKind } from './astro/aspects.js'

export type Locale = 'ru' | 'kk' | 'en'
export const LOCALES: readonly Locale[] = ['ru', 'kk', 'en']
export const DEFAULT_LOCALE: Locale = 'ru'
export const isLocale = (x: unknown): x is Locale => x === 'ru' || x === 'kk' || x === 'en'

type L<T> = Record<Locale, T>

export const SIGN_NAMES: L<Record<Sign, string>> = {
  ru: { aries: 'Овен', taurus: 'Телец', gemini: 'Близнецы', cancer: 'Рак', leo: 'Лев', virgo: 'Дева', libra: 'Весы', scorpio: 'Скорпион', sagittarius: 'Стрелец', capricorn: 'Козерог', aquarius: 'Водолей', pisces: 'Рыбы' },
  kk: { aries: 'Тоқты', taurus: 'Торпақ', gemini: 'Егіздер', cancer: 'Шаян', leo: 'Арыстан', virgo: 'Бикеш', libra: 'Таразы', scorpio: 'Сарышаян', sagittarius: 'Мерген', capricorn: 'Тауешкі', aquarius: 'Суқұйғыш', pisces: 'Балықтар' },
  en: { aries: 'Aries', taurus: 'Taurus', gemini: 'Gemini', cancer: 'Cancer', leo: 'Leo', virgo: 'Virgo', libra: 'Libra', scorpio: 'Scorpio', sagittarius: 'Sagittarius', capricorn: 'Capricorn', aquarius: 'Aquarius', pisces: 'Pisces' },
}
/** «в Овне» / «Тоқтыда» / «in Aries» — для связного текста */
export const SIGN_IN: L<Record<Sign, string>> = {
  ru: { aries: 'в Овне', taurus: 'в Тельце', gemini: 'в Близнецах', cancer: 'в Раке', leo: 'во Льве', virgo: 'в Деве', libra: 'в Весах', scorpio: 'в Скорпионе', sagittarius: 'в Стрельце', capricorn: 'в Козероге', aquarius: 'в Водолее', pisces: 'в Рыбах' },
  kk: { aries: 'Тоқтыда', taurus: 'Торпақта', gemini: 'Егіздерде', cancer: 'Шаянда', leo: 'Арыстанда', virgo: 'Бикеште', libra: 'Таразыда', scorpio: 'Сарышаянда', sagittarius: 'Мергенде', capricorn: 'Тауешкіде', aquarius: 'Суқұйғышта', pisces: 'Балықтарда' },
  en: { aries: 'in Aries', taurus: 'in Taurus', gemini: 'in Gemini', cancer: 'in Cancer', leo: 'in Leo', virgo: 'in Virgo', libra: 'in Libra', scorpio: 'in Scorpio', sagittarius: 'in Sagittarius', capricorn: 'in Capricorn', aquarius: 'in Aquarius', pisces: 'in Pisces' },
}
export const BODY_NAMES: L<Record<BodyId, string>> = {
  ru: { sun: 'Солнце', moon: 'Луна', mercury: 'Меркурий', venus: 'Венера', mars: 'Марс', jupiter: 'Юпитер', saturn: 'Сатурн', uranus: 'Уран', neptune: 'Нептун', pluto: 'Плутон', chiron: 'Хирон', meanNode: 'Северный узел (средний)', trueNode: 'Северный узел (истинный)', meanLilith: 'Лилит (средняя)', trueLilith: 'Лилит (истинная)' },
  kk: { sun: 'Күн', moon: 'Ай', mercury: 'Меркурий', venus: 'Венера', mars: 'Марс', jupiter: 'Юпитер', saturn: 'Сатурн', uranus: 'Уран', neptune: 'Нептун', pluto: 'Плутон', chiron: 'Хирон', meanNode: 'Солтүстік түйін (орташа)', trueNode: 'Солтүстік түйін (нақты)', meanLilith: 'Лилит (орташа)', trueLilith: 'Лилит (нақты)' },
  en: { sun: 'Sun', moon: 'Moon', mercury: 'Mercury', venus: 'Venus', mars: 'Mars', jupiter: 'Jupiter', saturn: 'Saturn', uranus: 'Uranus', neptune: 'Neptune', pluto: 'Pluto', chiron: 'Chiron', meanNode: 'North Node (mean)', trueNode: 'North Node (true)', meanLilith: 'Lilith (mean)', trueLilith: 'Lilith (true)' },
}
/** Короткие имена точек для связного текста (без уточнения «средний/истинный») */
export const BODY_SHORT: L<Record<BodyId, string>> = {
  ru: { ...BODY_NAMES.ru, meanNode: 'Северный узел', trueNode: 'Северный узел', meanLilith: 'Лилит', trueLilith: 'Лилит' },
  kk: { ...BODY_NAMES.kk, meanNode: 'Солтүстік түйін', trueNode: 'Солтүстік түйін', meanLilith: 'Лилит', trueLilith: 'Лилит' },
  en: { ...BODY_NAMES.en, meanNode: 'North Node', trueNode: 'North Node', meanLilith: 'Lilith', trueLilith: 'Lilith' },
}
export const ANGLE_NAMES: L<{ asc: string; mc: string; mcShort: string }> = {
  ru: { asc: 'Асцендент', mc: 'Середина неба (MC)', mcShort: 'MC' },
  kk: { asc: 'Асцендент', mc: 'Аспан ортасы (MC)', mcShort: 'MC' },
  en: { asc: 'Ascendant', mc: 'Midheaven (MC)', mcShort: 'MC' },
}
export const DIGNITY_NAMES: L<Record<DignityKind, string>> = {
  ru: { domicile: 'в обители', exaltation: 'в экзальтации', detriment: 'в изгнании', fall: 'в падении', peregrine: 'без основных достоинств' },
  kk: { domicile: 'өз мекенінде', exaltation: 'өрлеуде', detriment: 'жат мекенде', fall: 'әлсіреуде', peregrine: 'негізгі күші жоқ' },
  en: { domicile: 'in domicile', exaltation: 'in exaltation', detriment: 'in detriment', fall: 'in fall', peregrine: 'peregrine' },
}
export const ASPECT_NAMES: L<Record<AspectKind, string>> = {
  ru: { conjunction: 'соединение', sextile: 'секстиль', square: 'квадрат', trine: 'трин', opposition: 'оппозиция', semisextile: 'полусекстиль', semisquare: 'полуквадрат', sesquiquadrate: 'полутораквадрат', quincunx: 'квинконс', quintile: 'квинтиль', biquintile: 'биквинтиль' },
  kk: { conjunction: 'тоғысу', sextile: 'секстиль', square: 'квадрат', trine: 'трин', opposition: 'оппозиция', semisextile: 'жарты секстиль', semisquare: 'жарты квадрат', sesquiquadrate: 'бір жарым квадрат', quincunx: 'квинконс', quintile: 'квинтиль', biquintile: 'биквинтиль' },
  en: { conjunction: 'conjunction', sextile: 'sextile', square: 'square', trine: 'trine', opposition: 'opposition', semisextile: 'semi-sextile', semisquare: 'semi-square', sesquiquadrate: 'sesquiquadrate', quincunx: 'quincunx', quintile: 'quintile', biquintile: 'biquintile' },
}
export const ELEMENT_NAMES: L<Record<'fire' | 'earth' | 'air' | 'water', string>> = {
  ru: { fire: 'Огонь', earth: 'Земля', air: 'Воздух', water: 'Вода' },
  kk: { fire: 'От', earth: 'Жер', air: 'Ауа', water: 'Су' },
  en: { fire: 'Fire', earth: 'Earth', air: 'Air', water: 'Water' },
}
export const MODALITY_NAMES: L<Record<'cardinal' | 'fixed' | 'mutable', string>> = {
  ru: { cardinal: 'Кардинальный', fixed: 'Фиксированный', mutable: 'Мутабельный' },
  kk: { cardinal: 'Кардиналды', fixed: 'Тұрақты', mutable: 'Өзгермелі' },
  en: { cardinal: 'Cardinal', fixed: 'Fixed', mutable: 'Mutable' },
}
/** Фазы Луны в порядке chart.moonPhase.index (0 — новолуние) */
export const MOON_PHASE_NAMES: L<string[]> = {
  ru: ['Новолуние', 'Растущий серп', 'Первая четверть', 'Растущая Луна', 'Полнолуние', 'Убывающая Луна', 'Последняя четверть', 'Убывающий серп'],
  kk: ['Жаңа ай', 'Өсіп келе жатқан орақ ай', 'Бірінші ширек', 'Толысып келе жатқан ай', 'Толған ай', 'Кеми бастаған ай', 'Соңғы ширек', 'Кеміп бара жатқан орақ ай'],
  en: ['New Moon', 'Waxing Crescent', 'First Quarter', 'Waxing Gibbous', 'Full Moon', 'Waning Gibbous', 'Last Quarter', 'Waning Crescent'],
}

/** Номер дома в тексте: «7-й дом», «7-үй», «7th house» */
export function houseLabel(n: number, locale: Locale): string {
  if (locale === 'kk') return `${n}-үй`
  if (locale === 'en') return `${ordinalEn(n)} house`
  return `${n}-й дом`
}
/** «в 7-м доме» / «7-үйде» / «in the 7th house» */
export function inHouse(n: number, locale: Locale): string {
  if (locale === 'kk') return `${n}-үйде`
  if (locale === 'en') return `in the ${ordinalEn(n)} house`
  return `в ${n}-м доме`
}
export function ordinalEn(n: number): string {
  const s = n % 100 >= 11 && n % 100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10] ?? 'th'
  return `${n}${s}`
}

/** Подписи, которые собирает interpret.ts */
export const REPORT_UI: L<{
  planets: string; angles: string; aspects: string; numerology: string
  house: (n: number) => string; inHouseCap: (n: number) => string; retro: string; cusp: string; orb: string
  applying: string; separating: string; inSign: (body: string, sign: string) => string; risingSign: (sign: string) => string
  karmicDebt: (n: number) => string; karmicLesson: (n: number) => string
  srcClassic: string; srcModern: string; srcClassicShort: string; srcPtolemy: string; srcWestern: string; srcWesternShort: string; srcHouse: (valens: string, lilly: string) => string
}> = {
  ru: {
    planets: 'Планеты и точки', angles: 'Асцендент и дома', aspects: 'Главные аспекты', numerology: 'Нумерологический портрет',
    house: (n) => `${n} дом`, inHouseCap: (n) => `В ${n}-м доме`, retro: 'ретроградно', cusp: 'куспид', orb: 'орбис',
    applying: 'сходящийся', separating: 'расходящийся', inSign: (b, s) => `${b} в знаке ${s}`, risingSign: (s) => `Знак на восходе — ${s}.`,
    karmicDebt: (n) => `Кармический долг ${n}`, karmicLesson: (n) => `Кармический урок ${n}`,
    srcClassic: 'Классика: Птолемей, Валент, Фирмик, Лилли (пересказ)', srcModern: 'Астрология XX века (пересказ своими словами)', srcClassicShort: 'Классика (пересказ)',
    srcPtolemy: 'Птолемей, Тетрабиблос I.13 (пересказ)', srcWestern: 'Западная нумерология: Баллиетт 1908, Кэмпбелл 1931, Джордан 1965 (пересказ)', srcWesternShort: 'Западная нумерология (пересказ)',
    srcHouse: (v, l) => `Валент: ${v}; Лилли: ${l}`,
  },
  kk: {
    planets: 'Планеталар мен нүктелер', angles: 'Асцендент және үйлер', aspects: 'Басты аспектілер', numerology: 'Нумерологиялық портрет',
    house: (n) => `${n}-үй`, inHouseCap: (n) => `${n}-үйде`, retro: 'кері қозғалыста', cusp: 'куспид', orb: 'орбис',
    applying: 'жақындап келеді', separating: 'алыстап барады', inSign: (b, s) => `${b} ${s} белгісінде`, risingSign: (s) => `Шығыс белгісі — ${s}.`,
    karmicDebt: (n) => `Кармалық қарыз ${n}`, karmicLesson: (n) => `Кармалық сабақ ${n}`,
    srcClassic: 'Классика: Птолемей, Валент, Фирмик, Лилли (баяндау)', srcModern: 'XX ғасыр астрологиясы (өз сөзімізбен баяндау)', srcClassicShort: 'Классика (баяндау)',
    srcPtolemy: 'Птолемей, Тетрабиблос I.13 (баяндау)', srcWestern: 'Батыс нумерологиясы: Баллиетт 1908, Кэмпбелл 1931, Джордан 1965 (баяндау)', srcWesternShort: 'Батыс нумерологиясы (баяндау)',
    srcHouse: (v, l) => `Валент: ${v}; Лилли: ${l}`,
  },
  en: {
    planets: 'Planets and points', angles: 'Ascendant and houses', aspects: 'Major aspects', numerology: 'Numerology portrait',
    house: (n) => `${ordinalEn(n)} house`, inHouseCap: (n) => `In the ${ordinalEn(n)} house`, retro: 'retrograde', cusp: 'cusp', orb: 'orb',
    applying: 'applying', separating: 'separating', inSign: (b, s) => `${b} in ${s}`, risingSign: (s) => `The rising sign is ${s}.`,
    karmicDebt: (n) => `Karmic Debt ${n}`, karmicLesson: (n) => `Karmic Lesson ${n}`,
    srcClassic: 'Classical: Ptolemy, Valens, Firmicus, Lilly (retold)', srcModern: '20th-century astrology (retold in our own words)', srcClassicShort: 'Classical (retold)',
    srcPtolemy: 'Ptolemy, Tetrabiblos I.13 (retold)', srcWestern: 'Western numerology: Balliett 1908, Campbell 1931, Jordan 1965 (retold)', srcWesternShort: 'Western numerology (retold)',
    srcHouse: (v, l) => `Valens: ${v}; Lilly: ${l}`,
  },
}

/** Таро: масти, ранги, стихии */
export const SUIT_NAMES: L<Record<'wands' | 'cups' | 'swords' | 'pentacles', string>> = {
  ru: { wands: 'Жезлы', cups: 'Кубки', swords: 'Мечи', pentacles: 'Пентакли' },
  kk: { wands: 'Асатаяқтар', cups: 'Тостағандар', swords: 'Семсерлер', pentacles: 'Пентакльдер' },
  en: { wands: 'Wands', cups: 'Cups', swords: 'Swords', pentacles: 'Pentacles' },
}
export const SUIT_SPHERES: L<Record<'wands' | 'cups' | 'swords' | 'pentacles', string>> = {
  ru: { wands: 'дела, энергия, инициатива', cups: 'чувства, отношения, творчество', swords: 'мысли, слова, решения', pentacles: 'деньги, тело, быт' },
  kk: { wands: 'іс, қуат, бастама', cups: 'сезім, қарым-қатынас, шығармашылық', swords: 'ой, сөз, шешім', pentacles: 'ақша, дене, тұрмыс' },
  en: { wands: 'action, energy, initiative', cups: 'feelings, relationships, creativity', swords: 'thoughts, words, decisions', pentacles: 'money, body, daily life' },
}
export const RANK_NAMES: L<string[]> = {
  ru: ['', 'Туз', 'Двойка', 'Тройка', 'Четвёрка', 'Пятёрка', 'Шестёрка', 'Семёрка', 'Восьмёрка', 'Девятка', 'Десятка', 'Паж', 'Рыцарь', 'Королева', 'Король'],
  kk: ['', 'Туз', 'Екілік', 'Үштік', 'Төрттік', 'Бестік', 'Алтылық', 'Жетілік', 'Сегіздік', 'Тоғыздық', 'Ондық', 'Паж', 'Рыцарь', 'Патшайым', 'Патша'],
  en: ['', 'Ace', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Page', 'Knight', 'Queen', 'King'],
}
