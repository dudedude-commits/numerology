# Instagram «Зеркало неба» (@zerkaloneba)

Генерация постов в стиле сайта («Дым и созвездие») и бесплатный автопостинг через официальный Instagram API (своё приложение Meta), с NAS.

## Что есть
- `templates/slide.html` — шаблон слайда 1080×1350 (4:5): звёзды + WebGL-дым, Unbounded 200 + Golos Text. Типы: `dayCover`, `number`, `card`, `closing` (пост дня) и `articleCover`, `articleText`, `articleCta` (статьи).
- `day.mjs` — пост «Число и карта дня» (4 слайда + подпись). Число дня — общее: сумма цифр даты, 11 и 22 не сворачиваем. Карта — `dailyTarot` движка с сидом аккаунта `2026-12-12`: за 78 дней каждая карта колоды Уэйта 1909 выпадает ровно раз. Тексты карт — `engine/src/texts/tarot.json`, тексты числа — `content/day-numbers.ru.json` (банк вариантов от GPT/Gemini), иначе базовые `forecast.json`.
- `article.mjs` — статья-карусель из `articles/<slug>.json`.
- `scheduler.mjs` — служба для NAS (контейнер `social` в deploy/docker-compose.yml): готовит JPEG на сегодня и завтра, публикует по `schedule.json`, сам продлевает токен. `IG_MODE=off` — только готовит, `on` — публикует.
- `ig.mjs` — клиент Instagram API (graph.instagram.com): одиночный пост и карусель.
- Картинки сайт отдаёт по `https://zerkaloneba.com/ig/<пост>/NN.jpg` (web/app/ig), Meta скачивает их оттуда.

## Запуск
```bash
npm run engine   # из корня: собрать engine/dist (или cd engine && npm ci && npm run build)
cd social && npm i
node day.mjs 2026-12-14 --days 7          # неделя постов дня → out/day/<дата>/
node article.mjs articles/*.json          # статьи → out/article/<slug>/
IG_DIR=/tmp/ig node scheduler.mjs --render 2026-12-14   # JPEG как для публикации
IG_TOKEN=... node scheduler.mjs --check                  # проверить токен
```
Playwright берётся глобальный (в облаке Claude он есть); на своём компьютере: `npm i -D playwright && npx playwright install chromium`.

## Правила текстов
Без фатальных и медицинских предсказаний, без «100%», без запугивания (Башня, Смерть, Дьявол — как перемены и освобождение). На последнем слайде и в подписи — дисклеймер. Карты только прямые.

## Расписание (время Астаны, UTC+5)
- Каждый день 08:00 — «Число и карта дня».
- Пн / Ср / Пт 19:00 — статья-карусель (нумерология / таро / астрология).
- Вс 19:00 — вовлекающий пост (посчитайте своё, вопрос подписчикам) или итоги недели.
Статьи добавляются в `articles/` и `schedule.json` через PR; после слияния в main образ пересобирается, Watchtower обновляет контейнер на NAS.

## Подключение Instagram (бесплатно, один раз)
1. Instagram → Настройки → Тип аккаунта → **профессиональный** (Автор или Бизнес).
2. developers.facebook.com → My Apps → Create App → вариант **Other** → тип **Business**.
3. В приложении добавить продукт **Instagram** → «API setup with Instagram login».
4. App roles → Roles → Add People → **Instagram Tester** → указать @zerkaloneba; в Instagram (Настройки → Приложения и сайты → Приглашения тестировщика) принять приглашение. Для своего аккаунта проверка приложения Meta не нужна.
5. Там же, в «API setup with Instagram login» → Generate token для @zerkaloneba → скопировать (токен на 60 дней, дальше служба продлевает сама).
6. На NAS в `.env` рядом с docker-compose.yml: `IG_TOKEN=<токен>` и пока `IG_MODE=off`; `docker compose pull && docker compose up -d`.
7. Cloudflare Zero Trust → Access → Applications → Add → Self-hosted: домен `zerkaloneba.com`, путь `ig`, политика **Bypass / Everyone** — иначе Meta не скачает картинки.
8. Проверка: `docker exec numerology-social node scheduler.mjs --check` → «OK: @zerkaloneba». Картинки на завтра видны по адресу `https://zerkaloneba.com/ig/day-<дата>/01.jpg`.
9. Когда первая неделя одобрена — `IG_MODE=on` в `.env` и `docker compose up -d`.
