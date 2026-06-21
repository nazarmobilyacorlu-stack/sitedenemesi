import { useState, useEffect } from 'react';
import { Plus, Pencil, Trash2, X } from 'lucide-react';
import { fetchPages, apiPost, apiPut, apiDelete } from '../../lib/api';

export default function AdminPages() {
  const [pages, setPages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ title: '', slug: '', content: '', is_active: true });
  const load = () => fetchPages().then(d => { setPages(d); setLoading(false); });
  useEffect(() => { load(); }, []);
  const slugify = (n: string) => n.toLowerCase().replace(/[^a-z0-9ğüşöçı]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
  const openAdd = () => { setEditId(null); setForm({ title: '', slug: '', content: '', is_active: true }); setModal(true); };
  const openEdit = (p: any) => { setEditId(p.id); setForm({ title: p.title, slug: p.slug, content: p.content || '', is_active: p.is_active }); setModal(true); };
  const handleSave = async () => {
    setSaving(true);
    try { const payload = { ...form, slug: form.slug || slugify(form.title) }; if (editId) { await apiPut('/api/pages', { id: editId, ...payload }); } else { await apiPost('/api/pages', payload); } setModal(false); load(); } catch { alert('Kaydedilemedi'); } finally { setSaving(false); }
  };
  const handleDelete = async (id: number) => { if (!confirm('Bu sayfayı silmek istediğinize emin misiniz?')) return; await apiDelete('/api/pages', { id }); load(); };

  return (
    <div>
      <div className="flex justify-between items-center mb-6"><h2 className="text-xl font-bold text-white">Sayfalar</h2><button onClick={openAdd} className="bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2 border-none cursor-pointer"><Plus size={18} /> Yeni Sayfa</button></div>
      {loading ? <div className="flex justify-center py-20"><div className="spinner w-10 h-10 border-4 border-emerald-400 border-t-transparent rounded-full" /></div> : (
        <div className="bg-gray-900 rounded-xl border border-gray-800 overflow-x-auto">
          <table className="w-full">
            <thead><tr className="text-gray-400 text-sm border-b border-gray-800"><th className="text-left px-4 py-3">Başlık</th><th className="text-left px-4 py-3">Slug</th><th className="text-left px-4 py-3">Durum</th><th className="text-left px-4 py-3">İşlem</th></tr></thead>
            <tbody>
              {pages.map(p => (
                <tr key={p.id} className="border-b border-gray-800 hover:bg-gray-800/50">
                  <td className="px-4 py-3 text-white font-medium">{p.title}</td>
                  <td className="px-4 py-3 text-gray-400">/{p.slug}</td>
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
            <div className="flex items-center justify-between p-4 border-b border-gray-700"><h3 className="text-white font-semibold">{editId ? 'Sayfa Düzenle' : 'Yeni Sayfa'}</h3><button onClick={() => setModal(false)} className="text-gray-400 hover:text-white bg-transparent border-none cursor-pointer"><X size={20} /></button></div>
            <div className="p-4 space-y-3">
              <input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value, slug: p.slug || slugify(e.target.value) }))} placeholder="Sayfa Başlığı *" className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500" />
              <input value={form.slug} onChange={e => setForm(p => ({ ...p, slug: e.target.value }))} placeholder="URL Slug" className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500" />
              <textarea value={form.content} onChange={e => setForm(p => ({ ...p, content: e.target.value }))} placeholder="İçerik" rows={10} className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500" />
              <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={form.is_active} onChange={e => setForm(p => ({ ...p, is_active: e.target.checked }))} /><span className="text-gray-300 text-sm">Aktif</span></label>
              <button onClick={handleSave} disabled={saving} className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:bg-gray-600 text-white py-2.5 rounded-lg font-medium border-none cursor-pointer">{saving ? 'Kaydediliyor...' : 'Kaydet'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}