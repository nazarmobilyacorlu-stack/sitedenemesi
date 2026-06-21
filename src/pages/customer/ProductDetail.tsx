import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ShoppingCart, ArrowLeft, Check, Truck, Shield, ZoomIn } from 'lucide-react';
import { useCart } from '../../contexts/CartContext';
import SEO from '../../components/SEO';
import ImageLightbox from '../../components/customer/ImageLightbox';
import { fetchProducts } from '../../lib/api';

export default function ProductDetail() {
  const { slug } = useParams();
  const [product, setProduct] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const { addItem } = useCart();

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    fetchProducts({ slug, is_active: true }).then(data => {
      setProduct(data && data.length > 0 ? data[0] : null);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [slug]);

  const handleAdd = () => {
    if (!product) return;
    addItem(product, qty);
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  if (loading) return <div className="flex justify-center py-20"><div className="spinner w-10 h-10 border-4 border-emerald-400 border-t-transparent rounded-full" /></div>;
  if (!product) return <div className="text-center py-20 text-gray-400">Ürün bulunamadı.</div>;

  const discount = product.compare_price ? Math.round(((product.compare_price - product.price) / product.compare_price) * 100) : 0;

  const images = product.image_url
    ? [{ url: product.image_url, alt: product.name }]
    : [];

  const BASE_URL = 'https://shopverse-ecommerce.vercel.app';
  const productUrl = `${BASE_URL}/urun/${product.slug}`;

  const productJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description || product.name,
    image: product.image_url || '',
    url: productUrl,
    sku: product.slug,
    brand: { '@type': 'Brand', name: product.categories?.name || 'ShopVerse' },
    offers: {
      '@type': 'Offer',
      url: productUrl,
      priceCurrency: 'TRY',
      price: product.price,
      availability: product.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      seller: { '@type': 'Organization', name: 'ShopVerse' }
    },
    aggregateRating: product.rating ? {
      '@type': 'AggregateRating',
      ratingValue: product.rating,
      reviewCount: product.review_count || 1
    } : undefined
  };

  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Ana Sayfa', item: BASE_URL },
      { '@type': 'ListItem', position: 2, name: 'Ürünler', item: `${BASE_URL}/urunler` },
      ...(product.categories ? [{ '@type': 'ListItem', position: 3, name: product.categories.name, item: `${BASE_URL}/kategori/${product.categories.slug}` }] : []),
      { '@type': 'ListItem', position: product.categories ? 4 : 3, name: product.name, item: productUrl }
    ]
  };

  return (
    <>
      <SEO
        title={`${product.name} - ShopVerse`}
        description={product.description || `${product.name} - ₺${Number(product.price).toLocaleString('tr-TR')}`}
        keywords={`${product.name}, ${product.categories?.name || ''}, online alışveriş, satın al`}
        canonical={productUrl}
        ogType="product"
        ogImage={product.image_url}
        jsonLd={[productJsonLd, breadcrumbLd]}
      />
      <div className="max-w-7xl mx-auto px-4 py-6">
        <Link to="/urunler" className="inline-flex items-center gap-1 text-gray-400 hover:text-emerald-400 mb-6 transition-colors no-underline">
          <ArrowLeft size={16} /> Ürünlere Dön
        </Link>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8" itemScope itemType="https://schema.org/Product">
          <div className="bg-gray-800 rounded-2xl overflow-hidden border border-gray-700 relative group">
            <div className="aspect-square bg-gray-700">
              {product.image_url ? (
                <img
                  src={product.image_url}
                  alt={product.name}
                  className="w-full h-full object-cover cursor-zoom-in group-hover:scale-[1.02] transition-transform duration-300"
                  itemProp="image"
                  onClick={() => setLightboxOpen(true)}
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-500"><ShoppingCart size={80} /></div>
              )}
            </div>
            {/* Zoom button overlay */}
            {product.image_url && (
              <button
                onClick={() => setLightboxOpen(true)}
                className="absolute bottom-4 right-4 bg-black/60 hover:bg-black/80 text-white p-3 rounded-full opacity-0 group-hover:opacity-100 transition-opacity border-none cursor-pointer flex items-center gap-2"
              >
                <ZoomIn size={20} /> Büyüt
              </button>
            )}
          </div>
          <div className="space-y-4">
            {product.categories && (
              <Link to={`/kategori/${product.categories.slug}`} className="text-emerald-400 text-sm font-medium hover:underline no-underline">{product.categories.name}</Link>
            )}
            <h1 className="text-3xl font-bold text-white" itemProp="name">{product.name}</h1>
            <div className="flex items-center gap-3" itemScope itemProp="offers" itemType="https://schema.org/Offer">
              <meta itemProp="priceCurrency" content="TRY" />
              <meta itemProp="availability" content={product.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock'} />
              <span className="text-3xl font-bold text-emerald-400" itemProp="price" content={product.price}>₺{Number(product.price).toLocaleString('tr-TR')}</span>
              {product.compare_price && (
                <>
                  <span className="text-xl text-gray-500 line-through">₺{Number(product.compare_price).toLocaleString('tr-TR')}</span>
                  <span className="bg-red-500 text-white text-sm font-bold px-2 py-1 rounded">%{discount} İndirim</span>
                </>
              )}
            </div>
            <p className="text-gray-300 leading-relaxed" itemProp="description">{product.description}</p>
            <div className="flex items-center gap-2 text-sm">
              {product.stock > 0 ? (
                <span className="text-emerald-400 flex items-center gap-1"><Check size={16} /> Stokta ({product.stock} adet)</span>
              ) : (
                <span className="text-red-400">Stokta yok</span>
              )}
            </div>
            {product.stock > 0 && (
              <div className="flex items-center gap-4">
                <div className="flex items-center border border-gray-700 rounded-lg">
                  <button onClick={() => setQty(Math.max(1, qty - 1))} className="px-3 py-2 text-gray-400 hover:text-white transition-colors bg-transparent border-none cursor-pointer" aria-label="Miktarı azalt">-</button>
                  <span className="px-4 py-2 text-white font-medium">{qty}</span>
                  <button onClick={() => setQty(Math.min(product.stock, qty + 1))} className="px-3 py-2 text-gray-400 hover:text-white transition-colors bg-transparent border-none cursor-pointer" aria-label="Miktarı artır">+</button>
                </div>
                <button onClick={handleAdd} className={`flex-1 py-3 rounded-lg font-semibold flex items-center justify-center gap-2 transition-all border-none cursor-pointer ${added ? 'bg-emerald-500 text-white' : 'bg-emerald-600 hover:bg-emerald-500 text-white'}`}>
                  {added ? <><Check size={20} /> Eklendi!</> : <><ShoppingCart size={20} /> Sepete Ekle</>}
                </button>
              </div>
            )}
            <div className="grid grid-cols-3 gap-3 pt-4 border-t border-gray-800">
              <div className="text-center p-3 bg-gray-800 rounded-lg"><Truck className="mx-auto text-emerald-400 mb-1" size={20} /><span className="text-xs text-gray-400">Ücretsiz Kargo</span></div>
              <div className="text-center p-3 bg-gray-800 rounded-lg"><Shield className="mx-auto text-emerald-400 mb-1" size={20} /><span className="text-xs text-gray-400">Güvenli Ödeme</span></div>
              <div className="text-center p-3 bg-gray-800 rounded-lg"><Check className="mx-auto text-emerald-400 mb-1" size={20} /><span className="text-xs text-gray-400">Kolay İade</span></div>
            </div>
          </div>
        </div>
      </div>

      <ImageLightbox
        images={images}
        isOpen={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
      />
    </>
  );
}