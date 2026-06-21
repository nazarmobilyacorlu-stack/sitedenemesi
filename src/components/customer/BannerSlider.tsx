import { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, ZoomIn } from 'lucide-react';
import { Link } from 'react-router-dom';
import { fetchBanners } from '../../lib/api';
import ImageLightbox from './ImageLightbox';

interface Banner {
  id: number;
  title: string;
  subtitle: string;
  image_url: string;
  link_url: string;
}

export default function BannerSlider() {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [current, setCurrent] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  useEffect(() => {
    fetchBanners().then(data => {
      const active = (Array.isArray(data) ? data : []).filter(b => b.is_active);
      setBanners(active);
    });
  }, []);

  useEffect(() => {
    if (banners.length <= 1) return;
    const timer = setInterval(() => setCurrent(p => (p + 1) % banners.length), 5000);
    return () => clearInterval(timer);
  }, [banners.length]);

  const bannerImages = banners.filter(b => b.image_url).map(b => ({ url: b.image_url, alt: b.title }));

  if (banners.length === 0) {
    return (
      <div className="rounded-2xl h-[250px] md:h-[350px] bg-gradient-to-r from-emerald-900/40 to-gray-900 flex items-center justify-center">
        <div className="text-center px-8">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-3">ShopVerse'a Hoş Geldiniz</h2>
          <p className="text-gray-300 text-lg">En kaliteli ürünler, en uygun fiyatlar</p>
          <Link to="/urunler" className="inline-block mt-4 bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-2 rounded-lg font-medium no-underline transition-colors">
            Alışverişe Başla
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="relative overflow-hidden rounded-2xl h-[250px] md:h-[350px]">
        <div
          className="flex transition-transform duration-500 ease-in-out h-full"
          style={{ transform: `translateX(-${current * 100}%)` }}
        >
          {banners.map(banner => (
            <div key={banner.id} className="w-full h-full flex-shrink-0 relative">
              <div className="w-full h-full bg-gradient-to-r from-gray-900 via-gray-800 to-gray-900 relative">
                {banner.image_url && (
                  <img src={banner.image_url} alt={banner.title} className="w-full h-full object-cover" loading="lazy" />
                )}
                <div className="absolute inset-0 bg-gradient-to-r from-black/70 to-transparent flex items-center">
                  <div className="px-8 md:px-16 max-w-2xl">
                    <h2 className="text-2xl md:text-4xl font-bold text-white mb-2">{banner.title}</h2>
                    {banner.subtitle && <p className="text-gray-300 text-base md:text-lg">{banner.subtitle}</p>}
                    <div className="flex items-center gap-3 mt-3">
                      {banner.link_url && (
                        <Link to={banner.link_url} className="inline-block bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-lg text-sm no-underline">İncele →</Link>
                      )}
                      {banner.image_url && (
                        <button onClick={() => setLightboxOpen(true)} className="bg-white/10 hover:bg-white/20 text-white px-3 py-2 rounded-lg text-sm flex items-center gap-1.5 border-none cursor-pointer">
                          <ZoomIn size={14} /> Büyüt
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {banners.length > 1 && (
          <>
            <button onClick={() => setCurrent(p => (p - 1 + banners.length) % banners.length)} className="absolute left-3 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white p-2 rounded-full transition-colors border-none cursor-pointer">
              <ChevronLeft size={20} />
            </button>
            <button onClick={() => setCurrent(p => (p + 1) % banners.length)} className="absolute right-3 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white p-2 rounded-full transition-colors border-none cursor-pointer">
              <ChevronRight size={20} />
            </button>
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
              {banners.map((_, i) => (
                <button key={i} onClick={() => setCurrent(i)} className={`w-2.5 h-2.5 rounded-full transition-all border-none cursor-pointer ${i === current ? 'bg-emerald-400 w-8' : 'bg-white/40'}`} />
              ))}
            </div>
          </>
        )}
      </div>

      <ImageLightbox
        images={bannerImages}
        initialIndex={current}
        isOpen={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
      />
    </>
  );
}