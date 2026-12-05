export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-8 bg-gray-50">
      <div className="text-center max-w-md">
        <h1 className="text-4xl font-bold text-gray-900 mb-3">🏪 Showroom 33</h1>
        <p className="text-lg text-gray-600 mb-8">
          SaaS-платформа для сети офлайн-витрин маркетплейсов
        </p>

        <div className="bg-white rounded-xl shadow-md p-6 mb-6 text-left">
          <h2 className="text-base font-semibold text-gray-900 mb-3">Готово:</h2>
          <ul className="text-sm text-gray-600 space-y-1">
            <li>✅ Backend API (NestJS + Prisma)</li>
            <li>✅ Аутентификация с JWT</li>
            <li>✅ Товары селлеров</li>
            <li>✅ Точки и слоты франчайзи</li>
            <li>✅ Бронирования с тарифами</li>
            <li>✅ Frontend на Next.js</li>
          </ul>
        </div>

        <a
          href="/login"
          className="inline-block bg-blue-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-blue-700"
        >
          Войти в систему →
        </a>
      </div>
    </main>
  );
}
