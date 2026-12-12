/** Разбор имени: нормализация, буквы → числа, гласные/согласные. */
import { PYTHAGOREAN, RUSSIAN, CHALDEAN, isCyrillic, transliterateICAO, type Alphabet } from './alphabets.js'
export interface NameOptions {
  /** Таблица: auto — русская для кириллицы, пифагорейская для латиницы */
  alphabet?: 'auto' | 'pythagorean' | 'russian' | 'chaldean' | 'icao-pythagorean'
  /** Ё как Е (по умолчанию нет — Ё = 7) */
  yoAsYe?: boolean
  /** Латинская Y: auto — гласная, если рядом нет других гласных */
  yVowel?: 'auto' | 'always' | 'never'
}
export interface Letter { ch: string; value: number; vowel: boolean }
export interface ParsedName { alphabet: Alphabet; words: { text: string; letters: Letter[] }[]; normalized: string }

export function pickAlphabet(name: string, opt: NameOptions['alphabet'] = 'auto'): { alphabet: Alphabet; translit: boolean } {
  if (opt === 'pythagorean') return { alphabet: PYTHAGOREAN, translit: isCyrillic(name) }
  if (opt === 'icao-pythagorean') return { alphabet: PYTHAGOREAN, translit: true }
  if (opt === 'chaldean') return { alphabet: CHALDEAN, translit: isCyrillic(name) }
  if (opt === 'russian') return { alphabet: RUSSIAN, translit: false }
  return isCyrillic(name) ? { alphabet: RUSSIAN, translit: false } : { alphabet: PYTHAGOREAN, translit: false }
}

export function parseName(name: string, o: NameOptions = {}): ParsedName {
  const { alphabet, translit } = pickAlphabet(name, o.alphabet)
  let s = name.toUpperCase().normalize('NFC')
  if (o.yoAsYe) s = s.replace(/Ё/g, 'Е')
  if (translit) s = transliterateICAO(s)
  // латинские диакритики → базовые буквы
  if (alphabet !== RUSSIAN) s = s.normalize('NFD').replace(/[̀-ͯ]/g, '')
  const words = s.split(/[\s\-‐–—]+/).map((w) => [...w].filter((c) => alphabet.values[c] !== undefined).join('')).filter(Boolean)
  const vowelsSet = new Set([...alphabet.vowels])
  const out = words.map((w) => {
    const chars = [...w]
    const letters = chars.map((ch, i) => {
      let vowel = vowelsSet.has(ch)
      if (ch === 'Y' && alphabet !== RUSSIAN) {
        const mode = o.yVowel ?? 'auto'
        if (mode === 'always') vowel = true
        else if (mode === 'never') vowel = false
        else vowel = !(vowelsSet.has(chars[i - 1] ?? '') || vowelsSet.has(chars[i + 1] ?? ''))
      }
      return { ch, value: alphabet.values[ch], vowel }
    })
    return { text: w, letters }
  })
  return { alphabet, words: out, normalized: words.join(' ') }
}
