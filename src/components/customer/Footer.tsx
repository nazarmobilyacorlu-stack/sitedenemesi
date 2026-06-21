import { Link } from 'react-router-dom';
import { Store, Mail, Phone, MapPin, Facebook, Instagram, Twitter, Youtube } from 'lucide-react';
import { useSettings } from '../../contexts/SettingsContext';

export default function Footer() {
  const { settings } = useSettings();
  const siteName = settings.site_name || 'ShopVerse';
  const primaryColor = settings.theme_primary_color || '#10b981';
  const logoUrl = settings.logo_url;
  const footerText = settings.footer_text || `© ${new Date().getFullYear()} ${siteName}. Tüm hakları saklıdır.`;

  return (
    <footer className="bg-gray-900 border-t border-gray-800 mt-auto" role="contentinfo">
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div>
            <div className="flex items-center gap-2 font-bold text-lg mb-3" style={{ color: primaryColor }}>
              {logoUrl ? (
                <img src={logoUrl} alt={siteName} className="h-7 w-auto object-contain" />
              ) : (
                <>
                  <Store size={24} aria-hidden="true" />
                  <span>{siteName}</span>
                </>
              )}
            </div>
            <p className="text-gray-400 text-sm">{settings.site_description || 'Kaliteli ürünler, uygun fiyatlar.'}</p>
            {settings.site_slogan && <p className="text-gray-500 text-xs mt-1 italic">"{settings.site_slogan}"</p>}
            {(settings.facebook || settings.instagram || settings.twitter || settings.youtube || settings.tiktok) && (
              <div className="flex items-center gap-3 mt-4">
                {settings.facebook && <a href={settings.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="text-gray-400 hover:text-blue-400 transition-colors"><Facebook size={20} /></a>}
                {settings.instagram && <a href={settings.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="text-gray-400 hover:text-pink-400 transition-colors"><Instagram size={20} /></a>}
                {settings.twitter && <a href={settings.twitter} target="_blank" rel="noopener noreferrer" aria-label="Twitter" className="text-gray-400 hover:text-sky-400 transition-colors"><Twitter size={20} /></a>}
                {settings.youtube && <a href={settings.youtube} target="_blank" rel="noopener noreferrer" aria-label="YouTube" className="text-gray-400 hover:text-red-400 transition-colors"><Youtube size={20} /></a>}
              </div>
            )}
          </div>
          <nav aria-label="Hızlı Linkler">
            <h4 className="text-white font-semibold mb-3">Hızlı Linkler</h4>
            <div className="flex flex-col gap-2">
              <Link to="/urunler" className="text-gray-400 hover:text-emerald-400 text-sm transition-colors no-underline">Ürünler</Link>
              <Link to="/sayfa/hakkimizda" className="text-gray-400 hover:text-emerald-400 text-sm transition-colors no-underline">Hakkımızda</Link>
              <Link to="/sayfa/iletisim" className="text-gray-400 hover:text-emerald-400 text-sm transition-colors no-underline">İletişim</Link>
            </div>
          </nav>
          <nav aria-label="Politikalar">
            <h4 className="text-white font-semibold mb-3">Politikalar</h4>
            <div className="flex flex-col gap-2">
              <Link to="/sayfa/kargo-teslimat" className="text-gray-400 hover:text-emerald-400 text-sm transition-colors no-underline">Kargo & Teslimat</Link>
              <Link to="/sayfa/iade-politikasi" className="text-gray-400 hover:text-emerald-400 text-sm transition-colors no-underline">İade Politikası</Link>
              <Link to="/sayfa/gizlilik-politikasi" className="text-gray-400 hover:text-emerald-400 text-sm transition-colors no-underline">Gizlilik Politikası</Link>
            </div>
          </nav>
          <div>
            <h4 className="text-white font-semibold mb-3">İletişim</h4>
            <address className="flex flex-col gap-2 text-sm text-gray-400 not-italic">
              {settings.phone && <div className="flex items-center gap-2"><Phone size={14} aria-hidden="true" /> <a href={`tel:${settings.phone}`} className="text-gray-400 hover:text-emerald-400 no-underline">{settings.phone}</a></div>}
              {settings.email && <div className="flex items-center gap-2"><Mail size={14} aria-hidden="true" /> <a href={`mailto:${settings.email}`} className="text-gray-400 hover:text-emerald-400 no-underline">{settings.email}</a></div>}
              {settings.address && <div className="flex items-center gap-2"><MapPin size={14} aria-hidden="true" /> {settings.address}</div>}
            </address>
          </div>
        </div>
        <div className="border-t border-gray-800 mt-8 pt-6 text-center text-gray-500 text-sm">
          {footerText}
        </div>
      </div>
    </footer>
  );
}