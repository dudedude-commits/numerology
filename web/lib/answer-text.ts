import { ANGLE_NAMES, BODY_SHORT, SIGN_IN, SIGN_NAMES, ordinalEn } from '@numerology/engine'
import type { QuizAnswers, Topic } from './quiz'
import type { Lang } from '@/i18n'

/**
 * Фразы ответа на анкету (lib/answer.ts). Русский — оригинал; казахский и английский —
 * естественный пересказ, а не дословный перевод. Логика выбора фраз одна для всех языков.
 */

type El = 'fire' | 'earth' | 'air' | 'water'
export interface AnswerText {
  topics: Record<Topic, { title: string; acc: string; about: string }>
  noteLine(note: string, title: string): string
  houseTheme: Record<number, string>
  planetGift: Record<string, string>
  pyText: Record<number, string>
  pyDefault: string
  lpHint: Record<number, string>
  lpDefault: string
  phase: Record<QuizAnswers['phase'], { yes: string; no: string }>
  fear: Record<QuizAnswers['fear'], string>
  elHint: Record<string, string>
  element: Record<string, string>
  name(id: string): string
  signName(sign: string): string
  inSign(sign: string): string
  date(iso: string): string
  list(items: string[]): string
  opening(about: string, h: number, sign: string, ruler: string): string
  ownHouse(ruler: string): string
  ruled(ruler: string, inSign: string, house: number, title: string, theme: string): string
  basisRuler(h: number, ruler: string, pos: string, house: number): string
  gifts(parts: string[]): string
  giftInHouse(gift: string, house: number): string
  basisInHouse(name: string, house: number, pos: string): string
  emptyHouses(houses: number[]): string
  noTime(about: string): string
  planetIn(name: string, inSign: string): string
  strong(dig: string): string
  weak(dig: string): string
  soft(list: string): string
  hard(list: string): string
  alone: string
  basisPlanet(name: string, pos: string, n: number): string
  yearLine(year: number, py: number, text: string): string
  goodWindows(items: string[]): string
  hardWindows(items: string[]): string
  quietYear: string
  window(date: string, transiting: string, natalName: string, natalId: string): string
  basisYear(year: number, py: number): string
  lensIntro(topicTitle: string): string
  basisLens(lp: number, ex: number, su: number): string
  basisTransit(date: string, transiting: string, aspect: string, natal: string): string
  closingStrong(t: string): string
  closingTense(t: string): string
  closingBalanced(t: string): string
  summary(closing: string, lp: number, hint: string): string
  decideFit(style: string, el: string): string
  decideMiss(style: string, el: string, hint: string, fear: string): string
}

const bodyName = (lang: Lang) => (id: string) =>
  id === 'asc' ? ANGLE_NAMES[lang].asc : id === 'mc' ? (lang === 'ru' ? 'Середина неба' : lang === 'kk' ? 'Аспан ортасы' : 'Midheaven') : (BODY_SHORT[lang] as Record<string, string>)[id] ?? id
const dmy = (iso: string) => { const [, m, d] = iso.split('-').map(Number); return [d, m - 1] as const }

/* ───────────── русский (оригинал) ───────────── */
const RU_MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря']
const ru: AnswerText = {
  topics: {
    love: { title: 'любовь и отношения', acc: 'любовь и отношения', about: 'о любви и отношениях' },
    work: { title: 'работа и призвание', acc: 'работу и призвание', about: 'о работе и деле' },
    money: { title: 'деньги и достаток', acc: 'деньги и достаток', about: 'о деньгах' },
    home: { title: 'дом и семья', acc: 'дом и семью', about: 'о доме и семье' },
    health: { title: 'силы и здоровье', acc: 'силы и здоровье', about: 'о силах и самочувствии' },
    travel: { title: 'дороги и перемены места', acc: 'дороги и перемены места', about: 'о дорогах и переменах' },
    purpose: { title: 'путь и предназначение', acc: 'путь и предназначение', about: 'о вашем пути' },
  },
  houseTheme: {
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
  },
  planetGift: {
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
  },
  pyText: {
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
  },
  pyDefault: 'год особых чисел',
  lpHint: {
    1: 'самостоятельно и первым', 2: 'мягко, через союз и договор', 3: 'открыто, через слово и общение', 4: 'по плану, шаг за шагом',
    5: 'гибко, оставляя место переменам', 6: 'через заботу и ответственность', 7: 'обдуманно, доверяя внутреннему голосу',
    8: 'решительно, с расчётом на результат', 9: 'щедро, отпуская то, что отжило', 11: 'по наитию, слушая интуицию', 22: 'масштабно, думая на годы вперёд', 33: 'через служение и пример',
  },
  lpDefault: 'опираться на собственный опыт',
  phase: {
    start: { yes: 'Вы чувствуете начало, и число года с вами согласно: это действительно время первых шагов.', no: 'Вы чувствуете начало, а число года просит не спешить: начатое сейчас лучше растить бережно, без рывков.' },
    stuck: { yes: 'Ощущение застоя совпадает с ритмом года: это не тупик, а пауза, в которой созревает решение.', no: 'Вам кажется, что всё застыло, но год у вас подвижный: движение уже идёт, просто пока под поверхностью.' },
    crisis: { yes: 'То, что рушится, по числу года и должно уйти: освобождается место для нового.', no: 'Сейчас тяжело, но год не про разрушение: то, что шатается, ещё можно укрепить.' },
    rise: { yes: 'Подъём подтверждает и число года: сейчас усилия отдаются сторицей.', no: 'Вы идёте в гору, а год просит беречь силы: держите темп, но не бегите.' },
    end: { yes: 'Итоги подводит и сам год: хорошее время закрыть старые счёты и отпустить.', no: 'Вам хочется подвести черту, но год скорее открывает, чем закрывает: итоги станут стартом.' },
  },
  fear: {
    mistake: 'Страх ошибиться понятен; карта говорит, что ошибки здесь исправимы, а бездействие стоит дороже.',
    alone: 'Страх одиночества подсказывает, что люди для вас — источник сил; не стесняйтесь просить о помощи.',
    late: 'Страх не успеть торопит; но у каждой темы в карте своё время, и ваше отмечено в датах выше.',
    lose: 'Страх потерять — знак того, что у вас уже есть ценное; берегите это, но не держите слишком крепко.',
    same: 'Страх, что ничего не изменится, — самый честный двигатель: начните с малого шага в ближайшее благоприятное окно.',
  },
  elHint: {
    fire: 'Огонь просит действовать по вдохновению: лучшие решения приходят в движении, а не в раздумьях.',
    earth: 'Земля просит опоры на факты: запишите плюсы и минусы, и решение проявится само.',
    air: 'Воздух просит проговорить: обсудите вопрос вслух, и вы услышите свой ответ.',
    water: 'Вода просит прислушаться к чувству: если на душе тяжело от варианта, он не ваш.',
  },
  element: { fire: 'огня', earth: 'земли', air: 'воздуха', water: 'воды' },
  name: bodyName('ru'),
  signName: (s) => (SIGN_NAMES.ru as Record<string, string>)[s],
  inSign: (s) => (SIGN_IN.ru as Record<string, string>)[s],
  date: (iso) => { const [d, m] = dmy(iso); return `${d} ${RU_MONTHS[m]}` },
  list: (a) => a.join(', '),
  opening: (about, h, sign, ruler) => `Больше всего вас сейчас занимают мысли ${about}. В вашей карте эту тему ведёт ${h}-й дом: на его вершине ${sign}, а управляет им ${ruler}.`,
  ownHouse: (r) => ` ${r} стоит в своём же доме: эта сфера живёт по собственным законам и мало зависит от других.`,
  ruled: (r, inSign, house, title, theme) => ` ${r} стоит ${inSign}, в ${house}-м доме, поэтому ${title} у вас тесно связаны с ${theme}.`,
  basisRuler: (h, r, pos, house) => `Хозяин ${h}-го дома: ${r}, ${pos}, ${house} дом`,
  gifts: (parts) => `${parts.join('. ')}.`,
  giftInHouse: (g, house) => `${g} (${house}-й дом)`,
  basisInHouse: (n, house, pos) => `${n} в ${house}-м доме, ${pos}`,
  emptyHouses: (hs) => `В ${hs.map((h) => `${h}-м`).join(' и ')} доме планет нет. Это не пустота: сфера спокойная, и всё решает её хозяин, о котором сказано выше.`,
  noTime: (about) => `Больше всего вас сейчас занимают мысли ${about}. Время рождения не указано, поэтому дома карты не строятся, и ответ опирается на планеты и их связи.`,
  planetIn: (n, inSign) => `${n} у вас ${inSign}`,
  strong: (d) => `, ${d}: она сильна и работает на вас`,
  weak: (d) => `, ${d}: ей неуютно, и в этой теме многое даётся через усилие`,
  soft: (l) => ` Её поддерживают ${l}: здесь помощь приходит легко, через людей и удачные совпадения.`,
  hard: (l) => ` Напряжение дают ${l}: тут бывают споры с самим собой, и именно они двигают вас вперёд.`,
  alone: ' Сильных связей с другими планетами нет: в этой теме вы действуете самостоятельно, без подсказок со стороны.',
  basisPlanet: (n, pos, k) => `${n}: ${pos}${k ? `, аспектов ${k}` : ''}`,
  yearLine: (y, py, t) => `${y} год для вас по нумерологии — ${py}-й личный, ${t}.`,
  goodWindows: (it) => ` Благоприятные окна: ${it.join(', ')}.`,
  hardWindows: (it) => ` Время проверок: ${it.join(', ')}; в эти недели лучше не рубить с плеча.`,
  quietYear: ' Медленные планеты в этом году эту тему почти не задевают: перемены зависят от ваших собственных шагов.',
  window: (date, tr, natal, id) => `около ${date} (${tr} и ваш${id === 'moon' || id === 'venus' || id === 'mc' ? 'а' : id === 'sun' ? 'е' : ''} ${natal})`,
  noteLine: (note, title) => `Вы спросили своими словами: «${note}». Карта не отвечает «да» или «нет», зато показывает, на что в этом вопросе опереться и когда действовать. Мы читаем ваш вопрос через тему «${title}», которую вы выбрали первой, и всё ниже сказано именно про неё.`,
  basisYear: (y, py) => `Личный год ${y}: ${py}`,
  lensIntro: (t) => `Числа о теме «${t}».`,
  basisLens: (lp, ex, su) => `Числа: путь ${lp}, выражение ${ex}, душа ${su}`,
  basisTransit: (date, tr, asp, natal) => `${date}: ${tr} ${asp} ${natal}`,
  closingStrong: (t) => `${t} — ваша сильная сторона, и судьба здесь скорее помогает, чем мешает.`,
  closingTense: (t) => `${t} даются вам через преодоление; зато то, что вы здесь построите, будет по-настоящему вашим.`,
  closingBalanced: (t) => `${t} у вас в равновесии: многое зависит от того, куда вы сами направите силы.`,
  summary: (c, lp, hint) => `Если сказать коротко: ${c} Ваше число жизненного пути — ${lp}, и оно подсказывает, как действовать: ${hint}.`,
  decideFit: (style, el) => `Вы решаете так: «${style}». В карте больше всего стихии ${el}, и это ваш естественный способ — доверяйте ему.`,
  decideMiss: (style, el, hint, fear) => `Вы решаете так: «${style}», а в карте больше всего стихии ${el}. ${hint} ${fear}`,
}

/* ───────────── қазақша ───────────── */
const KK_MONTHS = ['қаңтар', 'ақпан', 'наурыз', 'сәуір', 'мамыр', 'маусым', 'шілде', 'тамыз', 'қыркүйек', 'қазан', 'қараша', 'желтоқсан']
const kkList = (a: string[]) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} және ${a[a.length - 1]}`)
const kk: AnswerText = {
  topics: {
    love: { title: 'махаббат пен қарым-қатынас', acc: 'махаббат пен қарым-қатынас', about: 'махаббат пен қарым-қатынас' },
    work: { title: 'жұмыс пен кәсіп', acc: 'жұмыс пен кәсіп', about: 'жұмыс пен іс' },
    money: { title: 'ақша мен береке', acc: 'ақша мен береке', about: 'ақша' },
    home: { title: 'үй мен отбасы', acc: 'үй мен отбасы', about: 'үй мен отбасы' },
    health: { title: 'күш-қуат пен денсаулық', acc: 'күш-қуат пен денсаулық', about: 'күш-қуат пен көңіл-күй' },
    travel: { title: 'жол мен қоныс өзгерту', acc: 'жол мен қоныс өзгерту', about: 'жол мен өзгерістер' },
    purpose: { title: 'өмір жолы мен мақсат', acc: 'өмір жолы мен мақсат', about: 'өз жолыңыз' },
  },
  houseTheme: {
    1: 'өзіңізбен — мінезіңізбен, келбетіңізбен, алғашқы әсеріңізбен',
    2: 'ақшамен, мүлікпен және табыс таба білуіңізбен',
    3: 'сөйлесумен, оқумен, бауырларыңызбен және қысқа сапарлармен',
    4: 'үймен, ата-анаңызбен, тамырыңызбен және өзіңізге тірек болатын жермен',
    5: 'қуанышпен, ғашықтықпен, шығармашылықпен және балалармен',
    6: 'күнделікті жұмыспен, міндеттермен және денсаулықпен',
    7: 'серіктестермен және некемен, келісімдермен, бетпе-бет кездесетін адамдармен',
    8: 'ортақ ақшамен, дағдарыстармен және терең өзгерістермен',
    9: 'алыс жолдармен, оқумен, сеніммен және өмірге көзқараспен',
    10: 'мансаппен, мәртебемен және жұрттың сізді қалай көретінімен',
    11: 'достармен, пікірлестермен және үміттермен',
    12: 'тыныштықпен, оңашалықпен және көзден тасада жатқан нәрселермен',
  },
  planetGift: {
    sun: 'Күн бұл салаға жарық пен ерік береді: мұнда өзіңізді көрсету маңызды',
    moon: 'Ай оны сезімтал етеді: мұнда көп нәрсені көңіл-күй мен қауіпсіздік сезімі шешеді',
    mercury: 'Меркурий әңгіме, құжат және жылдам шешім әкеледі',
    venus: 'Венера жұмсартып, баурап алады: мұнда ұнау да, келісу де оңайырақ',
    mars: 'Марс екпін мен талас қосады: мұнда батыл, кейде шұғыл әрекет етесіз',
    jupiter: 'Юпитер кеңейтеді: мұнда мүмкіндік көрінгеннен көбірек',
    saturn: 'Сатурн сабыр талап етеді: нәтиже кеш келеді, бірақ ұзаққа',
    uranus: 'Уран кенеттен бетбұрыс пен еркіндікке құштарлық әкеледі',
    neptune: 'Нептун тұманға орайды: мұнда арман көп, алданып қалу да оңай',
    pluto: 'Плутон тереңдік пен өзгеріс күшін береді: мұндағы бәрі шын жүректен өтеді',
    trueNode: 'Солтүстік түйін қай бағытта өсу керегін көрсетеді',
    meanLilith: 'Лилит азғыру мен іске аспаған тілектердің орнын белгілейді',
  },
  pyText: {
    1: 'бастау жылы: жаңа істі қолға алып, батыл шешім қабылдайтын уақыт',
    2: 'сабыр мен одақ жылы: бәрі баяу өседі, уағдаластық маңызды',
    3: 'сөйлесу мен шығармашылық жылы: кездесу де, идея да көбейеді',
    4: 'еңбек пен тәртіп жылы: іргетасты нығайтатын кез',
    5: 'өзгерістер жылы: сапарлар, жаңа адамдар, күтпеген мүмкіндіктер',
    6: 'үй мен жауапкершілік жылы: отбасы, қамқорлық, үйді жайластыру',
    7: 'ой толғау жылы: оқу, талдау, өзіңізге назар аудару',
    8: 'нәтиже жылы: ақша, мансап, мойындау',
    9: 'аяқтау жылы: ескіні жіберіп, қорытынды жасайтын кез',
    11: 'көкірек көзі ашылатын жыл: түйсік күшті, көзқарасты өзгертетін кездесулер болады',
    22: 'үлкен құрылыс жылы: ұзаққа қызмет ететін іргетас қалауға болады',
  },
  pyDefault: 'ерекше сандар жылы',
  lpHint: {
    1: 'дербес әрі бірінші болып', 2: 'жұмсақ, одақ пен келісім арқылы', 3: 'ашық, сөз бен қарым-қатынас арқылы', 4: 'жоспармен, қадамдап',
    5: 'икемді, өзгеріске орын қалдырып', 6: 'қамқорлық пен жауапкершілік арқылы', 7: 'ойланып, ішкі даусыңызға сеніп',
    8: 'батыл, нәтижеге есеп жасап', 9: 'жомарт, ескірген нәрсені жіберіп', 11: 'түйсікке құлақ асып', 22: 'ауқымды, жылдар алға ойлап', 33: 'қызмет пен үлгі арқылы',
  },
  lpDefault: 'өз тәжірибеңізге сүйеніп',
  phase: {
    start: { yes: 'Сіз бастауды сезіп тұрсыз, жыл саны да соны айтады: бұл шынымен алғашқы қадамдар уақыты.', no: 'Сіз бастауды сезіп тұрсыз, ал жыл саны асықпауды сұрайды: қазір басталған істі ұқыппен, секірмей өсірген дұрыс.' },
    stuck: { yes: 'Тоқырау сезімі жылдың ырғағымен сәйкес келеді: бұл тұйық емес, шешім пісіп-жетілетін үзіліс.', no: 'Бәрі қатып қалғандай көрінеді, бірақ жылыңыз қозғалысқа толы: қозғалыс жүріп жатыр, әзірге тек беттен көрінбейді.' },
    crisis: { yes: 'Құлап жатқан нәрсе жыл саны бойынша кетуі тиіс: жаңаға орын босайды.', no: 'Қазір ауыр, бірақ бұл жыл күйреу туралы емес: шайқалып тұрғанды әлі де нығайтуға болады.' },
    rise: { yes: 'Өрлеуді жыл саны да растайды: қазір еңбегіңіз еселеп қайтады.', no: 'Сіз өрге басып келесіз, ал жыл күшіңізді үнемдеуді сұрайды: қарқынды сақтаңыз, бірақ жүгірмеңіз.' },
    end: { yes: 'Қорытындыны жылдың өзі де жасайды: ескі есептерді жауып, жіберуге жақсы уақыт.', no: 'Сызық тартқыңыз келеді, бірақ жыл жабудан гөрі ашады: қорытындылар жаңа бастауға айналады.' },
  },
  fear: {
    mistake: 'Қателесуден қорқу түсінікті; карта мұндағы қателерді түзетуге болатынын, ал әрекетсіздіктің қымбатқа түсетінін айтады.',
    alone: 'Жалғыз қалудан қорқу адамдар сізге күш беретінін көрсетеді; көмек сұраудан тартынбаңыз.',
    late: 'Үлгермей қалу қорқынышы асықтырады; бірақ картада әр тақырыптың өз уақыты бар, сіздікі жоғарыдағы күндерде белгіленген.',
    lose: 'Жоғалтудан қорқу қолыңызда құнды нәрсе бар екенінің белгісі; оны қадірлеңіз, бірақ тым қатты қыспаңыз.',
    same: 'Ештеңе өзгермейді деген қорқыныш ең адал қозғаушы күш: ең жақын қолайлы кезеңде шағын қадамнан бастаңыз.',
  },
  elHint: {
    fire: 'От шабытпен әрекет етуді сұрайды: ең жақсы шешімдер ойланғанда емес, қозғалыс үстінде келеді.',
    earth: 'Жер фактіге сүйенуді сұрайды: артықшылықтары мен кемшіліктерін жазып шығыңыз, шешім өзі көрінеді.',
    air: 'Ауа айтып көруді сұрайды: сұрақты дауыстап талқылаңыз, сонда өз жауабыңызды естисіз.',
    water: 'Су сезімге құлақ асуды сұрайды: егер бір нұсқадан көңіліңіз ауырласа, ол сіздікі емес.',
  },
  element: { fire: 'от', earth: 'жер', air: 'ауа', water: 'су' },
  name: bodyName('kk'),
  signName: (s) => (SIGN_NAMES.kk as Record<string, string>)[s],
  inSign: (s) => (SIGN_IN.kk as Record<string, string>)[s],
  date: (iso) => { const [d, m] = dmy(iso); return `${d} ${KK_MONTHS[m]}` },
  list: kkList,
  opening: (about, h, sign, ruler) => `Қазір сізді ең көп ${about} туралы ойлар мазалайды. Картаңызда бұл тақырыпқа ${h}-үй жауап береді: оның шыңында ${sign} тұр, ал билеушісі — ${ruler}.`,
  ownHouse: (r) => ` ${r} өз үйінде тұр: бұл сала өз заңымен өмір сүреді және басқаларға аз тәуелді.`,
  ruled: (r, inSign, house, title, theme) => ` ${r} ${inSign}, ${house}-үйде тұр, сондықтан сіз үшін ${title} ${theme} тығыз байланысты.`,
  basisRuler: (h, r, pos, house) => `${h}-үйдің билеушісі: ${r}, ${pos}, ${house}-үй`,
  gifts: (parts) => `${parts.join('. ')}.`,
  giftInHouse: (g, house) => `${g} (${house}-үй)`,
  basisInHouse: (n, house, pos) => `${n} ${house}-үйде, ${pos}`,
  emptyHouses: (hs) => `${hs.length > 1 ? `${hs.slice(0, -1).join('-, ')}- және ${hs[hs.length - 1]}-үйлерде` : `${hs[0]}-үйде`} планета жоқ. Бұл бостық емес: сала тыныш, бәрін жоғарыда айтылған оның билеушісі шешеді.`,
  noTime: (about) => `Қазір сізді ең көп ${about} туралы ойлар мазалайды. Туған уақыт көрсетілмегендіктен, карта үйлері құрылмайды, сондықтан жауап планеталар мен олардың байланыстарына сүйенеді.`,
  planetIn: (n, inSign) => `Сізде ${n} ${inSign}`,
  strong: (d) => `, ${d}: ол күшті және сіздің пайдаңызға жұмыс істейді`,
  weak: (d) => `, ${d}: оған мұнда жайсыз, сондықтан бұл тақырыпта көп нәрсе күш салумен келеді`,
  soft: (l) => ` Оны ${l} қолдайды: мұнда көмек оңай, адамдар мен сәтті кездейсоқтықтар арқылы келеді.`,
  hard: (l) => ` Шиеленісті ${l} береді: мұнда өзіңізбен таласатын кездер болады, сізді алға жылжытатын да солар.`,
  alone: ' Басқа планеталармен күшті байланыс жоқ: бұл тақырыпта сырттан ақыл күтпей, өз бетіңізше әрекет етесіз.',
  basisPlanet: (n, pos, k) => `${n}: ${pos}${k ? `, аспектілер: ${k}` : ''}`,
  yearLine: (y, py, t) => `Нумерология бойынша ${y} жыл сіз үшін — ${py}-жеке жыл, ${t}.`,
  goodWindows: (it) => ` Қолайлы кезеңдер: ${it.join(', ')}.`,
  hardWindows: (it) => ` Сынақ кезеңдері: ${it.join(', ')}; бұл апталарда асығыс шешім қабылдамаған жөн.`,
  quietYear: ' Баяу планеталар биыл бұл тақырыпқа дерлік әсер етпейді: өзгеріс өз қадамдарыңызға байланысты.',
  window: (date, tr, natal) => `${date} шамасында (${tr} және туған картаңыздағы ${natal})`,
  noteLine: (note, title) => `Сіз өз сөзіңізбен сұрадыңыз: «${note}». Карта «иә» немесе «жоқ» деп жауап бермейді, бірақ бұл сұрақта неге сүйенуге және қашан әрекет етуге болатынын көрсетеді. Сұрағыңызды ең алдымен таңдаған «${title}» тақырыбы арқылы оқимыз, төменде айтылғанның бәрі соған қатысты.`,
  basisYear: (y, py) => `${y} жылғы жеке жыл: ${py}`,
  lensIntro: (t) => `«${t}» тақырыбы туралы сандар.`,
  basisLens: (lp, ex, su) => `Сандар: жол ${lp}, өрнек ${ex}, жан ${su}`,
  basisTransit: (date, tr, asp, natal) => `${date}: ${tr} — ${natal}, ${asp}`,
  closingStrong: (t) => `${t} — сіздің мықты тұсыңыз, мұнда тағдыр кедергі жасаудан гөрі көмектеседі.`,
  closingTense: (t) => `${t} сізге еңбекпен келеді; есесіне мұнда қалағаныңыз шынымен өзіңіздікі болады.`,
  closingBalanced: (t) => `${t} сізде тепе-теңдікте: көп нәрсе күшіңізді қайда бағыттайтыныңызға байланысты.`,
  summary: (c, lp, hint) => `Қысқаша айтқанда: ${c} Өмір жолыңыздың саны — ${lp}, ол қалай әрекет ету керегін меңзейді: ${hint}.`,
  decideFit: (style, el) => `Сіз былай шешесіз: «${style}». Картаңызда ${el} стихиясы басым, бұл сіздің табиғи жолыңыз, оған сеніңіз.`,
  decideMiss: (style, el, hint, fear) => `Сіз былай шешесіз: «${style}», ал картаңызда ${el} стихиясы басым. ${hint} ${fear}`,
}

/* ───────────── English (UK) ───────────── */
const EN_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const enList = (a: string[]) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`)
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const en: AnswerText = {
  topics: {
    love: { title: 'love and relationships', acc: 'love and relationships', about: 'love and relationships' },
    work: { title: 'work and vocation', acc: 'work and vocation', about: 'work and career' },
    money: { title: 'money and prosperity', acc: 'money and prosperity', about: 'money' },
    home: { title: 'home and family', acc: 'home and family', about: 'home and family' },
    health: { title: 'energy and health', acc: 'energy and health', about: 'your energy and wellbeing' },
    travel: { title: 'journeys and changes of place', acc: 'journeys and changes of place', about: 'journeys and change' },
    purpose: { title: 'path and purpose', acc: 'path and purpose', about: 'your path in life' },
  },
  houseTheme: {
    1: 'you yourself: your character, looks and the first impression you make',
    2: 'money, possessions and the way you earn',
    3: 'conversation, study, siblings and short trips',
    4: 'home, parents, roots and the place where you feel grounded',
    5: 'joy, falling in love, creativity and children',
    6: 'daily work, duties and health',
    7: 'partners and marriage, agreements and people face to face',
    8: 'shared money, crises and deep change',
    9: 'long journeys, study, faith and your outlook on life',
    10: 'career, standing and the way the world sees you',
    11: 'friends, kindred spirits and hopes',
    12: 'quiet, solitude and what is hidden from view',
  },
  planetGift: {
    sun: 'The Sun brings light and will to this area: here it matters that you show yourself',
    moon: 'The Moon makes it sensitive: here much depends on mood and a sense of safety',
    mercury: 'Mercury brings conversations, paperwork and quick decisions',
    venus: 'Venus softens and attracts: here it is easier for you to be liked and to reach agreement',
    mars: 'Mars adds drive and disputes: here you act boldly, sometimes abruptly',
    jupiter: 'Jupiter expands: there are more opportunities here than it seems',
    saturn: 'Saturn asks for patience: results come late, but they last',
    uranus: 'Uranus brings sudden turns and a longing for freedom',
    neptune: 'Neptune wraps things in mist: there is much dreaming here, and it is easy to be misled',
    pluto: 'Pluto gives depth and the power to transform: everything here is lived in earnest',
    trueNode: 'The North Node shows where you are meant to grow',
    meanLilith: 'Lilith marks the place of temptations and unlived desires',
  },
  pyText: {
    1: 'a year of beginnings, the time to launch something new and make up your mind',
    2: 'a year of patience and partnership: things grow slowly, and agreements matter',
    3: 'a year of communication and creativity, with more meetings and ideas',
    4: 'a year of work and order, the time to strengthen your foundations',
    5: 'a year of change: travel, new people, unexpected openings',
    6: 'a year of home and responsibility: family, care, making a nest',
    7: 'a year of reflection: study, analysis, attention to yourself',
    8: 'a year of results: money, career, recognition',
    9: 'a year of endings, the time to let the old go and take stock',
    11: 'a year of insight: strong intuition and meetings that change how you see things',
    22: 'a year of great building, when you can lay down something that will last',
  },
  pyDefault: 'a year of special numbers',
  lpHint: {
    1: 'independently, and first', 2: 'gently, through partnership and agreement', 3: 'openly, through words and conversation', 4: 'to a plan, step by step',
    5: 'flexibly, leaving room for change', 6: 'through care and responsibility', 7: 'thoughtfully, trusting your inner voice',
    8: 'decisively, with an eye on the result', 9: 'generously, letting go of what has run its course', 11: 'by instinct, listening to your intuition', 22: 'on a large scale, thinking years ahead', 33: 'through service and example',
  },
  lpDefault: 'drawing on your own experience',
  phase: {
    start: { yes: 'You sense a beginning, and the number of the year agrees: this really is a time for first steps.', no: 'You sense a beginning, but the number of the year asks you not to rush: whatever you start now is best grown carefully, without sudden leaps.' },
    stuck: { yes: 'The feeling of standing still matches the rhythm of the year: this is not a dead end but a pause in which a decision is ripening.', no: 'It feels as if everything has frozen, yet your year is a moving one: things are already shifting, just below the surface for now.' },
    crisis: { yes: 'By the number of the year, what is falling apart is meant to go: room is being made for something new.', no: 'It is hard right now, but this is not a year of collapse: what is shaking can still be shored up.' },
    rise: { yes: 'The number of the year confirms your rise: effort now pays back many times over.', no: 'You are on the way up, but the year asks you to save your strength: keep the pace, just do not sprint.' },
    end: { yes: 'The year itself is taking stock too: a good time to settle old accounts and let go.', no: 'You want to draw a line, but the year opens more than it closes: these conclusions will become a fresh start.' },
  },
  fear: {
    mistake: 'The fear of getting it wrong is understandable; the chart says mistakes here can be put right, while doing nothing costs more.',
    alone: 'The fear of being alone shows that people are a source of strength for you; do not be shy about asking for help.',
    late: 'The fear of running out of time hurries you along; but every theme in the chart has its own timing, and yours is marked in the dates above.',
    lose: 'The fear of losing something is a sign that you already have something precious; look after it, but do not hold it too tightly.',
    same: 'The fear that nothing will change is the most honest motivator there is: start with a small step in the next favourable window.',
  },
  elHint: {
    fire: 'Fire asks you to act on inspiration: your best decisions come while you are moving, not while you are mulling things over.',
    earth: 'Earth asks you to lean on facts: write down the pros and cons, and the answer will show itself.',
    air: 'Air asks you to talk it through: discuss the question out loud and you will hear your own answer.',
    water: 'Water asks you to listen to your feelings: if an option weighs on your heart, it is not yours.',
  },
  element: { fire: 'fire', earth: 'earth', air: 'air', water: 'water' },
  name: bodyName('en'),
  signName: (s) => (SIGN_NAMES.en as Record<string, string>)[s],
  inSign: (s) => (SIGN_IN.en as Record<string, string>)[s],
  date: (iso) => { const [d, m] = dmy(iso); return `${d} ${EN_MONTHS[m]}` },
  list: enList,
  opening: (about, h, sign, ruler) => `Right now your thoughts keep returning to ${about}. In your chart this theme belongs to the ${ordinalEn(h)} house: ${sign} sits on its cusp, and its ruler is ${ruler}.`,
  ownHouse: (r) => ` ${r} sits in its own house: this area lives by its own rules and depends little on anything else.`,
  ruled: (r, inSign, house, title, theme) => ` ${r} is ${inSign}, in the ${ordinalEn(house)} house, so for you ${title} are closely bound up with ${theme}.`,
  basisRuler: (h, r, pos, house) => `Ruler of the ${ordinalEn(h)} house: ${r}, ${pos}, ${ordinalEn(house)} house`,
  gifts: (parts) => `${parts.join('. ')}.`,
  giftInHouse: (g, house) => `${g} (${ordinalEn(house)} house)`,
  basisInHouse: (n, house, pos) => `${n} in the ${ordinalEn(house)} house, ${pos}`,
  emptyHouses: (hs) => `There are no planets in your ${enList(hs.map(ordinalEn))} house${hs.length > 1 ? 's' : ''}. That is not emptiness: the area is calm, and everything is decided by its ruler, described above.`,
  noTime: (about) => `Right now your thoughts keep returning to ${about}. No birth time was given, so the houses of the chart cannot be built, and the answer rests on the planets and the links between them.`,
  planetIn: (n, inSign) => `Your ${n} is ${inSign}`,
  strong: (d) => `, ${d}: it is strong and works in your favour`,
  weak: (d) => `, ${d}: it is ill at ease here, so in this area much comes through effort`,
  soft: (l) => ` It is supported by ${l}: help comes easily here, through people and lucky coincidences.`,
  hard: (l) => ` Tension comes from ${l}: there can be arguments with yourself here, and they are exactly what moves you forward.`,
  alone: ' It has no strong links to other planets: in this area you act on your own, without prompts from outside.',
  basisPlanet: (n, pos, k) => `${n}: ${pos}${k ? `, aspects: ${k}` : ''}`,
  yearLine: (y, py, t) => `In numerology, ${y} is personal year ${py} for you: ${t}.`,
  goodWindows: (it) => ` Favourable windows: ${it.join(', ')}.`,
  hardWindows: (it) => ` Times of testing: ${it.join(', ')}; in those weeks it is better not to act rashly.`,
  quietYear: ' The slow planets barely touch this theme this year: change depends on your own steps.',
  window: (date, tr, natal) => `around ${date} (${tr} and your natal ${natal})`,
  noteLine: (note, title) => `You asked in your own words: “${note}”. A chart does not answer yes or no, but it shows what to lean on in this question and when to act. We read your question through the theme you chose first, ${title}, and everything below relates to it.`,
  basisYear: (y, py) => `Personal year ${y}: ${py}`,
  lensIntro: (t) => `The numbers on ${t.toLowerCase()}.`,
  basisLens: (lp, ex, su) => `Numbers: life path ${lp}, expression ${ex}, soul urge ${su}`,
  basisTransit: (date, tr, asp, natal) => `${date}: ${tr} ${asp} ${natal}`,
  closingStrong: (t) => `${cap(t)} are your strong side, and fate here helps more than it hinders.`,
  closingTense: (t) => `${cap(t)} come to you through effort; but what you build here will be truly your own.`,
  closingBalanced: (t) => `${cap(t)} are in balance for you: much depends on where you choose to direct your energy.`,
  summary: (c, lp, hint) => `In short: ${c} Your Life Path number is ${lp}, and it suggests how to act: ${hint}.`,
  decideFit: (style, el) => `This is how you decide: “${style}”. Your chart has the most ${el}, and that is your natural way, so trust it.`,
  decideMiss: (style, el, hint, fear) => `This is how you decide: “${style}”, yet your chart has the most ${el}. ${hint} ${fear}`,
}

export const ANSWER_TEXT: Record<Lang, AnswerText> = { ru, kk, en }
export type { El }
