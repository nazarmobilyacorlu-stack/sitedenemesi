import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';

interface Settings {
  [key: string]: string;
}

interface SettingsContextType {
  settings: Settings;
  loading: boolean;
  refresh: () => void;
}

const defaultSettings: Settings = {
  site_name: 'ShopVerse',
  site_description: 'Kaliteli ürünler, uygun fiyatlar.',
  phone: '',
  email: '',
  address: '',
  payment_active_gateway: 'none',
  credit_card_enabled: 'true',
  bank_transfer_enabled: 'true',
  cod_enabled: 'true',
  cod_fee: '0',
  installments_enabled: 'true',
  bank_name: '',
  bank_account_name: '',
  bank_iban: '',
  bank_branch: '',
  bank_transfer_notes: '',
  iyzico_api_key: '',
  iyzico_secret_key: '',
  iyzico_base_url: 'https://sandbox-api.iyzipay.com',
  iyzico_mode: 'sandbox',
  paytr_merchant_id: '',
  paytr_merchant_key: '',
  paytr_merchant_salt: '',
  paytr_mode: 'sandbox',
  stripe_publishable_key: '',
  stripe_secret_key: '',
  stripe_mode: 'test',
  admin_email: 'admin@shopverse.com',
  admin_password: 'admin123',
  whatsapp_enabled: 'true',
  whatsapp_phone: '',
  whatsapp_apikey: '',
  whatsapp_new_order: 'true',
  whatsapp_order_status: 'true',
};

const SettingsContext = createContext<SettingsContextType>({ settings: defaultSettings, loading: false, refresh: () => {} });

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [loading, setLoading] = useState(true);

  const fetchSettings = async () => {
    try {
      const res = await fetch('/api/settings');
      if (res.ok) {
        const data = await res.json();
        setSettings(prev => ({ ...defaultSettings, ...data }));
      }
    } catch (err) {
      console.error('Settings fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchSettings(); }, []);

  return (
    <SettingsContext.Provider value={{ settings, loading, refresh: fetchSettings }}>
      {children}
    </SettingsContext.Provider>
  );
}

export const useSettings = () => useContext(SettingsContext);