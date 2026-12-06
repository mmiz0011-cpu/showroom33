'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { API_BASE_URL } from '../../lib/api-config';
import { getProductStatusLabel, getProductStatusColor } from '../../lib/statuses';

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
  trackingNumber?: string;
  deliveryService?: string;
  rejectionReason?: string;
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
  const [sellerStats, setSellerStats] = useState<any>(null);

  const [point, setPoint] = useState<Point | null>(null);
  const [pointStats, setPointStats] = useState<any>(null);
  const [newSlotForm, setNewSlotForm] = useState({ number: '', zone: 'STANDARD' });
  const [creatingSlot, setCreatingSlot] = useState(false);
  const [slotError, setSlotError] = useState('');
  const [expandedSlotId, setExpandedSlotId] = useState<string | null>(null);
  const [slotScanStats, setSlotScanStats] = useState<Record<string, any>>({});
  const [dateFilter, setDateFilter] = useState({ startDate: '', endDate: '' });

  // Модалки для жизненного цикла товара
  const [shipModal, setShipModal] = useState(false);
  const [shippingProduct, setShippingProduct] = useState<any>(null);
  const [shipForm, setShipForm] = useState({ trackingNumber: '', deliveryService: 'СДЭК' });
  const [shipError, setShipError] = useState('');
  const [shipSuccess, setShipSuccess] = useState('');

  const [returnModal, setReturnModal] = useState(false);
  const [returningProduct, setReturningProduct] = useState<any>(null);
  const [rejectModal, setRejectModal] = useState(false);
  const [rejectingProduct, setRejectingProduct] = useState<any>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectError, setRejectError] = useState('');

  const [receiveModal, setReceiveModal] = useState(false);
  const [receivingProduct, setReceivingProduct] = useState<any>(null);

  const [readyModal, setReadyModal] = useState(false);
  const [readyProduct, setReadyProduct] = useState<any>(null);

  const [displayModal, setDisplayModal] = useState(false);
  const [displayProduct, setDisplayProduct] = useState<any>(null);
  const [displayPhotos, setDisplayPhotos] = useState('');
  const [displayNotes, setDisplayNotes] = useState('');

  const [pendingProducts, setPendingProducts] = useState<any[]>([]);
  const [activeProducts, setActiveProducts] = useState<any[]>([]);


  const APP_URL = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';

  async function loadProducts(tok: string) {
    const res = await fetch(`${API_BASE_URL}/sellers/products`, { headers: { Authorization: `Bearer ${tok}` } });
    if (res.ok) setProducts(await res.json());
  }

  async function loadFreeSlots(tok: string) {
    setSlotsLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/sellers/available-slots`, { headers: { Authorization: `Bearer ${tok}` } });
      if (res.ok) setSlots(await res.json());
    } finally { setSlotsLoading(false); }
  }

  async function loadPoint(tok: string) {
    try {
      const res = await fetch(`${API_BASE_URL}/franchisee/point`, { headers: { Authorization: `Bearer ${tok}` } });
      if (res.ok) {
        const data = await res.json();
        setPoint(data);
        await loadPointStats(tok, data.id);
      }
    } catch (err) { console.error(err); }
  }

  async function loadPointStats(tok: string, pointId: string) {
    const params = new URLSearchParams();
    if (dateFilter.startDate) params.set('startDate', dateFilter.startDate);
    if (dateFilter.endDate) params.set('endDate', dateFilter.endDate + 'T23:59:59');
    const res = await fetch(`${API_BASE_URL}/scans/point/${pointId}?${params}`, {
      headers: { Authorization: `Bearer ${tok}` },
    });
    if (res.ok) setPointStats(await res.json());
  }

  async function loadSlotScanStats(tok: string, slotId: string) {
    const params = new URLSearchParams();
    if (dateFilter.startDate) params.set('startDate', dateFilter.startDate);
    if (dateFilter.endDate) params.set('endDate', dateFilter.endDate + 'T23:59:59');
    const res = await fetch(`${API_BASE_URL}/scans/slot/${slotId}?${params}`, {
      headers: { Authorization: `Bearer ${tok}` },
    });
    if (res.ok) {
      const data = await res.json();
      setSlotScanStats(prev => ({ ...prev, [slotId]: data }));
    }
  }

  async function loadSellerStats(tok: string) {
    const params = new URLSearchParams();
    if (dateFilter.startDate) params.set('startDate', dateFilter.startDate);
    if (dateFilter.endDate) params.set('endDate', dateFilter.endDate + 'T23:59:59');
    const res = await fetch(`${API_BASE_URL}/scans/seller?${params}`, {
      headers: { Authorization: `Bearer ${tok}` },
    });
    if (res.ok) setSellerStats(await res.json());
  }

  useEffect(() => {
    const tok: string | null = localStorage.getItem('accessToken');
    if (!tok) { router.push('/login'); return; }

    async function load() {
      if (!tok) return;
      try {
        const res = await fetch(`${API_BASE_URL}/users/me`, { headers: { Authorization: `Bearer ${tok}` } });
        if (!res.ok) { localStorage.removeItem('accessToken'); router.push('/login'); return; }
        const data = await res.json();
        setUser(data);

        if (data.role === 'SELLER') {
          await Promise.all([loadProducts(tok), loadSellerStats(tok)]);
        } else if (data.role === 'FRANCHISEE') {
          await loadPoint(tok);
        }
      } catch (err) { console.error(err); }
      finally { setLoading(false); }
    }
    load();
  }, [router]);

  useEffect(() => {
    if (user?.role === 'FRANCHISEE' && point) {
      loadPendingProducts();
    }
  }, [point, user]);


  useEffect(() => {
    const tok = localStorage.getItem('accessToken');
    if (!tok || !user) return;
    if (user.role === 'FRANCHISEE' && point) {
      loadPointStats(tok, point.id);
    } else if (user.role === 'SELLER') {
      loadSellerStats(tok);
    }
  }, [dateFilter]);

  async function handleCreateProduct(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true); setFormError('');
    const tok = localStorage.getItem('accessToken');
    if (!tok) return;
    try {
      const res = await fetch(`${API_BASE_URL}/sellers/products`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` },
        body: JSON.stringify({ name: form.name, promoCode: form.promoCode, description: form.description || undefined }),
      });
      const data = await res.json();
      if (!res.ok) setFormError(typeof data.message === 'string' ? data.message : 'Ошибка');
      else { setForm({ name: '', promoCode: '', description: '' }); await loadProducts(tok); }
    } catch { setFormError('Не удалось отправить'); }
    finally { setSubmitting(false); }
  }

  function openEditModal(product: Product) {
    setEditingProduct(product);
    setEditForm({ name: product.name, description: product.description || '', wbUrl: product.wbUrl || '', ozonUrl: product.ozonUrl || '', promoCode: product.promoCode });
    setEditModal(true); setEditError(''); setEditSuccess('');
  }

  async function handleUpdateProduct(e: React.FormEvent) {
    e.preventDefault();
    if (!editingProduct) return;
    setEditSaving(true); setEditError(''); setEditSuccess('');
    const tok = localStorage.getItem('accessToken');
    if (!tok) return;
    try {
      const res = await fetch(`${API_BASE_URL}/sellers/products/${editingProduct.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` },
        body: JSON.stringify({ name: editForm.name, description: editForm.description || undefined, wbUrl: editForm.wbUrl || undefined, ozonUrl: editForm.ozonUrl || undefined, promoCode: editForm.promoCode }),
      });
      const data = await res.json();
      if (!res.ok) setEditError(typeof data.message === 'string' ? data.message : 'Ошибка');
      else { setEditSuccess('✅ Сохранено'); await loadProducts(tok); setTimeout(() => setEditModal(false), 1000); }
    } catch { setEditError('Не удалось отправить'); }
    finally { setEditSaving(false); }
  }

  function openBookingModal(product: Product) {
    setSelectedProduct(product); setBookingModal(true);
    setBookingError(''); setBookingSuccess(''); setSelectedSlot(''); setBookingDates({ start: '', end: '' });
    const tok = localStorage.getItem('accessToken');
    if (tok) loadFreeSlots(tok);
  }

  async function handleBooking(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedProduct || !selectedSlot) return;
    setBookingError(''); setBookingSuccess('');
    const tok = localStorage.getItem('accessToken');
    if (!tok) return;
    try {
      const res = await fetch(`${API_BASE_URL}/sellers/bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` },
        body: JSON.stringify({ slotId: selectedSlot, productId: selectedProduct.id, startDate: new Date(bookingDates.start).toISOString(), endDate: new Date(bookingDates.end).toISOString() }),
      });
      const data = await res.json();
      if (!res.ok) setBookingError(typeof data.message === 'string' ? data.message : 'Ошибка');
      else { setBookingSuccess(`✅ Забронирован до ${new Date(bookingDates.end).toLocaleDateString('ru-RU')}`); await loadFreeSlots(tok); setTimeout(() => setBookingModal(false), 1500); }
    } catch { setBookingError('Не удалось отправить'); }
  }

  async function handleCreateSlot(e: React.FormEvent) {
    e.preventDefault();
    setCreatingSlot(true); setSlotError('');
    const tok = localStorage.getItem('accessToken');
    if (!tok || !point) return;
    try {
      const res = await fetch(`${API_BASE_URL}/franchisee/points/${point.id}/slots`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` },
        body: JSON.stringify(newSlotForm),
      });
      const data = await res.json();
      if (!res.ok) setSlotError(typeof data.message === 'string' ? data.message : 'Ошибка');
      else { setNewSlotForm({ number: '', zone: 'STANDARD' }); await loadPoint(tok); }
    } catch { setSlotError('Не удалось отправить'); }
    finally { setCreatingSlot(false); }
  }

  async function downloadSlotQR(slotId: string, slotNumber: string) {
    const qrUrl = `${APP_URL}/s/${slotId}`;
    const imgSrc = `https://api.qrserver.com/v1/create-qr-code/?size=500x500&data=${encodeURIComponent(qrUrl)}`;
    try {
      const res = await fetch(imgSrc);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = `qr-slot-${slotNumber}.png`;
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch { alert('Не удалось скачать QR'); }
  }

  function toggleSlot(slotId: string, tok: string) {
    if (expandedSlotId === slotId) {
      setExpandedSlotId(null);
    } else {
      setExpandedSlotId(slotId);
      if (!slotScanStats[slotId]) {
        loadSlotScanStats(tok, slotId);
      }
    }
  }

  // Функции жизненного цикла товара

  function openShipModal(product: any) {
    setShippingProduct(product);
    setShipForm({ trackingNumber: '', deliveryService: 'СДЭК' });
    setShipModal(true);
    setShipError('');
    setShipSuccess('');
  }

  async function handleShipProduct(e: React.FormEvent) {
    e.preventDefault();
    if (!shippingProduct) return;
    setShipError('');
    const tok = localStorage.getItem('accessToken');
    if (!tok) return;
    try {
      const res = await fetch(`${API_BASE_URL}/sellers/products/${shippingProduct.id}/ship`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` },
        body: JSON.stringify(shipForm),
      });
      if (res.ok) {
        setShipSuccess('✅ Товар отправлен');
        await loadProducts(tok);
        setTimeout(() => setShipModal(false), 1500);
      } else {
        const data = await res.json();
        setShipError(data.message || 'Ошибка');
      }
    } catch { setShipError('Ошибка сети'); }
  }

  function openReturnModal(product: any) {
    setReturningProduct(product);
    setReturnModal(true);
  }

  async function handleReturnProduct() {
    if (!returningProduct) return;
    const tok = localStorage.getItem('accessToken');
    if (!tok) return;
    try {
      const res = await fetch(`${API_BASE_URL}/sellers/products/${returningProduct.id}/return`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${tok}` },
      });
      if (res.ok) {
        await loadProducts(tok);
        setReturnModal(false);
      } else {
        alert('Не удалось отметить возврат');
      }
    } catch { alert('Ошибка сети'); }
  }

  
  // Функции модерации для франчайзи
  async function loadPendingProducts() {
    if (!point) return;
    const all: any[] = [];
    for (const slot of (point.slots || [])) {
      const prod = slot.currentBooking?.product;
      if (prod && ['SUBMITTED','APPROVED','SHIPPING','DELIVERED','PREPARING'].includes(prod.status)) {
        all.push({ ...prod, slotNumber: slot.number });
      }
    }
    setPendingProducts(all.filter(p => p.status === 'SUBMITTED'));
    setActiveProducts(all.filter(p => ['APPROVED','SHIPPING','DELIVERED','PREPARING'].includes(p.status)));
  }

  async function handleApprove(productId: string) {
    const tok = localStorage.getItem('accessToken');
    if (!tok) return;
    try {
      const res = await fetch(`${API_BASE_URL}/sellers/products/${productId}/approve`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${tok}` },
      });
      if (res.ok) {
        await loadPendingProducts();
        alert('✅ Товар одобрен');
      } else {
        const data = await res.json();
        alert(data.message || 'Ошибка одобрения');
      }
    } catch { alert('Ошибка сети'); }
  }

  function openRejectModal(product: any) {
    setRejectingProduct(product);
    setRejectReason('');
    setRejectError('');
    setRejectModal(true);
  }

  async function handleReject(e: React.FormEvent) {
    e.preventDefault();
    if (!rejectingProduct || !rejectReason) return;
    setRejectError('');
    const tok = localStorage.getItem('accessToken');
    if (!tok) return;
    try {
      const res = await fetch(`${API_BASE_URL}/sellers/products/${rejectingProduct.id}/reject`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` },
        body: JSON.stringify({ reason: rejectReason }),
      });
      if (res.ok) {
        await loadPendingProducts();
        setRejectModal(false);
      } else {
        const data = await res.json();
        setRejectError(data.message || 'Ошибка');
      }
    } catch { setRejectError('Ошибка сети'); }
  }

  function openReceiveModal(product: any) {
    setReceivingProduct(product);
    setReceiveModal(true);
  }

  async function handleReceive() {
    if (!receivingProduct) return;
    const tok = localStorage.getItem('accessToken');
    if (!tok) return;
    try {
      const res = await fetch(`${API_BASE_URL}/sellers/products/${receivingProduct.id}/receive`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${tok}` },
      });
      if (res.ok) {
        await loadPendingProducts();
        setReceiveModal(false);
      } else {
        alert('Не удалось отметить получение');
      }
    } catch { alert('Ошибка сети'); }
  }

  function openReadyModal(product: any) {
    setReadyProduct(product);
    setReadyModal(true);
  }

  async function handleReady() {
    if (!readyProduct) return;
    const tok = localStorage.getItem('accessToken');
    if (!tok) return;
    try {
      const res = await fetch(`${API_BASE_URL}/sellers/products/${readyProduct.id}/ready`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${tok}` },
      });
      if (res.ok) {
        await loadPendingProducts();
        setReadyModal(false);
      } else {
        alert('Не удалось отметить подготовку');
      }
    } catch { alert('Ошибка сети'); }
  }

  function openDisplayModal(product: any) {
    setDisplayProduct(product);
    setDisplayPhotos('');
    setDisplayNotes('');
    setDisplayModal(true);
  }

  async function handleDisplay(e: React.FormEvent) {
    e.preventDefault();
    if (!displayProduct) return;
    const tok = localStorage.getItem('accessToken');
    if (!tok) return;
    const photos = displayPhotos.split('\n').filter((url: string) => url.trim());
    try {
      const res = await fetch(`${API_BASE_URL}/sellers/products/${displayProduct.id}/display`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` },
        body: JSON.stringify({ photos, notes: displayNotes || undefined }),
      });
      if (res.ok) {
        await loadPendingProducts();
        setDisplayModal(false);
      } else {
        const data = await res.json();
        alert(data.message || 'Ошибка');
      }
    } catch { alert('Ошибка сети'); }
  }

  function getStatusBadge(status: string) {
    const map: Record<string, string> = { FREE: 'bg-green-100 text-green-700', RESERVED: 'bg-yellow-100 text-yellow-700', ACTIVE: 'bg-blue-100 text-blue-700', ARCHIVED: 'bg-gray-100 text-gray-500' };
    const labels: Record<string, string> = { FREE: 'Свободен', RESERVED: 'Занят', ACTIVE: 'Активен', ARCHIVED: 'Архив' };
    return <span className={`text-xs px-2 py-0.5 rounded-full ${map[status] || 'bg-gray-100'}`}>{labels[status] || status}</span>;
  }

  function getZoneBadge(zone: string) {
    const map: Record<string, string> = { STANDARD: 'bg-gray-100 text-gray-700', PREMIUM: 'bg-purple-100 text-purple-700', ENTRANCE: 'bg-orange-100 text-orange-700' };
    return <span className={`text-xs px-2 py-0.5 rounded-full ${map[zone] || 'bg-gray-100'}`}>{zone}</span>;
  }

  function formatDateTime(iso: string) {
    const d = new Date(iso);
    return d.toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  if (loading) {
    return <main className="flex min-h-screen items-center justify-center bg-gray-50"><p className="text-gray-600">Загрузка...</p></main>;
  }
  if (!user) return null;

  return (
    <main className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-6 py-4 flex justify-between items-center">
          <h1 className="text-xl font-bold text-gray-900">🏪 Showroom 33</h1>
          <button onClick={() => { localStorage.removeItem('accessToken'); localStorage.removeItem('refreshToken'); router.push('/login'); }} className="text-sm text-gray-600 hover:text-gray-900">Выйти</button>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-6 py-6">
        {user.role === 'ADMIN' && (
          <div className="bg-white rounded-xl shadow-sm p-5 mb-5">
            <h2 className="text-lg font-semibold text-gray-900 mb-2">🛠️ Панель администратора</h2>
            <p className="text-sm text-gray-600 mb-3">Управление пользователями, франчайзи, тарифами и статистикой платформы.</p>
            <a href="/admin" className="inline-block bg-blue-600 text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-blue-700">Перейти в админ-панель</a>
          </div>
        )}

        <div className="bg-white rounded-xl shadow-sm p-5 mb-5">
          <h2 className="text-lg font-semibold text-gray-900 mb-1">Добро пожаловать, {user.email}</h2>
          <p className="text-sm text-gray-600">Роль: <span className="font-medium">{user.role === 'SELLER' ? 'Продавец' : user.role === 'FRANCHISEE' ? 'Франчайзи' : user.role}</span></p>
          {user.seller && <p className="text-sm text-gray-600">Бренд: <span className="font-medium">{user.seller.brandName || 'Не указан'}</span></p>}
          {user.franchisee && <p className="text-sm text-gray-600">Компания: <span className="font-medium">{user.franchisee.companyName || 'Не указана'}</span>{user.franchisee.city && <span className="ml-2">· {user.franchisee.city}</span>}</p>}
        </div>

        {/* ===== ФРАНЧАЙЗИ ===== */}
        {user.role === 'FRANCHISEE' && (
          <>
            {pointStats && (
              <div className="bg-white rounded-xl shadow-sm p-5 mb-5">
                <div className="flex flex-wrap items-end justify-between gap-4 mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">📊 Статистика точки</h3>
                  <div className="flex items-end gap-2 flex-wrap">
                    <div>
                      <label className="block text-xs text-gray-600 mb-1">С даты</label>
                      <input type="date" value={dateFilter.startDate} onChange={(e) => setDateFilter({ ...dateFilter, startDate: e.target.value })} className="px-2 py-1 border border-gray-300 rounded text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-600 mb-1">По дату</label>
                      <input type="date" value={dateFilter.endDate} onChange={(e) => setDateFilter({ ...dateFilter, endDate: e.target.value })} className="px-2 py-1 border border-gray-300 rounded text-sm" />
                    </div>
                    <button onClick={() => setDateFilter({ startDate: '', endDate: '' })} className="px-3 py-1 text-sm bg-gray-100 text-gray-700 rounded hover:bg-gray-200">Сбросить</button>
                  </div>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div className="p-3 bg-gray-50 rounded-lg">
                    <p className="text-xs text-gray-600">Всего сканирований</p>
                    <p className="text-2xl font-bold text-gray-900">{pointStats.totalScans}</p>
                  </div>
                  <div className="p-3 bg-gray-50 rounded-lg">
                    <p className="text-xs text-gray-600">Сегодня</p>
                    <p className="text-2xl font-bold text-green-600">{pointStats.todayScans}</p>
                  </div>
                  <div className="p-3 bg-gray-50 rounded-lg">
                    <p className="text-xs text-gray-600">Всего слотов</p>
                    <p className="text-2xl font-bold text-gray-900">{pointStats.totalSlots}</p>
                  </div>
                  <div className="p-3 bg-gray-50 rounded-lg">
                    <p className="text-xs text-gray-600">Занято</p>
                    <p className="text-2xl font-bold text-blue-600">{pointStats.occupiedSlots}</p>
                  </div>
                </div>
              </div>
            )}

            <div className="bg-white rounded-xl shadow-sm p-5 mb-5">
              <h3 className="text-base font-semibold text-gray-900 mb-3">➕ Добавить слот</h3>
              {slotError && <div className="mb-3 p-2 bg-red-50 border border-red-200 rounded text-red-700 text-sm">{slotError}</div>}
              <form onSubmit={handleCreateSlot} className="flex gap-3 items-end flex-wrap">
                <div className="flex-1 min-w-[200px]">
                  <label className="block text-xs font-medium text-gray-700 mb-1">Номер слота *</label>
                  <input type="text" value={newSlotForm.number} onChange={(e) => setNewSlotForm({ ...newSlotForm, number: e.target.value })} required className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm" placeholder="Например: C1" />
                </div>
                <div className="w-32">
                  <label className="block text-xs font-medium text-gray-700 mb-1">Зона</label>
                  <select value={newSlotForm.zone} onChange={(e) => setNewSlotForm({ ...newSlotForm, zone: e.target.value })} className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm">
                    <option value="STANDARD">Standard</option>
                    <option value="PREMIUM">Premium</option>
                    <option value="ENTRANCE">Entrance</option>
                  </select>
                </div>
                <button type="submit" disabled={creatingSlot} className="bg-blue-600 text-white px-4 py-1.5 rounded text-sm font-medium hover:bg-blue-700 disabled:opacity-50">{creatingSlot ? '...' : 'Создать'}</button>
              </form>
            </div>

            <div className="bg-white rounded-xl shadow-sm p-5">
              <h3 className="text-base font-semibold text-gray-900 mb-3">📍 Все слоты ({point?.slots.length || 0})</h3>
              {point?.slots.length === 0 ? (
                <p className="text-gray-500 text-sm">Пока нет слотов</p>
              ) : (
                <div className="space-y-2">
                  {point.slots.map((slot) => {
                    const isExpanded = expandedSlotId === slot.id;
                    const scanStats = slotScanStats[slot.id];
                    const slotPublicUrl = `${APP_URL}/s/${slot.id}`;
                    const qrImgUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(slotPublicUrl)}`;
                    const tok = localStorage.getItem('accessToken');
                    return (
                      <div key={slot.id} className="border border-gray-200 rounded-lg overflow-hidden">
                        <div onClick={() => tok && toggleSlot(slot.id, tok)} className="flex items-center justify-between p-3 cursor-pointer hover:bg-gray-50 transition">
                          <div className="flex items-center gap-3 flex-1 min-w-0">
                            <span className="text-gray-400 text-sm">{isExpanded ? '▼' : '▶'}</span>
                            <span className="font-bold text-gray-900">Слот {slot.number}</span>
                            {getZoneBadge(slot.zone)}
                            {getStatusBadge(slot.status)}
                            {slot.currentBooking && <span className="text-xs text-gray-500 truncate">· {slot.currentBooking.product.name}</span>}
                          </div>
                          <div className="flex items-center gap-2 flex-shrink-0">
                            {scanStats && <span className="text-xs text-gray-500">📊 {scanStats.totalScans} скан.</span>}
                            <button onClick={(e) => { e.stopPropagation(); downloadSlotQR(slot.id, slot.number); }} className="text-xs bg-indigo-600 text-white px-2 py-1 rounded hover:bg-indigo-700">⬇️ QR</button>
                          </div>
                        </div>
                        {isExpanded && (
                          <div className="border-t border-gray-200 p-4 bg-gray-50">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div>
                                <h4 className="text-sm font-semibold text-gray-700 mb-2">Информация о слоте</h4>
                                <div className="text-sm space-y-1">
                                  <p><span className="text-gray-500">Адрес:</span> {point?.tcName}, {point?.address}</p>
                                  <p><span className="text-gray-500">Зона:</span> {slot.zone}</p>
                                  <p><span className="text-gray-500">Статус:</span> {slot.status}</p>
                                  <p className="font-mono text-xs text-gray-400 break-all">{slotPublicUrl}</p>
                                </div>
                                {slot.currentBooking ? (
                                  <div className="mt-3 pt-3 border-t border-gray-200">
                                    <h4 className="text-sm font-semibold text-gray-700 mb-2">📦 Текущий арендатор</h4>
                                    <div className="text-sm space-y-1">
                                      <p><span className="text-gray-500">Арендатор:</span> {slot.currentBooking.seller.user.email}</p>
                                      <p><span className="text-gray-500">Товар:</span> {slot.currentBooking.product.name}</p>
                                      <p><span className="text-gray-500">Промокод:</span> {slot.currentBooking.product.promoCode}</p>
                                      <p><span className="text-gray-500">Период:</span> {new Date(slot.currentBooking.startDate).toLocaleDateString('ru-RU')} — {new Date(slot.currentBooking.endDate).toLocaleDateString('ru-RU')}</p>
                                      <p><span className="text-gray-500">Сумма:</span> {slot.currentBooking.totalAmount} ₽</p>
                                    </div>
                                  </div>
                                ) : (
                                  <div className="mt-3 pt-3 border-t border-gray-200"><p className="text-sm text-gray-500">Свободен — готов к бронированию</p></div>
                                )}
                                <div className="mt-3 pt-3 border-t border-gray-200 flex items-center gap-3">
                                  <img src={qrImgUrl} alt={`QR ${slot.number}`} className="w-20 h-20 border border-gray-200 rounded bg-white" />
                                  <div className="text-xs text-gray-500">
                                    <p className="font-medium text-gray-700">QR-код слота</p>
                                    <p>Постоянный — не меняется при смене арендатора</p>
                                  </div>
                                </div>
                              </div>
                              <div>
                                <h4 className="text-sm font-semibold text-gray-700 mb-2">📊 Сканирования этого слота</h4>
                                {!scanStats ? <p className="text-sm text-gray-500">Загрузка...</p> :
                                 scanStats.totalScans === 0 ? <p className="text-sm text-gray-500">Пока нет сканирований</p> :
                                 <>
                                   <div className="grid grid-cols-2 gap-2 mb-3">
                                     <div className="p-2 bg-white rounded border border-gray-200">
                                       <p className="text-xs text-gray-600">Всего</p>
                                       <p className="text-xl font-bold text-gray-900">{scanStats.totalScans}</p>
                                     </div>
                                     <div className="p-2 bg-white rounded border border-gray-200">
                                       <p className="text-xs text-gray-600">Сегодня</p>
                                       <p className="text-xl font-bold text-green-600">{scanStats.todayScans}</p>
                                     </div>
                                   </div>
                                   {scanStats.scansByDay && scanStats.scansByDay.length > 0 && (
                                     <div className="mb-3">
                                       <p className="text-xs font-medium text-gray-600 mb-1">По дням:</p>
                                       <div className="max-h-32 overflow-y-auto space-y-1">
                                         {scanStats.scansByDay.map((item: any) => (
                                           <div key={item.day} className="flex justify-between text-xs bg-white px-2 py-1 rounded border border-gray-100">
                                             <span>{new Date(item.day).toLocaleDateString('ru-RU')}</span>
                                             <span className="font-medium">{item.count}</span>
                                           </div>
                                         ))}
                                       </div>
                                     </div>
                                   )}
                                   {scanStats.scans && scanStats.scans.length > 0 && (
                                     <div>
                                       <p className="text-xs font-medium text-gray-600 mb-1">Последние:</p>
                                       <div className="max-h-40 overflow-y-auto space-y-1">
                                         {scanStats.scans.slice(0, 10).map((scan: any) => (
                                           <div key={scan.id} className="flex justify-between items-center text-xs bg-white px-2 py-1 rounded border border-gray-100">
                                             <div>
                                               <p className="font-medium text-gray-900">{scan.product?.name || '—'}</p>
                                               <p className="text-gray-400">Промокод: {scan.product?.promoCode || '—'}</p>
                                             </div>
                                             <p className="text-gray-500">{formatDateTime(scan.scannedAt)}</p>
                                           </div>
                                         ))}
                                       </div>
                                     </div>
                                   )}
                                 </>
                                }
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}

        {/* ===== СЕЛЛЕР ===== */}
        
            {/* Товары на модерации */}
            {pendingProducts.length > 0 && (
              <div className="bg-white rounded-xl shadow-sm p-5 mb-5">
                <h3 className="text-base font-semibold text-gray-900 mb-3">📋 Товары на модерации ({pendingProducts.length})</h3>
                <div className="space-y-2">
                  {pendingProducts.map((p: any) => (
                    <div key={p.id} className="p-4 border border-yellow-200 bg-yellow-50 rounded-lg">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <p className="font-medium text-gray-900">{p.name}</p>
                          <p className="text-xs text-gray-600">Бренд: {p.seller?.brandName || '—'}</p>
                          <p className="text-xs text-gray-600">Слот: {p.slotNumber}</p>
                          {p.description && <p className="text-xs text-gray-700 mt-1">{p.description}</p>}
                        </div>
                        <span className="text-xs px-2 py-1 rounded-full bg-yellow-200 text-yellow-800">На модерации</span>
                      </div>
                      <div className="flex gap-2 mt-3">
                        <button onClick={() => handleApprove(p.id)} className="text-xs bg-green-600 text-white px-3 py-1.5 rounded hover:bg-green-700">✅ Одобрить</button>
                        <button onClick={() => openRejectModal(p)} className="text-xs bg-red-600 text-white px-3 py-1.5 rounded hover:bg-red-700">❌ Отклонить</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Активные товары (в процессе) */}
            {activeProducts.length > 0 && (
              <div className="bg-white rounded-xl shadow-sm p-5 mb-5">
                <h3 className="text-base font-semibold text-gray-900 mb-3">📦 Товары в процессе ({activeProducts.length})</h3>
                <div className="space-y-2">
                  {activeProducts.map((p: any) => {
                    const statusLabel = getProductStatusLabel(p.status);
                    const statusColor = getProductStatusColor(p.status);
                    return (
                      <div key={p.id} className="p-4 border border-gray-200 rounded-lg">
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="font-medium text-gray-900">{p.name}</p>
                              <span className={`text-xs px-2 py-0.5 rounded-full ${statusColor}`}>{statusLabel}</span>
                            </div>
                            <p className="text-xs text-gray-600">Бренд: {p.seller?.brandName || '—'}</p>
                            <p className="text-xs text-gray-600">Слот: {p.slotNumber}</p>
                            {p.trackingNumber && <p className="text-xs text-gray-500">Трек: {p.trackingNumber} ({p.deliveryService})</p>}
                            {p.rejectionReason && <p className="text-xs text-red-600 mt-1">Причина отказа: {p.rejectionReason}</p>}
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2 mt-3">
                          {p.status === 'APPROVED' && (
                            <span className="text-xs text-green-600 px-2 py-1">⏳ Ожидается отправка селлером...</span>
                          )}
                          {p.status === 'SHIPPING' && (
                            <button onClick={() => openReceiveModal(p)} className="text-xs bg-indigo-600 text-white px-3 py-1.5 rounded hover:bg-indigo-700">📥 Отметить получение</button>
                          )}
                          {p.status === 'DELIVERED' && (
                            <button onClick={() => openReadyModal(p)} className="text-xs bg-purple-600 text-white px-3 py-1.5 rounded hover:bg-purple-700">✨ Готовится к выставке</button>
                          )}
                          {p.status === 'PREPARING' && (
                            <button onClick={() => openDisplayModal(p)} className="text-xs bg-emerald-600 text-white px-3 py-1.5 rounded hover:bg-emerald-700">🖼️ На витрину + фотоотчёт</button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

        {user.role === 'SELLER' && (
          <>
            {sellerStats && (
              <div className="bg-white rounded-xl shadow-sm p-5 mb-5">
                <div className="flex flex-wrap items-end justify-between gap-4 mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">📊 Моя статистика</h3>
                  <div className="flex items-end gap-2 flex-wrap">
                    <div>
                      <label className="block text-xs text-gray-600 mb-1">С даты</label>
                      <input type="date" value={dateFilter.startDate} onChange={(e) => setDateFilter({ ...dateFilter, startDate: e.target.value })} className="px-2 py-1 border border-gray-300 rounded text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-600 mb-1">По дату</label>
                      <input type="date" value={dateFilter.endDate} onChange={(e) => setDateFilter({ ...dateFilter, endDate: e.target.value })} className="px-2 py-1 border border-gray-300 rounded text-sm" />
                    </div>
                    <button onClick={() => setDateFilter({ startDate: '', endDate: '' })} className="px-3 py-1 text-sm bg-gray-100 text-gray-700 rounded hover:bg-gray-200">Сбросить</button>
                  </div>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div className="p-3 bg-gray-50 rounded-lg">
                    <p className="text-xs text-gray-600">Всего сканирований</p>
                    <p className="text-2xl font-bold text-gray-900">{sellerStats.totalScans}</p>
                  </div>
                  <div className="p-3 bg-gray-50 rounded-lg">
                    <p className="text-xs text-gray-600">Сегодня</p>
                    <p className="text-2xl font-bold text-green-600">{sellerStats.todayScans}</p>
                  </div>
                  <div className="p-3 bg-gray-50 rounded-lg">
                    <p className="text-xs text-gray-600">Бронирований</p>
                    <p className="text-2xl font-bold text-gray-900">{sellerStats.totalBookings}</p>
                  </div>
                  <div className="p-3 bg-gray-50 rounded-lg">
                    <p className="text-xs text-gray-600">Активных</p>
                    <p className="text-2xl font-bold text-blue-600">{sellerStats.activeBookings}</p>
                  </div>
                </div>
              </div>
            )}

            <div className="bg-white rounded-xl shadow-sm p-5 mb-5">
              <h3 className="text-base font-semibold text-gray-900 mb-3">➕ Добавить товар</h3>
              {formError && <div className="mb-3 p-2 bg-red-50 border border-red-200 rounded text-red-700 text-sm">{formError}</div>}
              <form onSubmit={handleCreateProduct} className="space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Название *</label>
                    <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm" placeholder="Например: Кухонный нож" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Промокод *</label>
                    <input type="text" value={form.promoCode} onChange={(e) => setForm({ ...form, promoCode: e.target.value })} required className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm" placeholder="Например: KNIFE15" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Описание</label>
                  <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm" placeholder="Краткое описание" />
                </div>
                <button type="submit" disabled={submitting} className="bg-blue-600 text-white px-4 py-1.5 rounded text-sm font-medium hover:bg-blue-700 disabled:opacity-50">{submitting ? '...' : 'Добавить'}</button>
              </form>
            </div>

            <div className="bg-white rounded-xl shadow-sm p-5">
              <h3 className="text-base font-semibold text-gray-900 mb-3">📦 Мои товары ({products.length})</h3>
              {products.length === 0 ? (
                <p className="text-gray-500 text-sm">Пока нет товаров</p>
              ) : (
                <div className="space-y-2">
                  {products.map((p) => {
                    const statusLabel = getProductStatusLabel(p.status);
                    const statusColor = getProductStatusColor(p.status);
                    return (
                      <div key={p.id} className="p-4 border border-gray-200 rounded-lg">
                        <div className="flex justify-between items-start mb-3 flex-wrap gap-2">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap mb-1">
                              <p className="font-medium text-gray-900 text-sm">{p.name}</p>
                              <span className={`text-xs px-2 py-0.5 rounded-full ${statusColor}`}>{statusLabel}</span>
                            </div>
                            <p className="text-xs text-gray-500">Промокод: {p.promoCode}</p>
                            {p.wbUrl && <p className="text-xs text-purple-600 truncate">WB: {p.wbUrl}</p>}
                            {p.ozonUrl && <p className="text-xs text-blue-600 truncate">Ozon: {p.ozonUrl}</p>}
                            {p.trackingNumber && <p className="text-xs text-gray-500">Трек: {p.trackingNumber} ({p.deliveryService || '—'})</p>}
                            {p.rejectionReason && <p className="text-xs text-red-600 mt-1">Причина отказа: {p.rejectionReason}</p>}
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <a href={`/label/${p.id}`} target="_blank" className="text-xs bg-purple-600 text-white px-2 py-1 rounded hover:bg-purple-700">🏷️ Этикетка</a>
                          <button onClick={() => openEditModal(p)} className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded hover:bg-gray-200">✏️ Редактировать</button>
                          {p.status === 'DRAFT' && (
                            <button onClick={() => openBookingModal(p)} className="text-xs bg-green-600 text-white px-2 py-1 rounded hover:bg-green-700">📅 Забронировать слот</button>
                          )}
                          {p.status === 'APPROVED' && (
                            <button onClick={() => openShipModal(p)} className="text-xs bg-indigo-600 text-white px-2 py-1 rounded hover:bg-indigo-700">🚚 Отправил</button>
                          )}
                          {p.status === 'SHIPPING' && (
                            <span className="text-xs text-blue-600 px-2 py-1">⏳ Ожидается получение франчайзи...</span>
                          )}
                          {p.status === 'DISPLAYED' && (
                            <button onClick={() => openReturnModal(p)} className="text-xs bg-orange-600 text-white px-2 py-1 rounded hover:bg-orange-700">↩️ Забрать товар</button>
                          )}
                          {p.status === 'RETURNED' && (
                            <span className="text-xs text-gray-500 px-2 py-1">✅ Товар возвращён</span>
                          )}
                          {p.status === 'REJECTED' && (
                            <button onClick={() => openEditModal(p)} className="text-xs bg-gray-600 text-white px-2 py-1 rounded hover:bg-gray-700">✏️ Исправить</button>
                          )}
                          {p.status === 'SUBMITTED' && (
                            <span className="text-xs text-yellow-600 px-2 py-1">⏳ На модерации у франчайзи</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* Модалка редактирования товара */}
      {editModal && editingProduct && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="p-5">
              <div className="flex justify-between items-start mb-4">
                <h3 className="text-lg font-semibold text-gray-900">Редактировать товар</h3>
                <button onClick={() => setEditModal(false)} className="text-gray-400 hover:text-gray-600 text-2xl">×</button>
              </div>
              {editError && <div className="mb-3 p-2 bg-red-50 border border-red-200 rounded text-red-700 text-sm">{editError}</div>}
              {editSuccess && <div className="mb-3 p-2 bg-green-50 border border-green-200 rounded text-green-700 text-sm">{editSuccess}</div>}
              <form onSubmit={handleUpdateProduct} className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Название *</label>
                  <input type="text" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} required className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Промокод *</label>
                  <input type="text" value={editForm.promoCode} onChange={(e) => setEditForm({ ...editForm, promoCode: e.target.value })} required className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Описание</label>
                  <textarea value={editForm.description} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} rows={2} className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Ссылка WB</label>
                  <input type="url" value={editForm.wbUrl} onChange={(e) => setEditForm({ ...editForm, wbUrl: e.target.value })} className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm" placeholder="https://www.wildberries.ru/..." />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Ссылка Ozon</label>
                  <input type="url" value={editForm.ozonUrl} onChange={(e) => setEditForm({ ...editForm, ozonUrl: e.target.value })} className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm" placeholder="https://www.ozon.ru/..." />
                </div>
                <div className="flex gap-2 pt-2">
                  <button type="button" onClick={() => setEditModal(false)} className="flex-1 bg-gray-100 text-gray-700 py-1.5 rounded text-sm font-medium hover:bg-gray-200">Отмена</button>
                  <button type="submit" disabled={editSaving} className="flex-1 bg-blue-600 text-white py-1.5 rounded text-sm font-medium hover:bg-blue-700 disabled:opacity-50">{editSaving ? '...' : 'Сохранить'}</button>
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
            <div className="p-5">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Бронирование слота</h3>
                  <p className="text-sm text-gray-600">Товар: <span className="font-medium">{selectedProduct.name}</span></p>
                </div>
                <button onClick={() => setBookingModal(false)} className="text-gray-400 hover:text-gray-600 text-2xl">×</button>
              </div>
              {bookingError && <div className="mb-3 p-2 bg-red-50 border border-red-200 rounded text-red-700 text-sm">{bookingError}</div>}
              {bookingSuccess && <div className="mb-3 p-2 bg-green-50 border border-green-200 rounded text-green-700 text-sm">{bookingSuccess}</div>}
              <form onSubmit={handleBooking} className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-2">Свободный слот ({slots.length})</label>
                  {slotsLoading ? <p className="text-sm text-gray-500">Загрузка...</p> :
                   slots.length === 0 ? <p className="text-sm text-red-600">Нет свободных слотов</p> :
                   <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto">
                     {slots.map((s) => (
                       <label key={s.id} className={`flex flex-col p-2 border rounded cursor-pointer ${selectedSlot === s.id ? 'border-blue-500 bg-blue-50' : 'border-gray-200'}`}>
                         <input type="radio" name="slot" value={s.id} checked={selectedSlot === s.id} onChange={() => setSelectedSlot(s.id)} className="sr-only" />
                         <span className="font-medium text-sm text-gray-900">Слот {s.number}</span>
                         <span className="text-xs text-gray-500">{s.point.tcName}</span>
                         <span className="text-xs mt-1">
                           <span className={`px-1 py-0.5 rounded text-xs ${s.zone === 'PREMIUM' ? 'bg-purple-100 text-purple-700' : s.zone === 'ENTRANCE' ? 'bg-orange-100 text-orange-700' : 'bg-gray-100 text-gray-700'}`}>{s.zone}</span>
                         </span>
                       </label>
                     ))}
                   </div>
                  }
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Дата начала *</label>
                    <input type="date" value={bookingDates.start} onChange={(e) => setBookingDates({ ...bookingDates, start: e.target.value })} required min={new Date().toISOString().split('T')[0]} className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Дата окончания *</label>
                    <input type="date" value={bookingDates.end} onChange={(e) => setBookingDates({ ...bookingDates, end: e.target.value })} required min={bookingDates.start || new Date().toISOString().split('T')[0]} className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm" />
                  </div>
                </div>
                <div className="flex gap-2 pt-2">
                  <button type="button" onClick={() => setBookingModal(false)} className="flex-1 bg-gray-100 text-gray-700 py-1.5 rounded text-sm font-medium hover:bg-gray-200">Отмена</button>
                  <button type="submit" disabled={!selectedSlot || !bookingDates.start || !bookingDates.end} className="flex-1 bg-blue-600 text-white py-1.5 rounded text-sm font-medium hover:bg-blue-700 disabled:opacity-50">Забронировать за 5000₽</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Модалка отправки товара */}
      {shipModal && shippingProduct && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full">
            <div className="p-5">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Товар отправлен</h3>
                  <p className="text-sm text-gray-600">{shippingProduct.name}</p>
                </div>
                <button onClick={() => setShipModal(false)} className="text-gray-400 hover:text-gray-600 text-2xl">×</button>
              </div>
              {shipError && <div className="mb-3 p-2 bg-red-50 border border-red-200 rounded text-red-700 text-sm">{shipError}</div>}
              {shipSuccess && <div className="mb-3 p-2 bg-green-50 border border-green-200 rounded text-green-700 text-sm">{shipSuccess}</div>}
              <form onSubmit={handleShipProduct} className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Служба доставки *</label>
                  <select value={shipForm.deliveryService} onChange={(e) => setShipForm({ ...shipForm, deliveryService: e.target.value })} className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm">
                    <option value="СДЭК">СДЭК</option>
                    <option value="Почта России">Почта России</option>
                    <option value="Boxberry">Boxberry</option>
                    <option value="Другое">Другое</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Трек-номер *</label>
                  <input type="text" value={shipForm.trackingNumber} onChange={(e) => setShipForm({ ...shipForm, trackingNumber: e.target.value })} required className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm" placeholder="Например: 1234567890" />
                </div>
                <div className="flex gap-2 pt-2">
                  <button type="button" onClick={() => setShipModal(false)} className="flex-1 bg-gray-100 text-gray-700 py-1.5 rounded text-sm font-medium hover:bg-gray-200">Отмена</button>
                  <button type="submit" className="flex-1 bg-indigo-600 text-white py-1.5 rounded text-sm font-medium hover:bg-indigo-700">Подтвердить отправку</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Модалка возврата товара */}
      
      {/* Модалка отклонения товара */}
      {rejectModal && rejectingProduct && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full">
            <div className="p-5">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Отклонить товар</h3>
                  <p className="text-sm text-gray-600">{rejectingProduct.name}</p>
                </div>
                <button onClick={() => setRejectModal(false)} className="text-gray-400 hover:text-gray-600 text-2xl">×</button>
              </div>
              {rejectError && <div className="mb-3 p-2 bg-red-50 border border-red-200 rounded text-red-700 text-sm">{rejectError}</div>}
              <form onSubmit={handleReject} className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Причина отклонения *</label>
                  <textarea value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} required rows={3} className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm" placeholder="Например: товар не соответствует описанию" />
                </div>
                <div className="flex gap-2 pt-2">
                  <button type="button" onClick={() => setRejectModal(false)} className="flex-1 bg-gray-100 text-gray-700 py-1.5 rounded text-sm font-medium hover:bg-gray-200">Отмена</button>
                  <button type="submit" className="flex-1 bg-red-600 text-white py-1.5 rounded text-sm font-medium hover:bg-red-700">Отклонить</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Модалка получения товара */}
      {receiveModal && receivingProduct && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full">
            <div className="p-5">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Товар получен</h3>
                  <p className="text-sm text-gray-600">{receivingProduct.name}</p>
                </div>
                <button onClick={() => setReceiveModal(false)} className="text-gray-400 hover:text-gray-600 text-2xl">×</button>
              </div>
              <p className="text-sm text-gray-700 mb-4">Подтвердите, что вы физически получили товар от селлера.</p>
              <div className="flex gap-2">
                <button onClick={() => setReceiveModal(false)} className="flex-1 bg-gray-100 text-gray-700 py-2 rounded-lg font-medium hover:bg-gray-200">Отмена</button>
                <button onClick={handleReceive} className="flex-1 bg-indigo-600 text-white py-2 rounded-lg font-medium hover:bg-indigo-700">Подтвердить получение</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Модалка подготовки товара */}
      {readyModal && readyProduct && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full">
            <div className="p-5">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Подготовка к выставке</h3>
                  <p className="text-sm text-gray-600">{readyProduct.name}</p>
                </div>
                <button onClick={() => setReadyModal(false)} className="text-gray-400 hover:text-gray-600 text-2xl">×</button>
              </div>
              <p className="text-sm text-gray-700 mb-4">Товар подготовлен (поглажен, разложен) и готов к выставке?</p>
              <div className="flex gap-2">
                <button onClick={() => setReadyModal(false)} className="flex-1 bg-gray-100 text-gray-700 py-2 rounded-lg font-medium hover:bg-gray-200">Отмена</button>
                <button onClick={handleReady} className="flex-1 bg-purple-600 text-white py-2 rounded-lg font-medium hover:bg-purple-700">Готов к выставке</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Модалка фотоотчёта */}
      {displayModal && displayProduct && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="p-5">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Фотоотчёт выставки</h3>
                  <p className="text-sm text-gray-600">{displayProduct.name}</p>
                </div>
                <button onClick={() => setDisplayModal(false)} className="text-gray-400 hover:text-gray-600 text-2xl">×</button>
              </div>
              <form onSubmit={handleDisplay} className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Ссылки на фото (по одной на строку)</label>
                  <textarea value={displayPhotos} onChange={(e) => setDisplayPhotos(e.target.value)} rows={4} className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm" placeholder="https://example.com/photo1.jpg&#10;https://example.com/photo2.jpg" />
                  <p className="text-xs text-gray-500 mt-1">Загрузите фото на любой хостинг и вставьте ссылки</p>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Заметки (необязательно)</label>
                  <textarea value={displayNotes} onChange={(e) => setDisplayNotes(e.target.value)} rows={2} className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm" placeholder="Например: товар выставлен в зоне А1" />
                </div>
                <div className="flex gap-2 pt-2">
                  <button type="button" onClick={() => setDisplayModal(false)} className="flex-1 bg-gray-100 text-gray-700 py-1.5 rounded text-sm font-medium hover:bg-gray-200">Отмена</button>
                  <button type="submit" className="flex-1 bg-emerald-600 text-white py-1.5 rounded text-sm font-medium hover:bg-emerald-700">Выставить на витрину</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {returnModal && returningProduct && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full">
            <div className="p-5">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Забрать товар</h3>
                  <p className="text-sm text-gray-600">{returningProduct.name}</p>
                </div>
                <button onClick={() => setReturnModal(false)} className="text-gray-400 hover:text-gray-600 text-2xl">×</button>
              </div>
              <p className="text-sm text-gray-700 mb-4">Подтвердите, что вы забрали товар с витрины. Статус изменится на «Возвращён».</p>
              <div className="flex gap-2">
                <button onClick={() => setReturnModal(false)} className="flex-1 bg-gray-100 text-gray-700 py-2 rounded-lg font-medium hover:bg-gray-200">Отмена</button>
                <button onClick={handleReturnProduct} className="flex-1 bg-orange-600 text-white py-2 rounded-lg font-medium hover:bg-orange-700">Подтвердить возврат</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
