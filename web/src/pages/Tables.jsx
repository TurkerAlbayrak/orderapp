import { useEffect, useState } from 'react';
import { Plus, QrCode, Trash2, Edit2 } from 'lucide-react';
import { api } from '../lib/api';
import { getSocket } from '../lib/socket';

const STATUS_MAP = {
  empty: { label: 'Boş', color: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300' },
  occupied: { label: 'Dolu', color: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300' },
  reserved: { label: 'Rezerve', color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300' },
  cleaning: { label: 'Temizleniyor', color: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-300' },
};

export default function Tables() {
  const [tables, setTables] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ number: '', capacity: 4 });
  const [selected, setSelected] = useState([]);
  const [qrTable, setQrTable] = useState(null);

  const load = () => api('/tables').then(setTables);

  useEffect(() => {
    load();
    const socket = getSocket();
    socket.on('tables:updated', setTables);
    return () => socket.off('tables:updated');
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    await api('/tables', { method: 'POST', body: { number: +form.number, capacity: +form.capacity } });
    setShowForm(false);
    setForm({ number: '', capacity: 4 });
    load();
  };

  const handleDelete = async (id) => {
    if (!confirm('Masayı silmek istediğinize emin misiniz?')) return;
    await api(`/tables/${id}`, { method: 'DELETE' });
    load();
  };

  const handleStatusChange = async (id, status) => {
    await api(`/tables/${id}`, { method: 'PUT', body: { status } });
    load();
  };

  const toggleSelect = (id) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleMerge = async () => {
    if (selected.length < 2) return;
    await api('/tables/merge', { method: 'POST', body: { tableIds: selected } });
    setSelected([]);
    load();
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="page-title">Masa Yönetimi</h2>
        <div className="flex gap-2">
          {selected.length >= 2 && (
            <button onClick={handleMerge} className="btn-secondary">Masaları Birleştir ({selected.length})</button>
          )}
          <button onClick={() => setShowForm(true)} className="btn-primary flex items-center gap-2">
            <Plus size={18} /> Masa Ekle
          </button>
        </div>
      </div>

      {showForm && (
        <div className="card mb-6">
          <form onSubmit={handleCreate} className="flex gap-4 items-end">
            <div>
              <label className="label">Masa No</label>
              <input type="number" className="input w-32" value={form.number} onChange={(e) => setForm({ ...form, number: e.target.value })} required />
            </div>
            <div>
              <label className="label">Kapasite</label>
              <select className="input w-32" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })}>
                <option value={2}>2 kişilik</option>
                <option value={4}>4 kişilik</option>
                <option value={6}>6 kişilik</option>
                <option value={8}>8 kişilik</option>
              </select>
            </div>
            <button type="submit" className="btn-primary">Kaydet</button>
            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">İptal</button>
          </form>
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
        {tables.map((table) => {
          const st = STATUS_MAP[table.status] || STATUS_MAP.empty;
          const isSelected = selected.includes(table.id);
          return (
            <div
              key={table.id}
              onClick={() => toggleSelect(table.id)}
              className={`card cursor-pointer transition-all ${isSelected ? 'ring-2 ring-brand-500' : ''} ${table.mergedWith ? 'opacity-60' : ''}`}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-2xl font-bold dark:text-white">Masa {table.number}</span>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${st.color}`}>{st.label}</span>
              </div>
              <p className="text-sm text-muted mb-3">{table.capacity} kişilik</p>
              {table.mergedWith && <p className="text-xs text-gray-400 mb-2">Birleştirilmiş</p>}
              <div className="flex gap-2">
                <select
                  className="input text-xs py-1"
                  value={table.status}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => handleStatusChange(table.id, e.target.value)}
                >
                  {Object.entries(STATUS_MAP).map(([k, v]) => (
                    <option key={k} value={k}>{v.label}</option>
                  ))}
                </select>
                <button
                  onClick={(e) => { e.stopPropagation(); setQrTable(table); }}
                  className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded text-gray-700 dark:text-gray-300"
                  title="QR Kod"
                >
                  <QrCode size={16} />
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); handleDelete(table.id); }}
                  className="p-1.5 hover:bg-red-50 text-red-600 rounded"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {qrTable && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setQrTable(null)}>
          <div className="card max-w-sm text-center" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-bold text-lg mb-2 dark:text-white">Masa {qrTable.number} QR Kodu</h3>
            <div className="bg-gray-100 dark:bg-gray-900 p-8 rounded-lg mb-4">
              <QrCode size={120} className="mx-auto text-gray-800 dark:text-gray-200" />
            </div>
            <p className="text-sm text-gray-500 break-all">{window.location.origin}/qr/b1?table={qrTable.qrCode}</p>
            <button onClick={() => setQrTable(null)} className="btn-secondary mt-4 w-full">Kapat</button>
          </div>
        </div>
      )}
    </div>
  );
}
