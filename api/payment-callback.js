import supabase from './db-client.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'GET') {
      // Verify iyzico payment callback
      const { token, order, status } = req.query;

      if (token && order) {
        // Get iyzico settings to verify payment
        const { data: iyzicoSettings } = await supabase.from('site_settings').select('*').in('key', [
          'iyzico_api_key', 'iyzico_secret_key', 'iyzico_base_url'
        ]);
        const settingsMap = {};
        (iyzicoSettings || []).forEach(s => { settingsMap[s.key] = s.value; });

        const apiKey = settingsMap.iyzico_api_key || '';
        const secretKey = settingsMap.iyzico_secret_key || '';
        const baseUrl = settingsMap.iyzico_base_url || 'https://sandbox-api.iyzipay.com';

        if (apiKey && secretKey) {
          try {
            const verifyRes = await fetch(`${baseUrl}/payment/iyzipos/checkoutform/auth/ecom/detail`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `IYZWS ${apiKey}`
              },
              body: JSON.stringify({ locale: 'tr', conversationId: order, token })
            });

            const verifyData = await verifyRes.json();

            if (verifyData.status === 'success' && verifyData.paymentStatus === 'SUCCESS') {
              // Payment successful - update order
              await supabase.from('orders').update({
                status: 'processing',
                payment_status: 'paid',
                payment_token: token
              }).eq('id', parseInt(order));

              // Redirect to success page
              return res.redirect(302, `/odeme/basarili?order=${order}`);
            } else {
              // Payment failed
              await supabase.from('orders').update({
                payment_status: 'failed',
                payment_token: token
              }).eq('id', parseInt(order));

              return res.redirect(302, `/odeme/basarisiz?order=${order}`);
            }
          } catch (verifyErr) {
            console.error('Payment verification error:', verifyErr);
          }
        }

        // If verification fails, redirect to pending page
        return res.redirect(302, `/odeme/bekliyor?order=${order}`);
      }

      return res.status(400).json({ error: 'Missing token or order' });
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('Payment callback error:', err);
    res.status(500).json({ error: err.message });
  }
}