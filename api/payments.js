import supabase from './db-client.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'POST') {
      const { orderData, items, payment_method, payment_gateway } = req.body;

      // 1. Calculate total
      const total_amount = items.reduce((sum, item) => sum + (item.unit_price * item.quantity), 0);

      // 2. Create the order (only use columns that exist)
      const { data: order, error: orderError } = await supabase
        .from('orders')
        .insert({
          customer_name: orderData.customer_name,
          customer_email: orderData.customer_email,
          customer_phone: orderData.customer_phone,
          address: orderData.address,
          city: orderData.city,
          district: orderData.district,
          notes: orderData.notes ? `[Ödeme: ${payment_method}] ${orderData.notes}` : `[Ödeme: ${payment_method}]`,
          total_amount,
          status: 'pending',
        })
        .select()
        .single();
      if (orderError) throw orderError;

      // 3. Create order items
      const orderItems = items.map(item => ({
        order_id: order.id,
        product_id: item.product_id,
        product_name: item.product_name,
        quantity: item.quantity,
        unit_price: item.unit_price,
        total_price: item.unit_price * item.quantity
      }));
      const { error: itemsError } = await supabase.from('order_items').insert(orderItems);
      if (itemsError) throw itemsError;

      // 4. Try to create payment record in order_payments table
      try {
        await supabase.from('order_payments').insert({
          order_id: order.id,
          payment_method,
          payment_gateway: payment_gateway || payment_method,
          payment_status: 'pending',
          amount: total_amount,
        });
      } catch (payErr) {
        console.error('Payment record error (non-fatal):', payErr);
      }

      // 5. Handle iyzico payment gateway if configured
      if (payment_method === 'credit_card' && payment_gateway === 'iyzico') {
        try {
          const { data: iyzicoSettings } = await supabase.from('site_settings').select('*').in('key', [
            'iyzico_api_key', 'iyzico_secret_key', 'iyzico_base_url', 'iyzico_mode'
          ]);
          const settingsMap = {};
          (iyzicoSettings || []).forEach(s => { settingsMap[s.key] = s.value; });

          const apiKey = settingsMap.iyzico_api_key || '';
          const secretKey = settingsMap.iyzico_secret_key || '';
          const baseUrl = settingsMap.iyzico_base_url || 'https://sandbox-api.iyzipay.com';

          if (apiKey && secretKey) {
            const paymentPayload = {
              locale: 'tr',
              conversationId: order.id.toString(),
              price: total_amount.toString(),
              paidPrice: total_amount.toString(),
              currency: 'TRY',
              basketId: order.id.toString(),
              paymentGroup: 'PRODUCT',
              callbackUrl: `${req.headers.origin || 'https://shopverse-ecommerce.vercel.app'}/api/payment-callback?order=${order.id}`,
              enabledInstallments: [1, 2, 3, 6, 9],
              buyer: {
                id: 'BY' + order.id,
                name: orderData.customer_name.split(' ')[0] || '',
                surname: orderData.customer_name.split(' ').slice(1).join(' ') || '',
                gsmNumber: orderData.customer_phone || '',
                email: orderData.customer_email || '',
                identityNumber: '74300864791',
                lastLoginDate: new Date().toISOString().substring(0, 19) + '+0300',
                registrationDate: new Date().toISOString().substring(0, 19) + '+0300',
                registrationAddress: orderData.address || '',
                ip: req.headers['x-forwarded-for'] || '85.34.78.112',
                city: orderData.city || '',
                country: 'Turkey',
                zipCode: '34000'
              },
              shippingAddress: {
                contactName: orderData.customer_name,
                city: orderData.city || '',
                country: 'Turkey',
                address: orderData.address || '',
                zipCode: '34000'
              },
              billingAddress: {
                contactName: orderData.customer_name,
                city: orderData.city || '',
                country: 'Turkey',
                address: orderData.address || '',
                zipCode: '34000'
              },
              basketItems: items.map(item => ({
                id: item.product_id?.toString() || '1',
                name: item.product_name,
                category1: 'Ürünler',
                category2: 'Ürünler',
                itemType: 'PHYSICAL',
                price: (item.unit_price * item.quantity).toString()
              }))
            };

            const iyzicoRes = await fetch(`${baseUrl}/payment/iyzipos/checkoutform/auth/ecom/detail`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `IYZWS ${apiKey}`
              },
              body: JSON.stringify(paymentPayload)
            });

            const iyzicoData = await iyzicoRes.json();

            if (iyzicoData.status === 'success' && iyzicoData.paymentPageUrl) {
              // Update payment record with token
              try {
                await supabase.from('order_payments').update({
                  payment_token: iyzicoData.token,
                  payment_status: 'pending_payment'
                }).eq('order_id', order.id);
              } catch (e) { console.error('Update payment token error:', e); }

              return res.status(200).json({
                order: { ...order, payment_method },
                payment_url: iyzicoData.paymentPageUrl,
                token: iyzicoData.token,
                requires_redirect: true
              });
            }
          }
        } catch (iyzicoErr) {
          console.error('Iyzico error:', iyzicoErr);
        }
      }

      // For bank transfer, cod, or no payment gateway - return success
      return res.status(200).json({
        order: { ...order, payment_method },
        requires_redirect: false,
        payment_method
      });
    }

    if (req.method === 'PUT') {
      const { id, ...updates } = req.body;
      const { data, error } = await supabase.from('orders').update(updates).eq('id', id).select().single();
      if (error) throw error;
      return res.status(200).json(data);
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('Payment API error:', err);
    res.status(500).json({ error: err.message });
  }
}