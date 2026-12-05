'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

interface User {
  id: string;
  email: string;
  role: string;
  seller?: { id: string; brandName: string; balance: string };
  franchisee?: { id: string; city: string; companyName: string };
}

interface Product {
  id: string;
  name: string;
  description: string;
  promoCode: string;
  wbUrl: string;
  ozonUrl: string;
  status: string;
}

interface Slot {
  id: string;
  number: string;
  zone: string;
  status: string;
  currentBooking?: {
    id: string;
    startDate: string;
    endDate: string;
    status: string;
    totalAmount: string;
    product: { name: string; promoCode: string };
    seller: { user: { email: string } };
  };
}

interface Point {
  id: string;
  address: string;
  tcName: string;
  isActive: boolean;
  slots: Slot[];
}

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const [products, setProducts] = useState<Product[]>([]);
  const [form, setForm] = useState({ name: '', promoCode: '', description: '' });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [bookingModal, setBookingModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [slots, setSlots] = useState<any[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [bookingDates, setBookingDates] = useState({ start: '', end: '' });
  const [bookingError, setBookingError] = useState('');
  const [bookingSuccess, setBookingSuccess] = useState('');

  const [editModal, setEditModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [editForm, setEditForm] = useState({ name: '', description: '', wbUrl: '', ozonUrl: '', promoCode: '' });
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState('');
  const [editSuccess, setEditSuccess] = useState('');

  const [point, setPoint] = useState<Point | null>(null);
  const [newSlotForm, setNewSlotForm] = useState({ number: '', zone: 'STANDARD' });
  const [creatingSlot, setCreatingSlot] = useState(false);
  const [slotError, setSlotError] = useState('');

  // URL-переменная для QR (в продакшене — из env)
  const APP_URL = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';

  async function loadProducts(tok: string) {
    const res = await fetch('http://localhost:4000/sellers/products', {
      headers: { Authorization: `Bearer ${tok}` },
    });
    if (res.ok) setProducts(await res.json());
  }

  async function loadFreeSlots(tok: string) {
    setSlotsLoading(true);
    try {
      const res = await fetch('http://localhost:4000/sellers/available-slots', {
        headers: { Authorization: `Bearer ${tok}` },
      });
      if (res.ok) setSlots(await res.json());
    } finally {
      setSlotsLoading(false);
    }
  }

  async function loadPoint(tok: string) {
    try {
      const res = await fetch('http://localhost:4000/franchisee/point', {
        headers: { Authorization: `Bearer ${tok}` },
      });
      if (res.ok) setPoint(await res.json());
    } catch (err) {
      console.error(err);
    }
  }

  useEffect(() => {
    const tok = localStorage.getItem('accessToken');
    if (!tok) { router.push('/login'); return; }

    async function load() {
      try {
        const res = await fetch('http://localhost:4000/users/me', {
          headers: { Authorization: `Bearer ${tok}` },
        });
        if (!res.ok) {
          localStorage.removeItem('accessToken');
          router.push('/login');
          return;
        }
        const data = await res.json();
        setUser(data);

        if (data.role === 'SELLER') {
          await loadProducts(tok);
        } else if (data.role === 'FRANCHISEE') {
          await loadPoint(tok);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [router]);

  async function handleCreateProduct(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFormError('');
    const tok = localStorage.getItem('accessToken');
    if (!tok) return;

    try {
      const res = await fetch('http://localhost:4000/sellers/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` },
        body: JSON.stringify({
          name: form.name,
          promoCode: form.promoCode,
          description: form.description || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(typeof data.message === 'string' ? data.message : 'Ошибка создания товара');
      } else {
        setForm({ name: '', promoCode: '', description: '' });
        await loadProducts(tok);
      }
    } catch {
      setFormError('Не удалось отправить на сервер');
    } finally {
      setSubmitting(false);
    }
  }

  function openEditModal(product: Product) {
    setEditingProduct(product);
    setEditForm({
      name: product.name,
      description: product.description || '',
      wbUrl: product.wbUrl || '',
      ozonUrl: product.ozonUrl || '',
      promoCode: product.promoCode,
    });
    setEditModal(true);
    setEditError('');
    setEditSuccess('');
  }

  async function handleUpdateProduct(e: React.FormEvent) {
    e.preventDefault();
    if (!editingProduct) return;
    setEditSaving(true);
    setEditError('');
    setEditSuccess('');
    const tok = localStorage.getItem('accessToken');
    if (!tok) return;

    try {
      const res = await fetch(`http://localhost:4000/sellers/products/${editingProduct.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` },
        body: JSON.stringify({
          name: editForm.name,
          description: editForm.description || undefined,
          wbUrl: editForm.wbUrl || undefined,
          ozonUrl: editForm.ozonUrl || undefined,
          promoCode: editForm.promoCode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setEditError(typeof data.message === 'string' ? data.message : 'Ошибка сохранения');
      } else {
        setEditSuccess('✅ Товар обновлён');
        await loadProducts(tok);
        setTimeout(() => setEditModal(false), 1500);
      }
    } catch {
      setEditError('Не удалось отправить на сервер');
    } finally {
      setEditSaving(false);
    }
  }

  function openBookingModal(product: Product) {
    setSelectedProduct(product);
    setBookingModal(true);
    setBookingError('');
    setBookingSuccess('');
    setSelectedSlot('');
    setBookingDates({ start: '', end: '' });
    const tok = localStorage.getItem('accessToken');
    if (tok) loadFreeSlots(tok);
  }

  async function handleBooking(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedProduct || !selectedSlot) return;
    setBookingError('');
    setBookingSuccess('');

    const tok = localStorage.getItem('accessToken');
    if (!tok) return;

    try {
      const res = await fetch('http://localhost:4000/sellers/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` },
        body: JSON.stringify({
          slotId: selectedSlot,
          productId: selectedProduct.id,
          startDate: new Date(bookingDates.start).toISOString(),
          endDate: new Date(bookingDates.end).toISOString(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBookingError(typeof data.message === 'string' ? data.message : 'Ошибка бронирования');
      } else {
        setBookingSuccess(`✅ Слот забронирован до ${new Date(bookingDates.end).toLocaleDateString('ru-RU')}`);
        await loadFreeSlots(tok);
        setTimeout(() => setBookingModal(false), 2000);
      }
    } catch {
      setBookingError('Не удалось отправить на сервер');
    }
  }

  async function handleCreateSlot(e: React.FormEvent) {
    e.preventDefault();
    setCreatingSlot(true);
    setSlotError('');
    const tok = localStorage.getItem('accessToken');
    if (!tok || !point) return;

    try {
      const res = await fetch(`http://localhost:4000/franchisee/points/${point.id}/slots`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` },
        body: JSON.stringify(newSlotForm),
      });
      const data = await res.json();
      if (!res.ok) {
        setSlotError(typeof data.message === 'string' ? data.message : 'Ошибка создания слота');
      } else {
        setNewSlotForm({ number: '', zone: 'STANDARD' });
        await loadPoint(tok);
      }
    } catch {
      setSlotError('Не удалось отправить на сервер');
    } finally {
      setCreatingSlot(false);
    }
  }

  async function downloadSlotQR(slotId: string, slotNumber: string) {
    const qrUrl = `${APP_URL}/s/${slotId}`;
    const imgSrc = `https://api.qrserver.com/v1/create-qr-code/?size=500x500&data=${encodeURIComponent(qrUrl)}`;
    try {
      const res = await fetch(imgSrc);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `qr-slot-${slotNumber}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      alert('Не удалось скачать QR-код');
    }
  }

  function getStatusBadge(status: string) {
    const map: Record<string, string> = {
      FREE: 'bg-green-100 text-green-700',
      RESERVED: 'bg-yellow-100 text-yellow-700',
      ACTIVE: 'bg-blue-100 text-blue-700',
      ARCHIVED: 'bg-gray-100 text-gray-500',
    };
    const labels: Record<string, string> = {
      FREE: 'Свободен',
      RESERVED: 'Забронирован',
      ACTIVE: 'Активен',
      ARCHIVED: 'Архив',
    };
    return (
      <span className={`text-xs px-2 py-1 rounded-full ${map[status] || 'bg-gray-100'}`}>
        {labels[status] || status}
      </span>
    );
  }

  function getZoneBadge(zone: string) {
    const map: Record<string, string> = {
      STANDARD: 'bg-gray-100 text-gray-700',
      PREMIUM: 'bg-purple-100 text-purple-700',
      ENTRANCE: 'bg-orange-100 text-orange-700',
    };
    return <span className={`text-xs px-2 py-1 rounded-full ${map[zone] || 'bg-gray-100'}`}>{zone}</span>;
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50">
        <p className="text-gray-600">Загрузка...</p>
      </main>
    );
  }

  if (!user) return null;

  return (
    <main className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-5xl mx-auto px-6 py-4 flex justify-between items-center">
          <h1 className="text-xl font-bold text-gray-900">🏪 Showroom 33</h1>
          <button
            onClick={() => {
              localStorage.removeItem('accessToken');
              localStorage.removeItem('refreshToken');
              router.push('/login');
            }}
            className="text-sm text-gray-600 hover:text-gray-900"
          >
            Выйти
          </button>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-6 py-8">
        <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-2">
            Добро пожаловать, {user.email}
          </h2>
          <p className="text-sm text-gray-600">
            Роль: <span className="font-medium">{user.role === 'SELLER' ? 'Селлер' : user.role === 'FRANCHISEE' ? 'Франчайзи' : user.role}</span>
          </p>
          {user.seller && (
            <p className="text-sm text-gray-600 mt-1">
              Бренд: <span className="font-medium">{user.seller.brandName || 'Не указан'}</span>
            </p>
          )}
          {user.franchisee && (
            <p className="text-sm text-gray-600 mt-1">
              Компания: <span className="font-medium">{user.franchisee.companyName || 'Не указана'}</span>
              {user.franchisee.city && <span className="ml-2">· {user.franchisee.city}</span>}
            </p>
          )}
        </div>

        {user.role === 'SELLER' && (
          <>
            <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Добавить товар</h3>
              {formError && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">{formError}</div>
              )}
              <form onSubmit={handleCreateProduct} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Название *</label>
                    <input
                      type="text"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      required
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Например: Кухонный нож"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Промокод *</label>
                    <input
                      type="text"
                      value={form.promoCode}
                      onChange={(e) => setForm({ ...form, promoCode: e.target.value })}
                      required
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Например: KNIFE15"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Описание</label>
                  <textarea
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Краткое описание товара"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="bg-blue-600 text-white px-5 py-2 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50"
                >
                  {submitting ? 'Добавляем...' : 'Добавить товар'}
                </button>
              </form>
            </div>

            <div className="bg-white rounded-xl shadow-sm p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Мои товары ({products.length})</h3>
              {products.length === 0 ? (
                <p className="text-gray-500 text-sm">Пока нет товаров — добавь первый выше.</p>
              ) : (
                <div className="space-y-3">
                  {products.map((p) => (
                    <div key={p.id} className="p-4 border border-gray-200 rounded-lg">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <p className="font-medium text-gray-900">{p.name}</p>
                          <p className="text-xs text-gray-500">Промокод: {p.promoCode}</p>
                          {p.wbUrl && <p className="text-xs text-purple-600">WB: {p.wbUrl}</p>}
                          {p.ozonUrl && <p className="text-xs text-blue-600">Ozon: {p.ozonUrl}</p>}
                        </div>
                        <span className={`text-xs px-2 py-1 rounded-full ${
                          p.status === 'ACTIVE' ? 'bg-green-100 text-green-700' :
                          p.status === 'DRAFT' ? 'bg-gray-100 text-gray-700' : 'bg-yellow-100 text-yellow-700'
                        }`}>{p.status}</span>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => openEditModal(p)}
                          className="text-sm bg-gray-100 text-gray-700 px-3 py-1.5 rounded-lg hover:bg-gray-200"
                        >
                          ✏️ Редактировать
                        </button>
                        <button
                          onClick={() => openBookingModal(p)}
                          className="text-sm bg-green-600 text-white px-3 py-1.5 rounded-lg hover:bg-green-700"
                        >
                          Забронировать слот
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {user.role === 'FRANCHISEE' && (
          <>
            {point ? (
              <>
                <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">📍 Моя точка</h3>
                  <p className="text-gray-700">{point.tcName}</p>
                  <p className="text-sm text-gray-600">{point.address}</p>
                  <p className="text-xs text-gray-500 mt-2">
                    Слотов: {point.slots.length} · Свободно: {point.slots.filter(s => s.status === 'FREE').length} · Занято: {point.slots.filter(s => s.status !== 'FREE').length}
                  </p>
                </div>

                <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Добавить новый слот</h3>
                  {slotError && (
                    <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">{slotError}</div>
                  )}
                  <form onSubmit={handleCreateSlot} className="flex gap-3 items-end">
                    <div className="flex-1">
                      <label className="block text-sm font-medium text-gray-700 mb-1">Номер слота *</label>
                      <input
                        type="text"
                        value={newSlotForm.number}
                        onChange={(e) => setNewSlotForm({ ...newSlotForm, number: e.target.value })}
                        required
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Например: C1"
                      />
                    </div>
                    <div className="w-40">
                      <label className="block text-sm font-medium text-gray-700 mb-1">Зона</label>
                      <select
                        value={newSlotForm.zone}
                        onChange={(e) => setNewSlotForm({ ...newSlotForm, zone: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="STANDARD">Standard</option>
                        <option value="PREMIUM">Premium</option>
                        <option value="ENTRANCE">Entrance</option>
                      </select>
                    </div>
                    <button
                      type="submit"
                      disabled={creatingSlot}
                      className="bg-blue-600 text-white px-5 py-2 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50"
                    >
                      {creatingSlot ? 'Создаём...' : 'Создать слот'}
                    </button>
                  </form>
                </div>

                <div className="bg-white rounded-xl shadow-sm p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Все слоты ({point.slots.length})</h3>
                  {point.slots.length === 0 ? (
                    <p className="text-gray-500 text-sm">Пока нет слотов — создай первый выше.</p>
                  ) : (
                    <div className="space-y-3">
                      {point.slots.map((slot) => {
                        const slotPublicUrl = `${APP_URL}/s/${slot.id}`;
                        const qrImgUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(slotPublicUrl)}`;
                        return (
                          <div key={slot.id} className="p-4 border border-gray-200 rounded-lg">
                            <div className="flex justify-between items-start mb-2">
                              <div className="flex items-center gap-3">
                                <span className="text-lg font-bold text-gray-900">Слот {slot.number}</span>
                                {getZoneBadge(slot.zone)}
                                {getStatusBadge(slot.status)}
                              </div>
                              <button
                                onClick={() => downloadSlotQR(slot.id, slot.number)}
                                className="text-sm bg-indigo-600 text-white px-3 py-1.5 rounded-lg hover:bg-indigo-700 flex items-center gap-1"
                              >
                                ⬇️ Скачать QR
                              </button>
                            </div>
                            {slot.currentBooking ? (
                              <div className="mt-2 pt-2 border-t border-gray-100 text-sm">
                                <p className="text-gray-700">
                                  <span className="font-medium">Арендатор:</span> {slot.currentBooking.seller.user.email}
                                </p>
                                <p className="text-gray-700">
                                  <span className="font-medium">Товар:</span> {slot.currentBooking.product.name}
                                  {slot.currentBooking.product.promoCode && (
                                    <span className="ml-2 text-gray-500">· Промокод: {slot.currentBooking.product.promoCode}</span>
                                  )}
                                </p>
                                <p className="text-gray-700">
                                  <span className="font-medium">Период:</span> {new Date(slot.currentBooking.startDate).toLocaleDateString('ru-RU')} — {new Date(slot.currentBooking.endDate).toLocaleDateString('ru-RU')}
                                </p>
                                <p className="text-gray-700">
                                  <span className="font-medium">Сумма:</span> {slot.currentBooking.totalAmount} ₽
                                </p>
                              </div>
                            ) : (
                              <p className="mt-2 text-sm text-gray-500">Свободен — готов к бронированию</p>
                            )}
                            <div className="mt-3 pt-3 border-t border-gray-100 flex items-center gap-3">
                              <img src={qrImgUrl} alt={`QR слота ${slot.number}`} className="w-16 h-16 border border-gray-200 rounded" />
                              <div className="text-xs text-gray-500">
                                <p className="font-medium text-gray-700">QR-код слота</p>
                                <p>Постоянный — не меняется при смене арендатора</p>
                                <p className="mt-1 font-mono text-gray-400 break-all">{slotPublicUrl}</p>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="bg-white rounded-xl shadow-sm p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">У вас ещё нет точки</h3>
                <p className="text-sm text-gray-600">Администратор создаст для вас точку и назначит слоты.</p>
              </div>
            )}
          </>
        )}
      </div>

      {/* Модалка редактирования товара */}
      {editModal && editingProduct && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Редактировать товар</h3>
                  <p className="text-sm text-gray-600 mt-1">{editingProduct.name}</p>
                </div>
                <button onClick={() => setEditModal(false)} className="text-gray-400 hover:text-gray-600 text-2xl">×</button>
              </div>

              {editError && <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">{editError}</div>}
              {editSuccess && <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg text-green-700 text-sm">{editSuccess}</div>}

              <form onSubmit={handleUpdateProduct} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Название *</label>
                  <input
                    type="text"
                    value={editForm.name}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Промокод *</label>
                  <input
                    type="text"
                    value={editForm.promoCode}
                    onChange={(e) => setEditForm({ ...editForm, promoCode: e.target.value })}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Описание</label>
                  <textarea
                    value={editForm.description}
                    onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Ссылка на Wildberries</label>
                  <input
                    type="url"
                    value={editForm.wbUrl}
                    onChange={(e) => setEditForm({ ...editForm, wbUrl: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="https://www.wildberries.ru/catalog/..."
                  />
                  <p className="text-xs text-gray-500 mt-1">Ссылка на карточку товара на WB</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Ссылка на Ozon</label>
                  <input
                    type="url"
                    value={editForm.ozonUrl}
                    onChange={(e) => setEditForm({ ...editForm, ozonUrl: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="https://www.ozon.ru/product/..."
                  />
                  <p className="text-xs text-gray-500 mt-1">Ссылка на карточку товара на Ozon</p>
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditModal(false)}
                    className="flex-1 bg-gray-100 text-gray-700 py-2 rounded-lg font-medium hover:bg-gray-200"
                  >
                    Отмена
                  </button>
                  <button
                    type="submit"
                    disabled={editSaving}
                    className="flex-1 bg-blue-600 text-white py-2 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50"
                  >
                    {editSaving ? 'Сохраняем...' : 'Сохранить'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Модалка бронирования */}
      {bookingModal && selectedProduct && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Бронирование слота</h3>
                  <p className="text-sm text-gray-600 mt-1">Товар: <span className="font-medium">{selectedProduct.name}</span></p>
                </div>
                <button onClick={() => setBookingModal(false)} className="text-gray-400 hover:text-gray-600 text-2xl">×</button>
              </div>

              {bookingError && <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">{bookingError}</div>}
              {bookingSuccess && <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg text-green-700 text-sm">{bookingSuccess}</div>}

              <form onSubmit={handleBooking} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Выберите свободный слот ({slots.length} доступно)</label>
                  {slotsLoading ? <p className="text-sm text-gray-500">Загрузка...</p> :
                   slots.length === 0 ? <p className="text-sm text-red-600">Нет свободных слотов</p> :
                   <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto">
                     {slots.map((s) => (
                       <label key={s.id} className={`flex flex-col p-3 border rounded-lg cursor-pointer ${selectedSlot === s.id ? 'border-blue-500 bg-blue-50' : 'border-gray-200'}`}>
                         <input type="radio" name="slot" value={s.id} checked={selectedSlot === s.id} onChange={() => setSelectedSlot(s.id)} className="sr-only" />
                         <span className="font-medium text-gray-900">Слот {s.number}</span>
                         <span className="text-xs text-gray-500">{s.point.tcName}</span>
                         <span className="text-xs text-gray-400">{s.point.address}</span>
                         <span className="text-xs mt-1">
                           <span className={`px-1.5 py-0.5 rounded ${
                             s.zone === 'PREMIUM' ? 'bg-purple-100 text-purple-700' :
                             s.zone === 'ENTRANCE' ? 'bg-orange-100 text-orange-700' : 'bg-gray-100 text-gray-700'
                           }`}>{s.zone}</span>
                         </span>
                       </label>
                     ))}
                   </div>
                  }
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Дата начала *</label>
                    <input type="date" value={bookingDates.start} onChange={(e) => setBookingDates({ ...bookingDates, start: e.target.value })} required min={new Date().toISOString().split('T')[0]} className="w-full px-3 py-2 border border-gray-300 rounded-lg" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Дата окончания *</label>
                    <input type="date" value={bookingDates.end} onChange={(e) => setBookingDates({ ...bookingDates, end: e.target.value })} required min={bookingDates.start || new Date().toISOString().split('T')[0]} className="w-full px-3 py-2 border border-gray-300 rounded-lg" />
                  </div>
                </div>

                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => setBookingModal(false)} className="flex-1 bg-gray-100 text-gray-700 py-2 rounded-lg font-medium hover:bg-gray-200">Отмена</button>
                  <button type="submit" disabled={!selectedSlot || !bookingDates.start || !bookingDates.end} className="flex-1 bg-blue-600 text-white py-2 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50">Забронировать за 5000₽</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
