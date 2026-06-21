import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useCart } from '../../contexts/CartContext';
import { useSettings } from '../../contexts/SettingsContext';
import SEO from '../../components/SEO';
import { CreditCard, Building2, Truck, CheckCircle, XCircle, Clock, ArrowLeft, Shield, Lock, ChevronRight, Info, Minus, Plus, Trash2 } from 'lucide-react';
import { apiPost } from '../../lib/api';

export default function Checkout() {
  const { items, totalPrice, clearCart, updateQuantity, removeItem } = useCart();
  const { settings } = useSettings();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [step, setStep] = useState<'info' | 'payment' | 'success' | 'fail' | 'pending'>(() => {
    const s = searchParams.get('step');
    if (s === 'success') return 'success';
    if (s === 'fail') return 'fail';
    if (s === 'pending') return 'pending';
    return 'info';
  });
  const [loading, setLoading] = useState(false);
  const [orderNo, setOrderNo] = useState(searchParams.get('order') || '');
  const [paymentMethod, setPaymentMethod] = useState<'credit_card' | 'bank_transfer' | 'cod'>(() => {
    if (settings.credit_card_enabled !== 'false') return 'credit_card';
    if (settings.bank_transfer_enabled !== 'false') return 'bank_transfer';
    if (settings.cod_enabled !== 'false') return 'cod';
    return 'credit_card';
  });
  const [paymentGateway] = useState<'iyzico' | 'paytr' | 'stripe'>('iyzico');
  const [cardForm, setCardForm] = useState({ card_number: '', card_name: '', expiry: '', cvv: '', installments: '1' });
  const [form, setForm] = useState({ customer_name: '', customer_email: '', customer_phone: '', address: '', city: '', district: '', notes: '' });

  const creditCardEnabled = settings.credit_card_enabled !== 'false';
  const bankTransferEnabled = settings.bank_transfer_enabled !== 'false';
  const codEnabled = settings.cod_enabled !== 'false';
  const codFee = parseFloat(settings.cod_fee || '0');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleCardChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setCardForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const formatCardNumber = (val: string) => {
    const v = val.replace(/\D/g, '').slice(0, 16);
    return v.replace(/(.{4})/g, '$1 ').trim();
  };

  const formatExpiry = (val: string) => {
    const v = val.replace(/\D/g, '').slice(0, 4);
    if (v.length >= 2) return v.slice(0, 2) + '/' + v.slice(2);
    return v;
  };

  const getInstallmentOptions = () => {
    const options = [{ count: 1, label: 'Tek Çekim', extra: 0 }];
    if (settings.installments_enabled !== 'false') {
      if (totalPrice >= 500) options.push({ count: 2, label: '2 Taksit', extra: 0 });
      if (totalPrice >= 1000) options.push({ count: 3, label: '3 Taksit', extra: 0 });
      if (totalPrice >= 2000) options.push({ count: 6, label: '6 Taksit', extra: totalPrice * 0.05 });
      if (totalPrice >= 5000) options.push({ count: 9, label: '9 Taksit', extra: totalPrice * 0.10 });
    }
    return options;
  };

  const selectedInstallment = getInstallmentOptions().find(o => o.count === parseInt(cardForm.installments)) || getInstallmentOptions()[0];
  const grandTotal = paymentMethod === 'cod' ? totalPrice + codFee : totalPrice + selectedInstallment.extra;

  const handleInfoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setStep('payment');
    window.scrollTo(0, 0);
  };

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;
    setLoading(true);
    try {
      const orderItems = items.map(i => ({ product_id: i.product_id, product_name: i.name, quantity: i.quantity, unit_price: i.price }));
      const data = await apiPost('/api/payments', {
        orderData: { ...form },
        items: orderItems,
        payment_method: paymentMethod,
        payment_gateway: paymentMethod === 'credit_card' ? paymentGateway : paymentMethod
      });

      setOrderNo(data.order.id.toString());

      if (data.requires_redirect && data.payment_url) {
        window.location.href = data.payment_url;
        return;
      }

      clearCart();
      setStep('success');
      window.scrollTo(0, 0);
    } catch (err: any) {
      console.error('Payment error:', err);
      const msg = err?.message || 'Bilinmeyen hata';
      alert(`Sipariş oluşturulurken hata: ${msg}`);
    } finally {
      setLoading(false);
    }
  };

  // Success Screen
  if (step === 'success') {
    return (
      <>
        <SEO title="Sipariş Onayı - ShopVerse" noindex />
        <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <div className="w-20 h-20 bg-emerald-900/50 rounded-full flex items-center justify-center mx-auto mb-4">
          <CheckCircle className="text-emerald-400" size={48} />
        </div>
        <h2 className="text-2xl font-bold text-white mb-2">Siparişiniz Alındı!</h2>
        <p className="text-gray-400 mb-1">Sipariş No: <span className="text-emerald-400 font-bold">#{orderNo.padStart(6, '0')}</span></p>
        {paymentMethod === 'bank_transfer' && (
          <div className="bg-amber-900/30 border border-amber-700/50 rounded-xl p-4 mt-6 text-left">
            <p className="text-amber-400 font-medium mb-2">⚠️ Havale Bilgilendirmesi</p>
            <p className="text-gray-300 text-sm">{settings.bank_transfer_notes || 'Havale açıklamasına sipariş numaranızı yazmayı unutmayın.'}</p>
            <div className="mt-3 bg-gray-800/80 rounded-lg p-3 space-y-1.5">
              <p className="text-white text-sm"><span className="text-gray-400">Banka:</span> {settings.bank_name}</p>
              <p className="text-white text-sm"><span className="text-gray-400">Hesap Adı:</span> {settings.bank_account_name}</p>
              <p className="text-emerald-400 text-sm font-mono"><span className="text-gray-400">IBAN:</span> {settings.bank_iban}</p>
              <p className="text-white text-sm"><span className="text-gray-400">Şube:</span> {settings.bank_branch}</p>
            </div>
          </div>
        )}
        {paymentMethod === 'cod' && (
          <p className="text-gray-400 mt-4">Kapıda ödeme ile siparişiniz oluşturuldu. Kargo tesliminde ödeme yapacaksınız.</p>
        )}
        {paymentMethod === 'credit_card' && (
          <p className="text-gray-400 mt-4">Ödemeniz başarıyla alındı. Siparişiniz en kısa sürede hazırlanacak.</p>
        )}
        <Link to="/" className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-3 rounded-lg font-medium transition-colors no-underline mt-8">
          Alışverişe Devam Et
        </Link>
      </div>
      </>
    );
  }

  // Fail Screen
  if (step === 'fail') {
    return (
      <>
        <SEO title="Ödeme Başarısız - ShopVerse" noindex />
        <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <div className="w-20 h-20 bg-red-900/50 rounded-full flex items-center justify-center mx-auto mb-4">
          <XCircle className="text-red-400" size={48} />
        </div>
        <h2 className="text-2xl font-bold text-white mb-2">Ödeme Başarısız</h2>
        <p className="text-gray-400 mb-6">Ödemeniz alınamadı. Lütfen tekrar deneyin veya farklı bir ödeme yöntemi seçin.</p>
        <button onClick={() => { setStep('payment'); window.scrollTo(0, 0); }} className="bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-3 rounded-lg font-medium border-none cursor-pointer">Tekrar Dene</button>
      </div>
      </>
    );
  }

  // Pending Screen
  if (step === 'pending') {
    return (
      <>
        <SEO title="Ödeme Bekleniyor - ShopVerse" noindex />
        <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <div className="w-20 h-20 bg-amber-900/50 rounded-full flex items-center justify-center mx-auto mb-4">
          <Clock className="text-amber-400" size={48} />
        </div>
        <h2 className="text-2xl font-bold text-white mb-2">Ödeme Bekleniyor</h2>
        <p className="text-gray-400 mb-1">Sipariş No: <span className="text-amber-400 font-bold">#{orderNo.padStart(6, '0')}</span></p>
        <p className="text-gray-400">Ödemeniz doğrulanıyor. Bu işlem birkaç dakika sürebilir.</p>
        <Link to="/" className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-3 rounded-lg font-medium transition-colors no-underline mt-6">Ana Sayfaya Dön</Link>
      </div>
      </>
    );
  }

  if (items.length === 0 && step === 'info') { navigate('/sepet'); return null; }

  // Step 1: Delivery Info
  if (step === 'info') {
    return (
      <>
      <SEO title="Ödeme - ShopVerse" noindex />
      <div className="max-w-7xl mx-auto px-4 py-6">
        <Link to="/sepet" className="inline-flex items-center gap-1 text-gray-400 hover:text-emerald-400 mb-6 transition-colors no-underline text-sm"><ArrowLeft size={16} /> Sepete Dön</Link>
        <h1 className="text-2xl sm:text-3xl font-bold text-white mb-6">Ödeme</h1>

        {/* Steps */}
        <div className="flex items-center gap-2 mb-8">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center text-sm font-bold">1</span>
            <span className="text-emerald-400 text-sm font-medium hidden sm:inline">Teslimat</span>
          </div>
          <div className="flex-1 h-px bg-gray-700" />
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-full bg-gray-700 text-gray-400 flex items-center justify-center text-sm font-bold">2</span>
            <span className="text-gray-500 text-sm font-medium hidden sm:inline">Ödeme</span>
          </div>
        </div>

        <form onSubmit={handleInfoSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-gray-800/50 rounded-xl border border-gray-700/50 p-5 sm:p-6">
              <h3 className="text-white font-semibold mb-4">Teslimat Bilgileri</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input name="customer_name" value={form.customer_name} onChange={handleChange} required placeholder="Ad Soyad *" className="bg-gray-700/50 border border-gray-600/50 rounded-lg px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500 transition-colors" />
                <input name="customer_email" value={form.customer_email} onChange={handleChange} required type="email" placeholder="E-posta *" className="bg-gray-700/50 border border-gray-600/50 rounded-lg px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500 transition-colors" />
                <input name="customer_phone" value={form.customer_phone} onChange={handleChange} required placeholder="Telefon *" className="bg-gray-700/50 border border-gray-600/50 rounded-lg px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500 transition-colors" />
                <input name="city" value={form.city} onChange={handleChange} required placeholder="Şehir *" className="bg-gray-700/50 border border-gray-600/50 rounded-lg px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500 transition-colors" />
                <input name="district" value={form.district} onChange={handleChange} required placeholder="İlçe *" className="bg-gray-700/50 border border-gray-600/50 rounded-lg px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500 transition-colors" />
                <input name="address" value={form.address} onChange={handleChange} required placeholder="Adres *" className="md:col-span-2 bg-gray-700/50 border border-gray-600/50 rounded-lg px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500 transition-colors" />
              </div>
              <textarea name="notes" value={form.notes} onChange={handleChange} placeholder="Sipariş Notu (isteğe bağlı)" rows={3} className="mt-4 w-full bg-gray-700/50 border border-gray-600/50 rounded-lg px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500 transition-colors resize-none" />
            </div>
          </div>
          <div className="bg-gray-800/50 rounded-xl border border-gray-700/50 p-5 sm:p-6 h-fit sticky top-24">
            <h3 className="text-lg font-bold text-white mb-4">Sipariş Özeti</h3>
            <div className="space-y-2 mb-4 max-h-48 overflow-y-auto">
              {items.map(item => (
                <div key={item.product_id} className="flex justify-between text-sm">
                  <span className="text-gray-400 truncate mr-2">{item.name} x{item.quantity}</span>
                  <span className="text-white flex-shrink-0">₺{(item.price * item.quantity).toLocaleString('tr-TR')}</span>
                </div>
              ))}
            </div>
            <div className="border-t border-gray-700 pt-3">
              <div className="flex justify-between text-white font-bold text-lg"><span>Ara Toplam</span><span>₺{totalPrice.toLocaleString('tr-TR')}</span></div>
            </div>
            <button type="submit" className="w-full mt-4 bg-emerald-600 hover:bg-emerald-500 text-white py-3 rounded-lg font-semibold flex items-center justify-center gap-2 border-none cursor-pointer transition-colors">
              Ödeme Adımına Geç <ChevronRight size={18} />
            </button>
          </div>
        </form>
      </div>
      </>
    );
  }

  // Step 2: Payment
  return (
    <>
    <SEO title="Ödeme - ShopVerse" noindex />
    <div className="max-w-7xl mx-auto px-4 py-6">
      <button onClick={() => { setStep('info'); window.scrollTo(0, 0); }} className="inline-flex items-center gap-1 text-gray-400 hover:text-emerald-400 mb-6 transition-colors bg-transparent border-none cursor-pointer text-sm"><ArrowLeft size={16} /> Teslimat Bilgileri</button>
      <h1 className="text-2xl sm:text-3xl font-bold text-white mb-6">Ödeme</h1>

      {/* Steps */}
      <div className="flex items-center gap-2 mb-8">
        <div className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center text-sm font-bold">✓</span>
          <span className="text-emerald-400 text-sm font-medium hidden sm:inline">Teslimat</span>
        </div>
        <div className="flex-1 h-px bg-emerald-600" />
        <div className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center text-sm font-bold">2</span>
          <span className="text-emerald-400 text-sm font-medium hidden sm:inline">Ödeme</span>
        </div>
      </div>

      <form onSubmit={handlePaymentSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          {/* Payment Method Selection */}
          <div className="bg-gray-800/50 rounded-xl border border-gray-700/50 p-5 sm:p-6">
            <h3 className="text-white font-semibold mb-4">Ödeme Yöntemi Seçin</h3>
            <div className="space-y-3">
              {creditCardEnabled && (
                <label className={`flex items-center gap-4 p-4 rounded-xl border-2 cursor-pointer transition-all ${paymentMethod === 'credit_card' ? 'border-emerald-500 bg-emerald-900/20' : 'border-gray-700 bg-gray-900 hover:border-gray-600'}`}>
                  <input type="radio" name="payment" checked={paymentMethod === 'credit_card'} onChange={() => setPaymentMethod('credit_card')} className="accent-emerald-500 w-4 h-4" />
                  <CreditCard className={paymentMethod === 'credit_card' ? 'text-emerald-400' : 'text-gray-500'} size={24} />
                  <div className="flex-1">
                    <p className="text-white font-medium">Kredi Kartı / Banka Kartı</p>
                    <p className="text-gray-400 text-xs">Visa, Mastercard, Troy desteklenir</p>
                  </div>
                  <div className="hidden sm:flex gap-1">
                    <span className="bg-blue-600 text-white text-xs px-1.5 py-0.5 rounded font-medium">VISA</span>
                    <span className="bg-red-600 text-white text-xs px-1.5 py-0.5 rounded font-medium">MC</span>
                    <span className="bg-emerald-600 text-white text-xs px-1.5 py-0.5 rounded font-medium">TROY</span>
                  </div>
                </label>
              )}

              {bankTransferEnabled && (
                <label className={`flex items-center gap-4 p-4 rounded-xl border-2 cursor-pointer transition-all ${paymentMethod === 'bank_transfer' ? 'border-emerald-500 bg-emerald-900/20' : 'border-gray-700 bg-gray-900 hover:border-gray-600'}`}>
                  <input type="radio" name="payment" checked={paymentMethod === 'bank_transfer'} onChange={() => setPaymentMethod('bank_transfer')} className="accent-emerald-500 w-4 h-4" />
                  <Building2 className={paymentMethod === 'bank_transfer' ? 'text-blue-400' : 'text-gray-500'} size={24} />
                  <div className="flex-1">
                    <p className="text-white font-medium">Havale / EFT</p>
                    <p className="text-gray-400 text-xs">Banka havalesi ile ödeme</p>
                  </div>
                </label>
              )}

              {codEnabled && (
                <label className={`flex items-center gap-4 p-4 rounded-xl border-2 cursor-pointer transition-all ${paymentMethod === 'cod' ? 'border-emerald-500 bg-emerald-900/20' : 'border-gray-700 bg-gray-900 hover:border-gray-600'}`}>
                  <input type="radio" name="payment" checked={paymentMethod === 'cod'} onChange={() => setPaymentMethod('cod')} className="accent-emerald-500 w-4 h-4" />
                  <Truck className={paymentMethod === 'cod' ? 'text-amber-400' : 'text-gray-500'} size={24} />
                  <div className="flex-1">
                    <p className="text-white font-medium">Kapıda Ödeme{codFee > 0 ? ` (+₺${codFee})` : ''}</p>
                    <p className="text-gray-400 text-xs">Kargo tesliminde nakit ödeme</p>
                  </div>
                </label>
              )}

              {!creditCardEnabled && !bankTransferEnabled && !codEnabled && (
                <div className="bg-red-900/30 border border-red-700 rounded-xl p-4 text-center">
                  <p className="text-red-400 font-medium">Tüm ödeme yöntemleri devre dışı</p>
                  <p className="text-gray-400 text-sm mt-1">Lütfen site yöneticisiyle iletişime geçin.</p>
                </div>
              )}
            </div>
          </div>

          {/* Credit Card Form */}
          {paymentMethod === 'credit_card' && (
            <div className="bg-gray-800/50 rounded-xl border border-gray-700/50 p-5 sm:p-6">
              <h3 className="text-white font-semibold mb-4 flex items-center gap-2"><Lock size={18} className="text-emerald-400" /> Kart Bilgileri</h3>

              {settings.payment_active_gateway === 'none' && (
                <div className="bg-amber-900/30 border border-amber-700/50 rounded-lg p-3 mb-4 flex items-start gap-2">
                  <Info size={18} className="text-amber-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-amber-400 text-sm font-medium">Demo Modu</p>
                    <p className="text-gray-300 text-xs">Ödeme sağlayıcı yapılandırılmamış. Sipariş oluşturulacak ancak gerçek ödeme alınmayacaktır.</p>
                  </div>
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <label className="text-gray-300 text-sm mb-1.5 block">Kart Üzerindeki İsim</label>
                  <input name="card_name" value={cardForm.card_name} onChange={handleCardChange} placeholder="AD SOYAD" required className="w-full bg-gray-700/50 border border-gray-600/50 rounded-lg px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500 uppercase transition-colors" />
                </div>
                <div>
                  <label className="text-gray-300 text-sm mb-1.5 block">Kart Numarası</label>
                  <input name="card_number" value={cardForm.card_number} onChange={e => setCardForm(p => ({ ...p, card_number: formatCardNumber(e.target.value) }))} placeholder="0000 0000 0000 0000" required maxLength={19} className="w-full bg-gray-700/50 border border-gray-600/50 rounded-lg px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500 font-mono transition-colors" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-gray-300 text-sm mb-1.5 block">Son Kullanma</label>
                    <input name="expiry" value={cardForm.expiry} onChange={e => setCardForm(p => ({ ...p, expiry: formatExpiry(e.target.value) }))} placeholder="AA/YY" required maxLength={5} className="w-full bg-gray-700/50 border border-gray-600/50 rounded-lg px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500 font-mono transition-colors" />
                  </div>
                  <div>
                    <label className="text-gray-300 text-sm mb-1.5 block">CVV</label>
                    <input name="cvv" value={cardForm.cvv} onChange={e => setCardForm(p => ({ ...p, cvv: e.target.value.replace(/\D/g, '').slice(0, 4) }))} placeholder="000" required maxLength={4} type="password" className="w-full bg-gray-700/50 border border-gray-600/50 rounded-lg px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500 font-mono transition-colors" />
                  </div>
                </div>

                {/* Installments */}
                {getInstallmentOptions().length > 1 && (
                  <div>
                    <label className="text-gray-300 text-sm mb-2 block">Taksit Seçenekleri</label>
                    <div className="space-y-2">
                      {getInstallmentOptions().map(opt => (
                        <label key={opt.count} className={`flex items-center justify-between p-3 rounded-lg border-2 cursor-pointer transition-all ${parseInt(cardForm.installments) === opt.count ? 'border-emerald-500 bg-emerald-900/20' : 'border-gray-700 bg-gray-900 hover:border-gray-600'}`}>
                          <div className="flex items-center gap-2">
                            <input type="radio" name="installments" value={opt.count} checked={parseInt(cardForm.installments) === opt.count} onChange={handleCardChange} className="accent-emerald-500" />
                            <span className="text-white text-sm font-medium">{opt.label}</span>
                          </div>
                          <div className="text-right">
                            {opt.count > 1 && <span className="text-gray-400 text-xs block">₺{((totalPrice + opt.extra) / opt.count).toLocaleString('tr-TR', { minimumFractionDigits: 2 })} x {opt.count}</span>}
                            <span className="text-emerald-400 font-bold text-sm">₺{(totalPrice + opt.extra).toLocaleString('tr-TR')}</span>
                            {opt.extra > 0 && <span className="text-red-400 text-xs ml-1">(+%{Math.round(opt.extra / totalPrice * 100)})</span>}
                          </div>
                        </label>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 mt-4 text-gray-500 text-xs">
                <Shield size={14} />
                <span>Ödemeniz 256-bit SSL ile korunmaktadır</span>
              </div>
            </div>
          )}

          {/* Bank Transfer Info */}
          {paymentMethod === 'bank_transfer' && (
            <div className="bg-gray-800/50 rounded-xl border border-gray-700/50 p-5 sm:p-6">
              <h3 className="text-white font-semibold mb-4">Havale / EFT Bilgileri</h3>
              <div className="bg-gray-900/80 rounded-lg p-4 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-gray-400 text-sm">Banka</span>
                  <span className="text-white font-medium">{settings.bank_name || 'Belirtilmemiş'}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-400 text-sm">Hesap Adı</span>
                  <span className="text-white font-medium">{settings.bank_account_name || 'Belirtilmemiş'}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-400 text-sm">IBAN</span>
                  <span className="text-emerald-400 font-mono font-medium">{settings.bank_iban || 'Belirtilmemiş'}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-400 text-sm">Şube</span>
                  <span className="text-white font-medium">{settings.bank_branch || 'Belirtilmemiş'}</span>
                </div>
              </div>
              <div className="bg-amber-900/30 border border-amber-700/50 rounded-lg p-3 mt-4 flex items-start gap-2">
                <Info size={18} className="text-amber-400 mt-0.5 flex-shrink-0" />
                <p className="text-gray-300 text-sm">{settings.bank_transfer_notes || 'Havale açıklamasına sipariş numaranızı yazmayı unutmayın. Ödeme onaylandıktan sonra siparişiniz hazırlanacaktır.'}</p>
              </div>
            </div>
          )}

          {/* COD Info */}
          {paymentMethod === 'cod' && (
            <div className="bg-gray-800/50 rounded-xl border border-gray-700/50 p-5 sm:p-6">
              <h3 className="text-white font-semibold mb-4">Kapıda Ödeme</h3>
              <div className="bg-amber-900/30 border border-amber-700/50 rounded-lg p-3 flex items-start gap-2">
                <Info size={18} className="text-amber-400 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-gray-300 text-sm">Siparişiniz kargoya verilecek ve teslimat sırasında nakit olarak ödeme yapabileceksiniz.</p>
                  {codFee > 0 && <p className="text-amber-400 text-sm mt-1 font-medium">Kapıda ödeme ücreti: ₺{codFee}</p>}
                </div>
              </div>
            </div>
          )}

          {/* Delivery Summary */}
          <div className="bg-gray-800/50 rounded-xl border border-gray-700/50 p-5 sm:p-6">
            <h3 className="text-white font-semibold mb-3">Teslimat Bilgileri</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
              <div><span className="text-gray-500">Ad Soyad:</span> <span className="text-white">{form.customer_name}</span></div>
              <div><span className="text-gray-500">E-posta:</span> <span className="text-white">{form.customer_email}</span></div>
              <div><span className="text-gray-500">Telefon:</span> <span className="text-white">{form.customer_phone}</span></div>
              <div><span className="text-gray-500">Şehir:</span> <span className="text-white">{form.city}/{form.district}</span></div>
              <div className="sm:col-span-2"><span className="text-gray-500">Adres:</span> <span className="text-white">{form.address}</span></div>
            </div>
          </div>
        </div>

        {/* Order Summary */}
        <div className="bg-gray-800/50 rounded-xl border border-gray-700/50 p-5 sm:p-6 h-fit sticky top-24">
          <h3 className="text-lg font-bold text-white mb-4">Sipariş Özeti</h3>
          <div className="space-y-2 mb-4 max-h-48 overflow-y-auto">
            {items.map(item => (
              <div key={item.product_id} className="flex justify-between text-sm">
                <span className="text-gray-400 truncate mr-2">{item.name} x{item.quantity}</span>
                <span className="text-white flex-shrink-0">₺{(item.price * item.quantity).toLocaleString('tr-TR')}</span>
              </div>
            ))}
          </div>
          <div className="border-t border-gray-700 pt-3 space-y-2">
            <div className="flex justify-between text-gray-400 text-sm"><span>Ara Toplam</span><span>₺{totalPrice.toLocaleString('tr-TR')}</span></div>
            <div className="flex justify-between text-gray-400 text-sm"><span>Kargo</span><span className="text-emerald-400">Ücretsiz</span></div>
            {selectedInstallment.extra > 0 && (
              <div className="flex justify-between text-red-400 text-sm"><span>Taksit Farkı</span><span>+₺{selectedInstallment.extra.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</span></div>
            )}
            {codFee > 0 && paymentMethod === 'cod' && (
              <div className="flex justify-between text-amber-400 text-sm"><span>Kapıda Ödeme Ücreti</span><span>+₺{codFee}</span></div>
            )}
          </div>
          <div className="border-t border-gray-700 mt-3 pt-3">
            <div className="flex justify-between text-white font-bold text-lg"><span>Toplam</span><span>₺{grandTotal.toLocaleString('tr-TR')}</span></div>
            {selectedInstallment.count > 1 && (
              <p className="text-gray-400 text-xs mt-1">{selectedInstallment.count} x ₺{(grandTotal / selectedInstallment.count).toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</p>
            )}
          </div>
          <button type="submit" disabled={loading || (!creditCardEnabled && !bankTransferEnabled && !codEnabled)} className="w-full mt-4 bg-emerald-600 hover:bg-emerald-500 disabled:bg-gray-600 disabled:cursor-not-allowed text-white py-3 rounded-lg font-semibold flex items-center justify-center gap-2 transition-colors border-none cursor-pointer">
            {loading ? <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Lock size={18} />}
            {loading ? 'İşleniyor...' : `₺${grandTotal.toLocaleString('tr-TR')} Öde`}
          </button>
          <div className="flex items-center justify-center gap-2 mt-3 text-gray-500 text-xs">
            <Shield size={12} /><span>Güvenli Ödeme</span><Lock size={12} /><span>256-bit SSL</span>
          </div>
        </div>
      </form>
    </div>
    </>
  );
}