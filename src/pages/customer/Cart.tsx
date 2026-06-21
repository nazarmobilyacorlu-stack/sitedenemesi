import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Trash2, Plus, Minus, ShoppingBag, ArrowRight, ZoomIn } from 'lucide-react';
import { useCart } from '../../contexts/CartContext';
import SEO from '../../components/SEO';
import ImageLightbox from '../../components/customer/ImageLightbox';

export default function Cart() {
  const { items, removeItem, updateQuantity, totalPrice, totalItems, clearCart } = useCart();
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxImages, setLightboxImages] = useState<{ url: string; alt: string }[]>([]);

  const openLightbox = (imageUrl: string, name: string) => {
    setLightboxImages([{ url: imageUrl, alt: name }]);
    setLightboxOpen(true);
  };

  if (items.length === 0) {
    return (
      <>
        <SEO title="Sepetim" description="Sepetiniz boş. Alışverişe başlayın!" noindex />
        <div className="max-w-7xl mx-auto px-4 py-20 text-center">
          <ShoppingBag className="mx-auto text-gray-600 mb-4" size={64} />
          <h2 className="text-2xl font-bold text-white mb-2">Sepetiniz Boş</h2>
          <p className="text-gray-400 mb-6">Henüz sepetinize ürün eklemediniz.</p>
          <Link to="/urunler" className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-3 rounded-lg font-medium transition-colors no-underline">
            Alışverişe Başla <ArrowRight size={16} />
          </Link>
        </div>
      </>
    );
  }

  return (
    <>
      <SEO title="Sepetim" description={`Sepetinizde ${totalItems} ürün var. Toplam: ₺${totalPrice.toLocaleString('tr-TR')}`} noindex />
      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-bold text-white">Sepetim ({totalItems} ürün)</h1>
          <button onClick={clearCart} className="text-red-400 hover:text-red-300 text-sm font-medium transition-colors bg-transparent border-none cursor-pointer">Sepeti Temizle</button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            {items.map(item => (
              <div key={item.product_id} className="bg-gray-800 rounded-xl border border-gray-700 p-4 flex gap-4">
                <div className="w-20 h-20 bg-gray-700 rounded-lg overflow-hidden flex-shrink-0 relative group">
                  {item.image_url ? (
                    <>
                      <img src={item.image_url} alt={item.name} className="w-full h-full object-cover" loading="lazy" />
                      <button
                        onClick={() => openLightbox(item.image_url, item.name)}
                        className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center border-none cursor-pointer"
                      >
                        <ZoomIn size={20} className="text-white" />
                      </button>
                    </>
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-500"><ShoppingBag size={24} /></div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-white font-medium truncate">{item.name}</h3>
                  <p className="text-emerald-400 font-bold mt-1">₺{Number(item.price).toLocaleString('tr-TR')}</p>
                  <div className="flex items-center gap-2 mt-2">
                    <button onClick={() => updateQuantity(item.product_id, item.quantity - 1)} className="w-8 h-8 flex items-center justify-center bg-gray-700 rounded text-gray-300 hover:bg-gray-600 border-none cursor-pointer" aria-label="Miktarı azalt">
                      <Minus size={14} />
                    </button>
                    <span className="text-white font-medium w-8 text-center">{item.quantity}</span>
                    <button onClick={() => updateQuantity(item.product_id, item.quantity + 1)} className="w-8 h-8 flex items-center justify-center bg-gray-700 rounded text-gray-300 hover:bg-gray-600 border-none cursor-pointer" aria-label="Miktarı artır">
                      <Plus size={14} />
                    </button>
                  </div>
                </div>
                <div className="flex flex-col items-end justify-between">
                  <button onClick={() => removeItem(item.product_id)} className="text-red-400 hover:text-red-300 p-1 bg-transparent border-none cursor-pointer" aria-label="Ürünü sil">
                    <Trash2 size={18} />
                  </button>
                  <span className="text-white font-bold">₺{(item.price * item.quantity).toLocaleString('tr-TR')}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-gray-800 rounded-xl border border-gray-700 p-6 h-fit sticky top-24">
            <h3 className="text-lg font-bold text-white mb-4">Sipariş Özeti</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-gray-400">
                <span>Ara Toplam</span>
                <span>₺{totalPrice.toLocaleString('tr-TR')}</span>
              </div>
              <div className="flex justify-between text-gray-400">
                <span>Kargo</span>
                <span className="text-emerald-400">Ücretsiz</span>
              </div>
            </div>
            <div className="border-t border-gray-700 mt-4 pt-4">
              <div className="flex justify-between text-white font-bold text-lg">
                <span>Toplam</span>
                <span>₺{totalPrice.toLocaleString('tr-TR')}</span>
              </div>
            </div>
            <Link to="/odeme" className="block w-full mt-4 bg-emerald-600 hover:bg-emerald-500 text-white py-3 rounded-lg font-semibold text-center transition-colors no-underline">
              Ödemeye Geç
            </Link>
          </div>
        </div>
      </div>

      <ImageLightbox
        images={lightboxImages}
        isOpen={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
      />
    </>
  );
}