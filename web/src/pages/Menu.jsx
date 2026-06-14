import { useEffect, useState } from 'react';
import { Plus, Trash2, Edit2 } from 'lucide-react';
import { api } from '../lib/api';

export default function Menu() {
  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [tab, setTab] = useState('items');
  const [showItemForm, setShowItemForm] = useState(false);
  const [showCatForm, setShowCatForm] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [itemForm, setItemForm] = useState({
    categoryId: '', name: { tr: '', en: '' }, description: { tr: '', en: '' },
    price: '', prepTime: 10, inStock: true, discount: 0,
  });
  const [catForm, setCatForm] = useState({ name: { tr: '', en: '' } });
  const [lang, setLang] = useState('tr');

  const load = async () => {
    const [cats, its] = await Promise.all([api('/menu/categories'), api('/menu/items')]);
    setCategories(cats);
    setItems(its);
  };

  useEffect(() => { load(); }, []);

  const handleSaveItem = async (e) => {
    e.preventDefault();
    const body = { ...itemForm, price: +itemForm.price, prepTime: +itemForm.prepTime, discount: +itemForm.discount };
    if (editItem) {
      await api(`/menu/items/${editItem.id}`, { method: 'PUT', body });
    } else {
      await api('/menu/items', { method: 'POST', body: { ...body, categoryId: itemForm.categoryId || categories[0]?.id } });
    }
    setShowItemForm(false);
    setEditItem(null);
    setItemForm({ categoryId: '', name: { tr: '', en: '' }, description: { tr: '', en: '' }, price: '', prepTime: 10, inStock: true, discount: 0 });
    load();
  };

  const handleSaveCat = async (e) => {
    e.preventDefault();
    await api('/menu/categories', { method: 'POST', body: { ...catForm, sortOrder: categories.length + 1 } });
    setShowCatForm(false);
    setCatForm({ name: { tr: '', en: '' } });
    load();
  };

  const handleDeleteItem = async (id) => {
    if (!confirm('Ürünü silmek istediğinize emin misiniz?')) return;
    await api(`/menu/items/${id}`, { method: 'DELETE' });
    load();
  };

  const handleDeleteCat = async (id) => {
    if (!confirm('Kategoriyi ve ürünlerini silmek istediğinize emin misiniz?')) return;
    await api(`/menu/categories/${id}`, { method: 'DELETE' });
    load();
  };

  const openEdit = (item) => {
    setEditItem(item);
    setItemForm({ ...item, price: item.price.toString() });
    setShowItemForm(true);
  };

  const getName = (obj) => obj?.name?.[lang] || obj?.name?.tr || '';

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="page-title">Menü Yönetimi</h2>
        <div className="flex gap-2">
          <select className="input w-auto" value={lang} onChange={(e) => setLang(e.target.value)}>
            <option value="tr">Türkçe</option>
            <option value="en">English</option>
          </select>
          <button onClick={() => setTab('items')} className={`btn ${tab === 'items' ? 'btn-primary' : 'btn-secondary'}`}>Ürünler</button>
          <button onClick={() => setTab('categories')} className={`btn ${tab === 'categories' ? 'btn-primary' : 'btn-secondary'}`}>Kategoriler</button>
        </div>
      </div>

      {tab === 'items' && (
        <>
          <div className="mb-4">
            <button onClick={() => { setEditItem(null); setShowItemForm(true); }} className="btn-primary flex items-center gap-2">
              <Plus size={18} /> Ürün Ekle
            </button>
          </div>

          {showItemForm && (
            <div className="card mb-6">
              <form onSubmit={handleSaveItem} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="label">Kategori</label>
                  <select className="input" value={itemForm.categoryId} onChange={(e) => setItemForm({ ...itemForm, categoryId: e.target.value })} required>
                    {categories.map((c) => <option key={c.id} value={c.id}>{getName(c)}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Fiyat (₺)</label>
                  <input type="number" className="input" value={itemForm.price} onChange={(e) => setItemForm({ ...itemForm, price: e.target.value })} required />
                </div>
                <div>
                  <label className="label">İsim (TR)</label>
                  <input className="input" value={itemForm.name.tr} onChange={(e) => setItemForm({ ...itemForm, name: { ...itemForm.name, tr: e.target.value } })} required />
                </div>
                <div>
                  <label className="label">Name (EN)</label>
                  <input className="input" value={itemForm.name.en} onChange={(e) => setItemForm({ ...itemForm, name: { ...itemForm.name, en: e.target.value } })} />
                </div>
                <div>
                  <label className="label">Açıklama (TR)</label>
                  <input className="input" value={itemForm.description.tr} onChange={(e) => setItemForm({ ...itemForm, description: { ...itemForm.description, tr: e.target.value } })} />
                </div>
                <div>
                  <label className="label">Hazırlama Süresi (dk)</label>
                  <input type="number" className="input" value={itemForm.prepTime} onChange={(e) => setItemForm({ ...itemForm, prepTime: e.target.value })} />
                </div>
                <div>
                  <label className="label">İndirim (%)</label>
                  <input type="number" className="input" value={itemForm.discount} onChange={(e) => setItemForm({ ...itemForm, discount: e.target.value })} />
                </div>
                <div className="flex items-center gap-2">
                  <input type="checkbox" checked={itemForm.inStock} onChange={(e) => setItemForm({ ...itemForm, inStock: e.target.checked })} />
                  <label className="label mb-0">Stokta var</label>
                </div>
                <div className="md:col-span-2 flex gap-2">
                  <button type="submit" className="btn-primary">{editItem ? 'Güncelle' : 'Kaydet'}</button>
                  <button type="button" onClick={() => setShowItemForm(false)} className="btn-secondary">İptal</button>
                </div>
              </form>
            </div>
          )}

          <div className="space-y-6">
            {categories.map((cat) => {
              const catItems = items.filter((i) => i.categoryId === cat.id);
              if (catItems.length === 0) return null;
              return (
                <div key={cat.id}>
                  <h3 className="font-semibold text-lg mb-3 dark:text-white">{getName(cat)}</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {catItems.map((item) => (
                      <div key={item.id} className="card">
                        <div className="flex justify-between items-start">
                          <div>
                            <h4 className="font-medium dark:text-white">{getName(item)}</h4>
                            <p className="text-sm text-muted mt-1">{item.description?.[lang]}</p>
                          </div>
                          <div className="flex gap-1">
                            <button onClick={() => openEdit(item)} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded text-gray-600 dark:text-gray-300"><Edit2 size={16} /></button>
                            <button onClick={() => handleDeleteItem(item.id)} className="p-1 hover:bg-red-50 dark:hover:bg-red-900/30 text-red-600 rounded"><Trash2 size={16} /></button>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 mt-3 flex-wrap">
                          <span className="font-bold text-brand-600 dark:text-brand-400">₺{item.price}</span>
                          {item.discount > 0 && <span className="text-xs bg-red-100 dark:bg-red-900/40 text-red-600 dark:text-red-300 px-2 py-0.5 rounded">-%{item.discount}</span>}
                          {item.isBestSeller && <span className="text-xs bg-yellow-100 dark:bg-yellow-900/40 text-yellow-700 dark:text-yellow-300 px-2 py-0.5 rounded">Çok Satan</span>}
                          {!item.inStock && <span className="text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 px-2 py-0.5 rounded">Tükendi</span>}
                          <span className="text-xs text-gray-400 ml-auto">{item.prepTime} dk</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {tab === 'categories' && (
        <>
          <div className="mb-4">
            <button onClick={() => setShowCatForm(true)} className="btn-primary flex items-center gap-2">
              <Plus size={18} /> Kategori Ekle
            </button>
          </div>
          {showCatForm && (
            <div className="card mb-6">
              <form onSubmit={handleSaveCat} className="flex gap-4 items-end">
                <div>
                  <label className="label">İsim (TR)</label>
                  <input className="input" value={catForm.name.tr} onChange={(e) => setCatForm({ name: { ...catForm.name, tr: e.target.value } })} required />
                </div>
                <div>
                  <label className="label">Name (EN)</label>
                  <input className="input" value={catForm.name.en} onChange={(e) => setCatForm({ name: { ...catForm.name, en: e.target.value } })} />
                </div>
                <button type="submit" className="btn-primary">Kaydet</button>
                <button type="button" onClick={() => setShowCatForm(false)} className="btn-secondary">İptal</button>
              </form>
            </div>
          )}
          <div className="space-y-2">
            {categories.map((cat) => (
              <div key={cat.id} className="card flex items-center justify-between py-3">
                <span className="dark:text-gray-200">{getName(cat)}</span>
                <button onClick={() => handleDeleteCat(cat.id)} className="p-1 hover:bg-red-50 dark:hover:bg-red-900/30 text-red-600 rounded"><Trash2 size={16} /></button>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
