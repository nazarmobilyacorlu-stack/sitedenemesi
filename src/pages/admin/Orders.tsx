import { useState, useEffect } from 'react';
import { Eye, Trash2, X, CreditCard, Building2, Truck } from 'lucide-react';
import { fetchOrders, fetchOrderById, apiPut, apiDelete } from '../../lib/api';

export default function AdminOrders() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState<any>(null);
  const load = () => fetchOrders().then(d => { setOrders(d); setLoading(false); });
  useEffect(() => { load(); }, []);
  const updateStatus = async (id: number, status: string) => { await apiPut('/api/orders', { id, status }); load(); };
  const handleDelete = async (id: number) => { if (!confirm('Bu siparişi silmek istediğinize emin misiniz?')) return; await apiDelete('/api/orders', { id }); load(); };
  const viewDetail = async (id: number) => { const data = await fetchOrderById(id); if (data) setDetail(data); };
  const statusLabels: Record<string, string> = { pending: 'Bekliyor', processing: 'Hazırlanıyor', shipped: 'Kargoda', delivered: 'Teslim Edildi', cancelled: 'İptal' };
  const statusColors: Record<string, string> = { pending: 'bg-yellow-600', processing: 'bg-blue-600', shipped: 'bg-purple-600', delivered: 'bg-emerald-600', cancelled: 'bg-red-600' };
  const allStatuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];

  const getPaymentInfo = (notes: string) => {
    if (!notes) return { method: 'bilinmiyor', label: '-' };
    const match = notes.match(/\[Ödeme:\s*(.*?)\]/);
    const method = match ? match[1] : 'bilinmiyor';
    const methodLabels: Record<string, { label: string; icon: any; color: string }> = {
      credit_card: { label: 'Kredi Kartı', icon: CreditCard, color: 'text-blue-400' },
      bank_transfer: { label: 'Havale/EFT', icon: Building2, color: 'text-amber-400' },
      cod: { label: 'Kapıda Ödeme', icon: Truck, color: 'text-orange-400' },
    };
    const info = methodLabels[method];
    return { method, label: info?.label || method, color: info?.color || 'text-gray-400' };
  };

  return (
    <div>
      <h2 className="text-xl font-bold text-white mb-6">Siparişler</h2>
      {loading ? <div className="flex justify-center py-20"><div className="spinner w-10 h-10 border-4 border-emerald-400 border-t-transparent rounded-full" /></div> : (
        <div className="bg-gray-900 rounded-xl border border-gray-800 overflow-x-auto">
          <table className="w-full">
            <thead><tr className="text-gray-400 text-sm border-b border-gray-800">
              <th className="text-left px-4 py-3">Sipariş No</th>
              <th className="text-left px-4 py-3">Müşteri</th>
              <th className="text-left px-4 py-3">Tutar</th>
              <th className="text-left px-4 py-3">Ödeme</th>
              <th className="text-left px-4 py-3">Durum</th>
              <th className="text-left px-4 py-3">Tarih</th>
              <th className="text-left px-4 py-3">İşlem</th>
            </tr></thead>
            <tbody>
              {orders.map(o => {
                const payInfo = getPaymentInfo(o.notes);
                return (
                  <tr key={o.id} className="border-b border-gray-800 hover:bg-gray-800/50">
                    <td className="px-4 py-3 text-white font-medium">#{o.id.toString().padStart(6, '0')}</td>
                    <td className="px-4 py-3"><div className="text-white text-sm">{o.customer_name}</div><div className="text-gray-500 text-xs">{o.customer_email}</div></td>
                    <td className="px-4 py-3 text-emerald-400 font-medium">₺{Number(o.total_amount || 0).toLocaleString('tr-TR')}</td>
                    <td className="px-4 py-3"><span className={`text-xs font-medium ${payInfo.color}`}>{payInfo.label}</span></td>
                    <td className="px-4 py-3"><select value={o.status} onChange={e => updateStatus(o.id, e.target.value)} className={`${statusColors[o.status] || 'bg-gray-600'} text-white text-xs px-2 py-1 rounded border-0 focus:outline-none cursor-pointer`}>{allStatuses.map(s => <option key={s} value={s}>{statusLabels[s]}</option>)}</select></td>
                    <td className="px-4 py-3 text-gray-400 text-sm">{new Date(o.created_at).toLocaleDateString('tr-TR')}</td>
                    <td className="px-4 py-3"><div className="flex items-center gap-2"><button onClick={() => viewDetail(o.id)} className="text-blue-400 hover:text-blue-300 bg-transparent border-none cursor-pointer"><Eye size={16} /></button><button onClick={() => handleDelete(o.id)} className="text-red-400 hover:text-red-300 bg-transparent border-none cursor-pointer"><Trash2 size={16} /></button></div></td>
                  </tr>
                );
              })}
              {orders.length === 0 && <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-500">Sipariş bulunamadı</td></tr>}
            </tbody>
          </table>
        </div>
      )}
      {detail && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-900 rounded-xl border border-gray-700 w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-4 border-b border-gray-700"><h3 className="text-white font-semibold">Sipariş #{detail.id.toString().padStart(6, '0')}</h3><button onClick={() => setDetail(null)} className="text-gray-400 hover:text-white bg-transparent border-none cursor-pointer"><X size={20} /></button></div>
            <div className="p-4 space-y-4">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div><span className="text-gray-500">Müşteri:</span> <span className="text-white">{detail.customer_name}</span></div>
                <div><span className="text-gray-500">E-posta:</span> <span className="text-white">{detail.customer_email}</span></div>
                <div><span className="text-gray-500">Telefon:</span> <span className="text-white">{detail.customer_phone}</span></div>
                <div><span className="text-gray-500">Şehir:</span> <span className="text-white">{detail.city}</span></div>
                <div className="col-span-2"><span className="text-gray-500">Adres:</span> <span className="text-white">{detail.address}</span></div>
                {detail.notes && <div className="col-span-2"><span className="text-gray-500">Not:</span> <span className="text-white">{detail.notes}</span></div>}
              </div>
              <div className="border-t border-gray-700 pt-3"><h4 className="text-white font-medium mb-2">Ürünler</h4>
                {(detail.order_items || []).map((item: any) => (<div key={item.id} className="flex justify-between text-sm py-1"><span className="text-gray-300">{item.product_name} x{item.quantity}</span><span className="text-white">₺{Number(item.total_price || 0).toLocaleString('tr-TR')}</span></div>))}
                <div className="border-t border-gray-700 mt-2 pt-2 flex justify-between font-bold"><span className="text-white">Toplam</span><span className="text-emerald-400">₺{Number(detail.total_amount || 0).toLocaleString('tr-TR')}</span></div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}