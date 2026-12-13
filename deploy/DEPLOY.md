# Развёртывание сайта на TrueNAS + Cloudflare Tunnel (zerkaloneba.com)

Схема: пуш в GitHub → GitHub Actions собирает образ → GHCR (`ghcr.io/dudedude-commits/numerology-web`)
→ Watchtower на TrueNAS раз в 5 минут видит новый образ и перезапускает сайт
→ Cloudflare Tunnel отдаёт сайт на https://zerkaloneba.com. Порты на роутере открывать не нужно.

Файлы: `Dockerfile`, `.dockerignore` (корень репозитория), `.github/workflows/docker-image.yml`,
`deploy/docker-compose.yml`, `deploy/.env.example`.

---

## 1. GitHub (один раз)

1. Файлы уже в репозитории — Actions запускается сам при пуше в ветку сайта (или вручную:
   вкладка **Actions → Docker image (site) → Run workflow**).
2. Проверить: **Settings → Actions → General → Workflow permissions** — достаточно настроек
   по умолчанию (в workflow явно указано `packages: write`).
3. После первой успешной сборки: профиль GitHub → **Packages → numerology-web → Package settings
   → Change visibility → Public**. Тогда TrueNAS скачивает образ без пароля.
   (Если хотите оставить приватным — создайте токен *classic* с правом `read:packages` и на TrueNAS
   выполните `docker login ghcr.io`; Watchtower тогда нужно примонтировать `~/.docker/config.json`.)

## 2. TrueNAS

Нужен TrueNAS SCALE 24.10 или новее (там приложения на Docker). Узнать версию: в веб-панели
**Dashboard → System Information**. На TrueNAS CORE (FreeBSD) Docker нет — тогда нужна VM с Linux.

1. **Datasets → Add Dataset**: `POOL/apps/numerology/data` (POOL — имя вашего пула).
2. У датасета **Edit Permissions**: владелец user `1000`, group `1000` (сайт в контейнере
   работает от пользователя с uid 1000), права на запись.
3. Придумать пароль для `/admin` (см. команду в `.env.example`). Пароль никому не пересылайте.

## 3. Cloudflare Tunnel

1. https://one.dash.cloudflare.com → **Networks → Tunnels → Create a tunnel → Cloudflared**,
   имя `numerology`. Скопируйте токен (длинная строка после `--token`) — он пойдёт в `.env`.
2. В туннеле **Public Hostname → Add**:
   - Subdomain: пусто (или `www`/другое), Domain: `zerkaloneba.com`
   - Service: `HTTP` → `web:3000`
3. Домен `zerkaloneba.com` новый (куплен 12.12.2026), других записей у него нет. Если позже понадобится `www`, добавьте второй Public Hostname с тем же сервисом.
4. HTTPS включается сам (сертификат Cloudflare). Рекомендуется: **SSL/TLS → Edge Certificates →
   Always Use HTTPS = On**.

## 4. Запуск

**Вариант А — Apps → Discover Apps → ⋮ → Install via YAML** (TrueNAS 24.10+):
вставьте содержимое `docker-compose.yml`, а вместо `env_file: .env` и `${...}` впишите значения
прямо в раздел `environment:` сервиса `web` (TrueNAS в этом режиме не читает файл `.env`).

**Вариант Б — по SSH** (System → Services → SSH включить; войти своим паролем):

```sh
mkdir -p /mnt/POOL/apps/numerology && cd /mnt/POOL/apps/numerology
curl -fsSLO https://raw.githubusercontent.com/dudedude-commits/numerology/main/deploy/docker-compose.yml
curl -fsSL  https://raw.githubusercontent.com/dudedude-commits/numerology/main/deploy/.env.example -o .env
nano .env            # заполнить токен туннеля, ADMIN_TOKEN, DATA_DIR
docker compose up -d
docker compose logs -f web
```
(в ссылках `main` заменить на ветку, где лежат файлы, если они ещё не в main).

Проверка: из домашней сети `http://IP-TrueNAS:3080`, снаружи `https://zerkaloneba.com`,
админка `https://zerkaloneba.com/admin`.

## 5. Перед открытием для людей — оплата

В `.env.example` уже стоит `PAYMENT_MODE=manual` и ссылка QR магазина `KASPI_PAY_LINK`.
Задайте `ADMIN_TOKEN` (пароль для `/admin`) и выполните `docker compose up -d`.
Никогда не ставьте `PAYMENT_MODE=test` на открытом сайте: в этом режиме любой «оплачивает» кнопкой бесплатно.

### Админка `/admin`

Вход по паролю `ADMIN_TOKEN`, дальше устройство помнится 30 дней (cookie), кнопка «Выйти» вверху.
Что там есть: сводка (заказы → открыли оплату → заявили → оплачено, выручка за сегодня / 7 / 30 дней),
список «Ждут подтверждения» с кнопками, поиск заказов по имени, имени в Kaspi, городу или номеру,
ссылка на разбор клиента (ваш просмотр не считается «открытием» для возврата), состояние Telegram-бота
и последние публикации Instagram.

### Telegram-бот владельца

1. В Telegram откройте **@BotFather** → `/newbot` → придумайте имя и адрес бота (оканчивается на `bot`) → скопируйте токен.
2. Впишите его в `.env` на NAS: `TELEGRAM_BOT_TOKEN=…` (токен никому не пересылайте, в чат тоже), затем `docker compose up -d`.
3. **Если сайт закрыт Cloudflare Access** — добавьте правило Bypass для пути `/api/telegram/webhook`
   (так же, как для `/ig`): Zero Trust → Access → Applications → Add application → Self-hosted,
   домен `zerkaloneba.com`, путь `api/telegram/webhook`, политика **Bypass → Everyone**.
   Без него Telegram не достучится до сайта, а /admin покажет ошибку доставки 302/403.
   Это безопасно: сайт принимает только запросы, подписанные секретом вебхука.
4. Откройте `https://zerkaloneba.com/admin` → войдите → блок **«Telegram-бот»** → **«Подключить бота»**.
5. Нажмите появившуюся ссылку `t.me/<бот>?start=…` на своём телефоне → **Start**. Бот ответит «Готово».
6. Нажмите на /admin **«Проверить связь»** — в Telegram придёт пробное сообщение.

Дальше каждое «Я оплатил(а)» приходит в Telegram с кнопками **«Подтвердить»** и **«Не пришло»**:
сверили поступление в Kaspi Pay — нажали кнопку, у клиента разбор открылся сам.
Команды бота: `/pending` — кто ждёт подтверждения (с кнопками), `/stats` — сводка и выручка,
`/last` — последние 10 заказов, `/help`.
Бот слушается только привязанный чат; привязка хранится в `data/telegram.json`
(кнопка «Отвязать» на /admin). Отчёты Instagram (вышел / не вышел) приходят в этот же чат,
если не задан отдельный `IG_TELEGRAM_CHAT_ID`. Вебхук работает через тот же Cloudflare Tunnel,
поэтому `PUBLIC_URL` должен быть https-адресом сайта.
Пока тестируете — можно закрыть сайт в Cloudflare **Zero Trust → Access → Applications**
(вход по коду на вашу почту); пути `/ig` и `/api/telegram/webhook` тогда должны быть в Bypass.

## 6. Бэкапы (важно)

Все заказы (кто заплатил, ответы анкет) лежат файлами в датасете `.../numerology/data`. Клиенту обещан доступ к разбору на год после оплаты, поэтому храните заказы не меньше года.
Если он пропадёт — оплаченные разборы клиентов не откроются.

- **Data Protection → Periodic Snapshot Tasks**: датасет `apps/numerology`, каждый час, хранить 2 недели.
- Плюс копия вне дома: **Cloud Sync Task** (Яндекс Диск/Backblaze B2/S3) или **Replication**
  на другой диск — раз в сутки. Снапшот на том же пуле не спасает от поломки пула.
- Раз в месяц проверьте, что файлы из копии читаются.

## 7. Обслуживание

- Обновление сайта — автоматически после пуша (сборка ~3–5 мин + до 5 мин ожидания Watchtower).
- Принудительно: `docker compose pull && docker compose up -d`.
- Откат: в `docker-compose.yml` заменить `:latest` на `:sha-<коммит>` (теги видны в GHCR).
- Логи: `docker compose logs --tail 100 web`.
