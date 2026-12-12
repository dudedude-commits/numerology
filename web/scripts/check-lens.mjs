// Проверка текстов числовой линзы: node web/scripts/check-lens.mjs [ru|kk|en]
// Покрытие 7 тем × 3 роли × 12 чисел, длина фраз, запрещённые слова.
import { readFileSync } from 'node:fs'
const lang = process.argv[2] || 'ru'
const data = JSON.parse(readFileSync(new URL(`../content/lens/${lang}.json`, import.meta.url), 'utf8'))
const TOPICS = ['love', 'work', 'money', 'home', 'health', 'purpose', 'travel']
const ROLES = ['lifePath', 'expression', 'soulUrge']
const NUMS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '11', '22', '33']
const BAN = /100\s*%|гарантир|точно сбуд|диагноз|лечени|лекарств|guarantee|diagnos|cure/i
let bad = 0, ok = 0
for (const t of TOPICS) for (const r of ROLES) for (const n of NUMS) {
  const s = data?.[t]?.[r]?.[n]
  const where = `${t}.${r}.${n}`
  if (typeof s !== 'string' || !s.trim()) { console.log('нет     ', where); bad++; continue }
  const words = s.trim().split(/\s+/).length
  if (words < 12 || words > 55) { console.log(`длина ${words}`.padEnd(8), where); bad++; continue }
  if (BAN.test(s)) { console.log('запрет  ', where, s.match(BAN)[0]); bad++; continue }
  if (/[—–]/.test(s)) { console.log('тире    ', where); bad++; continue }
  ok++
}
console.log(`${lang}: готово ${ok} из ${TOPICS.length * ROLES.length * NUMS.length}, замечаний ${bad}`)
process.exit(bad ? 1 : 0)
