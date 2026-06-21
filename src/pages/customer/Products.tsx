import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import ProductCard from '../../components/customer/ProductCard';
import SEO from '../../components/SEO';
import { fetchProducts, fetchCategories } from '../../lib/api';

export default function Products() {
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchParams] = useSearchParams();
  const [selectedCat, setSelectedCat] = useState(searchParams.get('category_id') || '');
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [sortBy, setSortBy] = useState('newest');

  useEffect(() => {
    fetchCategories().then(data => setCategories(data));
  }, []);

  useEffect(() => {
    setLoading(true);
    const filters: Record<string, any> = { is_active: true };
    if (selectedCat) filters.category_id = parseInt(selectedCat);
    if (search) filters.search = search;
    fetchProducts(filters).then(data => {
      let sorted = [...data];
      if (sortBy === 'price_asc') sorted.sort((a: any, b: any) => a.price - b.price);
      else if (sortBy === 'price_desc') sorted.sort((a: any, b: any) => b.price - a.price);
      else sorted.sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      setProducts(sorted);
      setLoading(false);
    });
  }, [selectedCat, search, sortBy]);

  const BASE_URL = 'https://shopverse-ecommerce.vercel.app';
  const catName = categories.find((c: any) => c.id === parseInt(selectedCat))?.name;
  const pageTitle = search ? `"${search}" Arama Sonuçları` : catName ? `${catName} Ürünleri` : 'Tüm Ürünler';

  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Ana Sayfa', item: BASE_URL },
      { '@type': 'ListItem', position: 2, name: pageTitle, item: `${BASE_URL}/urunler` }
    ]
  };

  return (
    <>
      <SEO
        title={`${pageTitle} - ShopVerse`}
        description={`${catName || 'Tüm kategorilerde'} ürünleri keşfedin. En uygun fiyatlarla online alışveriş.`}
        keywords={`ürünler, ${catName || 'online alışveriş'}, indirim, uygun fiyat`}
        canonical={`${BASE_URL}/urunler`}
        jsonLd={breadcrumbLd}
      />
      <div className="max-w-7xl mx-auto px-4 py-6">
        <h1 className="text-3xl font-bold text-white mb-6">
          {search ? `"${search}" için sonuçlar` : catName ? `${catName} Ürünleri` : 'Tüm Ürünler'}
        </h1>
        <div className="flex flex-col md:flex-row gap-4 mb-6">
          <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="Ürün ara..." aria-label="Ürün ara" className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500" />
          <select value={selectedCat} onChange={e => setSelectedCat(e.target.value)} aria-label="Kategori filtrele" className="bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-emerald-500">
            <option value="">Tüm Kategoriler</option>
            {categories.filter((c: any) => c.is_active).map((c: any) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <select value={sortBy} onChange={e => setSortBy(e.target.value)} aria-label="Sıralama" className="bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-emerald-500">
            <option value="newest">En Yeni</option>
            <option value="price_asc">Fiyat (Artan)</option>
            <option value="price_desc">Fiyat (Azalan)</option>
          </select>
        </div>
        {loading ? (
          <div className="flex justify-center py-20"><div className="spinner w-10 h-10 border-4 border-emerald-400 border-t-transparent rounded-full" /></div>
        ) : products.length === 0 ? (
          <div className="text-center py-20 text-gray-400">Ürün bulunamadı.</div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {products.map(p => <ProductCard key={p.id} product={p} />)}
          </div>
        )}
      </div>
    </>
  );
}