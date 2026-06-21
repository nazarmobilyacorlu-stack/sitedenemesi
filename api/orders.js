import supabase from './db-client.js';
import { verifyAdminToken, sanitizeInput } from './admin-middleware.js';

async function getOrderWithItems(orderId) {
  const { data: order, error: orderError } = await supabase.from('orders').select('*').eq('id', orderId).single();
  if (orderError) throw orderError;
  const { data: items, error: itemsError } = await supabase.from('order_items').select('*').eq('order_id', orderId);
  if (itemsError) throw itemsError;
  return { ...order, order_items: items || [] };
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'GET' || req.method === 'PUT' || req.method === 'DELETE') {
      const admin = verifyAdminToken(req);
      if (!admin) return res.status(401).json({ error: 'Yetkilendirme gerekli' });
    }

    if (req.method === 'GET') {
      const { id } = req.query;
      if (id) {
        const data = await getOrderWithItems(id);
        return res.status(200).json(data);
      }
      // List all orders with their items
      const { data: orders, error } = await supabase.from('orders').select('*').order('created_at', { ascending: false });
      if (error) throw error;

      // Fetch items for all orders
      if (orders && orders.length > 0) {
        const orderIds = orders.map(o => o.id);
        const { data: allItems, error: itemsError } = await supabase.from('order_items').select('*').in('order_id', orderIds);
        if (itemsError) throw itemsError;

        const itemsByOrder = {};
        (allItems || []).forEach(item => {
          if (!itemsByOrder[item.order_id]) itemsByOrder[item.order_id] = [];
          itemsByOrder[item.order_id].push(item);
        });

        orders.forEach(order => {
          order.order_items = itemsByOrder[order.id] || [];
        });
      }

      return res.status(200).json(orders);
    }

    if (req.method === 'POST') {
      const { items, ...orderData } = sanitizeInput(req.body);
      if (!items || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ error: 'Sipariş öğeleri gereklidir' });
      }
      if (!orderData.customer_name || !orderData.customer_email) {
        return res.status(400).json({ error: 'Müşteri bilgileri gereklidir' });
      }
      const total_amount = items.reduce((sum, item) => sum + (Number(item.unit_price) * Number(item.quantity)), 0);
      if (total_amount <= 0) {
        return res.status(400).json({ error: 'Geçersiz sipariş tutarı' });
      }
      const { data: order, error: orderError } = await supabase
        .from('orders')
        .insert({ ...orderData, total_amount, status: 'pending' })
        .select()
        .single();
      if (orderError) throw orderError;

      const orderItems = items.map(item => ({
        order_id: order.id,
        product_id: Number(item.product_id) || null,
        product_name: String(item.product_name || ''),
        quantity: Math.max(1, Number(item.quantity) || 1),
        unit_price: Number(item.unit_price) || 0,
        total_price: (Number(item.unit_price) || 0) * (Math.max(1, Number(item.quantity) || 1))
      }));

      const { error: itemsError } = await supabase.from('order_items').insert(orderItems);
      if (itemsError) throw itemsError;

      const fullOrder = await getOrderWithItems(order.id);
      return res.status(201).json(fullOrder);
    }

    if (req.method === 'PUT') {
      const raw = sanitizeInput(req.body);
      const { id, ...updates } = raw;
      if (!id) return res.status(400).json({ error: 'ID gereklidir' });
      const allowedFields = ['status', 'payment_status', 'payment_gateway', 'payment_token', 'notes'];
      const filteredUpdates = {};
      for (const field of allowedFields) {
        if (updates[field] !== undefined) filteredUpdates[field] = updates[field];
      }
      const { error } = await supabase.from('orders').update(filteredUpdates).eq('id', id);
      if (error) throw error;
      const data = await getOrderWithItems(id);
      return res.status(200).json(data);
    }

    if (req.method === 'DELETE') {
      const { id } = req.body;
      if (!id) return res.status(400).json({ error: 'ID gereklidir' });
      await supabase.from('order_items').delete().eq('order_id', id);
      const { error } = await supabase.from('orders').delete().eq('id', id);
      if (error) throw error;
      return res.status(200).json({ ok: true });
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('API error:', err);
    res.status(500).json({ error: err.message });
  }
}