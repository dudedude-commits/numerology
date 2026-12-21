import type { Lang } from '@/i18n'
import { PRICE_KZT, donationMode } from '@/lib/payments'

/**
 * Публичная оферта и политика обработки данных (ru/kk/en).
 * Реквизиты берутся из окружения, чтобы владелец мог дополнить их без правки кода:
 * MERCHANT_NAME, MERCHANT_ADDRESS, MERCHANT_BIN (ИИН/БИН, необязательно), SUPPORT_WHATSAPP.
 * Пустой MERCHANT_BIN просто не показывается.
 */
export type Merchant = { name: string; address: string; bin: string; whatsapp: string; price: number; site: string; donation: boolean }

const ADDRESS: Record<Lang, string> = {
  ru: 'Республика Казахстан, г. Костанай, ул. Гоголя, 110',
  kk: 'Қазақстан Республикасы, Қостанай қ., Гоголь к-сі, 110',
  en: '110 Gogol St, Kostanay, Republic of Kazakhstan',
}

export function merchant(lang: Lang = 'ru'): Merchant {
  return {
    name: process.env.MERCHANT_NAME || 'ИП BATASH',
    address: (lang === 'ru' && process.env.MERCHANT_ADDRESS) || ADDRESS[lang],
    bin: (process.env.MERCHANT_BIN || '').trim(),
    whatsapp: (process.env.SUPPORT_WHATSAPP || '77714294626').replace(/\D/g, ''),
    price: PRICE_KZT,
    donation: donationMode(),
    site: (process.env.PUBLIC_URL || process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/$/, ''),
  }
}

export type Section = { h: string; p: string[] }
export type LegalDoc = { title: string; updated: string; intro: string; sections: Section[] }

const UPDATED = '2026-12-12'
const UPDATED_DONATION = '2026-12-21'
const fmt = (n: number) => n.toLocaleString('ru-RU').replace(/ /g, ' ')

/** Разделы 2–4 оферты в режиме донатов: разбор бесплатный, донат добровольный. */
function donationSections(lang: Lang, m: Merchant): Section[] {
  const wa = `+${m.whatsapp}`
  if (lang === 'en') return [
    { h: '2. Price and donations', p: [
      'The full reading is provided free of charge. Access does not depend on any payment.',
      `If you wish, you can support the project with a voluntary donation of any amount by Kaspi QR to the Seller's account (${m.name}). You choose the amount yourself in the Kaspi app. A donation is a gift: it is not payment for the reading and changes nothing in it. The Site does not receive or store your card or bank details.`,
    ] },
    { h: '3. Access', p: [
      'The full reading is available at a personal link. Keep the link: anyone who has it can open the reading. The Seller keeps readings for at least one year.',
    ] },
    { h: '4. Returning a donation', p: [
      `If you sent a donation by mistake or sent the wrong amount, message us on WhatsApp ${wa} within 24 hours with the time and amount of the transfer: we will return it to the Kaspi account it came from.`,
    ] },
  ]
  if (lang === 'kk') return [
    { h: '2. Бағасы және донат', p: [
      'Толық талдау тегін беріледі. Қолжетімділік ешқандай төлемге байланысты емес.',
      `Қаласаңыз, жобаны Kaspi QR арқылы Сатушының шотына (${m.name}) кез келген сомадағы ерікті донатпен қолдай аласыз. Соманы Kaspi қосымшасында өзіңіз таңдайсыз. Донат — сыйлық: ол талдау үшін төлем емес және талдауда ештеңені өзгертпейді. Сайт сіздің карта немесе банк деректеріңізді алмайды және сақтамайды.`,
    ] },
    { h: '3. Қолжетімділік', p: [
      'Толық талдау жеке сілтеме арқылы қолжетімді. Сілтемені сақтап қойыңыз: оны білетін кез келген адам талдауды аша алады. Сатушы талдауларды кемінде бір жыл сақтайды.',
    ] },
    { h: '4. Донатты қайтару', p: [
      `Донатты қателесіп жіберсеңіз немесе соманы қате енгізсеңіз, 24 сағат ішінде WhatsApp ${wa} нөміріне аударым уақыты мен сомасын жазыңыз: оны келген Kaspi шотына қайтарамыз.`,
    ] },
  ]
  return [
    { h: '2. Цена и донаты', p: [
      'Полный разбор предоставляется бесплатно. Доступ к нему не зависит от оплаты.',
      `По желанию вы можете поддержать проект добровольным донатом любой суммы через Kaspi QR на счёт Продавца (${m.name}). Сумму вы выбираете сами в приложении Kaspi. Донат — это подарок: он не является оплатой разбора и ничего в нём не меняет. Сайт не получает и не хранит данные вашей карты или банковского счёта.`,
    ] },
    { h: '3. Доступ', p: [
      'Полный разбор доступен по личной ссылке. Сохраните ссылку: открыть разбор может любой, у кого она есть. Продавец хранит разборы не меньше года.',
    ] },
    { h: '4. Возврат доната', p: [
      `Если вы отправили донат по ошибке или ошиблись суммой, напишите в WhatsApp ${wa} в течение 24 часов, указав время и сумму перевода: вернём его на счёт Kaspi, с которого он пришёл.`,
    ] },
  ]
}

export function oferta(lang: Lang, m: Merchant): LegalDoc {
  const doc = ofertaPaid(lang, m)
  if (!m.donation) return doc
  const d = donationSections(lang, m)
  const intro = doc.intro
    .replace('Оплата заказа означает полное принятие оферты.', 'Получение разбора на Сайте означает полное принятие оферты.')
    .replace('Тапсырысты төлеу офертаны толық қабылдағаныңызды білдіреді.', 'Сайтта талдау алу офертаны толық қабылдағаныңызды білдіреді.')
    .replace('Paying for an order means you accept the offer in full.', 'Getting a reading on the Site means you accept the offer in full.')
  return { ...doc, intro, updated: UPDATED_DONATION, sections: doc.sections.map((s, k) => (k >= 1 && k <= 3 ? d[k - 1] : s)) }
}

function ofertaPaid(lang: Lang, m: Merchant): LegalDoc {
  const wa = `+${m.whatsapp}`, price = fmt(m.price)
  const binRu = m.bin ? `, ИИН/БИН ${m.bin}` : '', binEn = m.bin ? `, IIN/BIN ${m.bin}` : ''
  const site = m.site || (lang === 'en' ? 'this website' : lang === 'kk' ? 'осы сайт' : 'этот сайт')
  if (lang === 'en') return {
    title: 'Public offer', updated: UPDATED,
    intro: `This document is a public offer from ${m.name}${binEn}, ${m.address} (the "Seller"), to conclude a contract for a personal astrological and numerological reading on ${site} (the "Site") on the terms below. Paying for an order means you accept the offer in full.`,
    sections: [
      { h: '1. What is provided', p: [
        'The Seller provides access to a personal written reading generated by the Site from the details you entered (name, date, time and place of birth) and your answers to the questionnaire. The calculation is deterministic: the same details always produce the same reading.',
        'The reading follows astrological and numerological tradition. It is not fortune-telling, a scientific forecast, or medical, legal, financial or psychological advice, and it does not replace a specialist. It is provided for reflection and entertainment.',
      ] },
      { h: '2. Price and payment', p: [
        `The price of one full reading is ${price} ₸ (tenge). The price is shown on the Site before payment.`,
        `Payment is made by Kaspi QR to the Seller's account (${m.name}). You enter the amount in the Kaspi app yourself. The Site does not receive or store your card or bank details.`,
        'After paying, press "I have paid" on the Site. The Seller checks the payment in Kaspi Pay and opens the reading, as a rule within a few minutes during the day.',
      ] },
      { h: '3. Access', p: [
        'The full reading is available at a personal link for one year from the moment payment is confirmed. Keep the link: anyone who has it can open the reading.',
      ] },
      { h: '4. Refunds', p: [
        `If you have not opened the full reading, you can get a full refund on request within 24 hours of payment. To do this, message us on WhatsApp ${wa} with the order link. The Seller checks whether the reading was opened and returns the money to the Kaspi account it was paid from.`,
        'Once the full reading has been opened, the service is considered provided and the money is not refunded, except where the law requires otherwise.',
        `If the payment was made but the reading did not open, message us on WhatsApp ${wa}: we will sort it out.`,
      ] },
      { h: '5. Your responsibilities', p: [
        'You confirm that you are at least 18 years old, or have the consent of a parent or guardian, and that the details you enter belong to you or that you have the right to use them.',
        'The reading depends on the accuracy of the details entered. An incorrect date, time or place gives a different reading; this is not a reason for a refund after it has been opened.',
      ] },
      { h: '6. Liability', p: [
        'Decisions you make after reading are your own. The Seller is not liable for any consequences of using the reading.',
        'The Seller is not liable for delays caused by Kaspi, the internet provider or other circumstances beyond its control.',
      ] },
      { h: '7. Other terms', p: [
        'The contract is governed by the law of the Republic of Kazakhstan. Disputes are settled by negotiation first, and then under the law of the Republic of Kazakhstan.',
        'The Seller may change this offer. The version published on the Site at the time of payment applies to your order.',
        `Contacts: ${m.name}${binEn}, ${m.address}; WhatsApp ${wa}.`,
      ] },
    ],
  }
  if (lang === 'kk') return {
    title: 'Жария оферта', updated: UPDATED,
    intro: `Бұл құжат ${m.name}${binRu.replace('ИИН/БИН', 'ЖСН/БСН')}, ${m.address} (бұдан әрі «Сатушы») атынан ${site} (бұдан әрі «Сайт») арқылы жеке астрологиялық және нумерологиялық талдау ұсыну туралы шартты төмендегі шарттармен жасасуға арналған жария оферта болып табылады. Тапсырысты төлеу офертаны толық қабылдағаныңызды білдіреді.`,
    sections: [
      { h: '1. Не ұсынылады', p: [
        'Сатушы сіз енгізген деректер (аты-жөні, туған күні, уақыты және орны) мен сауалнамаға берген жауаптарыңыз бойынша Сайт жасаған жеке жазбаша талдауға қолжетімділік береді. Есептеу тұрақты: бірдей деректер әрдайым бірдей талдау береді.',
        'Талдау астрология мен нумерология дәстүріне сүйенеді. Бұл бал ашу емес, ғылыми болжам емес, медициналық, заңдық, қаржылық немесе психологиялық кеңес емес және маманды алмастырмайды. Ол ой салу мен көңіл көтеруге арналған.',
      ] },
      { h: '2. Бағасы және төлем', p: [
        `Бір толық талдаудың бағасы — ${price} ₸ (теңге). Баға төлемге дейін Сайтта көрсетіледі.`,
        `Төлем Kaspi QR арқылы Сатушының шотына (${m.name}) жасалады. Соманы Kaspi қосымшасында өзіңіз енгізесіз. Сайт сіздің карта немесе банк деректеріңізді алмайды және сақтамайды.`,
        'Төлегеннен кейін Сайтта «Төледім» батырмасын басыңыз. Сатушы төлемді Kaspi Pay-де тексеріп, талдауды ашады, әдетте күндіз бірнеше минут ішінде.',
      ] },
      { h: '3. Қолжетімділік', p: [
        'Толық талдау төлем расталған сәттен бастап бір жыл бойы жеке сілтеме арқылы қолжетімді. Сілтемені сақтап қойыңыз: оны білетін кез келген адам талдауды аша алады.',
      ] },
      { h: '4. Ақшаны қайтару', p: [
        `Толық талдауды ашпаған болсаңыз, төлемнен кейін 24 сағат ішінде сұрауыңыз бойынша ақша толық қайтарылады. Ол үшін WhatsApp ${wa} нөміріне тапсырыс сілтемесін жіберіңіз. Сатушы талдаудың ашылған-ашылмағанын тексеріп, ақшаны төлем жасалған Kaspi шотына қайтарады.`,
        'Толық талдау ашылғаннан кейін қызмет көрсетілді деп саналады және ақша қайтарылмайды, заңда өзгеше көзделген жағдайларды қоспағанда.',
        `Төлем жасалып, бірақ талдау ашылмаса, WhatsApp ${wa} нөміріне жазыңыз: мәселені шешеміз.`,
      ] },
      { h: '5. Сіздің міндеттеріңіз', p: [
        'Сіз 18 жасқа толғаныңызды немесе ата-анаңыздың не қамқоршыңыздың келісімі бар екенін, сондай-ақ енгізілген деректер сізге тиесілі екенін немесе оларды пайдалануға құқығыңыз бар екенін растайсыз.',
        'Талдау енгізілген деректердің дәлдігіне байланысты. Қате күн, уақыт немесе орын басқа талдау береді; талдау ашылғаннан кейін бұл ақшаны қайтаруға негіз емес.',
      ] },
      { h: '6. Жауапкершілік', p: [
        'Талдауды оқығаннан кейін қабылдаған шешімдеріңіз — өз шешіміңіз. Сатушы талдауды пайдаланудың салдары үшін жауап бермейді.',
        'Сатушы Kaspi, интернет-провайдер немесе өзіне байланысты емес өзге мән-жайлар салдарынан болған кідірістер үшін жауап бермейді.',
      ] },
      { h: '7. Өзге шарттар', p: [
        'Шартқа Қазақстан Республикасының заңнамасы қолданылады. Даулар алдымен келіссөз арқылы, кейін Қазақстан Республикасының заңнамасына сәйкес шешіледі.',
        'Сатушы осы офертаны өзгерте алады. Тапсырысыңызға төлем сәтінде Сайтта жарияланған нұсқа қолданылады.',
        `Байланыс: ${m.name}${binRu.replace('ИИН/БИН', 'ЖСН/БСН')}, ${m.address}; WhatsApp ${wa}.`,
      ] },
    ],
  }
  return {
    title: 'Публичная оферта', updated: UPDATED,
    intro: `Этот документ — публичная оферта ${m.name}${binRu}, ${m.address} (далее «Продавец») заключить договор об оказании услуги персонального астрологического и нумерологического разбора на сайте ${site} (далее «Сайт») на условиях ниже. Оплата заказа означает полное принятие оферты.`,
    sections: [
      { h: '1. Что предоставляется', p: [
        'Продавец даёт доступ к персональному письменному разбору, который Сайт составляет по введённым вами данным (имя, дата, время и место рождения) и ответам на анкету. Расчёт детерминированный: одни и те же данные всегда дают один и тот же разбор.',
        'Разбор следует астрологической и нумерологической традиции. Это не гадание, не научный прогноз и не медицинская, юридическая, финансовая или психологическая консультация; он не заменяет специалиста. Разбор предназначен для размышления и развлечения.',
      ] },
      { h: '2. Цена и оплата', p: [
        `Стоимость одного полного разбора — ${price} ₸ (тенге). Цена указана на Сайте до оплаты.`,
        `Оплата производится через Kaspi QR на счёт Продавца (${m.name}). Сумму вы вводите сами в приложении Kaspi. Сайт не получает и не хранит данные вашей карты или банковского счёта.`,
        'После оплаты нажмите на Сайте «Я оплатил(а)». Продавец сверяет поступление в Kaspi Pay и открывает разбор, как правило, в течение нескольких минут в дневное время.',
      ] },
      { h: '3. Доступ', p: [
        'Полный разбор доступен по личной ссылке в течение одного года с момента подтверждения оплаты. Сохраните ссылку: открыть разбор может любой, у кого она есть.',
      ] },
      { h: '4. Возврат', p: [
        `Если вы не открывали полный разбор, деньги возвращаются полностью по вашему запросу в течение 24 часов после оплаты. Для этого напишите в WhatsApp ${wa} и пришлите ссылку на заказ. Продавец проверяет, открывался ли разбор, и возвращает деньги на счёт Kaspi, с которого была оплата.`,
        'После того как полный разбор открыт, услуга считается оказанной и деньги не возвращаются, кроме случаев, предусмотренных законом.',
        `Если оплата прошла, а разбор не открылся, напишите в WhatsApp ${wa}: разберёмся.`,
      ] },
      { h: '5. Обязанности покупателя', p: [
        'Вы подтверждаете, что вам исполнилось 18 лет либо у вас есть согласие родителя или опекуна, и что введённые данные принадлежат вам или вы вправе их использовать.',
        'Разбор зависит от точности введённых данных. Неверные дата, время или место дают другой разбор; после открытия разбора это не основание для возврата.',
      ] },
      { h: '6. Ответственность', p: [
        'Решения, принятые после прочтения разбора, вы принимаете самостоятельно. Продавец не отвечает за последствия использования разбора.',
        'Продавец не отвечает за задержки по вине Kaspi, интернет-провайдера или иных обстоятельств, от него не зависящих.',
      ] },
      { h: '7. Прочие условия', p: [
        'К договору применяется законодательство Республики Казахстан. Споры решаются сначала переговорами, затем в порядке, установленном законодательством Республики Казахстан.',
        'Продавец может изменять оферту. К вашему заказу применяется редакция, опубликованная на Сайте в момент оплаты.',
        `Реквизиты и связь: ${m.name}${binRu}, ${m.address}; WhatsApp ${wa}.`,
      ] },
    ],
  }
}

export function privacy(lang: Lang, m: Merchant): LegalDoc {
  const wa = `+${m.whatsapp}`
  if (lang === 'en') return {
    title: 'Privacy policy', updated: UPDATED,
    intro: `This policy explains what personal data ${m.name} (the "Operator"), ${m.address}, collects on the Site, why, and how it is protected. It is written in accordance with the Law of the Republic of Kazakhstan "On Personal Data and Their Protection". By submitting the form you consent to the processing described here.`,
    sections: [
      { h: '1. What we collect', p: [
        'Name, sex, date, time and place of birth that you enter in the form; your answers to the questionnaire and your own words, if you write them; the payer name you give when reporting a payment.',
        'Technical data needed for the Site to work: the order identifier and the time of payment confirmation and of the first opening of the reading. We do not use advertising trackers.',
      ] },
      { h: '2. Why', p: [
        'To calculate and show your reading, to check the payment and open access, to answer your requests and to process refunds. We do not use the data for advertising and do not sell it.',
      ] },
      { h: '3. Where and how long it is stored', p: [
        'Data is stored on the Operator\'s own server in the Republic of Kazakhstan. Orders are kept for the access period (one year) and for one more year for accounting and dispute resolution, and then deleted.',
      ] },
      { h: '4. Who else sees it', p: [
        'Telegram: when you report a payment, the Operator receives a notification with the order number, the name from the form and the payer name. Cloudflare: delivers the Site\'s pages and protects it from attacks. GeoNames: receives only the text you type when searching for a city. Kaspi: you pay in the Kaspi app under Kaspi\'s own terms; the Site receives no card details.',
        'We disclose data to state bodies only where the law requires it.',
      ] },
      { h: '5. Your rights', p: [
        `You can ask what data about you we hold, ask to correct or delete it, or withdraw your consent. Message us on WhatsApp ${wa} with the order link. Deleting the order also removes access to the reading.`,
      ] },
      { h: '6. Protection', p: [
        'Access to orders is restricted to the Operator. The connection to the Site is encrypted (HTTPS). Anyone who has the link to a reading can open it, so keep the link private.',
      ] },
    ],
  }
  if (lang === 'kk') return {
    title: 'Дербес деректерді өңдеу саясаты', updated: UPDATED,
    intro: `Бұл саясат ${m.name} (бұдан әрі «Оператор»), ${m.address}, Сайтта қандай дербес деректерді не үшін жинайтынын және оларды қалай қорғайтынын түсіндіреді. Ол Қазақстан Республикасының «Дербес деректер және оларды қорғау туралы» Заңына сәйкес жазылған. Форманы жіберу арқылы сіз осында сипатталған өңдеуге келісім бересіз.`,
    sections: [
      { h: '1. Не жинаймыз', p: [
        'Формада енгізетін аты-жөніңіз, жынысыңыз, туған күніңіз, уақытыңыз бен орныңыз; сауалнамаға жауаптарыңыз және өз сөздеріңіз (жазсаңыз); төлем туралы хабарлағанда көрсеткен төлеуші аты.',
        'Сайттың жұмысына қажет техникалық деректер: тапсырыс нөмірі, төлемнің расталған уақыты және талдаудың алғаш ашылған уақыты. Жарнамалық трекерлерді пайдаланбаймыз.',
      ] },
      { h: '2. Не үшін', p: [
        'Талдауыңызды есептеп көрсету, төлемді тексеріп, қолжетімділікті ашу, сұрауларыңызға жауап беру және ақшаны қайтару үшін. Деректерді жарнамаға пайдаланбаймыз және сатпаймыз.',
      ] },
      { h: '3. Қайда және қанша уақыт сақталады', p: [
        'Деректер Оператордың Қазақстан Республикасындағы өз серверінде сақталады. Тапсырыстар қолжетімділік мерзімі (бір жыл) бойы және есеп пен дауларды шешу үшін тағы бір жыл сақталады, содан кейін жойылады.',
      ] },
      { h: '4. Тағы кім көреді', p: [
        'Telegram: төлем туралы хабарлағаныңызда Оператор тапсырыс нөмірі, формадағы аты-жөні және төлеуші аты бар хабарлама алады. Cloudflare: Сайт беттерін жеткізеді және оны шабуылдардан қорғайды. GeoNames: қала іздегенде тек сіз терген мәтінді алады. Kaspi: сіз Kaspi қосымшасында Kaspi-дің өз шарттарымен төлейсіз; Сайт карта деректерін алмайды.',
        'Деректерді мемлекеттік органдарға тек заң талап еткен жағдайда береміз.',
      ] },
      { h: '5. Сіздің құқықтарыңыз', p: [
        `Сіз туралы қандай деректер сақталғанын сұрай аласыз, оларды түзетуді немесе жоюды өтінуге, келісіміңізді кері қайтарып алуға құқығыңыз бар. WhatsApp ${wa} нөміріне тапсырыс сілтемесін жіберіңіз. Тапсырысты жою талдауға қолжетімділікті де жояды.`,
      ] },
      { h: '6. Қорғау', p: [
        'Тапсырыстарға тек Оператор қол жеткізе алады. Сайтпен байланыс шифрланған (HTTPS). Талдау сілтемесін білетін кез келген адам оны аша алады, сондықтан сілтемені ешкімге бермеңіз.',
      ] },
    ],
  }
  return {
    title: 'Политика обработки персональных данных', updated: UPDATED,
    intro: `Здесь сказано, какие персональные данные ${m.name} (далее «Оператор»), ${m.address}, собирает на Сайте, зачем и как их защищает. Политика составлена в соответствии с Законом Республики Казахстан «О персональных данных и их защите». Отправляя форму, вы соглашаетесь на обработку, описанную ниже.`,
    sections: [
      { h: '1. Что мы собираем', p: [
        'Имя, пол, дату, время и место рождения, которые вы вводите в форму; ответы на анкету и ваши слова, если вы их напишете; имя плательщика, которое вы указываете при сообщении об оплате.',
        'Технические данные, нужные для работы Сайта: номер заказа, время подтверждения оплаты и первого открытия разбора. Рекламные трекеры мы не используем.',
      ] },
      { h: '2. Зачем', p: [
        'Чтобы рассчитать и показать разбор, сверить оплату и открыть доступ, ответить на ваши обращения и оформить возврат. Для рекламы данные не используются и не продаются.',
      ] },
      { h: '3. Где и сколько хранятся', p: [
        'Данные хранятся на собственном сервере Оператора в Республике Казахстан. Заказы хранятся в течение срока доступа (один год) и ещё один год для учёта и разрешения споров, затем удаляются.',
      ] },
      { h: '4. Кто ещё их видит', p: [
        'Telegram: когда вы сообщаете об оплате, Оператор получает уведомление с номером заказа, именем из формы и именем плательщика. Cloudflare: доставляет страницы Сайта и защищает его от атак. GeoNames: получает только текст, который вы вводите при поиске города. Kaspi: вы платите в приложении Kaspi по его собственным правилам; данные карты Сайт не получает.',
        'Государственным органам данные передаются только в случаях, предусмотренных законом.',
      ] },
      { h: '5. Ваши права', p: [
        `Вы можете узнать, какие данные о вас хранятся, попросить исправить или удалить их, отозвать согласие. Напишите в WhatsApp ${wa} и пришлите ссылку на заказ. Удаление заказа закрывает и доступ к разбору.`,
      ] },
      { h: '6. Защита', p: [
        'Доступ к заказам есть только у Оператора. Соединение с Сайтом зашифровано (HTTPS). Разбор открывается по ссылке любым, у кого она есть, поэтому не передавайте её посторонним.',
      ] },
    ],
  }
}
