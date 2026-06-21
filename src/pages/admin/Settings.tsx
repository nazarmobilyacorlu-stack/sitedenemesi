import { useState, useEffect, useRef } from 'react';
import { Save, RefreshCw, Upload, Palette, Globe, Type, MessageSquare, Image, Info } from 'lucide-react';
import { fetchSettings, apiPost, uploadImage } from '../../lib/api';

export default function AdminSettings() {
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [activeTab, setActiveTab] = useState<'brand' | 'theme' | 'seo' | 'contact' | 'extra'>('brand');
  const logoRef = useRef<HTMLInputElement>(null);
  const faviconRef = useRef<HTMLInputElement>(null);
  const ogImageRef = useRef<HTMLInputElement>(null);
  const [logoUploading, setLogoUploading] = useState(false);
  const [faviconUploading, setFaviconUploading] = useState(false);
  const [ogImageUploading, setOgImageUploading] = useState(false);

  const load = () => fetchSettings().then(data => { setSettings(data); setLoading(false); });
  useEffect(() => { load(); }, []);

  const handleChange = (key: string, value: string) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    setSaving(true); setSaved(false);
    try {
      const allKeys = [
        'site_name', 'site_description', 'site_slogan',
        'theme_primary_color', 'theme_secondary_color', 'theme_bg_color',
        'logo_url', 'favicon_url',
        'seo_keywords', 'seo_meta_description', 'seo_h1_tag', 'seo_h2_tag',
        'og_image_url',
        'admin_email', 'admin_password',
        'phone', 'email', 'address', 'currency',
        'footer_text', 'facebook', 'instagram', 'twitter', 'youtube', 'tiktok',
        'google_analytics_id', 'google_tag_manager_id'
      ];
      await Promise.all(
        allKeys.filter(k => settings[k] !== undefined).map(key =>
          apiPost('/api/settings', { key, value: settings[key] || '', type: 'text' })
        )
      );
      setSaved(true); setTimeout(() => setSaved(false), 3000);
    } catch { alert('Ayarlar kaydedilemedi'); } finally { setSaving(false); }
  };

  const handleFileUpload = async (file: File, key: string, setUploading: (v: boolean) => void) => {
    setUploading(true);
    try {
      const url = await uploadImage(file);
      handleChange(key, url);
    } catch { alert('Dosya yüklenemedi'); }
    finally { setUploading(false); }
  };

  const tabs = [
    { id: 'brand', label: 'Marka & Logo', icon: Image },
    { id: 'theme', label: 'Tema Renkleri', icon: Palette },
    { id: 'seo', label: 'SEO Ayarları', icon: Globe },
    { id: 'contact', label: 'İletişim', icon: MessageSquare },
    { id: 'extra', label: 'Ekstra', icon: Type },
  ];

  const Input = ({ label, keyName, type = 'text', placeholder = '', help = '' }: { label: string; keyName: string; type?: string; placeholder?: string; help?: string }) => (
    <div>
      <label className="text-gray-300 text-sm font-medium mb-1 block">{label}</label>
      {type === 'textarea' ? (
        <textarea value={settings[keyName] || ''} onChange={e => handleChange(keyName, e.target.value)} placeholder={placeholder} rows={3} className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500" />
      ) : (
        <input type={type} value={settings[keyName] || ''} onChange={e => handleChange(keyName, e.target.value)} placeholder={placeholder} className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500" />
      )}
      {help && <p className="text-gray-500 text-xs mt-1">{help}</p>}
    </div>
  );

  const ColorPicker = ({ label, keyName }: { label: string; keyName: string }) => (
    <div>
      <label className="text-gray-300 text-sm font-medium mb-1 block">{label}</label>
      <div className="flex items-center gap-3">
        <input type="color" value={settings[keyName] || '#10b981'} onChange={e => handleChange(keyName, e.target.value)} className="w-12 h-10 rounded-lg border border-gray-700 cursor-pointer bg-transparent" />
        <input type="text" value={settings[keyName] || ''} onChange={e => handleChange(keyName, e.target.value)} placeholder="#10b981" className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500 font-mono text-sm" />
      </div>
    </div>
  );

  const ImageUpload = ({ label, keyName, inputRef, uploading, setUploading }: { label: string; keyName: string; inputRef: React.RefObject<HTMLInputElement | null>; uploading: boolean; setUploading: (v: boolean) => void }) => (
    <div>
      <label className="text-gray-300 text-sm font-medium mb-1 block">{label}</label>
      <div className="flex items-center gap-3">
        {settings[keyName] && (
          <img src={settings[keyName]} alt={label} className="w-16 h-16 rounded-lg object-cover border border-gray-700" />
        )}
        <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) handleFileUpload(f, keyName, setUploading); }} />
        <button type="button" onClick={() => inputRef.current?.click()} disabled={uploading} className="bg-gray-800 hover:bg-gray-700 text-gray-300 px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 border border-gray-700 cursor-pointer disabled:opacity-50">
          <Upload size={14} /> {uploading ? 'Yükleniyor...' : 'Yükle'}
        </button>
        {settings[keyName] && (
          <button type="button" onClick={() => handleChange(keyName, '')} className="text-red-400 hover:text-red-300 text-xs bg-transparent border-none cursor-pointer">Kaldır</button>
        )}
      </div>
    </div>
  );

  if (loading) return <div className="flex justify-center py-20"><div className="spinner w-10 h-10 border-4 border-emerald-400 border-t-transparent rounded-full" /></div>;

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold text-white">Site Ayarları</h2>
        <div className="flex items-center gap-3">
          <button onClick={load} className="bg-gray-800 hover:bg-gray-700 text-gray-300 px-4 py-2 rounded-lg font-medium flex items-center gap-2 border-none cursor-pointer"><RefreshCw size={16} /> Yenile</button>
          <button onClick={handleSave} disabled={saving} className={`px-4 py-2 rounded-lg font-medium flex items-center gap-2 border-none cursor-pointer ${saved ? 'bg-emerald-500 text-white' : 'bg-emerald-600 hover:bg-emerald-500 text-white'}`}><Save size={16} /> {saving ? 'Kaydediliyor...' : saved ? 'Kaydedildi!' : 'Kaydet'}</button>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Tabs */}
        <div className="lg:w-56 flex-shrink-0">
          <div className="bg-gray-900 rounded-xl border border-gray-800 overflow-hidden">
            {tabs.map(tab => (
              <button key={tab.id} onClick={() => setActiveTab(tab.id as any)} className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-medium transition-colors border-none cursor-pointer text-left ${activeTab === tab.id ? 'bg-emerald-600 text-white' : 'text-gray-400 hover:bg-gray-800 hover:text-white'}`}>
                <tab.icon size={16} /> {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1">
          {/* Brand & Logo */}
          {activeTab === 'brand' && (
            <div className="bg-gray-900 rounded-xl border border-gray-800 p-6 space-y-4">
              <h3 className="text-white font-semibold text-lg mb-2">Marka & Logo</h3>
              <Input label="Site Adı" keyName="site_name" placeholder="Mağaza adınız" help="Sitenin her yerinde görünecek marka adı" />
              <Input label="Açıklama" keyName="site_description" type="textarea" placeholder="Kısa marka tanıtımı" help="SEO ve footer'da kullanılacak kısa açıklama" />
              <Input label="Slogan" keyName="site_slogan" placeholder="Örn: Kaliteli ürünler, uygun fiyatlar" help="Anasayfa hero bölümünde gösterilir" />
              <ImageUpload label="Logo" keyName="logo_url" inputRef={logoRef} uploading={logoUploading} setUploading={setLogoUploading} />
              <ImageUpload label="Favicon" keyName="favicon_url" inputRef={faviconRef} uploading={faviconUploading} setUploading={setFaviconUploading} />
              <ImageUpload label="OG Görseli (Sosyal Medya Paylaşım Resmi)" keyName="og_image_url" inputRef={ogImageRef} uploading={ogImageUploading} setUploading={setOgImageUploading} />
              <div className="bg-blue-900/30 border border-blue-700 rounded-lg p-3 flex items-start gap-2">
                <Info size={18} className="text-blue-400 mt-0.5 flex-shrink-0" />
                <div className="text-sm">
                  <p className="text-blue-400 font-medium">İpucu</p>
                  <p className="text-gray-300">Yüklenen görseller otomatik olarak sıkıştırılır. Logo için 200x50px, OG görseli için 1200x630px önerilir.</p>
                </div>
              </div>
            </div>
          )}

          {/* Theme Colors */}
          {activeTab === 'theme' && (
            <div className="bg-gray-900 rounded-xl border border-gray-800 p-6 space-y-4">
              <h3 className="text-white font-semibold text-lg mb-2">Tema Renkleri</h3>
              <ColorPicker label="Ana Renk (Primary)" keyName="theme_primary_color" />
              <ColorPicker label="İkincil Renk (Secondary)" keyName="theme_secondary_color" />
              <ColorPicker label="Arka Plan Rengi" keyName="theme_bg_color" />
              {/* Preview */}
              <div className="mt-4">
                <label className="text-gray-300 text-sm font-medium mb-2 block">Önizleme</label>
                <div className="bg-gray-800 rounded-xl p-4 space-y-3 border border-gray-700">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg" style={{ backgroundColor: settings.theme_primary_color || '#10b981' }} />
                    <div>
                      <p className="text-white text-sm font-medium">Ana Renk</p>
                      <p className="text-gray-400 text-xs">{settings.theme_primary_color || '#10b981'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg" style={{ backgroundColor: settings.theme_secondary_color || '#6366f1' }} />
                    <div>
                      <p className="text-white text-sm font-medium">İkincil Renk</p>
                      <p className="text-gray-400 text-xs">{settings.theme_secondary_color || '#6366f1'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg border border-gray-600" style={{ backgroundColor: settings.theme_bg_color || '#030712' }} />
                    <div>
                      <p className="text-white text-sm font-medium">Arka Plan</p>
                      <p className="text-gray-400 text-xs">{settings.theme_bg_color || '#030712'}</p>
                    </div>
                  </div>
                  {/* Button preview */}
                  <div className="flex gap-2 mt-2">
                    <button className="px-4 py-2 rounded-lg text-white text-sm font-medium border-none cursor-pointer" style={{ backgroundColor: settings.theme_primary_color || '#10b981' }}>Ana Buton</button>
                    <button className="px-4 py-2 rounded-lg text-white text-sm font-medium border-none cursor-pointer" style={{ backgroundColor: settings.theme_secondary_color || '#6366f1' }}>İkincil Buton</button>
                  </div>
                </div>
              </div>
              <div className="bg-amber-900/30 border border-amber-700 rounded-lg p-3 flex items-start gap-2">
                <Info size={18} className="text-amber-400 mt-0.5 flex-shrink-0" />
                <div className="text-sm">
                  <p className="text-amber-400 font-medium">Önemli</p>
                  <p className="text-gray-300">Tema renkleri site genelinde anlık olarak uygulanır. Kontrast oranlarına dikkat edin - koyu arka plan üzerinde açık renkler tercih edin.</p>
                </div>
              </div>
            </div>
          )}

          {/* SEO Settings */}
          {activeTab === 'seo' && (
            <div className="bg-gray-900 rounded-xl border border-gray-800 p-6 space-y-4">
              <h3 className="text-white font-semibold text-lg mb-2">SEO Ayarları</h3>
              <Input label="Anahtar Kelimeler" keyName="seo_keywords" type="textarea" placeholder="Mobilya, yatak odası, yemek odası, modern tasarım" help="Virgülle ayırarak yazın. Arama motorlarında sıralamanızı etkiler." />
              <Input label="Meta Açıklaması" keyName="seo_meta_description" type="textarea" placeholder="SEO uyumlu açıklama yazısı (maks 160 karakter)" help="Google arama sonuçlarında görünecek açıklama. Maksimum 160 karakter olmalı." />
              <Input label="H1 Başlık Etiketi" keyName="seo_h1_tag" placeholder="Ana başlık etiketiniz" help="Anasayfa H1 etiketi. Genellikle marka adı + anahtar kelime" />
              <Input label="H2 Başlık Etiketi" keyName="seo_h2_tag" placeholder="Alt başlık etiketiniz" help="Anasayfa H2 etiketi. Marka tanıtım cümlesi" />
              <Input label="Google Analytics ID" keyName="google_analytics_id" placeholder="G-XXXXXXXXXX" help="Google Analytics izleme kimliği" />
              <Input label="Google Tag Manager ID" keyName="google_tag_manager_id" placeholder="GTM-XXXXXXX" help="Google Tag Manager kimliği" />
              <div className="bg-gray-800 rounded-lg p-4 mt-2">
                <p className="text-gray-400 text-xs mb-2">SEO Kontrol Listesi:</p>
                <ul className="text-gray-400 text-xs space-y-1 list-disc list-inside">
                  <li className={settings.seo_keywords ? 'text-emerald-400' : 'text-red-400'}>✓ Anahtar kelimeler {settings.seo_keywords ? 'tanımlı' : 'tanımlı değil'}</li>
                  <li className={settings.seo_meta_description ? 'text-emerald-400' : 'text-red-400'}>✓ Meta açıklama {settings.seo_meta_description ? 'tanımlı' : 'tanımlı değil'}</li>
                  <li className={settings.seo_h1_tag ? 'text-emerald-400' : 'text-red-400'}>✓ H1 etiketi {settings.seo_h1_tag ? 'tanımlı' : 'tanımlı değil'}</li>
                  <li className={settings.og_image_url ? 'text-emerald-400' : 'text-red-400'}>✓ OG görseli {settings.og_image_url ? 'tanımlı' : 'tanımlı değil'}</li>
                  <li className={settings.logo_url ? 'text-emerald-400' : 'text-red-400'}>✓ Logo {settings.logo_url ? 'tanımlı' : 'tanımlı değil'}</li>
                </ul>
              </div>
            </div>
          )}

          {/* Contact */}
          {activeTab === 'contact' && (
            <div className="bg-gray-900 rounded-xl border border-gray-800 p-6 space-y-4">
              <h3 className="text-white font-semibold text-lg mb-2">İletişim Bilgileri</h3>
              <Input label="Admin E-posta" keyName="admin_email" placeholder="admin@shopverse.com" help="Giriş için kullanılan e-posta" />
              <Input label="Admin Şifre" keyName="admin_password" type="password" placeholder="••••••" help="Giriş için kullanılan şifre" />
              <Input label="İletişim Telefonu" keyName="phone" placeholder="+90 555 123 4567" />
              <Input label="İletişim E-posta" keyName="email" placeholder="info@shopverse.com" />
              <Input label="Adres" keyName="address" type="textarea" placeholder="İşletme adresi" />
              <Input label="Para Birimi" keyName="currency" placeholder="TRY" help="Ürün fiyatlarında kullanılacak para birimi" />
            </div>
          )}

          {/* Extra */}
          {activeTab === 'extra' && (
            <div className="bg-gray-900 rounded-xl border border-gray-800 p-6 space-y-4">
              <h3 className="text-white font-semibold text-lg mb-2">Ekstra Ayarlar</h3>
              <Input label="Footer Yazısı" keyName="footer_text" type="textarea" placeholder="© 2024 Mağaza Adı. Tüm hakları saklıdır." help="Site alt kısmında görünecek metin" />
              <div className="border-t border-gray-800 pt-4 mt-4">
                <h4 className="text-white font-medium mb-3">Sosyal Medya Linkleri</h4>
                <div className="space-y-3">
                  <Input label="Facebook" keyName="facebook" placeholder="https://facebook.com/sayfa" />
                  <Input label="Instagram" keyName="instagram" placeholder="https://instagram.com/hesap" />
                  <Input label="Twitter / X" keyName="twitter" placeholder="https://twitter.com/hesap" />
                  <Input label="YouTube" keyName="youtube" placeholder="https://youtube.com/kanal" />
                  <Input label="TikTok" keyName="tiktok" placeholder="https://tiktok.com/@hesap" />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}