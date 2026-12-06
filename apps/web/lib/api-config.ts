// Автоматически определяет окружение:
// - Локально (localhost) → ходит на /api, а прокси ведёт на localhost:4000
// - Продакшен (любой другой домен) → ходит напрямую на Render API
const isLocalhost =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

export const API_BASE_URL = isLocalhost
  ? '/api'
  : 'https://showroom33-api.onrender.com';
