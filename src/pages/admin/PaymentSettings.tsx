import { useState, useEffect } from 'react';
import { Save, RefreshCw, CreditCard, Building2, Truck, Shield, AlertCircle, MessageCircle, Send, CheckCircle, XCircle } from 'lucide-react';
import { fetchSettings, apiPost } from '../../lib/api';

export default function AdminPaymentSettings() {
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [activeTab, setActiveTab] = useState<'general' | 'iyzico' | 'paytr' | 'stripe' | 'bank' | 'cod' | 'whatsapp'>('general');
  const [whatsappTesting, setWhatsappTesting] = useState(false);
  const [whatsappResult, setWhatsappResult] = useState<{ success: boolean; message: string } | null>(null);

  const load = () => fetchSettings().then(data => { setSettings(data); setLoading(false); });
  useEffect(() => { load(); }, []);

  const handleChange = (key: string, value: string) => {
    setSettings(prev => ({ ...prev, [key]: value }));
    setSaved(false);
  };

  const handleSave = async () => {
    setSaving(true); setSaved(false);
    try {
      const paymentKeys = [
        'payment_active_gateway',
        'iyzico_api_key', 'iyzico_secret_key', 'iyzico_base_url', 'iyzico_mode',
        'paytr_merchant_id', 'paytr_merchant_key', 'paytr_merchant_salt', 'paytr_mode',
        'stripe_publishable_key', 'stripe_secret_key', 'stripe_mode',
        'bank_transfer_enabled', 'bank_name', 'bank_account_name', 'bank_iban', 'bank_branch', 'bank_transfer_notes',
        'cod_enabled', 'cod_fee',
        'credit_card_enabled', 'installments_enabled',
        'whatsapp_enabled', 'whatsapp_phone', 'whatsapp_apikey', 'whatsapp_new_order', 'whatsapp_order_status'
      ];
      await Promise.all(
        paymentKeys.filter(k => settings[k] !== undefined).map(key =>
          apiPost('/api/settings', { key, value: settings[key] || '' })
        )
      );
      setSaved(true); setTimeout(() => setSaved(false), 3000);
    } catch { alert('Ayarlar kaydedilemedi'); } finally { setSaving(false); }
  };

  const handleWhatsappTest = async () => {
    setWhatsappTesting(true);
    setWhatsappResult(null);
    try {
      // First save the settings
      await Promise.all([
        apiPost('/api/settings', { key: 'whatsapp_phone', value: settings.whatsapp_phone || '' }),
        apiPost('/api/settings', { key: 'whatsapp_apikey', value: settings.whatsapp_apikey || '' }),
        apiPost('/api/settings', { key: 'whatsapp_enabled', value: settings.whatsapp_enabled || 'true' }),
      ]);
      // Then send test
      const res = await fetch('/api/whatsapp-test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: settings.whatsapp_phone, apikey: settings.whatsapp_apikey })
      });
      const data = await res.json();
      setWhatsappResult({ success: data.success, message: data.message });
    } catch (err: any) {
      setWhatsappResult({ success: false, message: err.message || 'Test gönderilemedi' });
    } finally {
      setWhatsappTesting(false);
    }
  };

  const tabs = [
    { id: 'general', label: 'Genel', icon: CreditCard },
    { id: 'iyzico', label: 'Iyzico', icon: Shield },
    { id: 'paytr', label: 'PayTR', icon: Shield },
    { id: 'stripe', label: 'Stripe', icon: CreditCard },
    { id: 'bank', label: 'Havale/EFT', icon: Building2 },
    { id: 'cod', label: 'Kapıda Ödeme', icon: Truck },
    { id: 'whatsapp', label: 'WhatsApp', icon: MessageCircle },
  ];

  const Input = ({ label, keyName, type = 'text', placeholder = '' }: { label: string; keyName: string; type?: string; placeholder?: string }) => (
    <div>
      <label className="text-gray-300 text-sm font-medium mb-1 block">{label}</label>
      {type === 'password' ? (
        <input type="password" value={settings[keyName] || ''} onChange={e => handleChange(keyName, e.target.value)} placeholder={placeholder} className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500" />
      ) : type === 'textarea' ? (
        <textarea value={settings[keyName] || ''} onChange={e => handleChange(keyName, e.target.value)} placeholder={placeholder} rows={3} className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500" />
      ) : (
        <input type={type} value={settings[keyName] || ''} onChange={e => handleChange(keyName, e.target.value)} placeholder={placeholder} className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500" />
      )}
    </div>
  );

  const Toggle = ({ label, keyName }: { label: string; keyName: string }) => (
    <div className="flex items-center justify-between py-2">
      <span className="text-gray-300 text-sm font-medium">{label}</span>
      <button type="button" onClick={() => handleChange(keyName, settings[keyName] === 'true' ? 'false' : 'true')} className={`relative w-12 h-6 rounded-full transition-colors border-none cursor-pointer ${settings[keyName] === 'true' ? 'bg-emerald-600' : 'bg-gray-600'}`}>
        <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full transition-transform ${settings[keyName] === 'true' ? 'left-6' : 'left-0.5'}`} />
      </button>
    </div>
  );

  if (loading) return <div className="flex justify-center py-20"><div className="spinner w-10 h-10 border-4 border-emerald-400 border-t-transparent rounded-full" /></div>;

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold text-white">Ödeme Ayarları</h2>
        <div className="flex items-center gap-3">
          <button onClick={load} className="bg-gray-800 hover:bg-gray-700 text-gray-300 px-4 py-2 rounded-lg font-medium flex items-center gap-2 border-none cursor-pointer"><RefreshCw size={16} /> Yenile</button>
          <button onClick={handleSave} disabled={saving} className={`px-4 py-2 rounded-lg font-medium flex items-center gap-2 border-none cursor-pointer ${saved ? 'bg-emerald-500 text-white' : 'bg-emerald-600 hover:bg-emerald-500 text-white'}`}><Save size={16} /> {saving ? 'Kaydediliyor...' : saved ? 'Kaydedildi!' : 'Kaydet'}</button>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        <div className="lg:w-56 flex-shrink-0">
          <div className="bg-gray-900 rounded-xl border border-gray-800 overflow-hidden">
            {tabs.map(tab => (
              <button key={tab.id} onClick={() => { setActiveTab(tab.id as any); setWhatsappResult(null); }} className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-medium transition-colors border-none cursor-pointer text-left ${activeTab === tab.id ? 'bg-emerald-600 text-white' : 'text-gray-400 hover:bg-gray-800 hover:text-white'}`}>
                <tab.icon size={16} /> {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1">
          {activeTab === 'general' && (
            <div className="bg-gray-900 rounded-xl border border-gray-800 p-6 space-y-4">
              <h3 className="text-white font-semibold text-lg mb-2">Genel Ödeme Ayarları</h3>
              <div className="bg-gray-800 rounded-lg p-4 space-y-1">
                <Toggle label="Kredi Karti ile Ödeme" keyName="credit_card_enabled" />
                <Toggle label="Taksit Seçenekleri" keyName="installments_enabled" />
                <Toggle label="Havale / EFT" keyName="bank_transfer_enabled" />
                <Toggle label="Kapida Ödeme" keyName="cod_enabled" />
              </div>
              <div>
                <label className="text-gray-300 text-sm font-medium mb-1 block">Aktif Ödeme Sağlayici</label>
                <select value={settings.payment_active_gateway || 'none'} onChange={e => handleChange('payment_active_gateway', e.target.value)} className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-emerald-500">
                  <option value="none">Yok (Demo Modu)</option>
                  <option value="iyzico">Iyzico</option>
                  <option value="paytr">PayTR</option>
                  <option value="stripe">Stripe</option>
                </select>
                <p className="text-gray-500 text-xs mt-1">Kredi karti ödemeleri için kullanilacak sağlayiciyi seçin</p>
              </div>
              <div className="bg-blue-900/30 border border-blue-700 rounded-lg p-3 flex items-start gap-2">
                <AlertCircle size={18} className="text-blue-400 mt-0.5 flex-shrink-0" />
                <div className="text-sm">
                  <p className="text-blue-400 font-medium">Bilgi</p>
                  <p className="text-gray-300">Demo modunda siparişler oluşturulur ancak gerçek ödeme alinmaz. Gerçek ödeme almak için bir sağlayici seçip API anahtarlarinizi girin.</p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'iyzico' && (
            <div className="bg-gray-900 rounded-xl border border-gray-800 p-6 space-y-4">
              <div className="flex items-center gap-3 mb-2">
                <div className="bg-purple-600 p-2 rounded-lg"><Shield size={20} className="text-white" /></div>
                <div>
                  <h3 className="text-white font-semibold text-lg">Iyzico Ayarlari</h3>
                  <p className="text-gray-400 text-sm">Iyzico ödeme altyapisi yapilandirmasi</p>
                </div>
              </div>
              <Input label="API Key" keyName="iyzico_api_key" type="password" placeholder="Iyzico API anahtariniz" />
              <Input label="Secret Key" keyName="iyzico_secret_key" type="password" placeholder="Iyzico gizli anahtariniz" />
              <Input label="Base URL" keyName="iyzico_base_url" placeholder="https://sandbox-api.iyzipay.com" />
              <div>
                <label className="text-gray-300 text-sm font-medium mb-1 block">Mod</label>
                <select value={settings.iyzico_mode || 'sandbox'} onChange={e => handleChange('iyzico_mode', e.target.value)} className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-emerald-500">
                  <option value="sandbox">Sandbox (Test)</option>
                  <option value="production">Production (Canli)</option>
                </select>
              </div>
            </div>
          )}

          {activeTab === 'paytr' && (
            <div className="bg-gray-900 rounded-xl border border-gray-800 p-6 space-y-4">
              <div className="flex items-center gap-3 mb-2">
                <div className="bg-blue-600 p-2 rounded-lg"><Shield size={20} className="text-white" /></div>
                <div>
                  <h3 className="text-white font-semibold text-lg">PayTR Ayarlari</h3>
                  <p className="text-gray-400 text-sm">PayTR ödeme altyapisi yapilandirmasi</p>
                </div>
              </div>
              <Input label="Merchant ID" keyName="paytr_merchant_id" placeholder="PayTR Mağaza ID" />
              <Input label="Merchant Key" keyName="paytr_merchant_key" type="password" placeholder="PayTR Mağaza Anahtari" />
              <Input label="Merchant Salt" keyName="paytr_merchant_salt" type="password" placeholder="PayTR Mağaza Salt" />
              <div>
                <label className="text-gray-300 text-sm font-medium mb-1 block">Mod</label>
                <select value={settings.paytr_mode || 'sandbox'} onChange={e => handleChange('paytr_mode', e.target.value)} className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-emerald-500">
                  <option value="sandbox">Sandbox (Test)</option>
                  <option value="production">Production (Canli)</option>
                </select>
              </div>
            </div>
          )}

          {activeTab === 'stripe' && (
            <div className="bg-gray-900 rounded-xl border border-gray-800 p-6 space-y-4">
              <div className="flex items-center gap-3 mb-2">
                <div className="bg-indigo-600 p-2 rounded-lg"><CreditCard size={20} className="text-white" /></div>
                <div>
                  <h3 className="text-white font-semibold text-lg">Stripe Ayarlari</h3>
                  <p className="text-gray-400 text-sm">Stripe ödeme altyapisi yapilandirmasi (Uluslararasi)</p>
                </div>
              </div>
              <Input label="Publishable Key" keyName="stripe_publishable_key" placeholder="pk_test_..." />
              <Input label="Secret Key" keyName="stripe_secret_key" type="password" placeholder="sk_test_..." />
              <div>
                <label className="text-gray-300 text-sm font-medium mb-1 block">Mod</label>
                <select value={settings.stripe_mode || 'test'} onChange={e => handleChange('stripe_mode', e.target.value)} className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-emerald-500">
                  <option value="test">Test</option>
                  <option value="live">Canli (Live)</option>
                </select>
              </div>
            </div>
          )}

          {activeTab === 'bank' && (
            <div className="bg-gray-900 rounded-xl border border-gray-800 p-6 space-y-4">
              <div className="flex items-center gap-3 mb-2">
                <div className="bg-amber-600 p-2 rounded-lg"><Building2 size={20} className="text-white" /></div>
                <div>
                  <h3 className="text-white font-semibold text-lg">Havale / EFT Ayarlari</h3>
                  <p className="text-gray-400 text-sm">Banka havalesi ile ödeme bilgileri</p>
                </div>
              </div>
              <Input label="Banka Adi" keyName="bank_name" placeholder="Örn: Ziraat Bankasi" />
              <Input label="Hesap Adi" keyName="bank_account_name" placeholder="Örn: Şirket Adi A.Ş." />
              <Input label="IBAN" keyName="bank_iban" placeholder="TR00 0000 0000 0000 0000 0000 00" />
              <Input label="Şube" keyName="bank_branch" placeholder="Örn: Ankara Şubesi" />
              <Input label="Havale Notu" keyName="bank_transfer_notes" type="textarea" placeholder="Müşteriye gösterilecek havale talimati" />
            </div>
          )}

          {activeTab === 'cod' && (
            <div className="bg-gray-900 rounded-xl border border-gray-800 p-6 space-y-4">
              <div className="flex items-center gap-3 mb-2">
                <div className="bg-orange-600 p-2 rounded-lg"><Truck size={20} className="text-white" /></div>
                <div>
                  <h3 className="text-white font-semibold text-lg">Kapida Ödeme Ayarlari</h3>
                  <p className="text-gray-400 text-sm">Kargo tesliminde nakit ödeme</p>
                </div>
              </div>
              <Input label="Kapida Ödeme Ücreti (₺)" keyName="cod_fee" type="number" placeholder="0" />
              <p className="text-gray-500 text-xs">Ek ücret istemiyorsaniz 0 birakin.</p>
            </div>
          )}

          {activeTab === 'whatsapp' && (
            <div className="bg-gray-900 rounded-xl border border-gray-800 p-6 space-y-4">
              <div className="flex items-center gap-3 mb-2">
                <div className="bg-green-600 p-2 rounded-lg"><MessageCircle size={20} className="text-white" /></div>
                <div>
                  <h3 className="text-white font-semibold text-lg">WhatsApp Bildirimleri</h3>
                  <p className="text-gray-400 text-sm">Yeni sipariş ve durum değişikliklerinde WhatsApp bildirimi</p>
                </div>
              </div>

              <div className="bg-gray-800 rounded-lg p-4 space-y-1">
                <Toggle label="WhatsApp Bildirimleri Aktif" keyName="whatsapp_enabled" />
                <Toggle label="Yeni Sipariş Bildirimi" keyName="whatsapp_new_order" />
                <Toggle label="Sipariş Durum Değişikliği Bildirimi" keyName="whatsapp_order_status" />
              </div>

              <Input label="WhatsApp Telefon Numarasi" keyName="whatsapp_phone" placeholder="+905551234567" />
              <p className="text-gray-500 text-xs">Ülke kodu ile birlikte yazin. Örn: +905551234567</p>

              <Input label="CallMeBot API Anahtari" keyName="whatsapp_apikey" type="password" placeholder="API anahtariniz" />

              {/* Test Button */}
              <div className="bg-gray-800 rounded-lg p-4">
                <h4 className="text-white font-medium mb-3">Test Mesaji Gönder</h4>
                <p className="text-gray-400 text-sm mb-3">Ayarlarinizi kaydetmeden önce test mesaji gönderebilirsiniz.</p>
                <button
                  onClick={handleWhatsappTest}
                  disabled={whatsappTesting || !settings.whatsapp_phone || !settings.whatsapp_apikey}
                  className="bg-green-600 hover:bg-green-500 disabled:bg-gray-600 text-white px-5 py-2.5 rounded-lg font-medium flex items-center gap-2 border-none cursor-pointer disabled:cursor-not-allowed"
                >
                  <Send size={16} />
                  {whatsappTesting ? 'Gönderiliyor...' : 'Test Mesaji Gönder'}
                </button>

                {whatsappResult && (
                  <div className={`mt-3 p-3 rounded-lg flex items-start gap-2 ${whatsappResult.success ? 'bg-emerald-900/30 border border-emerald-700' : 'bg-red-900/30 border border-red-700'}`}>
                    {whatsappResult.success ? <CheckCircle size={18} className="text-emerald-400 mt-0.5 flex-shrink-0" /> : <XCircle size={18} className="text-red-400 mt-0.5 flex-shrink-0" />}
                    <p className={`text-sm ${whatsappResult.success ? 'text-emerald-300' : 'text-red-300'}`}>{whatsappResult.message}</p>
                  </div>
                )}
              </div>

              {/* Setup Guide */}
              <div className="bg-gray-800 rounded-lg p-4">
                <h4 className="text-white font-medium mb-3">📋 Kurulum Rehberi</h4>
                <ol className="text-gray-300 text-sm space-y-3 list-decimal list-inside">
                  <li>
                    WhatsApp uygulamanizda <strong>+34 644 52 74 88</strong> numarasini rehberinize ekleyin
                    <p className="text-gray-500 text-xs ml-5 mt-1">(Bu CallMeBot'un resmi numarasidir)</p>
                  </li>
                  <li>
                    Bu numaraya şu mesaji gönderin:
                    <div className="bg-gray-900 rounded-lg p-2 mt-1 ml-5 font-mono text-emerald-400 text-sm">
                      I allow callmebot to send me messages
                    </div>
                  </li>
                  <li>
                    CallMeBot size bir API anahtari gönderecek. Bu anahtari yukaridaki alana yapistirin
                  </li>
                  <li>
                    Telefon numaranizi ülke kodu ile girin (Örn: +905551234567)
                  </li>
                  <li>
                    "Test Mesaji Gönder" butonuna tiklayarak ayarlarinizi test edin
                  </li>
                </ol>
              </div>

              <div className="bg-amber-900/30 border border-amber-700 rounded-lg p-3 flex items-start gap-2">
                <AlertCircle size={18} className="text-amber-400 mt-0.5 flex-shrink-0" />
                <div className="text-sm">
                  <p className="text-amber-400 font-medium">Önemli</p>
                  <p className="text-gray-300">CallMeBot ücretsiz bir servistir ve kişisel kullanım içindir. Dakikada 1 mesaj limiti vardir. İlk kurulumda WhatsApp numaraniza mesaj gönderme izni vermeniz gerekir.</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}