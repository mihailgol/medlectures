# Инструкция по развёртыванию, обновлению, резервному копированию и восстановлению (`DEPLOY_AND_BACKUP.md`)

Документ подготовлен в соответствии с **п. 5.1(в)** и **Приложением № 1 (п. А.8)** Договора об отчуждении исключительного права на программу для ЭВМ (`MedLectures` / `medlectures.ru`).

> **Безопасность:** ни один реальный пароль, токен, приватный ключ или персональные данные пользователей не хранятся в данном документе. Конкретные значения передаются Приобретателю по защищённому каналу в файле `.env` (см. `.env.example`).

---

## Содержание

1. [Чистая сборка и запуск «с нуля»](#1-чистая-сборка-и-запуск-с-нуля)
2. [Настройка боевого VPS с нуля (Node.js 22, PM2, Nginx, Certbot)](#2-настройка-боевого-vps-с-нуля)
3. [Настройка внешних интеграций](#3-настройка-внешних-интеграций)
4. [Безопасное обновление продакшена без потери данных](#4-безопасное-обновление-продакшена-без-потери-данных)
5. [Автоматическое резервное копирование (`scripts/backup.sh` и `rclone`)](#5-автоматическое-резервное-копирование)
6. [Проверка целостности и восстановление из резервной копии](#6-проверка-целостности-и-восстановление-из-резервной-копии)

---

## 1. Чистая сборка и запуск «с нуля»

Инструкция воспроизводится в любой чистой среде (Linux/macOS, Node.js 22 LTS) без опоры на неучтённые локальные файлы:

1. **Получите исходный код** (клонирование git-репозитория или распаковка `git bundle` / архива):
   ```bash
   git clone <REPO_URL> medlectures
   cd medlectures
   # или из переданного git bundle:
   # git clone medlectures.bundle medlectures && cd medlectures
   ```
2. **Установите зафиксированные зависимости:**
   ```bash
   npm ci
   ```
3. **Создайте и заполните файл `.env` на основе `.env.example`:**
   ```bash
   cp .env.example .env
   chmod 600 .env
   ```
   Обязательно задайте минимум:
   - `NODE_ENV=production`
   - `PORT=4000`
   - `ADMIN_PASSWORD=<надёжный случайный пароль>`
   - ключи интеграций (Robokassa, Telegram, VK ID, SMTP) — см. раздел 3.
4. **Подготовьте каталоги данных (если используется перенос со старого сервера):**
   - База курсов `server/data/database.json` и настройки `server/data/settings.json` входят в репозиторий.
   - Пользовательские базы (`users.json`, `finance.json`, `consents.json`, `annotations.json`, `analytics_snapshots.json`, `audit_log.json`, `robokassa_callbacks.json`) и загруженные материалы (`server/uploads/*`) переносятся из резервной копии (см. раздел 6).
   - Для чистого изолированного стенда без продакшн-данных сервер автоматически инициализирует пустые коллекции при первом запуске; пути можно переопределить через `MEDLECTURES_DATA_DIR`, `MEDLECTURES_UPLOADS_DIR`, `MEDLECTURES_BACKUPS_DIR`.
5. **Выполните полную сборку фронтенда и серверного бандла:**
   ```bash
   npm run build
   ```
   Команда последовательно выполняет:
   - `tsc` — проверку типов TypeScript;
   - `vite build` — сборку SPA в `dist/` и копирование `public/` (включая `public/robots.txt` и статические юридические страницы);
   - `npm run build:server` — сборку `server/server.ts` в `server/server.js` через `esbuild` (`--bundle --platform=node --format=esm --packages=external --minify`).
6. **Запустите production-сервер:**
   ```bash
   npm run start:prod
   # эквивалентно: node server/server.js
   ```
7. **Проверьте базовый ответ сервера:**
   ```bash
   curl -s http://127.0.0.1:4000/api/health
   # Ожидается: {"status":"ok","disciplinesCount":...,"usersCount":...,"totalLectures":...}
   ```

---

## 2. Настройка боевого VPS с нуля

Рекомендуемая целевая среда: **Ubuntu 24.04 LTS** (используемая конфигурация на Timeweb Cloud), минимум 1–2 vCPU, 2 ГБ RAM, открытые порты TCP `22`, `80`, `443`.

### 2.1 Установка системных пакетов

```bash
sudo apt-get update && sudo apt-get install -y curl git nginx certbot python3-certbot-nginx rclone tar gzip
```

Установка **Node.js 22 LTS** и **PM2**:

```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs
node -v   # v22.x.x
npm -v

sudo npm install -g pm2
```

### 2.2 Размещение проекта и права доступа

1. Разместите репозиторий в `/var/www/medlectures` и создайте каталог бэкапов:
   ```bash
   sudo mkdir -p /var/www/medlectures /var/backups/medlectures
   ```
2. Установите зависимости, настройте `.env` (`chmod 600 /var/www/medlectures/.env`) и выполните сборку:
   ```bash
   cd /var/www/medlectures
   npm ci
   npm run build
   ```
3. **Важно про права чтения логов Nginx для аналитики:**
   Файлы `/var/log/nginx/access.log*` принадлежат `www-data:adm` с правами `0640`.
   - Если PM2 запускается от `root`, доступ к логам имеется автоматически.
   - Если PM2 запускается от выделенного непривилегированного пользователя (например, `medlectures`), **обязательно** добавьте этого пользователя в группу `adm`:
     ```bash
     sudo usermod -aG adm medlectures
     ```
     Без группы `adm` парсер аналитики в `server/server.js` получит `EACCES` при чтении `/var/log/nginx/access.log*`.

### 2.3 Запуск через PM2 и автозагрузка

```bash
cd /var/www/medlectures
pm2 start server/server.js --name medlectures
pm2 save
pm2 startup systemd
# Выполните команду `sudo env PATH=...`, которую выведет `pm2 startup`
```

Полезные команды управления:
- Статус и память: `pm2 status`, `pm2 show medlectures`
- Логи в реальном времени: `pm2 logs medlectures --lines 100`
- Перезапуск с перечитыванием `.env`: `pm2 restart medlectures --update-env`

### 2.4 Настройка Nginx (`nginx/medlectures.conf`)

Готовый эталонный конфиг находится в репозитории: [`nginx/medlectures.conf`](./nginx/medlectures.conf).

1. Скопируйте конфиг и включите его через симлинк (убедитесь, что `sites-enabled/default` — именно симлинк на `sites-available/default`, а не расходящаяся копия файла):
   ```bash
   sudo cp /var/www/medlectures/nginx/medlectures.conf /etc/nginx/sites-available/default
   sudo ln -sf /etc/nginx/sites-available/default /etc/nginx/sites-enabled/default
   ```
2. Если домен переносится на новый IP:
   - Обновите A-записи DNS для `medlectures.ru` и `www.medlectures.ru` на IP нового сервера.
   - В строке `server_name` блока `listen 80` файла `/etc/nginx/sites-available/default` при необходимости обновите IP сервера.
3. Проверьте синтаксис и перезагрузите Nginx:
   ```bash
   sudo nginx -t && sudo systemctl reload nginx
   ```

**Критические правила конфигурации `nginx/medlectures.conf`:**
- Никогда не добавляйте модификатор `^~` к `location /uploads/` или `location /materials/` — иначе регулярное выражение `location ~* ^/(uploads|materials)/.*\.(pdf|docx?|doc|zip|html)$` перестанет срабатывать и файлы отдадутся в обход Express `protectPdfAccess`.
- Исключение без авторизации настроено строго по точному URI `location = /materials/public_offer_medlectures.pdf`.
- Несуществующие пути внутри `/uploads/` и `/materials/` отдают `=404`, а не `index.html`.
- `/robots.txt` отдаётся напрямую из `dist/robots.txt`.
- В дочерних `location` с собственными `add_header` (например `Cache-Control`) продублированы заголовки безопасности (`Strict-Transport-Security`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`), так как в Nginx директива `add_header` на уровне `location` отменяет наследование `add_header` уровня `server`.

### 2.5 Выпуск и автопродление TLS-сертификатов (Certbot)

При первичной настройке на новом сервере (до активации путей `/etc/letsencrypt/live/medlectures.ru/` в Nginx) выпустите сертификат:

```bash
sudo certbot --nginx -d medlectures.ru -d www.medlectures.ru
```

После выпуска убедитесь, что конфигурация в `/etc/nginx/sites-available/default` соответствует [`nginx/medlectures.conf`](./nginx/medlectures.conf) и проверьте автоматическое продление:

```bash
sudo certbot renew --dry-run
```

---

## 3. Настройка внешних интеграций

### 3.1 Платёжный шлюз Robokassa и чеки СМЗ («Мой налог»)

1. В `.env` задайте:
   ```env
   ACTIVE_PAYMENT_GATEWAY=robokassa
   ROBOKASSA_MERCHANT_LOGIN=<идентификатор_магазина>
   ROBOKASSA_PASSWORD_1=<Пароль_1_из_кабинета>
   ROBOKASSA_PASSWORD_2=<Пароль_2_из_кабинета>
   ROBOKASSA_PASSWORD_3=<Пароль_3_для_OpStateExt_сверки>
   ROBOKASSA_IS_TEST=false
   ```
   Оставьте `PRODAMUS_PAYFORM_URL=` и `PRODAMUS_SECRET_KEY=` пустыми (legacy-шлюз заблокирован в fail-closed режиме `403`, пока явно не включён).
2. В личном кабинете Robokassa («Технические настройки» магазина) укажите:
   - **Алгоритм расчёта хеша:** `MD5` (сервер при проверке `ResultURL` также принимает `SHA256`);
   - **ResultURL:** `https://medlectures.ru/api/payments/robokassa/result` (метод `POST`);
   - **SuccessURL:** `https://medlectures.ru/payment/success`;
   - **FailURL:** `https://medlectures.ru/payment/failed`.
3. **Фискализация СМЗ (Робочеки):**
   - Сервер автоматически формирует JSON-параметр `Receipt` (включая позицию тарифа и `"tax": "none"`) в `POST /api/payments/create` и включает его в подпись `Password_1`.
   - При получении `ResultURL` сервер валидирует подпись по `Password_2`, сумму тарифа (`890` / `1790` / `2990` ₽), идемпотентность по `InvId`, активирует Pro-подписку и записывает операцию в `finance.json`.
   - Сверка с приложением ФНС «Мой налог» (`myTaxInputAmount`) и фиксация выводов средств выполняются в админ-панели («Аналитика» → «Финансы»), включая импорт CSV-выписки Robokassa и запрос статуса через `OpStateExt`.

### 3.2 Telegram-бот (`@medlectures_auth_bot`), Login Widget и алерты

1. **Передача/настройка бота в `@BotFather`:**
   - Выполните `/setdomain` для бота и укажите `medlectures.ru`.
   - Заполните в `.env`:
     ```env
     TELEGRAM_BOT_TOKEN=<токен_бота>
     TELEGRAM_BOT_USERNAME=medlectures_auth_bot
     TELEGRAM_ADMIN_CHAT_ID=<chat_id_владельца>
     TELEGRAM_WEBHOOK_SECRET=<случайный_секрет_32+_символа>
     TELEGRAM_API_BASE=https://api.telegram.org
     ```
2. **Обязательная регистрация webhook с `secret_token`:**
   Эндпоинт `POST /api/telegram/webhook` работает в fail-closed режиме: требует непустой `TELEGRAM_WEBHOOK_SECRET` в `.env` и совпадения заголовка `X-Telegram-Bot-Api-Secret-Token` (иначе отвечает `503` или `401`). Зарегистрируйте webhook командой:
   ```bash
   curl -sS -X POST "https://api.telegram.org/bot<TELEGRAM_BOT_TOKEN>/setWebhook" \
     -d "url=https://medlectures.ru/api/telegram/webhook" \
     -d "secret_token=<TELEGRAM_WEBHOOK_SECRET>"
   ```
   Для проверки статуса webhook:
   ```bash
   curl -sS "https://api.telegram.org/bot<TELEGRAM_BOT_TOKEN>/getWebhookInfo"
   ```
3. **Исходящие уведомления с российского VPS (`TELEGRAM_API_BASE`):**
   На части российских VPS исходящие запросы к `https://api.telegram.org` могут обрываться по таймауту (`[Telegram Alert Error] fetch failed`), что влияет **только** на исходящие уведомления администратору (Login Widget и входящий webhook работают штатно). При необходимости поднимите прокси-релей (например, Cloudflare Worker) и задайте в `.env`:
   ```env
   TELEGRAM_API_BASE=https://<your-worker-subdomain>.workers.dev
   ```
   После изменения выполните `pm2 restart medlectures --update-env`.

### 3.3 VK ID OAuth

1. В кабинете VK ID / VK Developers передайте владение приложением Приобретателю или создайте новое приложение.
2. В настройках приложения укажите доверенный домен `medlectures.ru` и Redirect URI `https://medlectures.ru`.
3. Задайте в `.env`:
   ```env
   VK_APP_ID=<ID_приложения>
   VK_APP_SECRET=<Защищённый_ключ>
   ```
4. Проверьте через публичный статус:
   ```bash
   curl -s https://medlectures.ru/api/auth/oauth-config
   # Ожидается: telegram.configured: true, vk.configured: true (секреты не раскрываются)
   ```

### 3.4 Почта (Beget SMTP / транзакционные письма)

1. Задайте в `.env` параметры почтового ящика (например, на домене `medlectures.ru` через SMTP Beget):
   ```env
   SMTP_HOST=smtp.beget.com
   SMTP_PORT=465
   SMTP_USER=support@medlectures.ru
   SMTP_PASS=<пароль_ящика>
   SMTP_FROM=MedLectures <support@medlectures.ru>
   ```
2. Убедитесь, что на VPS открыт исходящий порт `465` (или `587`).
3. После перезапуска PM2 проверьте отправку через админ-панель или `POST /api/admin/send-test-email` (с токеном администратора и явным `{"to":"<email>"}`).

---

## 4. Безопасное обновление продакшена без потери данных

> **Запрещено** при деплое перезаписывать рабочие каталоги `/var/www/medlectures/server/data/` (кроме согласованных обновлений `database.json`/`settings.json`) и `/var/www/medlectures/server/uploads/`, а также `.env`.

Последовательность безопасного обновления:

1. **Обязательный пре-деплойный бэкап на VPS:**
   ```bash
   sudo /var/www/medlectures/scripts/backup.sh
   # или быстрый снимок данных + текущего кода:
   TS=$(date +%Y%m%d_%H%M%S)
   tar -czf "/var/backups/medlectures/pre_deploy_${TS}.tar.gz" \
     -C /var/www/medlectures server/data dist package.json server/server.js
   gzip -t "/var/backups/medlectures/pre_deploy_${TS}.tar.gz"
   ```
2. **Локальная или серверная сборка новой версии:**
   ```bash
   npm ci
   npm test
   npm run build
   ```
   В результате обновляются `dist/` и `server/server.js` (при этом `server/data/` и `server/uploads/` не перезаписываются).
3. **Синхронизация кода на VPS** (без удаления `server/data`, `server/uploads`, `.env`):
   - При git-деплое: `git pull --ff-only` (так как runtime-файлы исключены в `.gitignore`), `npm ci`, `npm run build`.
   - При `rsync`-деплое с локальной машины: синхронизируются `dist/`, `public/`, `package.json`, `package-lock.json`, `scripts/`, `nginx/`, `server/server.js` — с обязательным `--exclude='server/data/' --exclude='server/uploads/' --exclude='.env'`.
4. **Обновление Nginx (если менялся `nginx/medlectures.conf`):**
   ```bash
   sudo nginx -t && sudo systemctl reload nginx
   ```
5. **Перезапуск PM2 без простоя:**
   ```bash
   pm2 reload medlectures --update-env || pm2 restart medlectures --update-env
   ```
6. **Контрольная проверка (smoke check):**
   ```bash
   curl -fsS https://medlectures.ru/api/health
   curl -fsS https://medlectures.ru/api/catalog/stats
   curl -s -o /dev/null -w "%{http_code}\n" https://medlectures.ru/uploads/nonexistent.pdf   # ожидается 403/404, не 200
   curl -s -o /dev/null -w "%{http_code}\n" https://medlectures.ru/materials/public_offer_medlectures.pdf # ожидается 200
   ```

---

## 5. Автоматическое резервное копирование

Резервное копирование реализовано в двух уровнях:

### 5.1 Ночной cron-скрипт `scripts/backup.sh`

Скрипт [`scripts/backup.sh`](./scripts/backup.sh) запускается по cron ежедневно в `03:00`:

```cron
0 3 * * * /var/www/medlectures/scripts/backup.sh >> /var/log/medlectures-backup.log 2>&1
```

Что делает `scripts/backup.sh`:
1. Поддерживает переопределение путей через переменные окружения:
   - `MEDLECTURES_APP_DIR` (по умолчанию `/var/www/medlectures`)
   - `MEDLECTURES_BACKUPS_DIR` (по умолчанию `/var/backups/medlectures`)
   - `MEDLECTURES_DATA_DIR` (по умолчанию `${APP_DIR}/server/data`)
   - `MEDLECTURES_UPLOADS_DIR` (по умолчанию `${APP_DIR}/server/uploads`)
2. Создаёт полный архив `medlectures_backup_YYYY-MM-DD_HH-MM-SS.tar.gz`, включающий:
   - `server/data/` (все JSON-базы);
   - `server/uploads/` (все загруженные PDF);
   - `.env` (если присутствует);
   - `/etc/nginx/sites-enabled/default` (сохраняется как `nginx_default.conf`, если файл читаем).
3. Удаляет локальные архивы `medlectures_backup_*.tar.gz` старше **14 дней** (`-mtime +14`).
4. Если задана переменная `BACKUP_REMOTE_TARGET` (например, `yadisk:medlectures-backups` или S3-remote `s3:medlectures-backups`) и установлен `rclone`:
   - собирает компактный архив `medlectures_data_<TS>.tar.gz` (`server/data` + `.env` + `nginx_default.conf`) и копирует его в `${BACKUP_REMOTE_TARGET}/daily/`;
   - синхронизирует PDF-файлы `server/uploads/` в `${BACKUP_REMOTE_TARGET}/uploads/` с `--ignore-existing`;
   - использует устойчивые флаги WebDAV/облака:
     `--disable-http2 --tpslimit 2 --transfers 1 --timeout 600s --contimeout 30s --retries 3 --low-level-retries 5`;
   - при сбое внешней сети выводит предупреждение и ставит `remoteSyncStatus="warning"`, **не прерывая** локальное сохранение и обновление статуса.
5. Атомарно обновляет `backup_status.json` в `DATA_DIR` (через `.tmp.<ts>_<hex>` + `renameSync`), чтобы дашборд в `/admin` показывал актуальное время и статус последнего cron-бэкапа.

### 5.2 Встроенные эндпоинты бэкапов в админ-панели

В `server/server.ts` и `server/analytics_helpers.ts` также доступны:
- `GET /api/admin/backups/status` — статус последнего бэкапа, проверки восстановления, флаг `remoteConfigured` (читает `BACKUP_REMOTE_SYNC_CMD || BACKUP_REMOTE_TARGET`) и список до 20 архивов;
- `POST /api/admin/backups/run` — ручной запуск `createArchiveBackup` + `verifyBackupRestoreIntegrity`;
- `POST /api/admin/backups/verify` — проверка последнего `.tar.gz` архива;
- `GET /api/admin/backups/download/:filename` — скачивание архива администратором;
- `GET /api/admin/backup/full` — потоковая выгрузка архива базы данных и загрузок.

### 5.3 Настройка off-site `rclone` на аккаунт Приобретателя

При передаче проекта Приобретатель должен заменить remote на собственное облако (Яндекс.Диск или S3, например Selectel / Timeweb S3 / Yandex Object Storage):

```bash
rclone config
# Настройте remote (например, s3_medlectures или yadisk_owner)
```

Затем укажите в `/var/www/medlectures/.env`:
```env
BACKUP_REMOTE_TARGET=s3_medlectures:medlectures-backups
BACKUP_REMOTE_SYNC_CMD=rclone
```
И проверьте вручную:
```bash
sudo /var/www/medlectures/scripts/backup.sh
tail -n 30 /var/log/medlectures-backup.log
```

---

## 6. Проверка целостности и восстановление из резервной копии

### 6.1 Изолированная проверка восстановления (без риска для продакшена)

Используется для регулярного аудита бэкапов и при приёмке по **п. 4.2(в)** Договора:

1. **Проверьте целостность `.tar.gz` потока и перечень файлов:**
   ```bash
   ARCHIVE="/var/backups/medlectures/<имя_архива>.tar.gz"
   gzip -t "$ARCHIVE"
   tar -tzf "$ARCHIVE" | head -n 30
   ```
2. **Распакуйте во временный изолированный каталог:**
   ```bash
   RESTORE_TMP=$(mktemp -d)
   tar -xzf "$ARCHIVE" -C "$RESTORE_TMP"
   ```
3. **Проверьте валидность JSON и совпадение количества записей:**
   ```bash
   node -e '
     const fs = require("fs");
     const path = require("path");
     const dir = path.join(process.argv[1], "data");
     const u = JSON.parse(fs.readFileSync(path.join(dir, "users.json"), "utf8"));
     const f = JSON.parse(fs.readFileSync(path.join(dir, "finance.json"), "utf8"));
     const d = JSON.parse(fs.readFileSync(path.join(dir, "database.json"), "utf8"));
     const c = JSON.parse(fs.readFileSync(path.join(dir, "consents.json"), "utf8"));
     const a = JSON.parse(fs.readFileSync(path.join(dir, "annotations.json"), "utf8"));
     console.log({
       users: u.length,
       operations: (f.operations || []).length,
       disciplines: d.length,
       consents: c.length,
       annotations: a.length
     });
   ' "$RESTORE_TMP"
   ```
4. **Запустите изолированный экземпляр сервера поверх восстановленных данных:**
   ```bash
   MEDLECTURES_DATA_DIR="$RESTORE_TMP/data" \
   MEDLECTURES_UPLOADS_DIR="$RESTORE_TMP/uploads" \
   MEDLECTURES_BACKUPS_DIR="$RESTORE_TMP/backups" \
   PORT=4199 NODE_ENV=production \
   node /var/www/medlectures/server/server.js &
   PROBE_PID=$!
   sleep 2
   curl -fsS http://127.0.0.1:4199/api/health
   kill $PROBE_PID
   rm -rf "$RESTORE_TMP"
   ```
   Также встроенная функция `verifyBackupRestoreIntegrity` (`server/analytics_helpers.ts`) автоматизирует эту проверку при вызове `POST /api/admin/backups/verify`.

### 6.2 Полное аварийное восстановление продакшена

Выполняется при переносе на новый VPS или откате после инцидента:

1. **Остановите приложение** во избежание гонок записи на диск:
   ```bash
   pm2 stop medlectures
   ```
2. **Сделайте страховочную копию текущего состояния** (если сервер доступен):
   ```bash
   TS=$(date +%Y%m%d_%H%M%S)
   tar -czf "/var/backups/medlectures/before_restore_${TS}.tar.gz" \
     -C /var/www/medlectures/server data uploads
   ```
3. **Распакуйте архив во временную директорию и проверьте целостность:**
   ```bash
   ARCHIVE="/var/backups/medlectures/medlectures_backup_YYYY-MM-DD_HH-MM-SS.tar.gz"
   gzip -t "$ARCHIVE"
   RESTORE_TMP=$(mktemp -d)
   tar -xzf "$ARCHIVE" -C "$RESTORE_TMP"
   ```
4. **Перенесите данные, загрузки и конфиги на целевые пути:**
   ```bash
   # Восстановление server/data и server/uploads
   rm -rf /var/www/medlectures/server/data.old /var/www/medlectures/server/uploads.old
   mv /var/www/medlectures/server/data /var/www/medlectures/server/data.old
   mv /var/www/medlectures/server/uploads /var/www/medlectures/server/uploads.old
   mv "$RESTORE_TMP/data" /var/www/medlectures/server/data
   mv "$RESTORE_TMP/uploads" /var/www/medlectures/server/uploads

   # При необходимости восстановите .env и конфиг Nginx (только если перенос на чистый VPS)
   if [ -f "$RESTORE_TMP/.env" ] && [ ! -f /var/www/medlectures/.env ]; then
     mv "$RESTORE_TMP/.env" /var/www/medlectures/.env
     chmod 600 /var/www/medlectures/.env
   fi
   ```
5. **Запустите сервис и проверьте восстановление:**
   ```bash
   pm2 start medlectures --update-env
   curl -fsS http://127.0.0.1:4000/api/health
   curl -fsS https://medlectures.ru/api/catalog/stats
   ```
6. После подтверждения корректной работы удалите временные каталоги (`rm -rf "$RESTORE_TMP" /var/www/medlectures/server/data.old /var/www/medlectures/server/uploads.old`).
