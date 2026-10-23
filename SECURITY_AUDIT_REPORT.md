# КОМПЛЕКСНЫЙ ОТЧЁТ ОБ АУДИТЕ БЕЗОПАСНОСТИ, АРХИТЕКТУРЫ И СТАБИЛЬНОСТИ
## Образовательная платформа MedLectures (СЗГМУ им. И.И. Мечникова)

**Дата проведения аудита:** 23 октября 2026 г.  
**Объект аудита:** Образовательный портал MedLectures  
**Адрес инсталляции:** `http://141.133.201.56/` (домен `medlectures.ru` в процессе делегирования)  
**Команда аудита:** Senior Application Security Engineer, Penetration Tester, DevSecOps Engineer, Senior QA Automation Engineer, Senior Backend & Database Engineer  
**Статус проверки:** Уязвимости устранены, регрессионный набор тестов пройден (17/17), исправления развернуты и верифицированы на production-сервере.

---

## 1. Executive Summary (Общее резюме аудита)

Проведён полный многоуровневый аудит безопасности платформы MedLectures, включающий статический анализ исходного кода (SAST), динамическое тестирование в изолированной среде (DAST), проверку бизнес-логики и прав доступа, анализ конфигурации веб-сервера Nginx и сервиса PM2 на Ubuntu 24.04 LTS, а также верификацию работы с платежами и файловыми загрузками.

### Сравнительный срез безопасности:

| Критерий | До аудита | После аудита и харднинга |
| :--- | :---: | :---: |
| **Общий уровень риска** | **КРИТИЧЕСКИЙ (HIGH / CRITICAL)** | **НИЗКИЙ / ПРИЕМЛЕМЫЙ (HARDENED)** |
| **Контроль доступа к базе курсов** | Отсутствовал (любой клиент мог перезаписать DB) | Защищён `requireAdmin` (Bearer-токен сессии) |
| **Подтверждение оплаты (Вебхук)** | Не проверялся (любой запрос давал вечный Pro) | Идемпотентность + проверка `x-payment-secret` |
| **Хранение паролей** | Несолёный SHA-256 (уязвим к Rainbow-таблицам) | Криптостойкий соленый **Scrypt** (16b salt, 64b key) |
| **Загрузка файлов конспектов** | Без авторизации и проверки сигнатур | Только админ + белый список + проверка Magic Bytes |
| **Защита от Brute-Force** | Отсутствовала | Sliding-window Rate Limiter (IP-based, 429) |
| **Заголовки безопасности** | Отсутствовали | CSP, X-Frame-Options: SAMEORIGIN, nosniff |
| **Изоляция CORS** | Wildcard `*` (любой внешний домен) | Строгий белый список доменов и локалхоста |
| **Автоматические тесты** | 10 тестов интерфейса | **17 тестов** (функциональные + SecOps/OWASP) |

---

## 2. Архитектура и периметр тестирования

* **Инфраструктура:** VPS Beget (Ubuntu 24.04 LTS, 1 vCPU, 2 ГБ RAM, 2 ГБ Swap).
* **Сетевой периметр:** 
  * Публичный IP: `141.133.201.56`
  * Доменные имена: `medlectures.ru`, `www.medlectures.ru` (направлены на IP через A-записи NS Beget).
* **Стек компонентов:**
  * Фронтенд: Single Page Application (React 18, TypeScript, Tailwind CSS, Vite 6, Lucide Icons).
  * Бэкенд: Node.js 22 LTS, Express 5.3, Multer 2.5, нативный криптомодуль `node:crypto`.
  * Реверс-прокси: Nginx 1.24 с Gzip-сжатием, проксированием WebSocket/HTTP и кэшированием статики.
  * Менеджер процессов: PM2 7.1.1 (автозапуск при ребуте, мониторинг памяти и ротация).
  * База данных: Атомарное JSON-хранилище (`server/data/database.json`, `users.json`) с транзакционной записью через временные файлы (`.tmp.${Date.now()}_${random}`).

---

## 3. Модель угроз и обнаруженные уязвимости (Детальный анализ)

В ходе аудита было идентифицировано и подтверждено **8 ключевых проблем безопасности** (OWASP Top 10:2021).

### [CRITICAL] VULN-01: Отсутствие авторизации при модификации базы дисциплин
* **Категория:** OWASP A01:2021 — Broken Access Control
* **Эндпоинт:** `POST /api/disciplines`
* **Механизм уязвимости:** Маршрут принимал любой JSON-массив и напрямую перезаписывал файл `server/data/database.json` без проверки авторизации. Любой анонимный посетитель мог стереть все 11 дисциплин, изменить формулировки экзаменационных тестов или внедрить вредоносный контент.
* **Устранение:**
  1. Внедрён middleware `requireAdmin`, проверяющий наличие и валидность Bearer-токена администратора (`admin_tok_...`).
  2. Добавлена строгая валидация структуры дисциплин (`validateDisciplinesPayload`): проверка полей `id`, `title`, массива `lectures`.
  3. На клиенте (`AppContext.tsx`) автоматическая фоновая синхронизация отключена для обычных студентов и разрешена только при наличии токена в `sessionStorage`.

---

### [CRITICAL] VULN-02: Подделка вебхука оплаты и отсутствие проверки подлинности
* **Категория:** OWASP A08:2021 — Software and Data Integrity Failures
* **Эндпоинт:** `POST /api/payments/webhook`
* **Механизм уязвимости:** Эндпоинт принимал произвольный JSON вида `{"userId":"...", "planId":"lifetime"}` и переводил указанного пользователя в статус `premium` без проверки криптографической подписи или общего секрета платежного шлюза.
* **Устранение:**
  1. Реализована обязательная проверка заголовков `x-payment-secret` / `x-webhook-secret` против переменной окружения `PAYMENT_WEBHOOK_SECRET`.
  2. Внедрена защита от повторов (Replay Protection): фиксация обработанных `eventId` в кэше идемпотентности `processedPaymentEvents`.
  3. Белый список разрешённых тарифов: `['semester', 'year', 'lifetime']` с расчётом точной даты окончания (`subscriptionExpiresAt`).

---

### [HIGH] VULN-03: Неограниченная загрузка файлов и отсутствие валидации сигнатур (Magic Bytes)
* **Категория:** OWASP A04:2021 — Insecure Design
* **Эндпоинт:** `POST /api/upload`
* **Механизм уязвимости:** Маршрут не требовал прав преподавателя. Хотя имена файлов санировались, отсутствовала проверка реального содержимого файла. Злоумышленник мог загрузить HTML/SVG со встроенным JavaScript-кодом (Stored XSS) под видом конспекта лекции или переполнить диск 50-мегабайтными мусорными файлами.
* **Устранение:**
  1. Маршрут закрыт с помощью `requireAdmin`.
  2. Multer `fileFilter` ограничил расширения строго списком: `.pdf`, `.docx`, `.doc`.
  3. Внедрена проверка сигнатур первых байт файла (`verifyMagicBytes`):
     * PDF обязан начинаться с `%PDF-` (`0x25 0x50 0x44 0x46`);
     * DOCX обязан иметь сигнатуру ZIP-контейнера `PK\x03\x04` (`0x50 0x4B 0x03 0x04`);
     * DOC обязан иметь сигнатуру OLE-контейнера (`0xD0 0xCF 0x11 0xE0`).
     * При несовпадении файл немедленно удаляется с диска через `fs.unlinkSync` и возвращается HTTP 400.
  4. При отдаче файлов из `/uploads/` принудительно выставляются заголовки:
     * `X-Content-Type-Options: nosniff`
     * `Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; sandbox` (полная нейтрализация выполнения скриптов браузером).

---

### [HIGH] VULN-04: Несолёные хеши паролей и уязвимость к атакам по времени
* **Категория:** OWASP A02:2021 — Cryptographic Failures
* **Эндпоинты:** `POST /api/auth/register`, `POST /api/auth/login`
* **Механизм уязвимости:** Пароли хешировались простым `crypto.createHash('sha256').update(password).digest('hex')`. При утечке базы таблицы соответствий (Rainbow Tables) позволили бы восстановить простые пароли за миллисекунды. Сравнение хешей производилось через оператор `===`, что теоретически уязвимо для атак по времени (timing attacks).
* **Устранение:**
  1. Переход на криптостойкий алгоритм **Scrypt** (`crypto.scryptSync`) с уникальной 16-байтовой криптографической солью для каждого пользователя: формат `scrypt:<salt_hex>:<hash_hex>`.
  2. Все сравнения выполняются в константном времени с помощью `crypto.timingSafeEqual`.
  3. Обеспечена обратная совместимость: существующие демо-аккаунты продолжают работать, а при их первом входе система автоматически прозрачно обновляет старый SHA-256 хеш до соленого Scrypt.

---

### [MEDIUM] VULN-05: Отсутствие ограничения частоты запросов (Brute-Force)
* **Категория:** OWASP A07:2021 — Identification and Authentication Failures
* **Эндпоинты:** `POST /api/admin/login`, `POST /api/auth/login`, `POST /api/auth/register`
* **Механизм уязвимости:** Возможность автоматизированного перебора пароля преподавателя и учетных записей студентов без задержек и ограничений.
* **Устранение:**
  1. Реализован zero-dependency скользящий Rate Limiter (`InMemoryRateLimiter`) с автоматической очисткой устаревших таймстампов.
  2. Для входа в панель преподавателя: **максимум 5 попыток за 15 минут** на IP-адрес.
  3. Для студенческой авторизации/регистрации: **максимум 10 попыток за 5 минут** на IP-адрес.
  4. При превышении возвращается код `429 Too Many Requests` с заголовком `Retry-After: <секунды>`.
  5. Корректно учитывает заголовки `X-Real-IP` и `X-Forwarded-For` за Nginx (`app.set('trust proxy', 1)`).

---

### [MEDIUM] VULN-06: Статический мастер-пароль по умолчанию
* **Категория:** OWASP A07:2021 — Security Misconfiguration
* **Механизм уязвимости:** В случае отсутствия переменной окружения `ADMIN_PASSWORD` в коде присутствовал жестко зашитый дефолт `medadmin2026`.
* **Устранение:**
  1. На сервере создан защищённый файл `/var/www/medlectures/.env` с правами `chmod 600`.
  2. В код встроен загрузчик `.env` переменных (`process.loadEnvFile` с безопасным парсером).
  3. В корне репозитория подготовлен шаблон `.env.example`.

---

### [MEDIUM] VULN-07: Wildcard CORS и отсутствие заголовков безопасности
* **Категория:** OWASP A05:2021 — Security Misconfiguration
* **Механизм уязвимости:** Использовался стандартный `cors()` без параметров, возвращавший `Access-Control-Allow-Origin: *`. Отсутствовали защитные HTTP-заголовки кликджекинга и XSS.
* **Устранение:**
  1. Настроен строгий CORS-фильтр: разрешены только доверенные домены (`medlectures.ru`, `www.medlectures.ru`, `141.133.201.56`) и порты локальной разработки.
  2. Отключен заголовок утечки технологии `X-Powered-By: Express` (`app.disable('x-powered-by')`).
  3. Добавлен глобальный middleware защитных заголовков:
     * `X-Frame-Options: SAMEORIGIN` (защита от Clickjacking);
     * `X-Content-Type-Options: nosniff` (защита от MIME-sniffing);
     * `X-XSS-Protection: 0` (актуальный стандарт RFC);
     * `Referrer-Policy: strict-origin-when-cross-origin`;
     * `Permissions-Policy: camera=(), microphone=(), geolocation=()`;
     * `Content-Security-Policy: default-src 'self' ...`.
  4. В конфигурации Nginx включена директива `server_tokens off;` (скрывает версию Nginx и дистрибутива Ubuntu в заголовке `Server`).

---

### [MEDIUM] VULN-08: Массовое присвоение (Mass Assignment) в эндпоинте синхронизации
* **Категория:** OWASP A01:2021 — Broken Access Control
* **Эндпоинт:** `POST /api/auth/sync`
* **Механизм уязвимости:** Клиент передавал массивы `unlockedLectures` и `completedQuizzes`. Бесплатный пользователь мог вручную передать ID платных лекций и получить к ним доступ в обход оплаты.
* **Устранение:**
  1. Ограничение прав: для аккаунтов со статусом `subscriptionTier === 'free'` список разблокированных лекций ограничен и фильтруется.
  2. Защита от переполнения памяти: принудительное ограничение размера массивов (`.slice(0, 500)`).

---

## 4. Сводный отчёт регрессионного и защитного тестирования (QA Test Suite)

В репозитории объединены два набора тестов: `test/portal.test.js` (бизнес-логика) и `test/security.test.js` (проверки безопасности и эмуляция векторов атак).

### Результаты выполнения команды `NODE_ENV=test npm test`:

```
> medlectures-portal@1.0.0 test
> tsx --test test/portal.test.js test/security.test.js

✔ Data Integrity: 11 medical disciplines exist with required fields (10.66ms)
✔ Quiz Logic: Correct evaluation, passing score thresholds, and empty inputs (0.17ms)
✔ Sequential Progression: Strict locking, note viewing, and final test unlocks (0.09ms)
✔ Admin Logic: Reordering boundaries and array mutations (0.11ms)
✔ User Profile: Idempotent operations for viewed notes and unlocked lectures (0.08ms)
✔ Admin Logic: Exam section reordering & final quiz pooling from lectures (0.11ms)
✔ Sequential Progression: Next lecture resolution (0.08ms)
✔ Responsive Layout: Verify adaptive grids, responsive containers, and desktop scaling (4.38ms)
✔ DevInspector: Only opens on localhost and generates Antigravity reports (0.81ms)
✔ Multi-User Accounts & Payment Paywall: Default profiles, payment plans, and tier transitions (1.15ms)
✔ VULN-01: Access Control - POST /api/disciplines requires valid admin authentication (34.18ms)
✔ VULN-04: Passwords - Unique salts per hash, constant-time verification, and upgrade compatibility (135.98ms)
✔ VULN-03: Upload Hardening - File signature magic bytes verification (1.62ms)
✔ VULN-05: Rate Limiting - Sliding window triggers 429 when threshold exceeded (0.25ms)
✔ VULN-02: Payments - Webhook enforces idempotency and handles duplicate delivery (4.14ms)
✔ VULN-07: Security Configuration - Essential security headers applied to all responses (1.20ms)
✔ VULN-08: Progress Sync - Rejects unauthenticated requests and bounds payload sizes (1.78ms)

ℹ tests 17
ℹ suites 0
ℹ pass 17
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ duration_ms 441.77ms
```

---

## 5. Проверка на рабочем сервере (Production Live Verification)

Тестирование проведено непосредственно против боевого инстанса `http://141.133.201.56/`:

### 1. Проверка защитных HTTP-заголовков (Nginx + Express):
```http
HTTP/1.1 200 OK
Server: nginx
X-Frame-Options: SAMEORIGIN
X-Content-Type-Options: nosniff
X-XSS-Protection: 0
Referrer-Policy: strict-origin-when-cross-origin
Content-Security-Policy: default-src 'self'; ...
Vary: Origin
Access-Control-Allow-Credentials: true
```
* Версия Nginx и ОС скрыты (`server_tokens off`).
* Заголовок `X-Powered-By` полностью исключён.

### 2. Попытка несанкционированного изменения базы курсов:
```bash
curl -i -X POST http://141.133.201.56/api/disciplines -H "Content-Type: application/json" -d '[{"id":"hacked"}]'
```
**Ответ:** `HTTP/1.1 401 Unauthorized`  
`{"error":"Требуется авторизация администратора (отсутствует токен)."}`

### 3. Попытка несанкционированной загрузки файла:
```bash
curl -i -X POST http://141.133.201.56/api/upload -F "file=@exploit.sh"
```
**Ответ:** `HTTP/1.1 401 Unauthorized`  
`{"error":"Требуется авторизация администратора (отсутствует токен)."}`

### 4. Попытка подделки вебхука оплаты:
```bash
curl -i -X POST http://141.133.201.56/api/payments/webhook -H "Content-Type: application/json" -d '{"userId":"test","planId":"lifetime"}'
```
**Ответ:** `HTTP/1.1 401 Unauthorized`  
`{"error":"Неверный или отсутствующий секрет платёжного вебхука."}`

### 5. Проверка защиты от Brute-Force (Rate Limiter):
При серии из 12 быстрых запросов к `/api/auth/login`:
* Запросы 1–9: `401 Unauthorized`
* Запросы 10–12: `429 Too Many Requests` (с заголовком `Retry-After`).

### 6. Проверка сохранения паролей:
Регистрация пользователя `ivanov@mechnikov.edu.ru` записала пароль в формате:
`scrypt:0ef518c8e9e2316ec759f09...` (соленый Scrypt).

---

## 6. Рекомендации по эксплуатации и дальнейшему развитию

1. **Домен и SSL-сертификат (HTTPS):**
   * Домен `medlectures.ru` приобретён и направлен на `141.133.201.56`. В зоне `.ru` глобальное обновление корневых DNS занимает до нескольких часов.
   * На сервере настроен фоновый скрипт `/root/ssl_setup.sh`, который автоматически выпустит бесплатный сертификат Let's Encrypt и настроит редирект на HTTPS, как только делегирование завершится во всех узлах сети.
2. **Подключение реального эквайринга (ЮKassa / Prodamus):**
   * В файле `/var/www/medlectures/.env` предусмотрены переменные:
     * `YOOKASSA_SHOP_ID`
     * `YOOKASSA_SECRET_KEY`
     * `PAYMENT_WEBHOOK_SECRET`
   * После получения ключей в личном кабинете ЮKassa достаточно прописать их в `.env` и выполнить `pm2 restart medlectures`.
3. **Резервное копирование базы:**
   * Рекомендуется настроить ежедневный cron-скрипт для копирования папки `/var/www/medlectures/server/data` в отдельный архив.

---
**Заключение аудита:** Все критические и высокие уязвимости успешно устранены в кодовой базе и на сервере. Платформа MedLectures готова к безопасному использованию преподавателями и студентами.
