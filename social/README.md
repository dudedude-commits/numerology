# Instagram «Зеркало неба» (@zerkaloneba)

Генерация постов в стиле сайта («Дым и созвездие») и постановка их в Postiz.

## Что есть
- `templates/slide.html` — шаблон слайда 1080×1350 (4:5): звёзды + WebGL-дым, Unbounded 200 + Golos Text. Типы: `dayCover`, `number`, `card`, `closing` (пост дня) и `articleCover`, `articleText`, `articleCta` (статьи).
- `day.mjs` — пост «Число и карта дня» (4 слайда + подпись). Число дня — общее: сумма цифр даты, 11 и 22 не сворачиваем. Карта — `dailyTarot` движка с сидом аккаунта `2026-12-12`: за 78 дней каждая карта колоды Уэйта 1909 выпадает ровно раз. Тексты карт — `engine/src/texts/tarot.json`, тексты числа — `content/day-numbers.ru.json` (банк вариантов от GPT/Gemini), иначе базовые `forecast.json`.
- `article.mjs` — статья-карусель из `articles/<slug>.json`.
- `publish.mjs` — загрузка в Postiz: по умолчанию черновиками, `--schedule` — сразу в очередь.

## Запуск
```bash
npm run engine   # из корня: собрать engine/dist (или cd engine && npm ci && npm run build)
cd social && npm i
node day.mjs 2026-12-14 --days 7          # неделя постов дня → out/day/<дата>/
node article.mjs articles/*.json          # статьи → out/article/<slug>/
POSTIZ_API_KEY=... node publish.mjs out/day/2026-12-14            # черновик на 08:00 по Астане
POSTIZ_API_KEY=... node publish.mjs out/article/x --at 2026-12-16T19:00:00+05:00
```
Playwright берётся глобальный (в облаке Claude он есть); на своём компьютере: `npm i -D playwright && npx playwright install chromium`.

## Правила текстов
Без фатальных и медицинских предсказаний, без «100%», без запугивания (Башня, Смерть, Дьявол — как перемены и освобождение). На последнем слайде и в подписи — дисклеймер. Карты только прямые.

## Расписание (время Астаны, UTC+5)
- Каждый день 08:00 — «Число и карта дня».
- Пн / Ср / Пт 19:00 — статья-карусель (нумерология / таро / астрология).
- Вс 19:00 — вовлекающий пост (посчитайте своё, вопрос подписчикам) или итоги недели.
Планировщик: раз в неделю (вс) Claude генерирует следующую неделю и ставит в Postiz; Postiz сам публикует по времени.
