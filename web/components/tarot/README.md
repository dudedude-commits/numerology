# Карта дня (таро)

Самостоятельный клиентский компонент: ввод даты рождения → колода раскрывается веером из тумана → человек выбирает рубашку → карта переворачивается и проявляется → суть, установка на день, вопрос себе, мягкое предупреждение, аффирмация, число дня.

Карту выбирает движок (`dailyTarot` из `@numerology/engine`, файл `engine/src/tarot/daily.ts`), а не клик: какую бы рубашку человек ни выбрал, в этот день ему откроется его карта. Повторный заход в тот же день сразу показывает открытую карту (память в `localStorage`).

## Подключение (Next.js App Router)

```ts
// app/tarot/actions.ts
'use server'
import { dailyTarot } from '@numerology/engine'
export async function drawTarot(input: { birthDate: string; date: string }) {
  return JSON.parse(JSON.stringify(dailyTarot(input))) // простой сериализуемый объект
}
```

```tsx
// app/tarot/page.tsx
import TarotOfTheDay from '@/components/tarot/TarotOfTheDay'
import { drawTarot } from './actions'
export default function Page() { return <TarotOfTheDay draw={drawTarot} /> }
```

Пропсы: `draw` (обязательно), `deck` ('1909' | 'engraving'), `imageBase` (по умолчанию '/tarot/1909'), `initialBirthDate` ('YYYY-MM-DD', если сайт уже знает дату рождения из анкеты), `title`.

Дата дня берётся из браузера (местная дата человека), а не из UTC сервера, чтобы карта менялась в полночь по его часам.

## Стиль

Только глобальные переменные сайта (`--soot*`, `--wax*`, `--silver*`, `--thread*`, `--flame`, `--f-display`, `--f-text`, `--f-glyph`) с запасными значениями. Анимация: проявление из тумана (opacity + blur), `cubic-bezier(0.16,1,0.3,1)`, учитывается `prefers-reduced-motion`. Глобальные стили и layout сайта компонент не трогает.

## Рисунки

По умолчанию (`deck="1909"`) — рисунки оригинальной колоды 1909 года из `public/tarot/1909/{id}.webp` (общественное достояние, источник и обработка — в `public/tarot/1909/SOURCE.md`). Рисунок вставлен в серебряную рамку, внизу русское название; английская подпись срезана. Папку можно сменить пропом `imageBase`.

Запасной вариант `deck="engraving"` — собственные гравюры всех 78 карт, нарисованные кодом в `art.tsx`. Рубашка всегда своя.
