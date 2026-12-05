# 🏪 Showroom 33

SaaS-платформа для управления сетью офлайн-витрин маркетплейсов.

## 🚀 Быстрый старт

```bash
npm install
npm run docker:up
npm run prisma:generate
npm run prisma:migrate
npm run seed
npm run dev:api
```

Backend: http://localhost:4000
Frontend: cd apps/web && npm install && npm run dev → http://localhost:3000

## 🔑 Тестовые пользователи

| Роль | Email | Пароль |
|------|-------|--------|
| Admin | admin@showroom33.ru | Admin123! |
| Seller | seller@test.com | Seller123! |
| Franchisee | franchisee@test.com | Franchise123! |
