import supabase from './db-client.js';

async function saveSetting(key, value) {
  const { data: existing } = await supabase.from('site_settings').select('id').eq('key', key).maybeSingle();
  if (existing) {
    return supabase.from('site_settings').update({ value }).eq('key', key);
  } else {
    return supabase.from('site_settings').insert({ key, value, type: 'text' });
  }
}

async function sendWhatsAppNotification(settings, message) {
  const enabled = settings.whatsapp_enabled;
  const phone = settings.whatsapp_phone;
  const apikey = settings.whatsapp_apikey;

  if (enabled !== 'true' || !phone || !apikey) return null;

  try {
    const encodedText = encodeURIComponent(message);
    const url = `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(phone)}&text=${encodedText}&apikey=${apikey}`;
    const res = await fetch(url);
    const responseText = await res.text();
    console.log('WhatsApp test response:', res.status, responseText);
    return { status: res.status, body: responseText };
  } catch (err) {
    console.error('WhatsApp test error:', err.message);
    return { error: err.message };
  }
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'POST') {
      const { phone, apikey } = req.body;

      // Save to settings using check-then-insert/update pattern
      if (phone) await saveSetting('whatsapp_phone', phone);
      if (apikey) await saveSetting('whatsapp_apikey', apikey);

      // Get all settings for sending test
      const { data: allSettings } = await supabase.from('site_settings').select('*');
      const settingsMap = {};
      (allSettings || []).forEach(s => { settingsMap[s.key] = s.value; });

      // Override with new values if provided
      if (phone) settingsMap.whatsapp_phone = phone;
      if (apikey) settingsMap.whatsapp_apikey = apikey;
      settingsMap.whatsapp_enabled = 'true';

      // Send test message
      const testMsg = '✅ ShopVerse WhatsApp bildirimleri aktif!\n\nYeni sipariş geldiğinde bu numaraya bildirim gelecektir.';
      const result = await sendWhatsAppNotification(settingsMap, testMsg);

      if (result && result.status === 200) {
        return res.status(200).json({ success: true, message: 'Test mesajı gönderildi! WhatsAppınızı kontrol edin.' });
      } else if (result && result.error) {
        return res.status(500).json({ success: false, message: 'Hata: ' + result.error });
      } else {
        return res.status(200).json({ success: true, message: 'Ayarlar kaydedildi. WhatsApp ayarlarınızı kontrol edin.' });
      }
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('WhatsApp test API error:', err);
    res.status(500).json({ error: err.message });
  }
}