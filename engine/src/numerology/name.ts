/** Разбор имени: нормализация, буквы → числа, гласные/согласные. */
import { PYTHAGOREAN, RUSSIAN, CHALDEAN, ICAO, KAZAKH_TO_RUSSIAN, KAZAKH_LETTERS, isCyrillic, type Alphabet } from './alphabets.js'
export interface NameOptions {
  /** Таблица: auto — русская для кириллицы, пифагорейская для латиницы (в смешанном имени — по словам) */
  alphabet?: 'auto' | 'pythagorean' | 'russian' | 'chaldean' | 'icao-pythagorean'
  /**
   * Ё как Е. Это подмена буквы в имени при 33-буквенной таблице (Ж = 8, З = 9, …), а не 32-буквенная
   * таблица без Ё. По умолчанию нет — Ё = 7.
   */
  yoAsYe?: boolean
  /**
   * Латинская Y: auto — правило Х. Декоза: Y гласная, если перед ней согласная (Mary, Bryan, Wyatt, Lynn)
   * или она стоит в начале слова перед согласной (Yvonne); согласная после гласной (Kay, Murray,
   * вторая Y в Sydney) и в начале слова перед гласной (Yolanda). Массив — ручная разметка каждой Y по порядку
   * во всём имени (true — гласная), для имён, где произношение расходится с правилом.
   */
  yVowel?: 'auto' | 'always' | 'never' | boolean[]
}
export interface Letter { ch: string; value: number; vowel: boolean }
export interface ParsedName { alphabet: Alphabet; words: { text: string; letters: Letter[] }[]; normalized: string; warnings: string[] }

export function pickAlphabet(name: string, opt: NameOptions['alphabet'] = 'auto'): { alphabet: Alphabet; translit: boolean } {
  if (opt === 'pythagorean') return { alphabet: PYTHAGOREAN, translit: isCyrillic(name) }
  if (opt === 'icao-pythagorean') return { alphabet: PYTHAGOREAN, translit: true }
  if (opt === 'chaldean') return { alphabet: CHALDEAN, translit: isCyrillic(name) }
  if (opt === 'russian') return { alphabet: RUSSIAN, translit: false }
  return isCyrillic(name) ? { alphabet: RUSSIAN, translit: false } : { alphabet: PYTHAGOREAN, translit: false }
}
/** Все варианты дефиса и тире, включая неразрывный (U+2011) и знак минуса (U+2212), — граница слов. */
export const WORD_SEPARATORS = /[\s\-‐-―−_]+/
const RU_VOWELS = new Set([...'АЕЁИОУЫЭЮЯ'])
const LATIN_EXTRA: Record<string, string> = { 'Ł': 'L', 'Ø': 'O', 'ß': 'SS', 'Æ': 'AE', 'Œ': 'OE', 'Đ': 'D', 'Þ': 'TH', 'Ð': 'D', 'ẞ': 'SS' }

/** Буква исходного имени → буквы таблицы с признаком гласной (для транслитерации гласность берётся из кириллицы). */
function expand(ch: string, translit: boolean): { ch: string; cyrVowel?: boolean }[] {
  if (translit && ICAO[ch] !== undefined) {
    const lat = ICAO[ch]
    // Ы → Y (гласная), Й → I (согласная), Ю → IU, Я → IA (гласные): гласность — по русской букве
    return [...lat].map((c) => ({ ch: c, cyrVowel: RU_VOWELS.has(ch) }))
  }
  return [{ ch }]
}

export function parseName(name: string, o: NameOptions = {}): ParsedName {
  const warnings: string[] = []
  let s = name.toUpperCase().normalize('NFC')
  if (o.yoAsYe) s = s.replace(/Ё/g, 'Е')
  const kz = [...new Set(s.match(KAZAKH_LETTERS) ?? [])]
  if (kz.length) {
    s = s.replace(KAZAKH_LETTERS, (c) => KAZAKH_TO_RUSSIAN[c])
    warnings.push(`Казахские буквы посчитаны как ближайшие русские: ${kz.map((c) => `${c} = ${KAZAKH_TO_RUSSIAN[c]}`).join(', ')}.`)
  }
  const mixed = (o.alphabet ?? 'auto') === 'auto' && /[А-ЯЁ]/.test(s) && /[A-Z]/.test(s.normalize('NFD'))
  if (mixed) warnings.push('В имени смешаны кириллица и латиница: кириллические слова посчитаны по русской таблице, латинские — по пифагорейской.')
  const rawWords = s.split(WORD_SEPARATORS).filter(Boolean)
  let yIndex = 0, dropped = ''
  const words: { text: string; letters: Letter[] }[] = []
  let mainAlphabet: Alphabet | null = null
  for (const raw of rawWords) {
    const { alphabet, translit } = mixed ? pickAlphabet(raw, 'auto') : pickAlphabet(name, o.alphabet)
    mainAlphabet ??= alphabet
    let w = raw
    if (alphabet !== RUSSIAN && !translit) w = [...w.normalize('NFD').replace(/[̀-ͯ]/g, '')].map((c) => LATIN_EXTRA[c] ?? c).join('')
    const units = [...w].flatMap((c) => expand(c, translit))
    const kept = units.filter((u) => alphabet.values[u.ch] !== undefined)
    dropped += units.filter((u) => alphabet.values[u.ch] === undefined && /\p{L}/u.test(u.ch)).map((u) => u.ch).join('')
    if (!kept.length) continue
    const vowelsSet = new Set([...alphabet.vowels])
    const isV = (u?: { ch: string; cyrVowel?: boolean }) => !!u && (u.cyrVowel ?? vowelsSet.has(u.ch))
    const letters = kept.map((u, i) => {
      let vowel = u.cyrVowel ?? vowelsSet.has(u.ch)
      if (u.ch === 'Y' && alphabet !== RUSSIAN && u.cyrVowel === undefined) {
        const mode = o.yVowel ?? 'auto'
        if (Array.isArray(mode)) vowel = mode[yIndex] ?? decozY(kept, i, isV)
        else if (mode === 'always') vowel = true
        else if (mode === 'never') vowel = false
        else vowel = decozY(kept, i, isV)
        yIndex++
      }
      return { ch: u.ch, value: alphabet.values[u.ch], vowel }
    })
    words.push({ text: kept.map((u) => u.ch).join(''), letters })
  }
  if (dropped) warnings.push(`Не учтены буквы, которых нет в таблице: ${[...new Set(dropped)].join(' ')}`)
  if (!words.length) warnings.push('В имени нет букв выбранной таблицы — числа имени не определены.')
  return { alphabet: mainAlphabet ?? pickAlphabet(name, o.alphabet).alphabet, words, normalized: words.map((w) => w.text).join(' '), warnings }
}
function decozY<T>(kept: T[], i: number, isV: (u?: T) => boolean): boolean {
  if (i === 0) return !isV(kept[1])   // Yolanda — согласная, Yvonne — гласная
  return !isV(kept[i - 1])            // после согласной — гласная (Mary, Bryan), после гласной — согласная (Kay)
}
