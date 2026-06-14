import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';

const API = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

export default function QRMenu() {
  const { branchId } = useParams();
  const [searchParams] = useSearchParams();
  const tableQr = searchParams.get('table');
  const [data, setData] = useState(null);
  const [lang, setLang] = useState('tr');

  useEffect(() => {
    fetch(`${API}/menu/public/${branchId}`)
      .then((r) => r.json())
      .then(setData)
      .catch(console.error);
  }, [branchId]);

  if (!data) return <div className="flex items-center justify-center min-h-screen">Menü yükleniyor...</div>;

  const getName = (obj) => obj?.name?.[lang] || obj?.name?.tr || '';
  const getDesc = (obj) => obj?.description?.[lang] || obj?.description?.tr || '';

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-brand-600 text-white p-6 text-center">
        <h1 className="text-2xl font-bold">OrderApp Menü</h1>
        {tableQr && <p className="text-brand-100 mt-1 text-sm">Masa QR: {tableQr}</p>}
        <select
          className="mt-3 bg-white/20 text-white border border-white/30 rounded px-3 py-1 text-sm"
          value={lang}
          onChange={(e) => setLang(e.target.value)}
        >
          <option value="tr" className="text-black">Türkçe</option>
          <option value="en" className="text-black">English</option>
        </select>
      </header>

      <div className="max-w-lg mx-auto p-4 space-y-8">
        {data.categories.sort((a, b) => a.sortOrder - b.sortOrder).map((cat) => {
          const catItems = data.items.filter((i) => i.categoryId === cat.id);
          if (catItems.length === 0) return null;
          return (
            <section key={cat.id}>
              <h2 className="text-xl font-bold mb-4 text-gray-800 border-b-2 border-brand-500 pb-2">
                {getName(cat)}
              </h2>
              <div className="space-y-4">
                {catItems.map((item) => (
                  <div key={item.id} className="bg-white rounded-xl p-4 shadow-sm">
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="font-semibold">{getName(item)}</h3>
                        <p className="text-sm text-gray-500 mt-1">{getDesc(item)}</p>
                      </div>
                      <div className="text-right">
                        {item.discount > 0 ? (
                          <>
                            <p className="text-sm line-through text-gray-400">₺{item.price}</p>
                            <p className="font-bold text-brand-600">₺{Math.round(item.price * (1 - item.discount / 100))}</p>
                          </>
                        ) : (
                          <p className="font-bold text-brand-600">₺{item.price}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-2 mt-2">
                      {item.isBestSeller && <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded">Çok Satan</span>}
                      <span className="text-xs text-gray-400">{item.prepTime} dk</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
