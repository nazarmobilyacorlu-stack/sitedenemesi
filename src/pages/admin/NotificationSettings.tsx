import { useState, useEffect } from 'react';
import { Save, RefreshCw, Bell, MessageCircle, Phone, Key, AlertCircle, Check, Clock, XCircle, Send, Trash2 } from 'lucide-react';
import { fetchSettings, apiPost } from '../../lib/api';

export default function AdminNotificationSettings() {
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [activeTab, setActiveTab] = useState<'whatsapp' | 'logs' | 'test'>('whatsapp');
  const [logs, setLogs] = useState<any[]>([]);
  const [logsLoading, setLogsLoading] = useState(false);
  const [testPhone, setTestPhone] = useState('');
  const [testSending, setTestSending] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; msg: string } | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const data = await fetchSettings();
      setSettings(data);
    } catch (err) {
      console.error('Load error:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadLogs = async () => {
    setLogsLoading(true);
    try {
      const res = await fetch('/api/whatsapp-notify?limit=50');
      if (res.ok) {
        const data = await res.json();
        setLogs(data);
      }
    } catch (err) {
      console.error('Logs error:', err);
    } finally {
      setLogsLoading(false);
    }
  };

  useEffect(() => { load(); }, []);
  useEffect(() => { if (activeTab === 'logs') loadLogs(); }, [activeTab]);

  const handleChange = (key: string, value: string) => {
    setSettings(prev => ({ ...prev, [key]: value }));
    setSaved(false);
  };

  const toggleSetting = (key: string) => {
    const newVal = settings[key] === 'true' ? 'false' : 'true';
    handleChange(key, newVal);
  };

  const handleSave = async () => {
    setSaving(true); setSaved(false);
    try {
      const keys = [
        'whatsapp_enabled', 'whatsapp_provider', 'whatsapp_phone',
        'whatsapp_api_token', 'whatsapp_phone_number_id', 'whatsapp_api_version',
        'callmebot_api_key', 'whatsapp_notify_new_order',
        'whatsapp_notify_status_change', 'whatsapp_notify_payment'
      ];
      await Promise.all(
        keys.filter(k => settings[k] !== undefined).map(key =>
          apiPost('/api/settings', { key, value: settings[key] || '', type: 'text' })
        )
      );
      setSaved(true); setTimeout(() => setSaved(false), 3000);
    } catch {
      alert('Ayarlar kaydedilemedi');
    } finally {
      setSaving(false);
    }
  };

  const handleTestSend = async () => {
    if (!testPhone) { alert('Test telefon numarası girin'); return; }
    setTestSending(true); setTestResult(null);
    try {
      const testOrder = {
        id: 99999,
        customer_name: 'Test Müşteri',
        customer_phone: testPhone,
        customer_email: 'test@test.com',
        address: 'Test Adres',
        city: 'İstanbul',
        district: 'Kadıköy',
        payment_method: 'credit_card',
        notes: 'Bu bir test mesajıdır',
        created_at: new Date().toISOString()
      };
      const testItems = [
        { product_name: 'Test Ürün 1', quantity: 2, unit_price: 150 },
        { product_name: 'Test Ürün 2', quantity: 1, unit_price: 500 }
      ];
      const res = await fetch('/api/whatsapp-notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ order: testOrder, items: testItems, type: 'test' })
      });
      const data = await res.json();
      if (data.sent) {
        setTestResult({ ok: true, msg: `Mesaj başarıyla gönderildi! (${data.provider})` });
      } else {
        setTestResult({ ok: false, msg: data.error || data.reason || 'Gönderim başarısız' });
      }
    } catch (err: any) {
      setTestResult({ ok: false, msg: err.message || 'Bir hata oluştu' });
    } finally {
      setTestSending(false);
    }
  };

  const isOn = (key: string) => settings[key] === 'true';

  const Input = ({ label, keyName, type = 'text', placeholder = '', hint = '' }: { label: string; keyName: string; type?: string; placeholder?: string; hint?: string }) => (
    <div>
      <label className="text-gray-300 text-sm font-medium mb-1.5 block">{label}</label>
      {type === 'password' ? (
        <input type="password" value={settings[keyName] || ''} onChange={e => handleChange(keyName, e.target.value)} placeholder={placeholder} className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500 transition-colors" />
      ) : type === 'textarea' ? (
        <textarea value={settings[keyName] || ''} onChange={e => handleChange(keyName, e.target.value)} placeholder={placeholder} rows={3} className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500 transition-colors resize-none" />
      ) : (
        <input type={type} value={settings[keyName] || ''} onChange={e => handleChange(keyName, e.target.value)} placeholder={placeholder} className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500 transition-colors" />
      )}
      {hint && <p className="text-gray-500 text-xs mt-1">{hint}</p>}
    </div>
  );

  const Toggle = ({ label, keyName, description, icon: Icon }: { label: string; keyName: string; description?: string; icon?: React.ComponentType<{ size?: number; className?: string }> }) => {
    const on = isOn(keyName);
    return (
      <div onClick={() => toggleSetting(keyName)} className={`flex items-center gap-4 p-4 rounded-xl border-2 cursor-pointer transition-all ${on ? 'border-emerald-500/50 bg-emerald-900/20' : 'border-gray-700 bg-gray-900 hover:border-gray-600'}`}>
        <div className={`w-12 h-7 rounded-full flex items-center transition-all duration-200 flex-shrink-0 ${on ? 'bg-emerald-500 justify-end' : 'bg-gray-600 justify-start'}`}>
          <div className="w-5 h-5 bg-white rounded-full m-1 shadow-md" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            {Icon && <Icon size={18} className={on ? 'text-emerald-400' : 'text-gray-500'} />}
            <span className={`font-medium ${on ? 'text-white' : 'text-gray-400'}`}>{label}</span>
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${on ? 'bg-emerald-500/20 text-emerald-400' : 'bg-gray-700 text-gray-500'}`}>{on ? 'AKTİF' : 'PASİF'}</span>
          </div>
          {description && <p className="text-gray-500 text-xs mt-0.5">{description}</p>}
        </div>
      </div>
    );
  };

  if (loading) return (
    <div className="flex justify-center py-20">
      <div className="flex flex-col items-center gap-3">
        <div className="w-10 h-10 border-4 border-emerald-400 border-t-transparent rounded-full animate-spin" />
        <span className="text-gray-400 text-sm">Ayarlar yükleniyor...</span>
      </div>
    </div>
  );

  return (
    <div>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h2 className="text-xl font-bold text-white">Bildirim Ayarları</h2>
          <p className="text-gray-400 text-sm mt-1">WhatsApp ile sipariş bildirimlerini yapılandırın</p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={load} className="bg-gray-800 hover:bg-gray-700 text-gray-300 px-4 py-2 rounded-lg font-medium flex items-center gap-2 border-none cursor-pointer transition-colors"><RefreshCw size={16} /> Yenile</button>
          <button onClick={handleSave} disabled={saving} className={`px-5 py-2 rounded-lg font-medium flex items-center gap-2 border-none cursor-pointer transition-all ${saved ? 'bg-emerald-500 text-white scale-105' : 'bg-emerald-600 hover:bg-emerald-500 text-white'}`}>
            {saving ? <><span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Kaydediliyor...</> : saved ? <><Check size={16} /> Kaydedildi!</> : <><Save size={16} /> Kaydet</>}
          </button>
        </div>
      </div>

      {!saved && !saving && Object.keys(settings).length > 0 && (
        <div className="bg-amber-900/20 border border-amber-700/50 rounded-lg px-4 py-2 mb-4 flex items-center gap-2">
          <span className="w-2 h-2 bg-amber-400 rounded-full animate-pulse" />
          <span className="text-amber-400 text-sm">Değişiklikler kaydedilmedi</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
        {[
          { id: 'whatsapp', label: 'WhatsApp Ayarları', icon: MessageCircle },
          { id: 'test', label: 'Test Gönder', icon: Send },
          { id: 'logs', label: 'Gönderim Geçmişi', icon: Clock },
        ].map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id as any)} className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors border-none cursor-pointer ${activeTab === tab.id ? 'bg-emerald-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-white'}`}>
            <tab.icon size={16} /> {tab.label}
          </button>
        ))}
      </div>

      {/* WhatsApp Settings */}
      {activeTab === 'whatsapp' && (
        <div className="space-y-6">
          {/* Enable/Disable */}
          <div className="bg-gray-900 rounded-xl border border-gray-800 p-6">
            <h3 className="text-white font-semibold text-lg mb-1">WhatsApp Bildirimleri</h3>
            <p className="text-gray-400 text-sm mb-4">Yeni sipariş geldiğinde WhatsApp üzerinden bildirim alın</p>
            <Toggle label="WhatsApp Bildirimleri" keyName="whatsapp_enabled" description="Sipariş bildirimlerini WhatsApp'a gönder" icon={MessageCircle} />
          </div>

          {/* Notification Types */}
          <div className="bg-gray-900 rounded-xl border border-gray-800 p-6">
            <h3 className="text-white font-semibold text-lg mb-1">Bildirim Türleri</h3>
            <p className="text-gray-400 text-sm mb-4">Hangi durumlarda bildirim gönderilecek</p>
            <div className="space-y-3">
              <Toggle label="Yeni Sipariş" keyName="whatsapp_notify_new_order" description="Yeni sipariş oluşturulduğunda" icon={Bell} />
              <Toggle label="Sipariş Durumu Değişikliği" keyName="whatsapp_notify_status_change" description="Sipariş durumu güncellendiğinde" icon={Bell} />
              <Toggle label="Ödeme Bildirimi" keyName="whatsapp_notify_payment" description="Ödeme alındığında" icon={Bell} />
            </div>
          </div>

          {/* Target Phone */}
          <div className="bg-gray-900 rounded-xl border border-gray-800 p-6">
            <h3 className="text-white font-semibold text-lg mb-1">Bildirim Telefonu</h3>
            <p className="text-gray-400 text-sm mb-4">WhatsApp bildirimlerinin gönderileceği firma numarası</p>
            <Input label="Firma WhatsApp Numarası" keyName="whatsapp_phone" placeholder="905551234567" hint="Ülke kodu ile birlikte, boşluksuz. Örn: 905551234567" />
          </div>

          {/* Provider Selection */}
          <div className="bg-gray-900 rounded-xl border border-gray-800 p-6">
            <h3 className="text-white font-semibold text-lg mb-1">Sağlayıcı Seçimi</h3>
            <p className="text-gray-400 text-sm mb-4">WhatsApp mesajlarını göndermek için kullanılacak API</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { value: 'cloud_api', label: 'WhatsApp Cloud API', desc: 'Meta Business API (Önerilen)', color: 'emerald' },
                { value: 'callmebot', label: 'Callmebot', desc: 'Ücretsiz ve kolay kurulum', color: 'blue' },
              ].map(pv => (
                <label key={pv.value} className={`flex items-center gap-3 p-4 rounded-xl border-2 cursor-pointer transition-all ${(settings.whatsapp_provider || 'cloud_api') === pv.value ? 'border-emerald-500 bg-emerald-900/20' : 'border-gray-700 bg-gray-900 hover:border-gray-600'}`}>
                  <input type="radio" name="provider" value={pv.value} checked={(settings.whatsapp_provider || 'cloud_api') === pv.value} onChange={e => handleChange('whatsapp_provider', e.target.value)} className="accent-emerald-500" />
                  <div>
                    <p className="text-white font-medium text-sm">{pv.label}</p>
                    <p className="text-gray-500 text-xs">{pv.desc}</p>
                  </div>
                  {(settings.whatsapp_provider || 'cloud_api') === pv.value && <Check size={16} className="text-emerald-400 ml-auto" />}
                </label>
              ))}
            </div>
          </div>

          {/* Cloud API Settings */}
          {(settings.whatsapp_provider || 'cloud_api') === 'cloud_api' && (
            <div className="bg-gray-900 rounded-xl border border-gray-800 p-6 space-y-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-emerald-600 rounded-lg flex items-center justify-center"><MessageCircle size={20} className="text-white" /></div>
                <div>
                  <h3 className="text-white font-semibold text-lg">WhatsApp Cloud API</h3>
                  <p className="text-gray-400 text-sm">Meta Business Platform yapılandırması</p>
                </div>
              </div>
              <Input label="Access Token" keyName="whatsapp_api_token" type="password" placeholder="EAAx..." hint="Meta Business Manager > WhatsApp > API Setup" />
              <Input label="Phone Number ID" keyName="whatsapp_phone_number_id" placeholder="1234567890" hint="WhatsApp Business telefon numarası ID" />
              <Input label="API Version" keyName="whatsapp_api_version" placeholder="v18.0" hint="WhatsApp Business API versiyonu" />
              <div className="bg-gray-800 rounded-lg p-4">
                <p className="text-gray-400 text-xs mb-2 font-medium">WhatsApp Cloud API kurulumu:</p>
                <ol className="text-gray-400 text-xs space-y-1.5 list-decimal list-inside">
                  <li>business.facebook.com adresinden Business hesap oluşturun</li>
                  <li>WhatsApp Manager {'>'} Phone Numbers bölümüne gidin</li>
                  <li>API Setup sekmesinden Access Token alın</li>
                  <li>Phone Number ID değerini kopyalayın</li>
                  <li>Bilgileri yukarıdaki alanlara yapıştırın</li>
                </ol>
              </div>
            </div>
          )}

          {/* Callmebot Settings */}
          {(settings.whatsapp_provider || 'cloud_api') === 'callmebot' && (
            <div className="bg-gray-900 rounded-xl border border-gray-800 p-6 space-y-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center"><Phone size={20} className="text-white" /></div>
                <div>
                  <h3 className="text-white font-semibold text-lg">Callmebot Ayarları</h3>
                  <p className="text-gray-400 text-sm">Ücretsiz WhatsApp bildirim servisi</p>
                </div>
              </div>
              <Input label="API Key" keyName="callmebot_api_key" type="password" placeholder="Callmebot API anahtarınız" />
              <div className="bg-gray-800 rounded-lg p-4">
                <p className="text-gray-400 text-xs mb-2 font-medium">Callmebot kurulumu:</p>
                <ol className="text-gray-400 text-xs space-y-1.5 list-decimal list-inside">
                  <li>callmebot.com/blog/whatsapp-api/ adresine gidin</li>
                  <li>WhatsApp numaranızı kaydedin</li>
                  <li>Telefonunuza gelen doğrulama kodunu girin</li>
                  <li>API anahtarınızı kopyalayıp yukarıya yapıştırın</li>
                </ol>
              </div>
              <div className="bg-amber-900/20 border border-amber-700/50 rounded-lg p-3 flex items-start gap-2">
                <AlertCircle size={18} className="text-amber-400 mt-0.5 flex-shrink-0" />
                <p className="text-gray-300 text-sm">Callmebot ücretsiz bir servistir ancak dakikada 1 mesaj limiti vardır. Yoğun sipariş alan mağazalar için WhatsApp Cloud API önerilir.</p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Test Send */}
      {activeTab === 'test' && (
        <div className="space-y-6">
          <div className="bg-gray-900 rounded-xl border border-gray-800 p-6">
            <h3 className="text-white font-semibold text-lg mb-1">Test Mesajı Gönder</h3>
            <p className="text-gray-400 text-sm mb-4">WhatsApp bildiriminin çalışıp çalışmadığını test edin</p>

            {!isOn('whatsapp_enabled') && (
              <div className="bg-amber-900/20 border border-amber-700/50 rounded-lg p-3 mb-4 flex items-start gap-2">
                <AlertCircle size={18} className="text-amber-400 mt-0.5 flex-shrink-0" />
                <p className="text-gray-300 text-sm">WhatsApp bildirimleri şu anda devre dışı. Önce ayarlardan etkinleştirin.</p>
              </div>
            )}

            <div className="flex gap-3">
              <input
                type="tel"
                value={testPhone}
                onChange={e => setTestPhone(e.target.value)}
                placeholder="905551234567"
                className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500"
              />
              <button
                onClick={handleTestSend}
                disabled={testSending || !isOn('whatsapp_enabled')}
                className="bg-emerald-600 hover:bg-emerald-500 disabled:bg-gray-600 text-white px-6 py-3 rounded-lg font-semibold flex items-center gap-2 border-none cursor-pointer transition-colors"
              >
                {testSending ? <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Send size={18} />}
                {testSending ? 'Gönderiliyor...' : 'Test Et'}
              </button>
            </div>

            {testResult && (
              <div className={`mt-4 p-4 rounded-lg flex items-center gap-3 ${testResult.ok ? 'bg-emerald-900/30 border border-emerald-700/50' : 'bg-red-900/30 border border-red-700/50'}`}>
                {testResult.ok ? <Check size={20} className="text-emerald-400" /> : <XCircle size={20} className="text-red-400" />}
                <div>
                  <p className={`font-medium ${testResult.ok ? 'text-emerald-400' : 'text-red-400'}`}>{testResult.ok ? 'Başarılı!' : 'Başarısız'}</p>
                  <p className="text-gray-300 text-sm">{testResult.msg}</p>
                </div>
              </div>
            )}

            {/* Preview Message */}
            <div className="mt-6">
              <h4 className="text-gray-300 font-medium mb-3">Mesaj Önizleme</h4>
              <div className="bg-[#0b141a] rounded-xl p-4 max-w-md">
                <div className="bg-[#005c4b] rounded-xl p-3 ml-auto max-w-[85%]">
                  <pre className="text-white text-sm whitespace-pre-wrap font-sans">{`🛒 *YENİ SİPARİŞ - ShopVerse*

📋 *Sipariş:* #099999
📅 *Tarih:* ${new Date().toLocaleString('tr-TR')}

👤 *Müşteri Bilgileri*
   İsim: Ahmet Yılmaz
   Tel: 905551234567
   E-posta: ahmet@test.com
   Adres: Atatürk Cad. No:5, İstanbul/Kadıköy

📦 *Sipariş Detayları*
1. iPhone 15 Pro Max x1 = ₺64.999
2. AirPods Pro x2 = ₺15.998

💰 *Toplam:* ₺80.997
💳 *Ödeme:* Kredi Kartı

---
ShopVerse Otomatik Bildirim`}</pre>
                </div>
                <p className="text-gray-500 text-xs text-right mt-1">{new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Logs */}
      {activeTab === 'logs' && (
        <div className="bg-gray-900 rounded-xl border border-gray-800 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-white font-semibold text-lg">Gönderim Geçmişi</h3>
            <button onClick={loadLogs} className="bg-gray-800 hover:bg-gray-700 text-gray-300 px-3 py-1.5 rounded-lg text-sm flex items-center gap-2 border-none cursor-pointer"><RefreshCw size={14} /> Yenile</button>
          </div>

          {logsLoading ? (
            <div className="flex justify-center py-10"><div className="w-8 h-8 border-4 border-emerald-400 border-t-transparent rounded-full animate-spin" /></div>
          ) : logs.length === 0 ? (
            <div className="text-center py-10">
              <Bell size={40} className="mx-auto text-gray-600 mb-3" />
              <p className="text-gray-400">Henüz bildirim gönderilmemiş</p>
              <p className="text-gray-500 text-sm">İlk sipariş geldiğinde WhatsApp bildirimi gönderilecek</p>
            </div>
          ) : (
            <div className="space-y-3">
              {logs.map((log: any) => (
                <div key={log.id} className={`flex items-start gap-3 p-4 rounded-xl border ${log.status === 'sent' ? 'border-emerald-800 bg-emerald-900/10' : 'border-red-800 bg-red-900/10'}`}>
                  {log.status === 'sent' ? <Check size={18} className="text-emerald-400 mt-0.5" /> : <XCircle size={18} className="text-red-400 mt-0.5" />}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${log.status === 'sent' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}`}>
                        {log.status === 'sent' ? 'Gönderildi' : 'Başarısız'}
                      </span>
                      <span className="text-gray-400 text-xs">{log.provider}</span>
                      <span className="text-gray-500 text-xs">•</span>
                      <span className="text-gray-500 text-xs">Sipariş #{String(log.order_id || '-').padStart(6, '0')}</span>
                    </div>
                    <p className="text-gray-400 text-xs mt-1">Hedef: {log.phone}</p>
                    {log.error && <p className="text-red-400 text-xs mt-1">Hata: {log.error}</p>}
                    <p className="text-gray-600 text-xs mt-1">{new Date(log.created_at).toLocaleString('tr-TR')}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}