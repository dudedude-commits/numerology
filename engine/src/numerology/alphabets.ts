/** Буквенные таблицы как данные. Источник указан у каждой. */
export interface Alphabet { id: string; name: string; source: string; values: Record<string, number>; vowels: string }
const cyc = (letters: string, start = 1, mod = 9): Record<string, number> => {
  const o: Record<string, number> = {}; [...letters].forEach((ch, i) => { o[ch] = ((i + start - 1) % mod) + 1 }); return o
}
export const PYTHAGOREAN: Alphabet = {
  id: 'pythagorean', name: 'Пифагорейская (латиница)', source: 'L. Dow Balliett, 1908; Juno Jordan, 1965',
  values: cyc('ABCDEFGHIJKLMNOPQRSTUVWXYZ'), vowels: 'AEIOU',
}
export const CHALDEAN: Alphabet = {
  id: 'chaldean', name: 'Халдейская (Чейро)', source: "Cheiro's Book of Numbers, 1926",
  values: { A: 1, I: 1, J: 1, Q: 1, Y: 1, B: 2, K: 2, R: 2, C: 3, G: 3, L: 3, S: 3, D: 4, M: 4, T: 4, E: 5, H: 5, N: 5, X: 5, U: 6, V: 6, W: 6, O: 7, Z: 7, F: 8, P: 8 },
  vowels: 'AEIOU',
}
export const RUSSIAN: Alphabet = {
  id: 'russian', name: 'Русская (порядок алфавита, циклом 1–9)', source: 'Цикл 1–9 по алфавиту из 33 букв (Ё = 7, Ъ = 1, Ь = 3): вариант, приводимый в русской популярной литературе (напр. у М. Владича). В других изданиях Ъ и Ь не имеют чисел или используется 32-буквенный алфавит без Ё',
  values: cyc('АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ'), vowels: 'АЕЁИОУЫЭЮЯ',
}
/** Транслитерация по ICAO Doc 9303 (загранпаспорт РФ, приказ МВД с 2014 г.). */
export const ICAO: Record<string, string> = {
  А: 'A', Б: 'B', В: 'V', Г: 'G', Д: 'D', Е: 'E', Ё: 'E', Ж: 'ZH', З: 'Z', И: 'I', Й: 'I', К: 'K', Л: 'L', М: 'M', Н: 'N', О: 'O', П: 'P', Р: 'R', С: 'S', Т: 'T', У: 'U', Ф: 'F', Х: 'KH', Ц: 'TS', Ч: 'CH', Ш: 'SH', Щ: 'SHCH', Ъ: 'IE', Ы: 'Y', Ь: '', Э: 'E', Ю: 'IU', Я: 'IA',
}
export const isCyrillic = (s: string) => /[А-ЯЁа-яёӘәҒғҚқҢңӨөҰұҮүҺһІі]/.test(s)
/**
 * Казахские буквы кириллицы → ближайшая русская (решение заказчика, 12.12.2026): так казахские имена
 * традиционно пишутся в русских документах (Нұрлан → Нурлан, Әлия → Алия). Гласные остаются гласными.
 */
export const KAZAKH_TO_RUSSIAN: Record<string, string> = { Ә: 'А', Ғ: 'Г', Қ: 'К', Ң: 'Н', Ө: 'О', Ұ: 'У', Ү: 'У', Һ: 'Х', І: 'И' }
export const KAZAKH_LETTERS = /[ӘҒҚҢӨҰҮҺІ]/g
export function transliterateICAO(s: string): string { return [...s.toUpperCase().normalize('NFC')].map((c) => ICAO[c] ?? c).join('') }
