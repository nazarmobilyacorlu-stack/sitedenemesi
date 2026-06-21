import { useState, useEffect, useRef } from 'react';
import { Plus, Pencil, Trash2, X, Upload, Search } from 'lucide-react';
import { fetchProducts, fetchCategories, apiPost, apiPut, apiDelete, uploadImage } from '../../lib/api';

export default function AdminProducts() {
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState({ name: '', slug: '', description: '', price: '', compare_price: '', stock: '', category_id: '', image_url: '', is_featured: false, is_active: true, sort_order: 0 });

  const load = () => { fetchProducts().then(d => { setProducts(d); setLoading(false); }); };
  useEffect(() => { load(); fetchCategories().then(setCategories); }, []);
  const slugify = (n: string) => n.toLowerCase().replace(/[^a-z0-9ğüşöçı]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
  const openAdd = () => { setEditId(null); setForm({ name: '', slug: '', description: '', price: '', compare_price: '', stock: '', category_id: '', image_url: '', is_featured: false, is_active: true, sort_order: 0 }); setModal(true); };
  const openEdit = (p: any) => { setEditId(p.id); setForm({ name: p.name, slug: p.slug, description: p.description || '', price: p.price.toString(), compare_price: p.compare_price?.toString() || '', stock: p.stock?.toString() || '', category_id: p.category_id?.toString() || '', image_url: p.image_url || '', is_featured: p.is_featured, is_active: p.is_active, sort_order: p.sort_order || 0 }); setModal(true); };
  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    try { const url = await uploadImage(file); setForm(p => ({ ...p, image_url: url })); } catch {}
  };
  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = { ...form, price: parseFloat(form.price) || 0, compare_price: form.compare_price ? parseFloat(form.compare_price) : null, stock: parseInt(form.stock) || 0, category_id: form.category_id ? parseInt(form.category_id) : null, slug: form.slug || slugify(form.name) };
      if (editId) { await apiPut('/api/products', { id: editId, ...payload }); } else { await apiPost('/api/products', payload); }
      setModal(false); load();
    } catch { alert('Kaydedilemedi'); } finally { setSaving(false); }
  };
  const handleDelete = async (id: number) => {
    if (!confirm('Bu ürünü silmek istediğinize emin misiniz?')) return;
    await apiDelete('/api/products', { id }); load();
  };
  const filtered = products.filter(p => p.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div>
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-6">
        <div className="relative flex-1 max-w-md"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={18} /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Ürün ara..." className="w-full bg-gray-800 border border-gray-700 rounded-lg pl-10 pr-4 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500" /></div>
        <button onClick={openAdd} className="bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2 border-none cursor-pointer"><Plus size={18} /> Yeni Ürün</button>
      </div>
      {loading ? <div className="flex justify-center py-20"><div className="spinner w-10 h-10 border-4 border-emerald-400 border-t-transparent rounded-full" /></div> : (
        <div className="bg-gray-900 rounded-xl border border-gray-800 overflow-x-auto">
          <table className="w-full">
            <thead><tr className="text-gray-400 text-sm border-b border-gray-800"><th className="text-left px-4 py-3">Görsel</th><th className="text-left px-4 py-3">Ürün Adı</th><th className="text-left px-4 py-3">Kategori</th><th className="text-left px-4 py-3">Fiyat</th><th className="text-left px-4 py-3">Stok</th><th className="text-left px-4 py-3">Durum</th><th className="text-left px-4 py-3">İşlem</th></tr></thead>
            <tbody>
              {filtered.map(p => (
                <tr key={p.id} className="border-b border-gray-800 hover:bg-gray-800/50">
                  <td className="px-4 py-3"><div className="w-10 h-10 rounded bg-gray-700 overflow-hidden">{p.image_url ? <img src={p.image_url} className="w-full h-full object-cover" alt="" /> : null}</div></td>
                  <td className="px-4 py-3 text-white font-medium">{p.name}</td>
                  <td className="px-4 py-3 text-gray-400">{p.categories?.name || '-'}</td>
                  <td className="px-4 py-3 text-emerald-400">₺{Number(p.price).toLocaleString('tr-TR')}</td>
                  <td className="px-4 py-3 text-gray-300">{p.stock}</td>
                  <td className="px-4 py-3"><span className={`${p.is_active ? 'bg-emerald-600' : 'bg-gray-600'} text-white text-xs px-2 py-1 rounded`}>{p.is_active ? 'Aktif' : 'Pasif'}</span></td>
                  <td className="px-4 py-3"><div className="flex items-center gap-2"><button onClick={() => openEdit(p)} className="text-blue-400 hover:text-blue-300 bg-transparent border-none cursor-pointer"><Pencil size={16} /></button><button onClick={() => handleDelete(p.id)} className="text-red-400 hover:text-red-300 bg-transparent border-none cursor-pointer"><Trash2 size={16} /></button></div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {modal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-900 rounded-xl border border-gray-700 w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-4 border-b border-gray-700"><h3 className="text-white font-semibold">{editId ? 'Ürün Düzenle' : 'Yeni Ürün'}</h3><button onClick={() => setModal(false)} className="text-gray-400 hover:text-white bg-transparent border-none cursor-pointer"><X size={20} /></button></div>
            <div className="p-4 space-y-3">
              <input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value, slug: p.slug || slugify(e.target.value) }))} placeholder="Ürün Adı *" className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500" />
              <input value={form.slug} onChange={e => setForm(p => ({ ...p, slug: e.target.value }))} placeholder="URL Slug" className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500" />
              <textarea value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} placeholder="Açıklama" rows={3} className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500" />
              <div className="grid grid-cols-2 gap-3">
                <input value={form.price} onChange={e => setForm(p => ({ ...p, price: e.target.value }))} placeholder="Fiyat (₺) *" type="number" step="0.01" className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500" />
                <input value={form.compare_price} onChange={e => setForm(p => ({ ...p, compare_price: e.target.value }))} placeholder="Karşılaştırma Fiyatı" type="number" step="0.01" className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input value={form.stock} onChange={e => setForm(p => ({ ...p, stock: e.target.value }))} placeholder="Stok Adedi" type="number" className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500" />
                <select value={form.category_id} onChange={e => setForm(p => ({ ...p, category_id: e.target.value }))} className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-emerald-500"><option value="">Kategori Seç</option>{categories.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
              </div>
              <div><input ref={fileRef} type="file" accept="image/*" onChange={handleUpload} className="hidden" /><button onClick={() => fileRef.current?.click()} type="button" className="w-full bg-gray-800 border border-dashed border-gray-600 rounded-lg px-3 py-3 text-gray-400 hover:border-emerald-500 hover:text-emerald-400 flex items-center justify-center gap-2"><Upload size={18} /> Görsel Yükle</button>{form.image_url && <img src={form.image_url} className="mt-2 w-24 h-24 object-cover rounded-lg" alt="" />}</div>
              <div className="flex items-center gap-4"><label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={form.is_featured} onChange={e => setForm(p => ({ ...p, is_featured: e.target.checked }))} /><span className="text-gray-300 text-sm">Öne Çıkan</span></label><label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={form.is_active} onChange={e => setForm(p => ({ ...p, is_active: e.target.checked }))} /><span className="text-gray-300 text-sm">Aktif</span></label></div>
              <button onClick={handleSave} disabled={saving} className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:bg-gray-600 text-white py-2.5 rounded-lg font-medium border-none cursor-pointer">{saving ? 'Kaydediliyor...' : 'Kaydet'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}