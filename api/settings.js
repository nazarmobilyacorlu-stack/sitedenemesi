import supabase from './db-client.js';
import { verifyAdminToken, sanitizeInput, isSensitiveKey, maskSensitiveValue } from './admin-middleware.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'GET') {
      const { key, admin } = req.query;

      // Single key request
      if (key) {
        // Never return sensitive keys to public
        if (isSensitiveKey(key)) {
          const adminUser = verifyAdminToken(req);
          if (!adminUser) return res.status(403).json({ error: 'Bu ayara erişim yetkiniz yok' });
        }
        const { data, error } = await supabase.from('site_settings').select('*').eq('key', key).single();
        if (error) throw error;
        // Mask sensitive values even for admin
        if (isSensitiveKey(key) && data) {
          data.value = maskSensitiveValue(key, data.value);
        }
        return res.status(200).json(data);
      }

      // Get all settings
      const { data, error } = await supabase.from('site_settings').select('*');
      if (error) throw error;

      const adminUser = verifyAdminToken(req);
      const settings = {};
      data.forEach(s => {
        // Never include admin_password in any response
        if (s.key === 'admin_password') return;

        // For non-admin users, filter out sensitive keys
        if (!adminUser && isSensitiveKey(s.key)) return;

        // Mask sensitive values for admin
        if (adminUser && isSensitiveKey(s.key)) {
          settings[s.key] = maskSensitiveValue(s.key, s.value);
        } else {
          settings[s.key] = s.value;
        }
      });
      return res.status(200).json(settings);
    }

    // Write operations require admin auth
    if (req.method === 'POST' || req.method === 'PUT' || req.method === 'DELETE') {
      const adminUser = verifyAdminToken(req);
      if (!adminUser) return res.status(401).json({ error: 'Yetkilendirme gerekli' });
    }

    if (req.method === 'POST') {
      const { key, value, type } = sanitizeInput(req.body);
      if (!key) return res.status(400).json({ error: 'Key gereklidir' });

      // For sensitive keys, don't overwrite with masked values
      if (MASK_KEYS.has(key) && value && value.includes('••••')) {
        // Admin didn't change the value, skip update
        return res.status(200).json({ key, value, skipped: true });
      }

      const { data, error } = await supabase
        .from('site_settings')
        .upsert({ key, value, type: type || 'text' }, { onConflict: 'key' })
        .select()
        .single();
      if (error) throw error;
      return res.status(200).json(data);
    }

    if (req.method === 'PUT') {
      const { key, value, type } = sanitizeInput(req.body);
      if (!key) return res.status(400).json({ error: 'Key gereklidir' });

      if (MASK_KEYS.has(key) && value && value.includes('••••')) {
        return res.status(200).json({ key, value, skipped: true });
      }

      const { data, error } = await supabase
        .from('site_settings')
        .upsert({ key, value, type: type || 'text' }, { onConflict: 'key' })
        .select()
        .single();
      if (error) throw error;
      return res.status(200).json(data);
    }

    if (req.method === 'DELETE') {
      const { key } = req.body;
      if (!key) return res.status(400).json({ error: 'Key gereklidir' });
      const { error } = await supabase.from('site_settings').delete().eq('key', key);
      if (error) throw error;
      return res.status(200).json({ ok: true });
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('API error:', err);
    res.status(500).json({ error: err.message });
  }
}

const MASK_KEYS = new Set([
  'iyzico_api_key', 'iyzico_secret_key',
  'paytr_merchant_key', 'paytr_merchant_salt',
  'stripe_secret_key', 'stripe_publishable_key',
]);