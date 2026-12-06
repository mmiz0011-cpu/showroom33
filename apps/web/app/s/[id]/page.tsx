'use client';
import { useEffect, useRef, useState } from 'react';
import { useParams } from 'next/navigation';

interface Slot {
  id: string;
  number: string;
  zone: string;
  status: string;
  point: { id: string; address: string; tcName: string };
  currentBooking?: {
    id: string;
    startDate: string;
    endDate: string;
    status: string;
    totalAmount: string;
    product: {
      id: string;
      name: string;
      description: string;
      photos: string[];
      wbUrl: string;
      ozonUrl: string;
      promoCode: string;
    };
    seller: {
      brandName: string;
      user: { email: string };
    };
  };
}

export default function PublicSlotPage() {
  const params = useParams();
  const [slot, setSlot] = useState<Slot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const scanRecorded = useRef(false);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`http://localhost:4000/slots/${params.id}/public`);
        if (!res.ok) {
          setError('Слот не найден');
          setLoading(false);
          return;
        }
        const data = await res.json();
        setSlot(data);

        // Записываем сканирование ОДИН раз (защита от Strict Mode)
        if (!scanRecorded.current) {
          scanRecorded.current = true;
          try {
            await fetch('http://localhost:4000/scans', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                slotId: params.id,
                productId: data.currentBooking?.product?.id || null,
                utmSource: 'qr_code',
                utmShelf: data.number,
              }),
            });
          } catch (err) {
            console.error('Не удалось записать сканирование:', err);
          }
        }
      } catch {
        setError('Не удалось загрузить данные');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [params.id]);

  function copyPromoCode() {
    if (slot?.currentBooking?.product.promoCode) {
      navigator.clipboard.writeText(slot.currentBooking.product.promoCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50">
        <p className="text-gray-600">Загрузка...</p>
      </main>
    );
  }

  if (error || !slot) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Слот не найден</h1>
          <p className="text-gray-600">Возможно, ссылка устарела или слот удалён.</p>
        </div>
      </main>
    );
  }

  const booking = slot.currentBooking;

  return (
    <main className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-2xl mx-auto px-6 py-4">
          <h1 className="text-lg font-bold text-gray-900">🏪 {slot.point.tcName}</h1>
          <p className="text-sm text-gray-600">Слот {slot.number} · {slot.point.address}</p>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-6 py-8">
        {booking ? (
          <div className="bg-white rounded-xl shadow-sm p-6">
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-2">{booking.product.name}</h2>
              <p className="text-gray-600">Бренд: {booking.seller.brandName}</p>
            </div>

            {booking.product.photos && booking.product.photos.length > 0 && (
              <div className="mb-6">
                <img
                  src={booking.product.photos[0]}
                  alt={booking.product.name}
                  className="w-full h-64 object-cover rounded-lg"
                />
              </div>
            )}

            {booking.product.description && (
              <p className="text-gray-700 mb-6">{booking.product.description}</p>
            )}

            {booking.product.promoCode && (
              <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <p className="text-sm text-gray-700 mb-2">🎁 Промокод:</p>
                <div className="flex items-center gap-3">
                  <code className="text-xl font-bold text-gray-900">{booking.product.promoCode}</code>
                  <button
                    onClick={copyPromoCode}
                    className="text-sm bg-yellow-200 text-yellow-800 px-3 py-1 rounded hover:bg-yellow-300"
                  >
                    {copied ? '✓ Скопировано' : 'Скопировать'}
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-3 mb-6">
              {booking.product.wbUrl && (
                <a
                  href={booking.product.wbUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block w-full bg-purple-600 text-white text-center py-3 rounded-lg font-medium hover:bg-purple-700"
                >
                  🛒 Купить на Wildberries
                </a>
              )}
              {booking.product.ozonUrl && (
                <a
                  href={booking.product.ozonUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block w-full bg-blue-600 text-white text-center py-3 rounded-lg font-medium hover:bg-blue-700"
                >
                  🛒 Купить на Ozon
                </a>
              )}
              {!booking.product.wbUrl && !booking.product.ozonUrl && (
                <p className="text-center text-gray-500 text-sm">Ссылки на маркетплейсы не добавлены</p>
              )}
            </div>

            <div className="pt-4 border-t border-gray-200 text-xs text-gray-500">
              <p>Аренда до: {new Date(booking.endDate).toLocaleDateString('ru-RU')}</p>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-sm p-6 text-center">
            <h2 className="text-xl font-bold text-gray-900 mb-2">Слот свободен</h2>
            <p className="text-gray-600">Здесь скоро появится товар.</p>
          </div>
        )}

        <div className="mt-6 text-center">
          <p className="text-xs text-gray-500">
            Powered by <span className="font-medium">Showroom 33</span>
          </p>
        </div>
      </div>
    </main>
  );
}
