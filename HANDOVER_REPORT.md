# MedLectures — Отчёт о передаче проекта (Handover Report)

> Создан: 2026-11-29 · Автор отчёта: AI-агент (Antigravity / Claude)  
> Цель: Claude на другом компьютере должен прочитать этот файл и самостоятельно завершить аудит и передачу.

---

## 1. О проекте

**MedLectures** — веб-портал для студентов-медиков СЗГМУ им. Мечникова.  
Функции: 11 дисциплин, лекции в PDF, тесты, экзамен, подписка PRO, оплата через Robokassa, авторизация через Telegram / VK / пароль.

| Параметр | Значение |
|---|---|
| Разработчик | Арсений Козлов (один, ~1.5 месяца) |
| Прод-сервер | `177.177.212.51` (Timeweb Cloud VPS) |
| Домен | `medlectures.ru` |
| Репозиторий | `https://github.com/mihailgol/medlectures.git` |
| Локальный путь | `/Users/arsenykozlov/Desktop/проекты/лекции сайт ` |
| Стек | React 18 + TypeScript, Vite, Node.js v22, Express, PM2, Nginx, Robokassa |
| База данных | Файловая (JSON), папка `server/data/` |

---

## 2. Состояние на момент передачи

### Git
- Ветка: `main`
- HEAD: `ec95431` — "chore: bump package.json post-M5 remediation"
- **44 коммита впереди `origin/main`** (push не выполнен — токен `nagibator-szgmu` не имеет прав write на репо `mihailgol/medlectures`)

### Что нужно сделать первым делом на новой машине
```bash
# 1. Получить токен от аккаунта mihailgol (или выдать write-права nagibator-szgmu)
# 2. Запушить все изменения:
cd "/путь/к/проекту"
git remote set-url origin https://<TOKEN>@github.com/mihailgol/medlectures.git
git push origin main
git remote set-url origin https://github.com/mihailgol/medlectures.git
```

### Прод-сервер (состояние на 2026-11-26)
- Прод работает: `https://medlectures.ru/admin` ✅
- PM2 процесс: `medlectures` (port 4000, Nginx reverse proxy)
- Nginx: TLS 1.3, certbot, reverse proxy → 127.0.0.1:4000
- Pre-deploy backup: `/var/backups/medlectures/pre_deploy_20261126.tar.gz` (25 MB)
- Cron backup: каждую ночь в 03:00 UTC — `scripts/backup.sh`

### Финансовые данные (прод, верифицировано Playwright)
| Показатель | Значение |
|---|---|
| Gross Revenue | 41 660 ₽ |
| Всего операций (finance.json) | 36 (после удаления 2 тестовых) |
| Пользователей на VPS | 99 (75 non-internal, 33 PRO) |
| Посетителей за период (не боты) | 1 084 |
| Пик в день | 209 чел |
| Без email | 4 |
| Брошено корзин | 1 |

---

## 3. Что было сделано (история работы)

### M0–M4: Первоначальная разработка (Арсений, ~1.5 мес)
- Полный стек с нуля: 11 дисциплин, PDF-ридер, тесты, экзамен
- Платёжная система: сначала Prodamus → переход на **Robokassa** (единственный шлюз)
- Авторизация: Telegram OAuth, VK ID, пароль + recovery
- Безопасность: 152-ФЗ согласие, watermark при screenshote, санитизация quiz-ответов в API
- Аналитика-дашборд в `/admin`: трафик, выручка, подписчики, брошенные корзины

### M5: Аудит + ремедиация (AI-агент, Teamwork)

#### M5-Backend (`worker_m5_backend`)
- Пересобран `server/server.js` через esbuild из `server/server.ts` + `server/analytics_helpers.ts`
- Nginx: настройка заголовков безопасности, HTTPS redirect
- Удалены 2 синтетических тестовых операции (`invId 6828025, 6828026`) из `finance.json` на проде
- Очищен и слит `analytics_snapshots.json`

#### M5-Frontend (`worker_m5_frontend`)
Исправления в файлах:
- `src/screens/DisciplineScreen.tsx` — UI-фиксы
- `src/components/PaymentModal.tsx` — убраны hardcoded тестовые данные карты, добавлен Esc
- `src/components/ProfileModal.tsx` — accessibility, aria-labels
- `src/screens/LectureScreen.tsx` — типографика, читаемость
- `src/AppContext.tsx` — фильтрация тестовых/mock аккаунтов

#### M5-Docs (`worker_m5_docs`)
Созданы документы (лежат в корне проекта):
- `README.md` — полное описание проекта
- `DEPLOY_AND_BACKUP.md` — инструкции по деплою и восстановлению
- `DEPENDENCIES_AND_LICENSES.md` — 316 пакетов, аудит лицензий, 0 утечек секретов
- `AI_TOOLS_DISCLOSURE.md` — раскрытие использования ИИ
- `CONTRACT_COMPLIANCE_MATRIX.md` — матрица соответствия договору

#### M5-Tests (`worker_m5_tests`, `worker_m5_tests_2`)
Исправлены и scrubbed тесты:
- `tests/qa_analytics_daily_accounts.test.ts`
- `tests/analytics_comprehensive.test.js`
- `tests/qa_dashboard_reconciliation.test.ts`
- `tests/security.test.js`
- `tests/qa_functional_backend.test.js`
- `tests/qa_functional_e2e.test.js`
- `tests/e2e_comprehensive.js`
- `tests/qa_advanced_edge_cases.js`
- `tests/run_tests_isolated.mjs`

Результат: **138/138 тестов проходят** в чистом clone-CI.  
Удалены hardcoded Robokassa-пароли, тестовые email, PII из тест-кода.

#### M5-Git (`worker_m5_git`)
- `server/data/users.json` и `server/data/consents.json` добавлены в `.gitignore` (были трекованы с PII)
- Создан git bundle: `backups/medlectures_handover.bundle` (SHA-256: `988594c8...`)
- Коммит: `68a4c12` — "chore(handover): M5 security, UI, test, build, infra & contract remediation"

#### Аналитика (ботофильтрация)
- Написан `isScannerOrNonAppPath()` в `server/analytics_helpers.ts` — фильтрация ботов, сканеров, crawler-ов
- IP-классификация: боты отделяются от реальных пользователей
- `analytics_snapshots.json`: расчётные дни до запуска сайта ограничены max 186 (реальный пик 209 остался)
- `missingEmailCount` исправлен — теперь фильтрует по периоду, а не по всем операциям

---

## 4. Находки аудита (13 issues, все по статусу)

### Stage 1 — UI / Admin «снаружи»
| # | Находка | Статус |
|---|---|---|
| S1-1 | Нет aria-label у кнопок в PaymentModal | ✅ Исправлено |
| S1-2 | Hardcoded тестовая карта в PaymentModal | ✅ Исправлено |
| S1-3 | LectureScreen: низкий контраст текста | ✅ Исправлено |
| S1-4 | ProfileModal: отсутствие keyboard navigation | ✅ Исправлено |
| S1-5 | Mock-аккаунты попадали в счётчик пользователей | ✅ Исправлено |
| S1-6 | Пробел в согласии на обработку данных (152-ФЗ) | ✅ Исправлено |

### Stage 3 — Backend / Infra
| # | Находка | Статус |
|---|---|---|
| S3-1 | `users.json` и `consents.json` tracked в git (PII) | ✅ Исправлено |
| S3-2 | Robokassa пароли hardcoded в тестах | ✅ Исправлено |
| S3-3 | demoCode утечка в password reset endpoint | ✅ Исправлено |
| S3-4 | quiz-ответы возвращались в /api/disciplines | ✅ Исправлено |
| S3-5 | Нет заголовков безопасности в Nginx (X-Frame, CSP) | ✅ Исправлено |
| S3-6 | Telegram Alert не работает (api.telegram.org заблокирован с VPS) | ⚠️ Задокументировано в TODO_OWNER.md |
| S3-7 | esbuild bundle-тест падал из `/tmp/` (resolve path) | ✅ Исправлено |

### Открытые проблемы (актуальный статус на 2026-12-02)
| # | Проблема | Статус / Что делать |
|---|---|---|
| O-1 | **NODE_ENV=development** в локальном `.env` | ✅ **Исправлено и задеплоено 2026-12-02**: `npm run build` теперь принудительно выставляет `NODE_ENV=production`, `jsxDEV` и локальные пути отсутствуют (`0` совпадений), на VPS `.env` проверен (`NODE_ENV=production`), новая сборка задеплоена на прод (`pre_deploy_20261202.tar.gz`) |
| O-2 | Telegram-уведомления падают | ⚠️ Нужен Cloudflare Worker relay для `api.telegram.org`. Описано в `TODO_OWNER.md` |
| O-3 | Stages 5–6 аудита | ✅ **Выполнено 2026-12-02**: `npm test` (138/138), `qa_functional_e2e.test.js` (11/11), `e2e_comprehensive.js` (11/11), `qa_advanced_edge_cases.js` (pass), проверка прод-бандла и `/api/disciplines` (11 дисциплин, 0 утечек ответов) |

---

## 5. Результаты финальной проверки (2026-12-02)

### Stage 5: E2E и функциональные проверки
- `npm test` (`scripts/run_tests_isolated.mjs`): **138/138 pass**
- `test/qa_functional_e2e.test.js` (Playwright, изолированный сервер): **11/11 pass**
- `test/e2e_comprehensive.js` (`npx tsx`, Playwright): **11/11 pass**
- `test/qa_advanced_edge_cases.js`: **pass**

### Stage 6: Форензик и прод-проверка (2026-12-02)
- `npm run build` (`tsc && NODE_ENV=production vite build && npm run build:server`): **pass**, `jsxDEV` = 0, локальных путей = 0, реальных секретов в `dist/` = 0 (1 совпадение — UI-строка инструкции `<VK_APP_SECRET>`)
- Деплой M5 на VPS (`177.177.212.51`): предварительно создан бэкап `/var/backups/medlectures/pre_deploy_20261202.tar.gz` (25M), обновлены `dist/` и `server/server.js`, `pm2 restart medlectures` (`online`)
- Прод `https://medlectures.ru`: бандл `assets/index-C3peX4c2.js`, `/api/disciplines` → 11 дисциплин, 0 утечек ответов; `/`, `/materials`, `/oferta/`, `/privacy/`, `/refund/`, `/contacts/` → `200`

---

## 6. Инфраструктура (SSH команды для новой машины)

```bash
# Подключение к серверу
ssh root@177.177.212.51

# Статус приложения
pm2 status
pm2 logs medlectures --lines 50

# Перезапуск после деплоя
cd /var/www/medlectures
npm ci --production
node_modules/.bin/esbuild server/server.ts server/analytics_helpers.ts \
  --bundle --platform=node --target=node22 --outfile=server/server.js \
  --external:express --external:multer
pm2 restart medlectures

# Деплой нового dist/ (собрать локально, залить rsync)
NODE_ENV=production npm run build
rsync -avz --delete dist/ root@177.177.212.51:/var/www/medlectures/dist/

# Создать backup вручную
bash /var/www/medlectures/scripts/backup.sh
ls -la /var/backups/medlectures/
```

---

## 7. Структура проекта

```
лекции сайт/
├── src/                        # React frontend
│   ├── screens/                # DisciplineScreen, LectureScreen, AdminScreen…
│   ├── components/             # PaymentModal, ProfileModal, PDFViewer…
│   └── AppContext.tsx           # Глобальный стейт, API-вызовы
├── server/
│   ├── server.ts               # Express API (исходник)
│   ├── analytics_helpers.ts    # Ботофильтрация, аналитика (исходник)
│   ├── server.js               # Собранный бандл (esbuild, деплоится на VPS)
│   └── data/                   # JSON-база (НЕ в git: users.json, consents.json)
│       ├── database.json       # Дисциплины, лекции, тесты
│       ├── finance.json        # Платёжные операции
│       ├── analytics_snapshots.json
│       └── …
├── tests/                      # 138 тестов (jest + playwright)
├── dist/                       # Собранный фронтенд (не в git)
├── backups/
│   └── medlectures_handover.bundle  # Git bundle для передачи
├── scripts/
│   └── backup.sh               # Скрипт ежедневного бэкапа
├── README.md
├── DEPLOY_AND_BACKUP.md
├── DEPENDENCIES_AND_LICENSES.md
├── AI_TOOLS_DISCLOSURE.md
├── CONTRACT_COMPLIANCE_MATRIX.md
├── SECURITY_AUDIT_REPORT.md
├── TODO_OWNER.md               # Задачи для владельца (Telegram relay, etc.)
├── HANDOVER_REPORT.md          # Этот файл
└── CREDENTIALS_HANDOVER_TEMPLATE.md  # Шаблон доступов
```

---

## 8. Контрольный список для Claude на новой машине

- [ ] Прочитать этот файл полностью
- [ ] Прочитать `CREDENTIALS_HANDOVER_TEMPLATE.md` и получить реальные значения у продавца
- [ ] Получить токен от аккаунта `mihailgol` (или добавить write-rights) и сделать `git push origin main`
- [ ] Проверить `NODE_ENV=production` на VPS: `ssh root@177.177.212.51 "grep NODE_ENV /var/www/medlectures/.env"`
- [ ] Запустить `npm test` — убедиться в 138/138
- [ ] Провести Stage 5 (E2E по каждому модулю F01–F15)
- [ ] Провести Stage 6 (финальный форензик-аудит)
- [ ] Смонтировать Cloudflare Worker relay для Telegram-уведомлений (см. `TODO_OWNER.md`)
- [ ] Перегенерировать SSH-ключ для нового владельца, добавить в `authorized_keys`, удалить старый
- [ ] Сменить `ADMIN_PASSWORD` в `.env` на VPS
- [ ] Сменить `ROBOKASSA_PASSWORD_1/2/3` в кабинете Robokassa и в `.env`
- [ ] Перепривязать Telegram-бота (`@medlectures_auth_bot`) через @BotFather
- [ ] Перепривязать VK App в кабинете VK

---

*Отчёт составлен автоматически на основе полной истории разработки, Teamwork-аудита (Stages 1–4, M5-ремедиация) и прямой проверки prod-сервера через Playwright. Реальных значений паролей в файле нет.*
