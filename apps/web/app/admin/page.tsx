'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { API_BASE_URL } from '../../lib/api-config';

interface AdminUser {
  id: string;
  email: string;
  role: string;
  isActive: boolean;
  createdAt: string;
  seller?: { id: string; brandName: string } | null;
  franchisee?: { id: string; companyName: string; city: string } | null;
}

export default function AdminPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'stats' | 'users' | 'franchisees' | 'tariffs'>('stats');
  const [stats, setStats] = useState<any>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [tariffs, setTariffs] = useState<any[]>([]);

  const [frForm, setFrForm] = useState({ email: '', password: '', companyName: '', city: '', tcName: '', address: '' });
  const [frError, setFrError] = useState('');
  const [frSuccess, setFrSuccess] = useState('');
  const [frSubmitting, setFrSubmitting] = useState(false);

  const [tariffForm, setTariffForm] = useState({ name: '', description: '', durationDays: 7, price: 5000, slotsCount: 1 });
  const [tariffError, setTariffError] = useState('');
  const [tariffSuccess, setTariffSuccess] = useState('');
  const [tariffSubmitting, setTariffSubmitting] = useState(false);

  async function loadAll() {
    const tok = localStorage.getItem('accessToken');
    if (!tok) { router.push('/login'); return; }
    try {
      const meRes = await fetch(`${API_BASE_URL}/users/me`, { headers: { Authorization: `Bearer ${tok}` } });
      if (!meRes.ok) { localStorage.removeItem('accessToken'); router.push('/login'); return; }
      const me = await meRes.json();
      if (me.role !== 'ADMIN') { router.push('/dashboard'); return; }

      const [statsRes, usersRes, tariffsRes] = await Promise.all([
        fetch(`${API_BASE_URL}/admin/stats`, { headers: { Authorization: `Bearer ${tok}` } }),
        fetch(`${API_BASE_URL}/admin/users`, { headers: { Authorization: `Bearer ${tok}` } }),
        fetch(`${API_BASE_URL}/admin/tariffs`, { headers: { Authorization: `Bearer ${tok}` } }),
      ]);
      if (statsRes.ok) setStats(await statsRes.json());
      if (usersRes.ok) setUsers(await usersRes.json());
      if (tariffsRes.ok) setTariffs(await tariffsRes.json());
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadAll(); }, []);

  async function toggleUser(userId: string) {
    const tok = localStorage.getItem('accessToken');
    if (!tok) return;
    const res = await fetch(`${API_BASE_URL}/admin/users/${userId}/toggle-active`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tok}` },
    });
    if (res.ok) await loadAll();
    else alert('Не удалось изменить статус пользователя');
  }

  async function handleCreateFranchisee(e: React.FormEvent) {
    e.preventDefault();
    setFrSubmitting(true); setFrError(''); setFrSuccess('');
    const tok = localStorage.getItem('accessToken');
    if (!tok) return;
    try {
      const res = await fetch(`${API_BASE_URL}/admin/franchisees`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` },
        body: JSON.stringify(frForm),
      });
      const data = await res.json();
      if (!res.ok) setFrError(typeof data.message === 'string' ? data.message : 'Ошибка создания');
      else {
        setFrSuccess('✅ Франчайзи и точка созданы');
        setFrForm({ email: '', password: '', companyName: '', city: '', tcName: '', address: '' });
        await loadAll();
      }
    } catch { setFrError('Ошибка сети'); }
    finally { setFrSubmitting(false); }
  }

  async function handleCreateTariff(e: React.FormEvent) {
    e.preventDefault();
    setTariffSubmitting(true); setTariffError(''); setTariffSuccess('');
    const tok = localStorage.getItem('accessToken');
    if (!tok) return;
    try {
      const res = await fetch(`${API_BASE_URL}/admin/tariffs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` },
        body: JSON.stringify({
          name: tariffForm.name,
          description: tariffForm.description || undefined,
          durationDays: Number(tariffForm.durationDays),
          price: Number(tariffForm.price),
          slotsCount: Number(tariffForm.slotsCount),
        }),
      });
      const data = await res.json();
      if (!res.ok) setTariffError(typeof data.message === 'string' ? data.message : 'Ошибка создания');
      else {
        setTariffSuccess('✅ Тариф создан');
        setTariffForm({ name: '', description: '', durationDays: 7, price: 5000, slotsCount: 1 });
        await loadAll();
      }
    } catch { setTariffError('Ошибка сети'); }
    finally { setTariffSubmitting(false); }
  }

  async function toggleTariff(tariffId: string) {
    const tok = localStorage.getItem('accessToken');
    if (!tok) return;
    const res = await fetch(`${API_BASE_URL}/admin/tariffs/${tariffId}/toggle-active`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tok}` },
    });
    if (res.ok) await loadAll();
    else alert('Не удалось изменить статус тарифа');
  }

  function roleLabel(role: string) {
    return role === 'SELLER' ? 'Продавец' : role === 'FRANCHISEE' ? 'Франчайзи' : 'Администратор';
  }

  if (loading) {
    return <main className="flex min-h-screen items-center justify-center bg-gray-50"><p className="text-gray-600">Загрузка...</p></main>;
  }

  return (
    <main className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-6 py-4 flex justify-between items-center">
          <h1 className="text-xl font-bold text-gray-900">🛠️ Панель администратора</h1>
          <div className="flex gap-3">
            <a href="/dashboard" className="text-sm text-gray-600 hover:text-gray-900">Кабинет</a>
            <button onClick={() => { localStorage.removeItem('accessToken'); router.push('/login'); }} className="text-sm text-gray-600 hover:text-gray-900">Выйти</button>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-6 py-6">
        {/* Вкладки */}
        <div className="flex gap-2 mb-6 flex-wrap">
          {[
            { key: 'stats', label: '📊 Статистика' },
            { key: 'users', label: '👥 Пользователи' },
            { key: 'franchisees', label: '🏪 Франчайзи' },
            { key: 'tariffs', label: '💰 Тарифы' },
          ].map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key as any)}
              className={`px-4 py-2 rounded-lg text-sm font-medium ${tab === t.key ? 'bg-blue-600 text-white' : 'bg-white text-gray-700 hover:bg-gray-100'}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* СТАТИСТИКА */}
        {tab === 'stats' && stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl shadow-sm p-5">
              <p className="text-xs text-gray-600">Пользователей</p>
              <p className="text-3xl font-bold text-gray-900">{stats.totalUsers}</p>
            </div>
            <div className="bg-white rounded-xl shadow-sm p-5">
              <p className="text-xs text-gray-600">Продавцов</p>
              <p className="text-3xl font-bold text-blue-600">{stats.totalSellers}</p>
            </div>
            <div className="bg-white rounded-xl shadow-sm p-5">
              <p className="text-xs text-gray-600">Франчайзи</p>
              <p className="text-3xl font-bold text-purple-600">{stats.totalFranchisees}</p>
            </div>
            <div className="bg-white rounded-xl shadow-sm p-5">
              <p className="text-xs text-gray-600">Товаров</p>
              <p className="text-3xl font-bold text-gray-900">{stats.totalProducts}</p>
            </div>
            <div className="bg-white rounded-xl shadow-sm p-5">
              <p className="text-xs text-gray-600">Бронирований</p>
              <p className="text-3xl font-bold text-gray-900">{stats.totalBookings}</p>
            </div>
            <div className="bg-white rounded-xl shadow-sm p-5">
              <p className="text-xs text-gray-600">Сканирований</p>
              <p className="text-3xl font-bold text-green-600">{stats.totalScans}</p>
            </div>
            <div className="bg-white rounded-xl shadow-sm p-5 col-span-2">
              <p className="text-xs text-gray-600">Оборот платформы</p>
              <p className="text-3xl font-bold text-emerald-600">{Number(stats.totalRevenue).toLocaleString('ru-RU')} ₽</p>
            </div>
          </div>
        )}

        {/* ПОЛЬЗОВАТЕЛИ */}
        {tab === 'users' && (
          <div className="bg-white rounded-xl shadow-sm p-5">
            <h3 className="text-base font-semibold text-gray-900 mb-4">👥 Все пользователи ({users.length})</h3>
            <div className="space-y-2">
              {users.map((u) => (
                <div key={u.id} className="flex justify-between items-center p-3 border border-gray-200 rounded-lg">
                  <div>
                    <p className="font-medium text-gray-900 text-sm">{u.email}</p>
                    <p className="text-xs text-gray-500">
                      {roleLabel(u.role)}
                      {u.seller && ` · ${u.seller.brandName}`}
                      {u.franchisee && ` · ${u.franchisee.companyName} (${u.franchisee.city})`}
                    </p>
                    <p className="text-xs text-gray-400">Регистрация: {new Date(u.createdAt).toLocaleDateString('ru-RU')}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${u.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                      {u.isActive ? 'Активен' : 'Заблокирован'}
                    </span>
                    {u.role !== 'ADMIN' && (
                      <button
                        onClick={() => toggleUser(u.id)}
                        className={`text-xs px-3 py-1 rounded ${u.isActive ? 'bg-red-600 text-white hover:bg-red-700' : 'bg-green-600 text-white hover:bg-green-700'}`}
                      >
                        {u.isActive ? '🚫 Заблокировать' : '✅ Разблокировать'}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ФРАНЧАЙЗИ */}
        {tab === 'franchisees' && (
          <div className="bg-white rounded-xl shadow-sm p-5">
            <h3 className="text-base font-semibold text-gray-900 mb-4">🏪 Создать франчайзи + точку</h3>
            {frError && <div className="mb-3 p-2 bg-red-50 border border-red-200 rounded text-red-700 text-sm">{frError}</div>}
            {frSuccess && <div className="mb-3 p-2 bg-green-50 border border-green-200 rounded text-green-700 text-sm">{frSuccess}</div>}
            <form onSubmit={handleCreateFranchisee} className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Email *</label>
                <input type="email" value={frForm.email} onChange={(e) => setFrForm({ ...frForm, email: e.target.value })} required className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm" placeholder="franchisee@mail.ru" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Пароль *</label>
                <input type="text" value={frForm.password} onChange={(e) => setFrForm({ ...frForm, password: e.target.value })} required className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm" placeholder="Пароль для входа" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Название компании *</label>
                <input type="text" value={frForm.companyName} onChange={(e) => setFrForm({ ...frForm, companyName: e.target.value })} required className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm" placeholder="ООО Ромашка" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Город *</label>
                <input type="text" value={frForm.city} onChange={(e) => setFrForm({ ...frForm, city: e.target.value })} required className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm" placeholder="Владимир" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Название ТЦ *</label>
                <input type="text" value={frForm.tcName} onChange={(e) => setFrForm({ ...frForm, tcName: e.target.value })} required className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm" placeholder="ТЦ Глобус" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Адрес точки *</label>
                <input type="text" value={frForm.address} onChange={(e) => setFrForm({ ...frForm, address: e.target.value })} required className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm" placeholder="ул. Девическая, 3" />
              </div>
              <div className="md:col-span-2">
                <button type="submit" disabled={frSubmitting} className="bg-blue-600 text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50">
                  {frSubmitting ? 'Создаём...' : 'Создать франчайзи + точку'}
                </button>
              </div>
            </form>

            <h3 className="text-base font-semibold text-gray-900 mt-8 mb-4">Список франчайзи</h3>
            <div className="space-y-2">
              {users.filter(u => u.role === 'FRANCHISEE').map((u) => (
                <div key={u.id} className="flex justify-between items-center p-3 border border-gray-200 rounded-lg">
                  <div>
                    <p className="font-medium text-gray-900 text-sm">{u.email}</p>
                    <p className="text-xs text-gray-500">{u.franchisee?.companyName} · {u.franchisee?.city}</p>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${u.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                    {u.isActive ? 'Активен' : 'Заблокирован'}
                  </span>
                </div>
              ))}
              {users.filter(u => u.role === 'FRANCHISEE').length === 0 && (
                <p className="text-sm text-gray-500">Пока нет франчайзи</p>
              )}
            </div>
          </div>
        )}

        {/* ТАРИФЫ */}
        {tab === 'tariffs' && (
          <div className="bg-white rounded-xl shadow-sm p-5">
            <h3 className="text-base font-semibold text-gray-900 mb-4">💰 Создать тариф</h3>
            {tariffError && <div className="mb-3 p-2 bg-red-50 border border-red-200 rounded text-red-700 text-sm">{tariffError}</div>}
            {tariffSuccess && <div className="mb-3 p-2 bg-green-50 border border-green-200 rounded text-green-700 text-sm">{tariffSuccess}</div>}
            <form onSubmit={handleCreateTariff} className="grid grid-cols-1 md:grid-cols-5 gap-3">
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-gray-700 mb-1">Название *</label>
                <input type="text" value={tariffForm.name} onChange={(e) => setTariffForm({ ...tariffForm, name: e.target.value })} required className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm" placeholder="Неделя Standard" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Дней *</label>
                <input type="number" value={tariffForm.durationDays} onChange={(e) => setTariffForm({ ...tariffForm, durationDays: Number(e.target.value) })} required min={1} max={21} className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Цена ₽ *</label>
                <input type="number" value={tariffForm.price} onChange={(e) => setTariffForm({ ...tariffForm, price: Number(e.target.value) })} required min={0} className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Слотов *</label>
                <input type="number" value={tariffForm.slotsCount} onChange={(e) => setTariffForm({ ...tariffForm, slotsCount: Number(e.target.value) })} required min={1} className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm" />
              </div>
              <div className="md:col-span-5">
                <button type="submit" disabled={tariffSubmitting} className="bg-blue-600 text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50">
                  {tariffSubmitting ? 'Создаём...' : 'Создать тариф'}
                </button>
              </div>
            </form>

            <h3 className="text-base font-semibold text-gray-900 mt-8 mb-4">Список тарифов ({tariffs.length})</h3>
            <div className="space-y-2">
              {tariffs.map((t) => (
                <div key={t.id} className="flex justify-between items-center p-3 border border-gray-200 rounded-lg">
                  <div>
                    <p className="font-medium text-gray-900 text-sm">{t.name}</p>
                    <p className="text-xs text-gray-500">{t.durationDays} дн. · {Number(t.price).toLocaleString('ru-RU')} ₽ · {t.slotsCount} слот(а)</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${t.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                      {t.isActive ? 'Активен' : 'Выключен'}
                    </span>
                    <button
                      onClick={() => toggleTariff(t.id)}
                      className={`text-xs px-3 py-1 rounded ${t.isActive ? 'bg-gray-600 text-white hover:bg-gray-700' : 'bg-green-600 text-white hover:bg-green-700'}`}
                    >
                      {t.isActive ? 'Выключить' : 'Включить'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
