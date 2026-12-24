import type { Lang } from '@/i18n'

/**
 * «Личный год 2027»: сезонный калькулятор, которым удобно делиться. Нужны только день и месяц рождения.
 * Число считает движок (personalYear), большие тексты — его же topics.year; здесь подписи и заголовки годов.
 */
export const GOD_YEAR = 2027
export const GOD_PATH = '/god-2027'
export const YEAR_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const
/** Сферы в порядке показа; ключи topics.year движка */
export const YEAR_TOPICS = ['love', 'work', 'money', 'home'] as const
/** Картинка: /og/god-2027-ru-3.png, для сторис /og/god-2027-ru-3-story.png, без числа /og/god-2027-ru.png */
export const godImage = (lang: Lang, n?: number, story = false) => `/og/god-2027-${lang}${n ? `-${n}` : ''}${story ? '-story' : ''}.png`

/** Сколько дней бывает в месяце (29 февраля разрешаем: год рождения не спрашиваем). */
export const MONTH_DAYS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]

const sum = (s: string | number) => [...String(s)].reduce((a, c) => a + Number(c), 0)
/** Ход расчёта для человека: все цифры дня, месяца и года подряд, затем до одной цифры. */
export function yearTrace(day: number, month: number): string {
  const digits = [...`${day}${month}${GOD_YEAR}`]
  let v = digits.reduce((a, c) => a + Number(c), 0)
  let out = `${digits.join(' + ')} = ${v}`
  while (v > 9) { const next = sum(v); out += `, ${[...String(v)].join(' + ')} = ${next}`; v = next }
  return out
}

interface GodText {
  metaTitle: string; description: string; h1: string; lede: string; homeDd: string
  day: string; month: string; months: string[]; submit: string; bad: string
  trace: string; result: (n: number) => string; yearTitle: string[]
  topics: Record<(typeof YEAR_TOPICS)[number], string>
  sharedLede: (n: number) => string
  shareH: string; shareText: (n: number, title: string) => string; share: string; story: string; copy: string; copied: string
  ctaText: string; ctaBtn: string; allH: string; howH: string; how: string; ask: string; kicker: string
  faqH: string; faq: { q: string; a: string }[]
}

export const GOD: Record<Lang, GodText> = {
  ru: {
    metaTitle: 'Личный год 2027 по дате рождения: рассчитать онлайн — Зеркало неба',
    description: 'Рассчитайте свой личный год на 2027 по дню и месяцу рождения. Значение чисел от 1 до 9 для любви, работы, денег и дома. Бесплатно, без регистрации.',
    h1: 'Ваш личный год 2027', lede: 'Выберите день и месяц рождения. Число покажет тему вашего года, а год рождения для этого не нужен.',
    homeDd: 'Какая тема ждёт вас в новом году: число по дню и месяцу рождения. Бесплатно.',
    day: 'День', month: 'Месяц', months: ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'],
    submit: 'Узнать свой год', bad: 'Такого дня в этом месяце нет. Проверьте дату.',
    trace: 'Расчёт', result: (n) => `Личный год ${n}`,
    yearTitle: ['Год начала', 'Год терпения и союзов', 'Год общения и творчества', 'Год труда и порядка', 'Год перемен', 'Год дома и заботы', 'Год размышлений', 'Год результатов', 'Год завершения'],
    topics: { love: 'Любовь', work: 'Работа', money: 'Деньги', home: 'Дом и семья' },
    sharedLede: (n) => `С вами поделились годом ${n}. Чтобы узнать свой, выберите день и месяц рождения.`,
    shareH: 'Покажите друзьям и сравните годы',
    shareText: (n, title) => `Мой личный год 2027: ${n}. ${title}. А какой у вас?`,
    share: 'Поделиться', story: 'Картинка для сторис', copy: 'Скопировать ссылку', copied: 'Ссылка скопирована',
    ctaText: 'Личный год показывает общую тему. В полном разборе она разложена по месяцам, рядом натальная карта и ответ на ваш вопрос.', ctaBtn: 'Построить свою карту бесплатно',
    allH: 'Что значит каждый год', howH: 'Как считается личный год',
    how: 'Сложите все цифры дня рождения, месяца рождения и 2027, затем складывайте цифры результата, пока не останется одна. Для 15 апреля: 1 + 5 + 4 + 2 + 0 + 2 + 7 = 21, 2 + 1 = 3.',
    ask: 'А какой год у вас?', kicker: 'Личный год 2027',
    faqH: 'Вопросы и ответы',
    faq: [
      { q: 'Когда начинается личный год?', a: 'Мы считаем по календарю: с 1 января по 31 декабря 2027 года. Есть и другая традиция, где год отсчитывают от дня рождения.' },
      { q: 'Почему не нужен год рождения?', a: 'Личный год складывается из дня и месяца рождения и того года, о котором вы спрашиваете. Полная дата нужна для числа судьбы.' },
      { q: 'Что делать с суммой 11 или 22?', a: 'Для личного года мы доводим счёт до одной цифры: 11 становится 2, а 22 становится 4. В некоторых школах эти числа оставляют как есть.' },
    ],
  },
  kk: {
    metaTitle: '2027 жылғы жеке жыл: туған күн бойынша есептеу — Айна',
    description: 'Туған күніңіз бен айыңыз бойынша 2027 жылғы жеке жылыңызды есептеңіз. 1-ден 9-ға дейінгі сандардың махаббат, жұмыс, ақша және үй туралы мәні. Тегін, тіркеусіз.',
    h1: 'Сіздің 2027 жеке жылыңыз', lede: 'Туған күніңіз бен айыңызды таңдаңыз. Сан жылыңыздың тақырыбын көрсетеді, туған жылыңыз қажет емес.',
    homeDd: 'Жаңа жылда сізді қандай тақырып күтеді: туған күн мен ай бойынша сан. Тегін.',
    day: 'Күн', month: 'Ай', months: ['қаңтар', 'ақпан', 'наурыз', 'сәуір', 'мамыр', 'маусым', 'шілде', 'тамыз', 'қыркүйек', 'қазан', 'қараша', 'желтоқсан'],
    submit: 'Жылымды білу', bad: 'Бұл айда мұндай күн жоқ. Күнді тексеріңіз.',
    trace: 'Есебі', result: (n) => `Жеке жыл: ${n}`,
    yearTitle: ['Бастау жылы', 'Сабыр мен одақ жылы', 'Қарым-қатынас пен шығармашылық жылы', 'Еңбек пен тәртіп жылы', 'Өзгерістер жылы', 'Үй мен қамқорлық жылы', 'Ой жылы', 'Нәтиже жылы', 'Аяқтау жылы'],
    topics: { love: 'Махаббат', work: 'Жұмыс', money: 'Ақша', home: 'Үй мен отбасы' },
    sharedLede: (n) => `Сізбен бөліскен жылдың саны: ${n}. Өз жылыңызды білу үшін туған күніңіз бен айыңызды таңдаңыз.`,
    shareH: 'Достарыңызға көрсетіп, жылдарыңызды салыстырыңыз',
    shareText: (n, title) => `Менің 2027 жеке жылым: ${n}. ${title}. Ал сіздікі қандай?`,
    share: 'Бөлісу', story: 'Сторис үшін сурет', copy: 'Сілтемені көшіру', copied: 'Сілтеме көшірілді',
    ctaText: 'Жеке жыл жалпы тақырыпты көрсетеді. Толық талдауда ол айлар бойынша ашылады, қасында наталдық карта мен сұрағыңыздың жауабы бар.', ctaBtn: 'Картамды тегін құру',
    allH: 'Әр жылдың мәні', howH: 'Жеке жыл қалай есептеледі',
    how: 'Туған күннің, айдың және 2027 санының барлық цифрын қосыңыз, содан кейін бір цифр қалғанша нәтиженің цифрларын қоса беріңіз. 15 сәуір үшін: 1 + 5 + 4 + 2 + 0 + 2 + 7 = 21, 2 + 1 = 3.',
    ask: 'Ал сіздің жылыңыз қандай?', kicker: '2027 жеке жыл',
    faqH: 'Сұрақтар мен жауаптар',
    faq: [
      { q: 'Жеке жыл қашан басталады?', a: 'Біз күнтізбе бойынша есептейміз: 2027 жылғы 1 қаңтардан 31 желтоқсанға дейін. Жылды туған күннен бастап санайтын басқа дәстүр де бар.' },
      { q: 'Неге туған жыл қажет емес?', a: 'Жеке жыл туған күн мен айдан және сіз сұрап отырған жылдан құралады. Толық дата тағдыр саны үшін керек.' },
      { q: 'Қосынды 11 немесе 22 болса ше?', a: 'Жеке жылды бір цифрға дейін қосамыз: 11 саны 2 болады, ал 22 саны 4 болады. Кейбір мектептерде бұл сандар сол күйі қалдырылады.' },
    ],
  },
  en: {
    metaTitle: 'Personal year 2027 calculator by birthday | Mirror',
    description: 'Work out your personal year number for 2027 from the day and month you were born. Meanings of 1 to 9 for love, work, money and home. Free, no sign-up.',
    h1: 'Your personal year 2027', lede: 'Choose the day and month you were born. The number shows the theme of your year, and your birth year is not needed.',
    homeDd: 'The theme of your new year: a number from the day and month you were born. Free.',
    day: 'Day', month: 'Month', months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    submit: 'Show my year', bad: 'That month has no such day. Please check the date.',
    trace: 'How it adds up', result: (n) => `Personal year ${n}`,
    yearTitle: ['A year of beginnings', 'A year of patience and alliances', 'A year of talk and creativity', 'A year of work and order', 'A year of change', 'A year of home and care', 'A year of reflection', 'A year of results', 'A year of completion'],
    topics: { love: 'Love', work: 'Work', money: 'Money', home: 'Home and family' },
    sharedLede: (n) => `Someone shared their year with you: ${n}. Choose the day and month you were born to see yours.`,
    shareH: 'Show your friends and compare years',
    shareText: (n, title) => `My personal year 2027 is ${n}. ${title}. What is yours?`,
    share: 'Share', story: 'Image for stories', copy: 'Copy link', copied: 'Link copied',
    ctaText: 'The personal year gives the overall theme. The full reading breaks it down by month, next to your birth chart and an answer to your question.', ctaBtn: 'Build my chart for free',
    allH: 'What each year means', howH: 'How the personal year is worked out',
    how: 'Add up every digit of your birth day, birth month and 2027, then keep adding the digits of the result until one is left. For 15 April: 1 + 5 + 4 + 2 + 0 + 2 + 7 = 21, 2 + 1 = 3.',
    ask: 'What is your year?', kicker: 'Personal year 2027',
    faqH: 'Questions and answers',
    faq: [
      { q: 'When does the personal year start?', a: 'We follow the calendar: 1 January to 31 December 2027. Another tradition counts the year from your birthday.' },
      { q: 'Why is my birth year not needed?', a: 'The personal year is made of your birth day, your birth month and the year you are asking about. The full date is used for the life path number.' },
      { q: 'What if the sum is 11 or 22?', a: 'For the personal year we go down to one digit: 11 becomes 2 and 22 becomes 4. Some schools keep these numbers as they are.' },
    ],
  },
}
