# MedLectures — Шаблон передачи доступов (Credentials Handover)

> ⚠️ **ВАЖНО:** Этот файл содержит только **шаблон с плейсхолдерами**.  
> Реальные значения передаются **лично / через защищённый канал** (1Password, Bitwarden, зашифрованный архив).  
> **НИКОГДА не заполняйте этот файл реальными паролями и не коммитьте в git.**

---

## 1. VPS / Сервер

| Параметр | Значение |
|---|---|
| Провайдер | Timeweb Cloud |
| IP | `177.177.212.51` |
| ОС | Ubuntu (Node.js v22) |
| SSH-пользователь | `root` |
| SSH-ключ продавца | `~/.ssh/id_ed25519` (нужно передать / сгенерировать новый) |
| Панель управления | https://timeweb.cloud (логин/пароль — передаются отдельно) |
| Путь к проекту | `/var/www/medlectures` |
| PM2-процесс | `medlectures` |

**Действия нового владельца:**
```bash
# 1. Добавить свой публичный ключ
ssh root@177.177.212.51 "echo 'ssh-ed25519 AAAA... your@email' >> ~/.ssh/authorized_keys"

# 2. Удалить старый ключ продавца (строка с arsenykozlov или MacBook-Pro-Arsenij)
ssh root@177.177.212.51 "nano ~/.ssh/authorized_keys"

# 3. Сменить ADMIN_PASSWORD в .env
ssh root@177.177.212.51 "nano /var/www/medlectures/.env"
pm2 restart medlectures
```

---

## 2. Домен

| Параметр | Значение |
|---|---|
| Домен | `medlectures.ru` |
| Регистратор | Timeweb |
| Логин в панели | `<PLACEHOLDER: логин Timeweb>` |
| Пароль | `<PLACEHOLDER: пароль Timeweb>` |
| DNS | A-запись → `177.177.212.51` |
| SSL | Let's Encrypt (certbot), автообновление |

---

## 3. Файл `.env` (переменные окружения)

Файл находится на VPS: `/var/www/medlectures/.env`  
Скопировать на новую машину: `scp root@177.177.212.51:/var/www/medlectures/.env ./`

Список всех переменных:

```dotenv
PORT=4000
NODE_ENV=production          # ОБЯЗАТЕЛЬНО production на проде!

# Админ-доступ к /admin
ADMIN_PASSWORD=<PLACEHOLDER>

# Robokassa — платёжный шлюз
ROBOKASSA_MERCHANT_LOGIN=<PLACEHOLDER>
ROBOKASSA_PASSWORD_1=<PLACEHOLDER>  # MD5-пароль 1 (для генерации подписи)
ROBOKASSA_PASSWORD_2=<PLACEHOLDER>  # MD5-пароль 2 (для ResultURL)
ROBOKASSA_PASSWORD_3=<PLACEHOLDER>  # Используется в тестах
ROBOKASSA_IS_TEST=false             # true только в тест-режиме
ACTIVE_PAYMENT_GATEWAY=robokassa

# Webhook-безопасность
PAYMENT_WEBHOOK_SECRET=<PLACEHOLDER>

# Telegram-бот для авторизации
TELEGRAM_BOT_TOKEN=<PLACEHOLDER>
TELEGRAM_BOT_USERNAME=medlectures_auth_bot
TELEGRAM_ADMIN_CHAT_ID=<PLACEHOLDER>  # Чат для алертов администратора

# VK OAuth
VK_APP_ID=<PLACEHOLDER>
VK_APP_SECRET=<PLACEHOLDER>

# SMTP для email-уведомлений
SMTP_HOST=smtp.beget.com
SMTP_PORT=465
SMTP_USER=support@medlectures.ru
SMTP_PASS=<PLACEHOLDER>
SMTP_FROM=support@medlectures.ru

# Бэкап на удалённое хранилище (опционально)
BACKUP_REMOTE_TARGET=<PLACEHOLDER: путь на Яндекс.Диск или S3>
BACKUP_REMOTE_SYNC_CMD=<PLACEHOLDER: команда синхронизации>
```

**После получения `.env`:**
1. Смените `ADMIN_PASSWORD` — зайдите в `/admin` со старым паролем, убедитесь что всё работает, потом поменяйте в `.env` и `pm2 restart medlectures`
2. Смените `ROBOKASSA_PASSWORD_1/2/3` — сначала в кабинете Robokassa, потом в `.env`

---

## 4. Robokassa

| Параметр | Значение |
|---|---|
| Кабинет | https://merchant.robokassa.ru |
| Логин магазина | `<PLACEHOLDER: ROBOKASSA_MERCHANT_LOGIN из .env>` |
| Пароль входа | `<PLACEHOLDER: пароль от кабинета>` |
| Тип | Самозанятый (Robocheki SMZ) |
| ИНН самозанятого | `780535095202` (Абасов М.М.) |
| ResultURL на VPS | `https://medlectures.ru/api/payment/result` |

**После передачи:** перепривязать магазин на ИНН нового владельца в кабинете Robokassa.

---

## 5. Telegram-бот

| Параметр | Значение |
|---|---|
| Bot username | `@medlectures_auth_bot` |
| Передача | Через @BotFather → `/mybots` → выбрать бота → `Transfer ownership` |
| Bot Token | `TELEGRAM_BOT_TOKEN` из `.env` (сменить после передачи через @BotFather) |
| Admin chat | `TELEGRAM_ADMIN_CHAT_ID` из `.env` |

**После передачи:**
```
# В @BotFather:
/mybots → @medlectures_auth_bot → Transfer ownership → @username_нового_владельца
# Новый токен обновить в .env на VPS
```

---

## 6. VK OAuth App

| Параметр | Значение |
|---|---|
| Кабинет | https://vk.com/apps → выбрать приложение |
| App ID | `VK_APP_ID` из `.env` |
| App Secret | `VK_APP_SECRET` из `.env` |
| Передача | Настройки приложения → Права → добавить нового администратора |

---

## 7. Email / SMTP

| Параметр | Значение |
|---|---|
| Адрес | `support@medlectures.ru` |
| Провайдер | Beget |
| SMTP | `smtp.beget.com:465` (SSL) |
| Логин | `support@medlectures.ru` |
| Пароль | `SMTP_PASS` из `.env` |
| Панель Beget | https://cp.beget.com (логин/пароль — передаются отдельно) |

---

## 8. GitHub репозиторий

| Параметр | Значение |
|---|---|
| URL | `https://github.com/mihailgol/medlectures` |
| Аккаунт владельца | `mihailgol` |
| Передача | Settings → Danger Zone → Transfer ownership |

---

## 9. Данные пользователей (JSON-файлы на VPS)

> ⚠️ Эти файлы содержат персональные данные (152-ФЗ). Передаются строго по договору.

| Файл | Содержимое |
|---|---|
| `/var/www/medlectures/server/data/users.json` | 99 пользователей (имена, Telegram ID, email) |
| `/var/www/medlectures/server/data/finance.json` | 36 платёжных операций |
| `/var/www/medlectures/server/data/consents.json` | Согласия на обработку ПД |
| `/var/www/medlectures/server/data/database.json` | Контент (лекции, тесты, дисциплины) |
| `/var/www/medlectures/server/data/annotations.json` | Аннотации пользователей |

Скопировать все данные с сервера:
```bash
mkdir medlectures_data_backup
scp -r root@177.177.212.51:/var/www/medlectures/server/data/ medlectures_data_backup/
```

---

## 10. Бэкапы

```bash
# Последний pre-deploy бэкап на VPS:
/var/backups/medlectures/pre_deploy_20261126.tar.gz  (25 MB)

# Восстановление из бэкапа:
cd /var/www/medlectures
tar xzf /var/backups/medlectures/pre_deploy_20261126.tar.gz --strip-components=1
pm2 restart medlectures

# Git bundle (альтернативный способ получить весь репозиторий):
# Файл: backups/medlectures_handover.bundle (в корне проекта)
git clone backups/medlectures_handover.bundle medlectures_from_bundle
```

---

## 11. Чеклист смены владельца

- [ ] Получить `.env` от продавца (лично / защищённый канал)
- [ ] Получить доступ к панели Timeweb (логин+пароль)
- [ ] Добавить свой SSH-ключ на VPS, проверить вход
- [ ] Удалить SSH-ключ продавца с VPS
- [ ] Сменить пароль в Timeweb-панели
- [ ] Сменить `ADMIN_PASSWORD` в `.env` на VPS → `pm2 restart medlectures`
- [ ] Забрать бота `@medlectures_auth_bot` через @BotFather → сменить токен
- [ ] Перепривязать VK App на свой аккаунт
- [ ] Перепривязать Robokassa на свой ИНН самозанятого / юрлицо
- [ ] Сменить `ROBOKASSA_PASSWORD_1/2/3` → обновить в `.env`
- [ ] Перепривязать email `support@medlectures.ru` на Beget (или свой хостинг)
- [ ] Сделать transfer репо на GitHub (`mihailgol` → новый аккаунт)
- [ ] Убедиться что certbot (SSL) продолжает работать: `certbot renew --dry-run`
- [ ] Проверить что бэкап-крон работает: `crontab -l` на VPS
- [ ] Скачать дамп всех данных пользователей (`users.json`, `finance.json`, `consents.json`)

---

*Шаблон создан 2026-11-29. Реальные значения — только в защищённом канале.*
