# MedLectures (`medlectures.ru`)

Образовательный веб-портал для студентов медицинских вузов: структурированные лекции, конспекты, интерактивное тестирование с серверной проверкой, экзаменационные билеты, защищённый онлайн-ридер PDF с облачными аннотациями, система подписок и панель преподавателя/аналитики.

---

## Содержание

1. [Архитектура и стек](#архитектура-и-стек)
2. [Структура репозитория](#структура-репозитория)
3. [Локальный запуск (Development)](#локальный-запуск-development)
4. [Сборка и запуск в продакшене](#сборка-и-запуск-в-продакшене)
5. [Тестирование](#тестирование)
6. [Модель безопасности и защиты контента](#модель-безопасности-и-защиты-контента)
7. [Переменные окружения](#переменные-окружения)
8. [Документация передачи проекта](#документация-передачи-проекта)

---

## Архитектура и стек

- **Frontend (`src/`):**
  - **React 18.3.1** + **TypeScript 5.7+** + **Vite 6** + **Tailwind CSS 3.4**.
  - Клиентский роутинг на `history.pushState` (`/`, `/discipline/:id`, `/discipline/:id/lecture/:id`, `/materials`, `/admin`, 404).
  - Ленивая загрузка тяжёлых экранов: `AdminScreen`, `MaterialsScreen`, `PdfViewerModal`.
  - Встроенный онлайн-ридер на базе **PDF.js (`pdfjs-dist@4.10.38`)** с подгонкой под ширину мобильного экрана, оглавлением, поиском по тексту и движком аннотаций (выделение в 5 цветах, заметки, рисование, ластик, undo/redo, синхронизация с `/api/annotations`).
- **Backend (`server/`):**
  - **Node.js 22 LTS** + **Express 5.3** (ESM).
  - Исходники сервера: `server/server.ts` и `server/analytics_helpers.ts`, компилируемые для продакшена в единый ESM-бандл `server/server.js` через `esbuild`.
  - Загрузка учебных материалов: `multer@2.5.0` (лимит 250 МБ, проверка расширений и сигнатур первых байт — magic bytes).
  - Почтовые уведомления: `nodemailer@10.6.0` (SMTP с поддержкой SSL/TLS на порту `465`).
- **Хранилище данных (`server/data/` и `server/uploads/`):**
  - Атомарные JSON-хранилища (`writeJsonAtomicSync` через временные файлы + `fs.renameSync` и пофайловая очередь блокировок `withFileWriteLock`):
    - `database.json` — каталог дисциплин, лекций, экзаменационных разделов и тестов;
    - `settings.json` — глобальные настройки (запрет скачивания, водяные знаки);
    - runtime-файлы (создаются на сервере и не хранятся в git): `users.json`, `finance.json`, `consents.json`, `annotations.json`, `analytics_snapshots.json`, `daily_pings.json`, `audit_log.json`, `robokassa_callbacks.json`, `backup_status.json`.
  - Поддержка переопределения каталогов через переменные окружения `MEDLECTURES_DATA_DIR`, `MEDLECTURES_UPLOADS_DIR`, `MEDLECTURES_BACKUPS_DIR`.
- **Интеграции и инфраструктура:**
  - **Аутентификация:** Email + пароль (солёный `crypto.scryptSync` + `timingSafeEqual`), Telegram Login Widget + webhook-бот `@medlectures_auth_bot` (`POST /api/telegram/webhook`), VK ID OAuth, восстановление пароля через SMTP и Telegram.
  - **Платежи:** Robokassa (`POST /api/payments/create`, верификация `POST /api/payments/robokassa/result`, сверка `OpStateExt`) + формирование параметра `Receipt` JSON для самозанятых (Робочеки СМЗ / «Мой налог»). Устаревший маршрут `/api/payments/webhook` отключён в fail-closed режиме (`403`) при `ACTIVE_PAYMENT_GATEWAY=robokassa`.
  - **Аналитика и бэкапы:** парсер логов Nginx (`/var/log/nginx/access.log*`) с фильтрацией сканеров/ботов и опциональным исключением IP администратора (`ADMIN_IP` / `ADMIN_IPS`), расчётом когорт удержания и воронки; скрипт резервного копирования `scripts/backup.sh` + `rclone`.

---

## Структура репозитория

```text
.
├── .env.example                 # Шаблон переменных окружения (без секретов)
├── .github/workflows/deploy.yml # CI workflow (npm ci, npm test, npm run build)
├── .gitignore                   # Исключения сборки, .env, бэкапов, runtime-БД и ПДн
├── index.html                   # Точка входа SPA + статический пре-рендер для ботов
├── nginx/
│   ├── medlectures.conf         # Полная production-конфигурация Nginx (HTTPS, защищённые PDF, API)
│   └── medlectures_protection.conf # Фрагмент защиты /uploads/ и /materials/
├── package.json                 # Скрипты сборки/тестов и прямые зависимости
├── package-lock.json            # Зафиксированное дерево зависимостей (316 пакетов)
├── public/                      # Статика, фавиконки, robots.txt, юридические HTML и публичные материалы
│   ├── oferta.html (+ oferta/index.html)
│   ├── privacy.html (+ privacy/index.html)
│   ├── refund.html (+ refund/index.html)
│   ├── contacts.html (+ contacts/index.html)
│   ├── payment/success.html, failed.html (+ index.html)
│   ├── robots.txt
│   └── materials/               # Учебные PDF/HTML и публичная оферта public_offer_medlectures.pdf
├── scripts/
│   ├── backup.sh                # Ночной cron-бэкап данных, uploads, .env и конфига Nginx + rclone
│   └── run_tests_isolated.mjs   # Изолированный запуск автотестов в os.tmpdir()
├── server/
│   ├── analytics_helpers.ts     # Хелперы аналитики, парсер CSV Robokassa, проверка целостности бэкапов
│   ├── server.ts                # Основной Express-сервер и все REST API маршруты
│   ├── data/                    # database.json и settings.json (runtime-файлы исключены из git)
│   └── uploads/                 # Загруженные PDF-файлы (хранит .gitkeep)
├── src/
│   ├── App.tsx                  # Роутинг, экраны и модальные окна
│   ├── context/AppContext.tsx   # Глобальное состояние приложения, синхронизация профиля и прогресса
│   ├── data/initialData.ts      # Базовая структура дисциплин и тарифных планов
│   ├── utils/                   # cleanFileName, pdfWorker, assetUrl, pluralize
│   └── components/              # UI-компоненты (Home, Discipline, Lecture, Materials, PdfViewer, Admin, Modals)
└── test/                        # Набор unit-, security-, legal- и E2E-тестов
```

---

## Локальный запуск (Development)

**Требования:** Node.js `>= 20` (в продакшене используется **Node.js 22 LTS**), `npm`.

1. Установите зависимости:
   ```bash
   npm ci
   ```
2. Подготовьте файл `.env` на основе шаблона:
   ```bash
   cp .env.example .env
   ```
   Задайте минимум `ADMIN_PASSWORD` (и при необходимости ключи интеграций).
3. Запустите бэкенд и фронтенд в двух терминалах:
   ```bash
   # Терминал 1: Express API на порту 4000
   npm run server

   # Терминал 2: Vite dev-сервер на порту 3000 (проксирует /api и /uploads на :4000)
   npm run dev
   ```
4. Откройте `http://localhost:3000` (админ-панель: `http://localhost:3000/admin`).

---

## Сборка и запуск в продакшене

Полная сборка компилирует фронтенд в `dist/` и серверный бандл `server/server.js` через `esbuild`:

```bash
npm run build
```

Состав шагов команды `npm run build`:
1. `tsc` — проверка типов и TypeScript-компиляция;
2. `vite build` — сборка SPA-клиента и копирование `public/` в `dist/`;
3. `npm run build:server` — сборка `server/server.ts` в `server/server.js` (`esbuild --bundle --platform=node --format=esm --packages=external --minify`).

Запуск собранной production-версии:

```bash
NODE_ENV=production npm run start:prod
# выполняет: node server/server.js
```

Для проверки работоспособности выполните:

```bash
curl -s http://127.0.0.1:4000/api/health
```

Подробная инструкция по настройке VPS, Nginx, PM2, Certbot, Robokassa, Telegram, VK ID, SMTP и резервному копированию приведена в [DEPLOY_AND_BACKUP.md](./DEPLOY_AND_BACKUP.md).

---

## Тестирование

Основной изолированный запуск автотестов:

```bash
npm test
```

Команда запускает `node scripts/run_tests_isolated.mjs`:
- создаёт временную директорию в `os.tmpdir()`;
- копирует туда JSON-файлы из `server/data/`;
- передаёт `MEDLECTURES_DATA_DIR=<tmp>` и `NODE_ENV=test`, гарантируя, что реальные файлы данных не затрагиваются.

Доступные тестовые команды:
- `npm test` — изолированный прогон базового набора тестов (`test/*.test.{js,ts}` через `tsx --test --test-concurrency=1`).
- `npm run test:raw` — прямой запуск подмножества тестов через `tsx --test`.

---

## Модель безопасности и защиты контента

- **Fail-closed административный доступ:** `POST /api/admin/login` не имеет паролей по умолчанию; при пустом `ADMIN_PASSWORD` возвращает `503`, проверяет пароль в константном времени (`crypto.timingSafeEqual`) и выдаёт токен админ-сессии.
- **Fail-closed вебхуки:**
  - `POST /api/telegram/webhook` проверяет заголовок `X-Telegram-Bot-Api-Secret-Token` против `TELEGRAM_WEBHOOK_SECRET` (`503` если не задан, `401` при несовпадении).
  - `POST /api/payments/robokassa/result` проверяет MD5/SHA-256 подпись с `ROBOKASSA_PASSWORD_2`, сверяет сумму тарифа и обеспечивает идемпотентность (`processedPaymentEvents` + `finance.json`).
  - Устаревший `POST /api/payments/webhook` заблокирован (`403 PRODAMUS_GATEWAY_DISABLED`), пока не включён явно `ACTIVE_PAYMENT_GATEWAY=prodamus` с заданным `PRODAMUS_SECRET_KEY`.
- **Защита PDF-материалов:**
  - Nginx направляет запросы к `^/(uploads|materials)/.*\.(pdf|docx?|doc|zip|html)$` в Express (`protectPdfAccess`), за исключением строго совпадающего `/materials/public_offer_medlectures.pdf`.
  - Поддерживается потоковая выдача с `Range: bytes=...` (`206 Partial Content`) только при наличии валидной сессии с Pro-подпиской, разблокированной вводной лекции или токена администратора.
  - Ответы на учебные файлы содержат `Content-Disposition: inline`, `X-Robots-Tag: noindex, nofollow, noarchive`, `Cache-Control: private, no-store, no-cache, must-revalidate`.
- **Защита клиентской части и паролей:**
  - Пароли пользователей хранятся в формате солёного Scrypt (`scrypt:<salt>:<hash>`).
  - В публичном `/api/disciplines` скрываются эталонные ответы тестов (`correctOptionIds`) и закрытые конспекты (`fullContent`); проверка тестов выполняется на сервере (`POST /api/quiz/evaluate`).
  - Настроен IP-based sliding-window Rate Limiter (`429 Retry-After`) на админ-логин, вход/регистрацию и создание платежей.
  - В HTTP-заголовках применяются `Strict-Transport-Security`, `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy` и `Content-Security-Policy`.

---

## Переменные окружения

Полный перечень переменных с комментариями содержится в [`.env.example`](./.env.example). **Реальные значения секретов в репозиторий не коммитятся** и передаются по защищённому каналу (см. Приложение № 1 п. А.11).

| Группа | Переменные | Назначение |
|---|---|---|
| Сервер и режим | `PORT`, `NODE_ENV` | Порт Express (по умолчанию `4000`) и режим (`production` / `development` / `test`) |
| Админ-доступ и аналитика | `ADMIN_PASSWORD`, `ADMIN_IP`, `ADMIN_IPS` | Пароль панели `/admin` и необязательный список IP для исключения из статистики трафика |
| Каталоги хранения | `MEDLECTURES_DATA_DIR`, `MEDLECTURES_BACKUPS_DIR`, `MEDLECTURES_UPLOADS_DIR` | Переопределение путей хранения JSON-данных, архивов бэкапов и загруженных PDF |
| Платежи (Robokassa) | `ACTIVE_PAYMENT_GATEWAY`, `ROBOKASSA_MERCHANT_LOGIN`, `ROBOKASSA_PASSWORD_1`, `ROBOKASSA_PASSWORD_2`, `ROBOKASSA_PASSWORD_3`, `ROBOKASSA_IS_TEST`, `PAYMENT_WEBHOOK_SECRET`, `PRODAMUS_PAYFORM_URL`, `PRODAMUS_SECRET_KEY` | Параметры приёма платежей, проверки подписи `ResultURL`, сверки `OpStateExt` и legacy-флаги |
| Почта (SMTP) | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Отправка писем восстановления пароля и тестовых уведомлений |
| Telegram | `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME`, `TELEGRAM_ADMIN_CHAT_ID`, `TELEGRAM_WEBHOOK_SECRET`, `TELEGRAM_API_BASE` | Login Widget, бот восстановления `@medlectures_auth_bot`, защита webhook и прокси-база API |
| VK ID | `VK_APP_ID`, `VK_APP_SECRET` | Авторизация студентов через VK ID OAuth |
| Резервное копирование | `BACKUP_REMOTE_TARGET`, `BACKUP_REMOTE_SYNC_CMD` | Удалённый `rclone`-репозиторий (например `yadisk:medlectures-backups`) и индикатор в админке |

---

## Документация передачи проекта

- [`DEPLOY_AND_BACKUP.md`](./DEPLOY_AND_BACKUP.md) — пошаговая инструкция по сборке с нуля, настройке VPS (Node.js 22, PM2, Nginx, Certbot), интеграций, безопасному обновлению, резервному копированию и восстановлению (Договор п. 5.1(в), Прил. № 1 п. А.8).
- [`DEPENDENCIES_AND_LICENSES.md`](./DEPENDENCIES_AND_LICENSES.md) — полный перечень прямых и транзитивных зависимостей и их лицензий по `package.json` и `package-lock.json` (Прил. № 1 п. А.9, п. 4.2(е), п. 7.1(г)).
- [`AI_TOOLS_DISCLOSURE.md`](./AI_TOOLS_DISCLOSURE.md) — перечень использованных ИИ-инструментов и моделей, характер использования и условия прав (Прил. № 1 п. А.10, п. 4.2(е), п. 7.1(г)).
- [`CONTRACT_COMPLIANCE_MATRIX.md`](./CONTRACT_COMPLIANCE_MATRIX.md) — детальная матрица соответствия пунктам Договора (§4.1–§7.1 и Приложение № 1 А/Б/В) с разделением на технические и организационно-правовые действия.
