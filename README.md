# SaaS multi-tenant API (NestJS)

Каркас B2B SaaS: одна PostgreSQL, изоляция по `tenant_id`, JWT access + refresh (ротация), выбор tenant через заголовок `X-Tenant-Id`.

**Стек:** NestJS, Prisma, PostgreSQL, Passport JWT, Swagger.

**Документация API:** после запуска открой `http://localhost:<APP_PORT>/docs` (по умолчанию порт `3000`).

## Возможности

- Регистрация и вход, access token в теле ответа, refresh в HttpOnly cookie
- Создание организации (tenant), создатель получает роль `OWNER`
- CRUD проектов внутри tenant с проверкой членства и фильтрацией по `tenantId`
- Контекст tenant в `AsyncLocalStorage` для сервисного слоя

## Быстрый старт

Установка зависимостей:

```bash
npm install
```

Скопируй `.env.example` в `.env` и при необходимости поправь значения.

Подними PostgreSQL, например через Docker:

```bash
docker compose up -d
```

Сгенерируй Prisma Client и примени миграции (нужна доступная БД):

```bash
npx prisma generate
npx prisma migrate dev --name init
```

Запуск в режиме разработки:

```bash
npm run start:dev
```

Сборка и прод:

```bash
npm run build
npm run start:prod
```

## Переменные окружения

См. [.env.example](.env.example). Минимум: `DATABASE_URL`, секреты JWT, TTL токенов, имя cookie для refresh.

## Tenant и заголовки

Для маршрутов под tenant передавай:

- `Authorization: Bearer <access_token>`
- `X-Tenant-Id: <id>` — id организации из `POST /tenants` или из своей логики

Без членства в tenant запрос вернёт `403`.

## Тесты

Юнит-тесты:

```bash
npm run test
```

E2E нужна поднятая БД и миграции. Включение набора:

```bash
set RUN_E2E_DB=true
npm run test:e2e
```

В PowerShell:

```powershell
$env:RUN_E2E_DB="true"; npm run test:e2e
```

## Пример запросов

Регистрация:

```bash
curl -X POST http://localhost:3000/auth/register -H "Content-Type: application/json" -d "{\"email\":\"u1@example.com\",\"password\":\"password123\"}"
```

Логин (в ответе access, cookie с refresh):

```bash
curl -i -X POST http://localhost:3000/auth/login -H "Content-Type: application/json" -d "{\"email\":\"u1@example.com\",\"password\":\"password123\"}"
```

Создание tenant (подставь access из логина):

```bash
curl -X POST http://localhost:3000/tenants -H "Authorization: Bearer <ACCESS>" -H "Content-Type: application/json" -d "{\"name\":\"Acme\"}"
```

Проекты:

```bash
curl -X POST http://localhost:3000/projects -H "Authorization: Bearer <ACCESS>" -H "X-Tenant-Id: <TENANT_ID>" -H "Content-Type: application/json" -d "{\"name\":\"First project\"}"
curl -X GET http://localhost:3000/projects -H "Authorization: Bearer <ACCESS>" -H "X-Tenant-Id: <TENANT_ID>"
```

## Лицензия

MIT — см. [LICENSE](LICENSE).
"# saas-multitenant-boilerplate" 
