import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Package, FolderOpen, ShoppingBag, Image, FileText, Settings, CreditCard, LogOut, Menu, X, Store, Bell } from 'lucide-react';

const navItems = [
  { path: '/admin', icon: LayoutDashboard, label: 'Dashboard' },
  { path: '/admin/urunler', icon: Package, label: 'Ürünler' },
  { path: '/admin/kategoriler', icon: FolderOpen, label: 'Kategoriler' },
  { path: '/admin/siparisler', icon: ShoppingBag, label: 'Siparişler' },
  { path: '/admin/bannerler', icon: Image, label: 'Bannerlar' },
  { path: '/admin/sayfalar', icon: FileText, label: 'Sayfalar' },
  { path: '/admin/odeme-ayarlari', icon: CreditCard, label: 'Ödeme Ayarları' },
  { path: '/admin/bildirim-ayarlari', icon: Bell, label: 'Bildirim Ayarları' },
  { path: '/admin/ayarlar', icon: Settings, label: 'Site Ayarları' },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('admin_auth');
    navigate('/admin/login');
  };

  const isActive = (path: string) => {
    if (path === '/admin') return location.pathname === '/admin';
    return location.pathname.startsWith(path);
  };

  return (
    <div className="min-h-screen bg-gray-950 flex">
      <aside className={`fixed lg:static inset-y-0 left-0 z-40 w-64 bg-gray-900 border-r border-gray-800 transform transition-transform lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex items-center gap-2 px-6 h-16 border-b border-gray-800">
          <Store className="text-emerald-400" size={24} />
          <span className="text-white font-bold text-lg">Admin Panel</span>
        </div>
        <nav className="p-4 space-y-1">
          {navItems.map(item => (
            <Link key={item.path} to={item.path} onClick={() => setSidebarOpen(false)} className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors no-underline ${isActive(item.path) ? 'bg-emerald-600 text-white' : 'text-gray-400 hover:bg-gray-800 hover:text-white'}`}>
              <item.icon size={18} />
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-800">
          <button onClick={handleLogout} className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-gray-400 hover:bg-red-900/30 hover:text-red-400 transition-colors w-full bg-transparent border-none cursor-pointer">
            <LogOut size={18} /> Çıkış Yap
          </button>
          <Link to="/" className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-gray-400 hover:bg-gray-800 hover:text-white transition-colors mt-1 no-underline">
            <Store size={18} /> Siteye Dön
          </Link>
        </div>
      </aside>

      {sidebarOpen && <div className="fixed inset-0 bg-black/50 z-30 lg:hidden" onClick={() => setSidebarOpen(false)} />}

      <div className="flex-1 min-w-0">
        <header className="h-16 bg-gray-900 border-b border-gray-800 flex items-center px-4 lg:px-6">
          <button onClick={() => setSidebarOpen(true)} className="lg:hidden text-gray-400 hover:text-white mr-4 bg-transparent border-none cursor-pointer">
            <Menu size={20} />
          </button>
          <h1 className="text-white font-semibold">{navItems.find(i => isActive(i.path))?.label || 'Admin'}</h1>
        </header>
        <main className="p-4 lg:p-6">{children}</main>
      </div>
    </div>
  );
}