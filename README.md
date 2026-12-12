# Нумерология · сайт «Зеркало»

Приложение по нумерологии и натальной астрологии: человек вводит имя, дату, время и место рождения и получает разбор с картой. Языки: русский, казахский, английский. Основная ветка — `main`.

## Структура

| Папка | Что внутри |
| --- | --- |
| `engine/` | Собственный движок расчётов на TypeScript: нумерология, натальная карта (VSOP87, ELP/MPP02, дома), Хирон, матрица судьбы, таро, поиск города, рендер SVG |
| `web/` | Сайт на Next.js: анкета, разбор, карта дня таро, оплата Kaspi QR, страница `/admin` |
| `deploy/` | Развёртывание на TrueNAS + Cloudflare Tunnel: `docker-compose.yml`, `.env.example`, [DEPLOY.md](deploy/DEPLOY.md) |
| `Dockerfile` | Продакшн-образ сайта (собирается из корня репозитория) |
| `docs/` | План, справочник астрологии, обзоры, ревью, переводы, эскизы дизайна |
| `skills/` | Claude skills на русском |
| `assets/generated/` | Исходники картинок сайта (в `web/public` они уже в webp) |

## Быстрый старт на своём компьютере

Нужны Git и Node.js 22.

```sh
git clone https://github.com/dudedude-commits/numerology.git
cd numerology

# 1. Движок: установка, тесты, сборка
cd engine
npm ci
npm test
npm run build

# 2. Сайт
cd ../web
npm ci
cp ../deploy/.env.example .env.local   # для локального запуска поставьте PAYMENT_MODE=test
npm run dev                            # http://localhost:3000
```

Продакшн-сборка локально: `npm run build && npm start` в папке `web/`.

## Запуск в Docker

```sh
docker build -t numerology-web .
docker run --rm -p 3000:3000 --env-file deploy/.env.example numerology-web
```

## Развёртывание на сервере (TrueNAS)

Пошаговая инструкция в [deploy/DEPLOY.md](deploy/DEPLOY.md). Коротко: пуш в `main` → GitHub Actions собирает образ `ghcr.io/dudedude-commits/numerology-web` → Watchtower на TrueNAS обновляет контейнер → Cloudflare Tunnel отдаёт сайт наружу.

## Переменные окружения сайта

| Переменная | Зачем |
| --- | --- |
| `PAYMENT_MODE` | `manual` на открытом сайте; `test` открывает разборы бесплатно |
| `KASPI_PAY_LINK` | Ссылка на QR магазина Kaspi |
| `KASPI_QR_IMAGE_URL` | Необязательно: готовая картинка QR вместо генерации |
| `PRICE_KZT` | Цена разбора, по умолчанию 5000 |
| `PUBLIC_URL` | Адрес сайта для ссылок и превью |
| `NEXT_PUBLIC_SITE_URL` | Адрес сайта для SEO (sitemap, canonical) |
| `NEXT_PUBLIC_LIVE_LANGS` | Включённые языки, например `ru,kk,en` |
| `ADMIN_TOKEN` | Секрет: пароль страницы `/admin` для подтверждения оплат |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | Необязательно: уведомления о заказах в Telegram |
| `KASPI_WEBHOOK_SECRET` | Только для будущего режима оплаты через шлюз |
| `DATA_DIR` | Папка с заказами (`web/.data/orders`); её нужно бэкапить |

Настоящие значения секретов в репозиторий не коммитятся: файл `.env` игнорируется Git.

## Документы

1. [План нумерологии: база знаний и план программы](docs/01-plan-numerologii.md)
2. [Классическая астрология: справочник трактовок](docs/02-spravochnik-astrologii.md)
3. [Обзор существующих программ](docs/03-obzor-programm.md)
4. [Готовые skills: обзор](docs/04-obzor-skills.md)
