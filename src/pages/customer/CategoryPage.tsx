import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import ProductCard from '../../components/customer/ProductCard';
import SEO from '../../components/SEO';
import { ArrowLeft } from 'lucide-react';
import { fetchProducts, fetchCategories } from '../../lib/api';

export default function CategoryPage() {
  const { slug } = useParams();
  const [category, setCategory] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    fetchCategories().then(cats => {
      const cat = cats.find((c: any) => c.slug === slug);
      if (cat) {
        setCategory(cat);
        return fetchProducts({ category_id: cat.id, is_active: true });
      }
      return [];
    }).then(data => {
      if (Array.isArray(data)) setProducts(data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [slug]);

  if (loading) return <div className="flex justify-center py-20"><div className="spinner w-10 h-10 border-4 border-emerald-400 border-t-transparent rounded-full" /></div>;
  if (!category) return <div className="text-center py-20 text-gray-400">Kategori bulunamadı.</div>;

  const BASE_URL = 'https://shopverse-ecommerce.vercel.app';
  const categoryUrl = `${BASE_URL}/kategori/${category.slug}`;

  const categoryJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: `${category.name} Ürünleri`,
    description: category.description || `${category.name} kategorisindeki tüm ürünler`,
    url: categoryUrl,
    isPartOf: { '@type': 'WebSite', name: 'ShopVerse', url: BASE_URL }
  };

  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Ana Sayfa', item: BASE_URL },
      { '@type': 'ListItem', position: 2, name: `${category.name} Ürünleri`, item: categoryUrl }
    ]
  };

  return (
    <>
      <SEO
        title={`${category.name} Ürünleri - ShopVerse`}
        description={category.description || `${category.name} kategorisindeki ürünleri keşfedin. En uygun fiyatlarla online alışveriş.`}
        keywords={`${category.name}, ${category.name} ürünleri, online alışveriş, uygun fiyat`}
        canonical={categoryUrl}
        jsonLd={[categoryJsonLd, breadcrumbLd]}
      />
      <div className="max-w-7xl mx-auto px-4 py-6">
        <Link to="/" className="inline-flex items-center gap-1 text-gray-400 hover:text-emerald-400 mb-4 transition-colors no-underline"><ArrowLeft size={16} /> Ana Sayfa</Link>
        <h1 className="text-3xl font-bold text-white mb-6">{category.name}</h1>
        {category.description && <p className="text-gray-400 mb-6">{category.description}</p>}
        {products.length === 0 ? (
          <div className="text-center py-20 text-gray-400">Bu kategoride ürün bulunamadı.</div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {products.map(p => <ProductCard key={p.id} product={p} />)}
          </div>
        )}
      </div>
    </>
  );
}