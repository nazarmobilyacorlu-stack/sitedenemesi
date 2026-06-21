import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ShoppingCart, Search, Menu, X, Store } from 'lucide-react';
import { useCart } from '../../contexts/CartContext';
import { useSettings } from '../../contexts/SettingsContext';
import { fetchCategories } from '../../lib/api';

export default function Header() {
  const { totalItems } = useCart();
  const { settings } = useSettings();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [categories, setCategories] = useState<any[]>([]);
  const location = useLocation();

  const primaryColor = settings.theme_primary_color || '#10b981';

  useEffect(() => {
    fetchCategories().then((cats: any[]) => setCategories(cats.filter((c: any) => c.is_active)));
  }, []);

  useEffect(() => { setMobileOpen(false); setSearchOpen(false); }, [location]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      window.location.href = `/urunler?search=${encodeURIComponent(searchQuery.trim())}`;
    }
  };

  const siteName = settings.site_name || 'ShopVerse';
  const logoUrl = settings.logo_url;

  return (
    <header className="bg-gray-900/95 backdrop-blur-md border-b border-gray-800 sticky top-0 z-50" role="banner">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <Link to="/" className="flex items-center gap-2 font-bold text-xl no-underline" style={{ color: primaryColor }} aria-label={`${siteName} Ana Sayfa`}>
            {logoUrl ? (
              <img src={logoUrl} alt={siteName} className="h-8 w-auto object-contain" />
            ) : (
              <>
                <Store size={28} aria-hidden="true" />
                <span>{siteName}</span>
              </>
            )}
          </Link>

          <nav className="hidden md:flex items-center gap-6" aria-label="Ana Navigasyon">
            <Link to="/" className="text-gray-300 hover:text-emerald-400 transition-colors text-sm font-medium no-underline">Ana Sayfa</Link>
            <Link to="/urunler" className="text-gray-300 hover:text-emerald-400 transition-colors text-sm font-medium no-underline">Ürünler</Link>
            {categories.slice(0, 5).map(c => (
              <Link key={c.id} to={`/kategori/${c.slug}`} className="text-gray-300 hover:text-emerald-400 transition-colors text-sm font-medium no-underline">{c.name}</Link>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            <button onClick={() => setSearchOpen(!searchOpen)} className="text-gray-300 hover:text-emerald-400 transition-colors p-2 bg-transparent border-none cursor-pointer" aria-label="Arama">
              <Search size={20} />
            </button>
            <Link to="/sepet" className="relative text-gray-300 hover:text-emerald-400 transition-colors p-2 no-underline" aria-label={`Sepet (${totalItems} ürün)`}>
              <ShoppingCart size={20} />
              {totalItems > 0 && (
                <span className="absolute -top-1 -right-1 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold" style={{ backgroundColor: primaryColor }} aria-hidden="true">{totalItems}</span>
              )}
            </Link>
            <button onClick={() => setMobileOpen(!mobileOpen)} className="md:hidden text-gray-300 hover:text-emerald-400 p-2 bg-transparent border-none cursor-pointer" aria-label="Menü">
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {searchOpen && (
          <form onSubmit={handleSearch} className="pb-3" role="search">
            <input type="search" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Ürün ara..." className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500" autoFocus aria-label="Ürün ara" />
          </form>
        )}

        {mobileOpen && (
          <nav className="md:hidden pb-4 border-t border-gray-800 pt-3">
            <Link to="/" className="block py-2 text-gray-300 hover:text-emerald-400 no-underline">Ana Sayfa</Link>
            <Link to="/urunler" className="block py-2 text-gray-300 hover:text-emerald-400 no-underline">Ürünler</Link>
            {categories.map(c => (
              <Link key={c.id} to={`/kategori/${c.slug}`} className="block py-2 text-gray-300 hover:text-emerald-400 no-underline">{c.name}</Link>
            ))}
          </nav>
        )}
      </div>
    </header>
  );
}