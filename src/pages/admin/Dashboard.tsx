import { useState, useEffect } from 'react';
import { Package, ShoppingBag, FolderOpen, DollarSign, TrendingUp } from 'lucide-react';
import { fetchProducts, fetchCategories, fetchOrders } from '../../lib/api';

export default function Dashboard() {
  const [stats, setStats] = useState({ products: 0, categories: 0, orders: 0, revenue: 0, pendingOrders: 0 });
  const [recentOrders, setRecentOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([fetchProducts(), fetchCategories(), fetchOrders()]).then(([products, categories, orders]) => {
      const revenue = orders.reduce((s: number, o: any) => s + (o.total_amount || 0), 0);
      const pending = orders.filter((o: any) => o.status === 'pending').length;
      setStats({ products: products.length, categories: categories.length, orders: orders.length, revenue, pendingOrders: pending });
      setRecentOrders(orders.slice(0, 5));
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const cards = [
    { label: 'Toplam Ürün', value: stats.products, icon: Package, color: 'bg-blue-600' },
    { label: 'Kategoriler', value: stats.categories, icon: FolderOpen, color: 'bg-purple-600' },
    { label: 'Toplam Sipariş', value: stats.orders, icon: ShoppingBag, color: 'bg-emerald-600' },
    { label: 'Toplam Ciro', value: `₺${stats.revenue.toLocaleString('tr-TR')}`, icon: DollarSign, color: 'bg-amber-600' },
    { label: 'Bekleyen Sipariş', value: stats.pendingOrders, icon: TrendingUp, color: 'bg-red-600' },
  ];
  const statusLabels: Record<string, string> = { pending: 'Bekliyor', processing: 'Hazırlanıyor', shipped: 'Kargoda', delivered: 'Teslim Edildi', cancelled: 'İptal' };
  const statusColors: Record<string, string> = { pending: 'bg-yellow-600', processing: 'bg-blue-600', shipped: 'bg-purple-600', delivered: 'bg-emerald-600', cancelled: 'bg-red-600' };

  if (loading) return <div className="flex justify-center py-20"><div className="spinner w-10 h-10 border-4 border-emerald-400 border-t-transparent rounded-full" /></div>;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {cards.map(card => (
          <div key={card.label} className="bg-gray-900 rounded-xl border border-gray-800 p-4">
            <div className="flex items-center gap-3">
              <div className={`${card.color} p-2 rounded-lg`}><card.icon size={20} className="text-white" /></div>
              <div><p className="text-gray-400 text-xs">{card.label}</p><p className="text-white font-bold text-xl">{card.value}</p></div>
            </div>
          </div>
        ))}
      </div>
      <div className="bg-gray-900 rounded-xl border border-gray-800">
        <div className="p-4 border-b border-gray-800"><h3 className="text-white font-semibold">Son Siparişler</h3></div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead><tr className="text-gray-400 text-sm border-b border-gray-800"><th className="text-left px-4 py-3">Sipariş No</th><th className="text-left px-4 py-3">Müşteri</th><th className="text-left px-4 py-3">Tutar</th><th className="text-left px-4 py-3">Durum</th><th className="text-left px-4 py-3">Tarih</th></tr></thead>
            <tbody>
              {recentOrders.map(o => (
                <tr key={o.id} className="border-b border-gray-800 hover:bg-gray-800/50">
                  <td className="px-4 py-3 text-white font-medium">#{o.id.toString().padStart(6, '0')}</td>
                  <td className="px-4 py-3 text-gray-300">{o.customer_name}</td>
                  <td className="px-4 py-3 text-emerald-400 font-medium">₺{Number(o.total_amount || 0).toLocaleString('tr-TR')}</td>
                  <td className="px-4 py-3"><span className={`${statusColors[o.status] || 'bg-gray-600'} text-white text-xs px-2 py-1 rounded`}>{statusLabels[o.status] || o.status}</span></td>
                  <td className="px-4 py-3 text-gray-400 text-sm">{new Date(o.created_at).toLocaleDateString('tr-TR')}</td>
                </tr>
              ))}
              {recentOrders.length === 0 && <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-500">Henüz sipariş yok</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}