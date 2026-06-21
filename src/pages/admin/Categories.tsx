import { useState, useEffect, useRef } from 'react';
import { Plus, Pencil, Trash2, X, Upload } from 'lucide-react';
import { fetchCategories, apiPost, apiPut, apiDelete, uploadImage } from '../../lib/api';

export default function AdminCategories() {
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState({ name: '', slug: '', description: '', image_url: '', is_active: true, sort_order: 0 });
  const load = () => fetchCategories().then(d => { setCategories(d); setLoading(false); });
  useEffect(() => { load(); }, []);
  const slugify = (n: string) => n.toLowerCase().replace(/[^a-z0-9ğüşöçı]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
  const openAdd = () => { setEditId(null); setForm({ name: '', slug: '', description: '', image_url: '', is_active: true, sort_order: 0 }); setModal(true); };
  const openEdit = (c: any) => { setEditId(c.id); setForm({ name: c.name, slug: c.slug, description: c.description || '', image_url: c.image_url || '', is_active: c.is_active, sort_order: c.sort_order || 0 }); setModal(true); };
  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => { const file = e.target.files?.[0]; if (!file) return; try { const url = await uploadImage(file); setForm(p => ({ ...p, image_url: url })); } catch {} };
  const handleSave = async () => {
    setSaving(true);
    try { const payload = { ...form, slug: form.slug || slugify(form.name) }; if (editId) { await apiPut('/api/categories', { id: editId, ...payload }); } else { await apiPost('/api/categories', payload); } setModal(false); load(); } catch { alert('Kaydedilemedi'); } finally { setSaving(false); }
  };
  const handleDelete = async (id: number) => { if (!confirm('Bu kategoriyi silmek istediğinize emin misiniz?')) return; await apiDelete('/api/categories', { id }); load(); };

  return (
    <div>
      <div className="flex justify-between items-center mb-6"><h2 className="text-xl font-bold text-white">Kategoriler</h2><button onClick={openAdd} className="bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2 border-none cursor-pointer"><Plus size={18} /> Yeni Kategori</button></div>
      {loading ? <div className="flex justify-center py-20"><div className="spinner w-10 h-10 border-4 border-emerald-400 border-t-transparent rounded-full" /></div> : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.map(c => (
            <div key={c.id} className="bg-gray-900 rounded-xl border border-gray-800 p-4 flex items-center gap-4">
              <div className="w-14 h-14 rounded-lg bg-gray-700 overflow-hidden flex-shrink-0">{c.image_url ? <img src={c.image_url} className="w-full h-full object-cover" alt="" /> : <div className="w-full h-full flex items-center justify-center text-emerald-400 text-xl font-bold">{c.name[0]}</div>}</div>
              <div className="flex-1 min-w-0"><h3 className="text-white font-medium truncate">{c.name}</h3><p className="text-gray-500 text-sm">/{c.slug}</p></div>
              <span className={`${c.is_active ? 'bg-emerald-600' : 'bg-gray-600'} text-white text-xs px-2 py-1 rounded`}>{c.is_active ? 'Aktif' : 'Pasif'}</span>
              <div className="flex items-center gap-2"><button onClick={() => openEdit(c)} className="text-blue-400 hover:text-blue-300 bg-transparent border-none cursor-pointer"><Pencil size={16} /></button><button onClick={() => handleDelete(c.id)} className="text-red-400 hover:text-red-300 bg-transparent border-none cursor-pointer"><Trash2 size={16} /></button></div>
            </div>
          ))}
        </div>
      )}
      {modal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-900 rounded-xl border border-gray-700 w-full max-w-md">
            <div className="flex items-center justify-between p-4 border-b border-gray-700"><h3 className="text-white font-semibold">{editId ? 'Kategori Düzenle' : 'Yeni Kategori'}</h3><button onClick={() => setModal(false)} className="text-gray-400 hover:text-white bg-transparent border-none cursor-pointer"><X size={20} /></button></div>
            <div className="p-4 space-y-3">
              <input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value, slug: p.slug || slugify(e.target.value) }))} placeholder="Kategori Adı *" className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500" />
              <input value={form.slug} onChange={e => setForm(p => ({ ...p, slug: e.target.value }))} placeholder="URL Slug" className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500" />
              <textarea value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} placeholder="Açıklama" rows={2} className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500" />
              <div><input ref={fileRef} type="file" accept="image/*" onChange={handleUpload} className="hidden" /><button onClick={() => fileRef.current?.click()} type="button" className="w-full bg-gray-800 border border-dashed border-gray-600 rounded-lg px-3 py-3 text-gray-400 hover:border-emerald-500 hover:text-emerald-400 flex items-center justify-center gap-2"><Upload size={18} /> Görsel Yükle</button>{form.image_url && <img src={form.image_url} className="mt-2 w-20 h-20 object-cover rounded-lg" alt="" />}</div>
              <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={form.is_active} onChange={e => setForm(p => ({ ...p, is_active: e.target.checked }))} /><span className="text-gray-300 text-sm">Aktif</span></label>
              <button onClick={handleSave} disabled={saving} className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:bg-gray-600 text-white py-2.5 rounded-lg font-medium border-none cursor-pointer">{saving ? 'Kaydediliyor...' : 'Kaydet'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}