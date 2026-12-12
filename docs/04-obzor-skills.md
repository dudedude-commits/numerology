# Готовые skills по нумерологии и астрологии: обзор

Dec 12, 2026 · @Андрей

На GitHub сотни скиллов по астрологии и таро, но под наш сайт (русский язык, нумерология + натальная карта, красивая визуализация) готового целиком нет. Брать стоит архитектуру и справочные материалы из 4–5 лучших, а расчёты делать движком.

## Рекомендация

Все качественные скиллы устроены одинаково: движок детерминированно считает, модель только интерпретирует готовые данные и никогда не считает сама. Этот принцип стоит заложить в наш продукт с первого дня.

Что взять:

1. **Для разработки (Claude Code в нашем репозитории):** скилл [project-astrology-numerology](https://skills.sh/vasilyu1983/ai-agents-public/project-astrology-numerology) от vasilyu1983. Он написан именно под разработку астро/нумеро-приложений: известные баги (atan вместо atan2, сдвиг даты из-за часового пояса, путаница знака Etc/GMT), допуски точности (планеты ±0,1°, куспиды ±0,5°), шаблоны тестов. Лицензия не указана, поэтому используем как образец и пишем свой аналог.
2. **Если движок астрологии будет Kerykeion:** официальный [скилл kerykeion](https://github.com/g-battaglia/kerykeion/tree/main/skills) от автора библиотеки. Описывает реальный API v6 и типичные ошибки миграции. Ставится вместе с движком, отдельной ценности без него нет.
3. **Для слоя интерпретации натальной карты:** структуру взять из [CharlotteShen natal-astrology](https://github.com/CharlotteShen/astro-tarot-bazi-divination-skills) (MIT): отдельные справочники по планетам, знакам, домам, аспектам, файл голоса и этики, проверка входных данных по контракту. Идею «журнала доказательств» (каждое утверждение ссылается на конкретную позицию в карте) взять из [Misoto22 natal-reading](https://github.com/Misoto22/skills).
4. **Для нумерологии:** в качестве спецификации использовать [samarth1106 numerology](https://github.com/samarth1106/vedic-astrology-skill) (самый полный: Пифагор и Халдея, Ло Шу, пиннаклы, кармические числа). Код AGPL, поэтому переписываем сами. Русские методики (Матрица судьбы, квадрат Пифагора) готовыми скиллами не покрыты: есть только [AgiMate divination](https://github.com/AgiMateIo/agimate-backend) на русском как образец промпта и [fate\_matrix-web](https://github.com/3gr1v750v/fate_matrix-web) (MIT) как пример расчёта Матрицы.
5. **Для визуализации карты:** посмотреть [RoxyAPI/ui](https://github.com/RoxyAPI/ui) (MIT): готовые веб-компоненты колеса натальной карты, бодиграфа Human Design и раскладов таро. Нужно проверить, работают ли они без платного API RoxyAPI.

Практический итог: свой набор из 2–3 скиллов (разработка, интерпретация, нумерология) на русском, собранный из этих образцов, выйдет лучше любого готового.

## Найденные skills (SKILL.md)

Звёзды и даты обновления на 12 декабря 2026 по данным GitHub. Оценка: 5 = можно брать за основу, 1 = не стоит.

| Скилл | Сфера | Что умеет | Лицензия | ★ | Оценка |
| --- | --- | --- | --- | --- | --- |
| [vasilyu1983 project-astrology-numerology](https://skills.sh/vasilyu1983/ai-agents-public/project-astrology-numerology) | Разработка астро/нумеро-приложений | Чек-листы багов расчёта, допуски точности, шаблоны тестов и модулей, гайды по прогностике | не указана | 102 | 5 (как образец) |
| [kerykeion skills](https://github.com/g-battaglia/kerykeion) | Астрология, код | Учит Claude правильно писать код на Kerykeion v6: карты, синастрия, транзиты, SVG | AGPL-3.0 | 746 | 5, если берём Kerykeion |
| [CharlotteShen natal-astrology](https://github.com/CharlotteShen/astro-tarot-bazi-divination-skills) | Натальная карта, таро, бацзы | Психологическая интерпретация по готовым данным; справочники планет, знаков, домов, аспектов; этика | MIT | 2 | 4 |
| [Misoto22 natal-reading](https://github.com/Misoto22/skills) | Натальная карта | Интерпретация с журналом доказательств, валидация JSON карты, отчёт + отдельный файл обоснований | AGPL-3.0 (в SKILL.md) | 0 | 4 (идеи) |
| [openephemeris natal-chart-reading](https://github.com/openephemeris/openephemeris-MCP) | Натальная карта, Human Design | Чёткий порядок: город → координаты → часовой пояс на дату рождения → расчёт | MIT | 6 | 3 (нужен их API) |
| [aryaminus/astro](https://github.com/aryaminus/astro) | Запад, Ведика, бацзы, нумерология | MCP + скилл «всё в одном», детерминированный движок, большой список сценариев | NOASSERTION | 21 | 3 |
| [samarth1106 numerology](https://github.com/samarth1106/vedic-astrology-skill) | Нумерология | Офлайн-расчёт на чистом Python: Пифагор/Халдея, Ло Шу, пиннаклы, кармические долги, совместимость, SVG-янтры | AGPL-3.0 | 1 | 4 (как спецификация) |
| [shizhilya/yuan numerology-analysis](https://github.com/shizhilya/yuan) | Нумерология + 5 систем | Детерминированные правила, JSON-вывод, мастер-числа 11/22/33 | нет лицензии | 223 | 3 (только читать) |
| [nutdnuy numerology-reading](https://github.com/nutdnuy/astrology-skills) | Нумерология | Короткий промпт: число пути, имени, личный год, без фатализма | MIT | 2 | 2 |
| [AgiMate divination (ru)](https://github.com/AgiMateIo/agimate-backend) | Матрица судьбы, нумерология, таро | Единственный найденный скилл на русском; правило «числа считает движок, модель трактует» | NOASSERTION | 14 | 3 (образец) |
| [joyozhang333 human-design-llm](https://github.com/joyozhang333-lgtm/human-design-llm) | Human Design | Полный стек: расчёт бодиграфа, отчёты, FastAPI, фронт; тексты на китайском | MIT | 19 | 4, если нужен HD |
| [mengke-wang human-design-reader](https://github.com/mengke-wang/human-design-reader) | Human Design | Детерминированный расчёт + проверка чувствительности ко времени рождения | MIT | 18 | 3 |
| [Horosa (horosa-skill)](https://github.com/Horace-Maxwell/horosa-skill) | 119 техник, упор на китайские системы | Локальный MCP/CLI, западная прогностика, бацзы, цзывэй, таро | AGPL-3.0 | 648 | 2 (не наш профиль) |
| [Temple-of-Silicon esoterica](https://github.com/Temple-of-Silicon/esoterica) | Таро | 78 карт, 4 расклада, два голоса интерпретации | MIT | 10 | 3, если нужно таро |
| [eamanc-lab fortune-telling-skills](https://github.com/eamanc-lab/fortune-telling-skills) | Гороскопы по знакам | Генерация дневных/недельных гороскопов | нет лицензии | 30 | 1 |

Другие системы (бацзы, цзывэй, ведика) представлены очень широко: например, [FANzR-arch/Numerologist\_skills](https://github.com/FANzR-arch/Numerologist_skills) (★2325, MIT) и [CNWU16/vedic-astro-skills](https://github.com/CNWU16/vedic-astro-skills) (★1075, AGPL), но это не западная нумерология и не наша аудитория.

## MCP-серверы и движки

Отдельного MCP-сервера по западной нумерологии нет: нумерологию дают только коммерческие API (RoxyAPI) и отдельные скиллы. По астрологии MCP много, но почти все — обёртки над Swiss Ephemeris или над платным API. Подробный обзор движков идёт в соседнем потоке, здесь только то, что связано со скиллами.

| Проект | Что это | Лицензия | ★ | Комментарий |
| --- | --- | --- | --- | --- |
| [Kerykeion](https://github.com/g-battaglia/kerykeion) | Python-библиотека: карты, аспекты, SVG-колесо | AGPL-3.0 | 746 | Лучший открытый движок, свой SKILL.md в комплекте |
| [Astrologer-API](https://github.com/g-battaglia/Astrologer-API) | REST над Kerykeion | AGPL-3.0 | 143 | Хостинг снимает вопрос AGPL для нашего кода |
| [ascorbic/ephemeris](https://github.com/ascorbic/ephemeris) | MCP, 11 инструментов | GPL-3.0 (по обзору) | 10 | Бесплатный хостинг ephemeris.fyi, удобно для прототипа |
| [dm0lz/swiss-ephemeris-mcp-server](https://github.com/dm0lz/swiss-ephemeris-mcp-server) | MCP: позиции, транзиты, синастрия | MIT | 7 | Swiss Ephemeris сам по себе AGPL или платный |
| [openephemeris-MCP](https://github.com/openephemeris/openephemeris-MCP) | MCP + скиллы, данные NASA JPL | MIT | 6 | Нужен их API |
| [astroway-mcp](https://github.com/astroway/astroway-mcp) | MCP для API AstroWay | MIT | 4 | Коммерческий API |
| [artvitu/human-design-mcp](https://github.com/artvitu/human-design-mcp) | MCP для Human Design | MIT | 6 | Небольшой, но открытый |
| [RoxyAPI/astrology-ai-chatbot](https://github.com/RoxyAPI/astrology-ai-chatbot) | Шаблон чат-бота: астрология, нумерология, HD, таро | MIT | 11 | Близко к нашей идее, но всё через платный RoxyAPI |

## Чего избегать

- **AGPL в веб-сервисе.** Kerykeion, Horosa, samarth1106, vedic-astro-skills и сама Swiss Ephemeris под AGPL. Если мы встраиваем такой код в сайт, придётся открыть исходники сайта. Варианты: открыть код, купить коммерческую лицензию, вызывать движок как отдельный сервис или переписать по спецификации.
- **Нет лицензии = нельзя копировать.** shizhilya/yuan, eamanc-lab и vasilyu1983 (лицензия не найдена) только читаем как образец.
- **Агрегаторы-зеркала.** majiayu000/claude-skill-registry, AutoSkill, agent-skills-mirror и подобные содержат сотни автосгенерированных или скопированных копий одних и тех же скиллов. Ценности не добавляют, искать оригинал.
- **Вредоносные скиллы.** В датасете MalSkillBench есть астрологический скилл (project-astrology-zenith), помеченный как malware. Ничего из каталогов не ставим без чтения кода.
- **Скиллы, где модель «считает сама».** Простые промпты вроде nutdnuy или paperclip numerology-engine дают модели складывать цифры в уме; для продукта это источник ошибок.

## Источники

- Поиск по GitHub: SKILL.md с ключевыми словами numerology, astrology, natal chart, human design, tarot, kerykeion, нумерология, матрица судьбы (12.12.2026)
- [skills.sh: project-astrology-numerology](https://skills.sh/vasilyu1983/ai-agents-public/project-astrology-numerology)
- [DEV Community: обзор астрологических MCP-серверов](https://dev.to/grove_chatforest/astrology-divination-mcp-servers-natal-charts-tarot-i-ching-bazi-and-ephemeris-mn2)
- [mcpservers.org: AstroWay MCP](https://mcpservers.org/servers/astroway/astroway-mcp)
- Тексты SKILL.md прочитаны напрямую из репозиториев, ссылки в таблицах выше
