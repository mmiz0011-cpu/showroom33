'use client';
import { useEffect, useState, useRef } from 'react';
import { useParams } from 'next/navigation';
import html2canvas from 'html2canvas';

interface Product {
  id: string;
  name: string;
  description: string;
  promoCode: string;
  seller?: { brandName: string };
}

export default function LabelPage() {
  const params = useParams();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [slotId, setSlotId] = useState<string | null>(null);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [copies, setCopies] = useState(6);
  const labelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function load() {
      try {
        const tok = localStorage.getItem('accessToken');
        if (!tok) {
          setError('Необходимо войти в систему');
          setLoading(false);
          return;
        }

        const userRes = await fetch('/api/users/me', {
          headers: { Authorization: `Bearer ${tok}` },
        });
        if (userRes.ok) {
          const userData = await userRes.json();
          setUserRole(userData.role);
        }

        const res = await fetch(`/api/sellers/products/${params.productId}`, {
          headers: { Authorization: `Bearer ${tok}` },
        });
        if (!res.ok) {
          setError('Товар не найден');
          setLoading(false);
          return;
        }
        const data = await res.json();
        setProduct(data);

        const bookingsRes = await fetch('/api/sellers/bookings', {
          headers: { Authorization: `Bearer ${tok}` },
        });
        if (bookingsRes.ok) {
          const bookings = await bookingsRes.json();
          const activeBooking = bookings.find(
            (b: any) => b.productId === params.productId && 
            (b.status === 'ОЖИДАЕТ' || b.status === 'АКТИВЕН')
          );
          if (activeBooking) {
            setSlotId(activeBooking.slotId);
          }
        }
      } catch {
        setError('Не удалось загрузить данные');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [params.productId]);

  function handlePrint() {
    window.print();
  }

  async function handleDownload() {
    if (!labelRef.current) return;
    
    const canvas = await html2canvas(labelRef.current, {
      scale: 2,
      backgroundColor: '#ffffff',
    });
    
    const link = document.createElement('a');
    link.download = `этикетка-${product?.name || 'товар'}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50">
        <p className="text-gray-600">Загрузка...</p>
      </main>
    );
  }

  if (error || !product) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Ошибка</h1>
          <p className="text-gray-600">{error}</p>
        </div>
      </main>
    );
  }

  const qrTarget = slotId 
    ? `${window.location.origin}/s/${slotId}`
    : `${window.location.origin}/product/${product.id}`;
  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${encodeURIComponent(qrTarget)}`;

  const canEdit = userRole === 'ПРОДАВЕЦ' || userRole === 'АДМИН';

  return (
    <main className="min-h-screen bg-gray-100 p-8">
      {/* Панель управления — скрывается при печати */}
      <div className="max-w-4xl mx-auto mb-6 print:hidden">
        <div className="flex justify-between items-start mb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Этикетка для товара</h1>
            <p className="text-sm text-gray-600">Размер: 9.5×9 см · 6 штук на листе A4</p>
          </div>
          <div className="flex gap-3">
            {canEdit && (
              <a
                href={`/dashboard?edit=${product.id}`}
                className="bg-gray-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-gray-700"
              >
                ✏️ Редактировать
              </a>
            )}
            <button
              onClick={handleDownload}
              className="bg-green-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-green-700"
            >
              ⬇️ Скачать PNG
            </button>
            <button
              onClick={handlePrint}
              className="bg-blue-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-blue-700"
            >
              🖨️ Распечатать
            </button>
          </div>
        </div>

        {/* Выбор количества этикеток */}
        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Количество этикеток:
          </label>
          <div className="flex gap-2">
            {[1, 2, 3, 4, 5, 6].map((num) => (
              <button
                key={num}
                onClick={() => setCopies(num)}
                className={`px-4 py-2 rounded-lg font-medium ${
                  copies === num
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {num}
              </button>
            ))}
          </div>
          <p className="text-xs text-gray-500 mt-2">
            💡 На листе A4 помещается до 6 этикеток (2 колонки × 3 ряда)
          </p>
        </div>
      </div>

      {/* Сетка этикеток */}
      <div className="max-w-[21cm] mx-auto grid grid-cols-2 gap-[0.5cm] print:gap-[0.3cm]">
        {Array.from({ length: copies }).map((_, idx) => (
          <div 
            key={idx}
            ref={idx === 0 ? labelRef : undefined}
            className="bg-white border border-gray-300 rounded p-3"
            style={{ width: '9.5cm', height: '9cm', boxSizing: 'border-box' }}
          >
            <div className="flex flex-col h-full justify-between">
              {/* Верх: бренд */}
              <div className="border-b border-gray-200 pb-1 mb-2">
                <p className="text-[9px] text-gray-500 uppercase tracking-wide font-medium">
                  {product.seller?.brandName || 'Бренд'}
                </p>
              </div>

              {/* Середина: название + описание + промокод + QR */}
              <div className="flex items-start gap-2 flex-1">
                <div className="flex-1 min-w-0">
                  <h2 className="text-sm font-bold text-gray-900 leading-tight mb-1">
                    {product.name}
                  </h2>
                  {product.description && (
                    <p className="text-[8px] text-gray-600 leading-tight mb-1.5 line-clamp-3">
                      {product.description}
                    </p>
                  )}
                  <div className="mt-1">
                    <p className="text-[8px] text-gray-500 mb-0.5">Промокод:</p>
                    <p className="text-lg font-bold text-gray-900 tracking-wide leading-none">
                      {product.promoCode}
                    </p>
                  </div>
                </div>
                <div className="flex-shrink-0 flex items-center justify-center">
                  <img
                    src={qrImageUrl}
                    alt="QR-код"
                    className="w-[2.5cm] h-[2.5cm]"
                  />
                </div>
              </div>

              {/* Низ: подпись */}
              <div className="border-t border-gray-200 pt-1 mt-1">
                <p className="text-[7px] text-gray-400 text-center">
                  Отсканируйте QR-код для покупки · Showroom 33
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Подсказка — скрывается при печати */}
      <div className="max-w-4xl mx-auto mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg print:hidden">
        <h3 className="font-medium text-blue-900 mb-2">💡 Как использовать этикетку</h3>
        <ol className="text-sm text-blue-800 space-y-1 list-decimal list-inside">
          <li>Выберите количество этикеток (1-6 штук)</li>
          <li>Нажмите "Скачать PNG" или "Распечатать"</li>
          <li>При печати: размер бумаги A4, масштаб 100%, поля минимальные</li>
          <li>Вырежьте этикетки и наклейте на товар</li>
          <li>Отправьте товар франчайзи или разместите на витрине</li>
        </ol>
      </div>

      {/* Стили для печати */}
      <style>{`
        @media print {
          @page {
            size: A4;
            margin: 1cm;
          }
          body {
            margin: 0;
            padding: 0;
            background: white;
          }
          .print\\:hidden {
            display: none !important;
          }
          main {
            padding: 0;
            background: white;
          }
          .grid {
            max-width: 19cm;
          }
        }
      `}</style>
    </main>
  );
}
