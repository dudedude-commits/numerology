// Проверка развёрнутых толкований: node engine/scripts/check-deep.mjs [ru|kk|en] [часть]
// Части: numbers, planet-sign, planet-house, aspects, angles, topics. Без части — все.
// Покрытие ключей, длина в словах, число абзацев, запрещённые слова и штампы, длинные тире.
import { readFileSync } from 'node:fs'
const lang = process.argv[2] || 'ru', only = process.argv[3]
const load = (f) => JSON.parse(readFileSync(new URL(`../src/texts/deep/${lang}/${f}.json`, import.meta.url), 'utf8'))
const NUMS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '11', '22', '33']
const SIGNS = ['aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces']
const HOUSES = Array.from({ length: 12 }, (_, i) => String(i + 1))
const PL = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto']
const PTS = [...PL, 'node']
const TOPICS = ['love', 'work', 'money', 'home', 'health', 'purpose', 'travel']
const ROLES = ['lifePath', 'expression', 'soulUrge', 'personality', 'birthday', 'maturity']
const PAIRS = PL.flatMap((a, i) => PL.slice(i + 1).map((b) => `${a}-${b}`))

// [путь, мин. слов, макс. слов, мин. абзацев, макс. абзацев]
const SPEC = {
  numbers: [
    ...ROLES.flatMap((r) => NUMS.map((n) => [[r, n], 130, 230, 3, 4])),
    ...['13', '14', '16', '19'].map((n) => [['karmicDebt', n], 80, 150, 2, 3]),
    ...['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((n) => [['karmicLesson', n], 60, 120, 2, 3]),
  ],
  'planet-sign': PTS.flatMap((p) => SIGNS.map((s) => [[p, s], 90, 170, 2, 3])),
  'planet-house': PTS.flatMap((p) => HOUSES.map((h) => [[p, h], 90, 170, 2, 3])),
  aspects: PAIRS.flatMap((k) => ['conj', 'soft', 'hard'].map((g) => [[k, g], 60, 130, 2, 3])),
  angles: ['asc', 'mc'].flatMap((a) => SIGNS.map((s) => [[a, s], 100, 180, 2, 3])),
  topics: [
    ...TOPICS.flatMap((t) => HOUSES.map((h) => [['ruler', t, h], 60, 120, 1, 2])),
    ...TOPICS.flatMap((t) => ['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((n) => [['year', t, n], 60, 120, 1, 2])),
  ],
}
const BAN = /100\s*%|гарантир|точно сбуд|неизбежн|обречен|обречён|проклят|порч|сглаз|смерт|умр[её]|гибел|диагноз|болезн|заболе|лечени|лекарств|беременн|бесплод|развод неизбеж|guarantee|doomed|curse|death|die\b|diagnos|disease|illness|\bcure\b|medication|pregnan/i
const CLICHE = /вибрац|энерги[яи] вселенн|кармическ(?:ий|ие) узл|не просто .{1,40}, а |это не .{1,40}, это |важно понимать|стоит отметить|в конечном итоге|ключев(?:ой|ая|ое|ые)|уникальн|гармоничн(?:ый|ая) баланс|путь к себе|раскрыть потенциал|not just .{1,40} but|it's not .{1,40}, it's|delve|tapestry|journey of self|unlock your potential|vibration/i
// казахский и английский короче в словах, чем русский: нижняя граница мягче
const K = lang === 'ru' ? 1 : 0.75
let bad = 0, ok = 0, total = 0
for (const [file, items] of Object.entries(SPEC)) {
  if (only && only !== file) continue
  let data = {}
  try { data = load(file) } catch (e) { console.log('файл не читается', file, e.message); bad += items.length; total += items.length; continue }
  let fOk = 0
  for (const [path, minW, maxW, minP, maxP] of items) {
    total++
    const s = path.reduce((o, k) => o?.[k], data), where = `${file}:${path.join('.')}`
    if (typeof s !== 'string' || !s.trim()) { console.log('нет      ', where); bad++; continue }
    const paras = s.trim().split(/\n\s*\n/), words = s.trim().split(/\s+/).length
    const fail = words < Math.round(minW * K) || words > maxW ? `длина ${words} (${Math.round(minW * K)}–${maxW})`
      : paras.length < minP || paras.length > maxP ? `абзацев ${paras.length} (${minP}–${maxP})`
      : BAN.test(s) ? `запрет «${s.match(BAN)[0]}»`
      : /[—–]/.test(s) ? 'длинное тире'
      : CLICHE.test(s) ? `штамп «${s.match(CLICHE)[0]}»` : ''
    if (fail) { console.log(fail.padEnd(9), where); bad++ } else { ok++; fOk++ }
  }
  console.error(`  ${file}: ${fOk} из ${items.length}`)
}
console.log(`${lang}: готово ${ok} из ${total}, замечаний ${bad}`)
process.exit(bad ? 1 : 0)
