import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingCart, ZoomIn } from 'lucide-react';
import { useCart } from '../../contexts/CartContext';
import ImageLightbox from './ImageLightbox';

interface Product {
  id: number;
  name: string;
  slug: string;
  price: number;
  compare_price?: number;
  image_url: string;
  categories?: { name: string; slug: string };
}

export default function ProductCard({ product }: { product: Product }) {
  const { addItem } = useCart();
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const discount = product.compare_price
    ? Math.round(((product.compare_price - product.price) / product.compare_price) * 100)
    : 0;

  const images = product.image_url
    ? [{ url: product.image_url, alt: product.name }]
    : [];

  return (
    <>
      <div className="bg-gray-800 rounded-xl overflow-hidden border border-gray-700 hover:border-emerald-500/50 transition-all group">
        <Link to={`/urun/${product.slug}`} className="block relative overflow-hidden no-underline">
          <div className="aspect-square bg-gray-700">
            {product.image_url ? (
              <img src={product.image_url} alt={product.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" loading="lazy" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-gray-500">
                <ShoppingCart size={48} />
              </div>
            )}
          </div>
          {/* Zoom overlay on hover */}
          {product.image_url && (
            <button
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); setLightboxOpen(true); }}
              className="absolute top-2 right-2 bg-black/60 hover:bg-black/80 text-white p-2 rounded-full opacity-0 group-hover:opacity-100 transition-opacity border-none cursor-pointer z-10"
              aria-label="Fotoğrafı büyüt"
            >
              <ZoomIn size={16} />
            </button>
          )}
          {discount > 0 && (
            <span className="absolute top-2 left-2 bg-red-500 text-white text-xs font-bold px-2 py-1 rounded">%{discount}</span>
          )}
        </Link>
        <div className="p-4">
          {product.categories && (
            <span className="text-emerald-400 text-xs font-medium">{product.categories.name}</span>
          )}
          <Link to={`/urun/${product.slug}`} className="no-underline">
            <h3 className="text-white font-semibold mt-1 line-clamp-2 hover:text-emerald-400 transition-colors">{product.name}</h3>
          </Link>
          <div className="flex items-center gap-2 mt-2">
            <span className="text-emerald-400 font-bold text-lg">₺{Number(product.price).toLocaleString('tr-TR')}</span>
            {product.compare_price && (
              <span className="text-gray-500 line-through text-sm">₺{Number(product.compare_price).toLocaleString('tr-TR')}</span>
            )}
          </div>
          <button
            onClick={(e) => { e.preventDefault(); addItem(product); }}
            className="w-full mt-3 bg-emerald-600 hover:bg-emerald-500 text-white py-2 rounded-lg font-medium transition-colors flex items-center justify-center gap-2 border-none cursor-pointer"
          >
            <ShoppingCart size={16} /> Sepete Ekle
          </button>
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