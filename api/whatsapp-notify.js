import supabase from './db-client.js';

async function sendWhatsAppCloudAPI(phone, message, settingsMap) {
  const accessToken = settingsMap.whatsapp_api_token || '';
  const phoneNumberId = settingsMap.whatsapp_phone_number_id || '';
  const version = settingsMap.whatsapp_api_version || 'v18.0';

  if (!accessToken || !phoneNumberId) {
    throw new Error('WhatsApp API token veya Phone Number ID eksik');
  }

  // Format phone number (remove spaces, dashes, add country code if needed)
  let formattedPhone = phone.replace(/[\s\-()]/g, '');
  if (formattedPhone.startsWith('0')) {
    formattedPhone = '90' + formattedPhone.substring(1);
  }
  if (!formattedPhone.startsWith('+') && !formattedPhone.startsWith('90')) {
    formattedPhone = '90' + formattedPhone;
  }
  if (!formattedPhone.startsWith('+')) {
    formattedPhone = '+' + formattedPhone;
  }

  const url = `https://graph.facebook.com/${version}/${phoneNumberId}/messages`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      to: formattedPhone,
      type: 'text',
      text: {
        preview_url: false,
        body: message
      }
    })
  });

  const data = await response.json();

  if (data.error) {
    throw new Error(data.error.message || 'WhatsApp API error');
  }

  return data;
}

async function sendWhatsAppCallmebot(phone, message, settingsMap) {
  const apiKey = settingsMap.callmebot_api_key || '';
  if (!apiKey) {
    throw new Error('Callmebot API key eksik');
  }

  let formattedPhone = phone.replace(/[\s\-()]/g, '');
  if (formattedPhone.startsWith('0')) {
    formattedPhone = '90' + formattedPhone.substring(1);
  }
  if (!formattedPhone.startsWith('+') && !formattedPhone.startsWith('90')) {
    formattedPhone = '90' + formattedPhone;
  }

  const url = `https://api.callmebot.com/whatsapp.php?phone=${formattedPhone}&text=${encodeURIComponent(message)}&apikey=${apiKey}`;

  const response = await fetch(url);
  const text = await response.text();

  if (!response.ok) {
    throw new Error('Callmebot API error: ' + text);
  }

  return { success: true };
}

function formatOrderMessage(order, items, settingsMap) {
  const siteName = settingsMap.site_name || 'ShopVerse';
  const orderNo = `#${String(order.id).padStart(6, '0')}`;
  const paymentMethodMap = {
    credit_card: 'Kredi Kartı',
    bank_transfer: 'Havale/EFT',
    cod: 'Kapıda Ödeme'
  };
  const paymentMethod = paymentMethodMap[order.payment_method] || order.payment_method;

  let itemLines = items.map((item, i) =>
    `${i + 1}. ${item.product_name} x${item.quantity} = ₺${(item.unit_price * item.quantity).toLocaleString('tr-TR')}`
  ).join('\n');

  const total = items.reduce((sum, item) => sum + (item.unit_price * item.quantity), 0);

  let message = `🛒 *YENİ SİPARİŞ - ${siteName}*\n\n`;
  message += `📋 *Sipariş:* ${orderNo}\n`;
  message += `📅 *Tarih:* ${new Date(order.created_at || Date.now()).toLocaleString('tr-TR')}\n\n`;
  message += `👤 *Müşteri Bilgileri*\n`;
  message += `   İsim: ${order.customer_name}\n`;
  message += `   Tel: ${order.customer_phone}\n`;
  message += `   E-posta: ${order.customer_email}\n`;
  message += `   Adres: ${order.address}, ${order.city}/${order.district}\n\n`;
  message += `📦 *Sipariş Detayları*\n${itemLines}\n\n`;
  message += `💰 *Toplam:* ₺${total.toLocaleString('tr-TR')}\n`;
  message += `💳 *Ödeme:* ${paymentMethod}\n`;

  if (order.notes) {
    message += `📝 *Not:* ${order.notes}\n`;
  }

  message += `\n---\n${siteName} Otomatik Bildirim`;

  return message;
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'POST') {
      const { order, items, type } = req.body;

      // Get WhatsApp settings
      const { data: waSettings } = await supabase.from('site_settings').select('*').in('key', [
        'whatsapp_enabled', 'whatsapp_provider', 'whatsapp_phone',
        'whatsapp_api_token', 'whatsapp_phone_number_id', 'whatsapp_api_version',
        'callmebot_api_key', 'site_name'
      ]);
      const settingsMap = {};
      (waSettings || []).forEach(s => { settingsMap[s.key] = s.value; });

      const enabled = settingsMap.whatsapp_enabled === 'true';
      const targetPhone = settingsMap.whatsapp_phone || '';
      const provider = settingsMap.whatsapp_provider || 'cloud_api';

      if (!enabled) {
        return res.status(200).json({ sent: false, reason: 'WhatsApp bildirimleri devre dışı' });
      }

      if (!targetPhone) {
        return res.status(400).json({ sent: false, reason: 'WhatsApp telefon numarası ayarlanmamış' });
      }

      // Format the message
      const message = formatOrderMessage(order, items, settingsMap);

      let result = null;
      let usedProvider = provider;

      try {
        if (provider === 'callmebot') {
          result = await sendWhatsAppCallmebot(targetPhone, message, settingsMap);
        } else {
          // Default: Cloud API
          result = await sendWhatsAppCloudAPI(targetPhone, message, settingsMap);
        }
      } catch (apiErr) {
        // If cloud API fails, try callmebot as fallback
        if (provider === 'cloud_api' && settingsMap.callmebot_api_key) {
          try {
            result = await sendWhatsAppCallmebot(targetPhone, message, settingsMap);
            usedProvider = 'callmebot (fallback)';
          } catch (fallbackErr) {
            // Log both failures
            await supabase.from('notification_logs').insert({
              type: 'whatsapp',
              provider: provider,
              order_id: order.id,
              phone: targetPhone,
              status: 'failed',
              error: `Primary: ${apiErr.message}; Fallback: ${fallbackErr.message}`,
              message: message.substring(0, 500)
            }).then(() => {}).catch(() => {});

            return res.status(500).json({
              sent: false,
              error: apiErr.message,
              fallback_error: fallbackErr.message
            });
          }
        } else {
          // Log failure
          await supabase.from('notification_logs').insert({
            type: 'whatsapp',
            provider: provider,
            order_id: order.id,
            phone: targetPhone,
            status: 'failed',
            error: apiErr.message,
            message: message.substring(0, 500)
          }).then(() => {}).catch(() => {});

          return res.status(500).json({ sent: false, error: apiErr.message });
        }
      }

      // Log success
      await supabase.from('notification_logs').insert({
        type: 'whatsapp',
        provider: usedProvider,
        order_id: order.id,
        phone: targetPhone,
        status: 'sent',
        message: message.substring(0, 500)
      }).then(() => {}).catch(() => {});

      return res.status(200).json({
        sent: true,
        provider: usedProvider,
        phone: targetPhone,
        message_length: message.length
      });
    }

    // GET: Fetch notification logs
    if (req.method === 'GET') {
      const { limit = '50' } = req.query;
      const { data, error } = await supabase
        .from('notification_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(parseInt(limit));

      if (error) throw error;
      return res.status(200).json(data);
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('WhatsApp notify error:', err);
    res.status(500).json({ error: err.message });
  }
}