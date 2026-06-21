import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import BannerSlider from '../../components/customer/BannerSlider';
import ProductCard from '../../components/customer/ProductCard';
import SEO from '../../components/SEO';
import { ArrowRight, Sparkles } from 'lucide-react';
import { fetchProducts, fetchCategories } from '../../lib/api';
import { useSettings } from '../../contexts/SettingsContext';

export default function Home() {
  const [featured, setFeatured] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { settings } = useSettings();

  useEffect(() => {
    Promise.all([
      fetchProducts({ is_featured: true, is_active: true }),
      fetchCategories()
    ]).then(([products, cats]) => {
      setFeatured(products);
      setCategories(cats.filter((c: any) => c.is_active));
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const homeJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: settings.site_name || 'ShopVerse',
    description: settings.site_description || 'Kaliteli ürünler, uygun fiyatlar.',
    url: typeof window !== 'undefined' ? window.location.origin : '',
    potentialAction: {
      '@type': 'SearchAction',
      target: `${typeof window !== 'undefined' ? window.location.origin : ''}/urunler?search={search_term_string}`,
      'query-input': 'required name=search_term_string'
    }
  };

  if (loading) {
    return (
      <>
        <SEO title={settings.site_name} description={settings.site_description} jsonLd={homeJsonLd} />
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <div className="spinner w-12 h-12 border-4 border-emerald-400 border-t-transparent rounded-full mx-auto mb-4" />
            <p className="text-gray-400">Yükleniyor...</p>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <SEO
        title={settings.site_name}
        description={settings.site_description}
        keywords={`${settings.site_name}, online alışveriş, e-ticaret, indirimli ürünler`}
        jsonLd={homeJsonLd}
      />
      <div className="max-w-7xl mx-auto px-4 py-6 space-y-12">
        <BannerSlider />

        {categories.length > 0 && (
          <section aria-label="Kategoriler">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-white flex items-center gap-2"><Sparkles className="text-emerald-400" size={24} /> Kategoriler</h2>
            </div>
            <nav className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              {categories.map(cat => (
                <Link key={cat.id} to={`/kategori/${cat.slug}`} className="group no-underline" aria-label={`${cat.name} kategorisine git`}>
                  <div className="bg-gray-800 border border-gray-700 rounded-xl p-4 text-center hover:border-emerald-500/50 transition-colors">
                    {cat.image_url ? (
                      <img src={cat.image_url} alt={cat.name} className="w-16 h-16 mx-auto rounded-lg object-cover mb-2" loading="lazy" />
                    ) : (
                      <div className="w-16 h-16 mx-auto rounded-lg bg-gray-700 flex items-center justify-center text-emerald-400 text-2xl font-bold mb-2">{cat.name[0]}</div>
                    )}
                    <span className="text-white text-sm font-medium group-hover:text-emerald-400 transition-colors">{cat.name}</span>
                  </div>
                </Link>
              ))}
            </nav>
          </section>
        )}

        <section aria-label="Öne Çıkan Ürünler">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-white">Öne Çıkan Ürünler</h2>
            <Link to="/urunler" className="text-emerald-400 hover:text-emerald-300 text-sm font-medium flex items-center gap-1 no-underline">
              Tümünü Gör <ArrowRight size={16} />
            </Link>
          </div>
          {featured.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {featured.map(p => <ProductCard key={p.id} product={p} />)}
            </div>
          ) : (
            <div className="text-center py-12 text-gray-400">
              <p>Henüz öne çıkan ürün bulunmuyor.</p>
              <Link to="/urunler" className="text-emerald-400 hover:text-emerald-300 no-underline mt-2 inline-block">Tüm ürünlere göz at →</Link>
            </div>
          )}
        </section>
      </div>
    </>
  );
}