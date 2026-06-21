import supabase from './db-client.js';
import { verifyAdminToken, sanitizeInput } from './admin-middleware.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    // GET is public (customer-facing), write operations require admin auth
    if (req.method !== 'GET') {
      const admin = verifyAdminToken(req);
      if (!admin) return res.status(401).json({ error: 'Yetkilendirme gerekli' });
    }

    if (req.method === 'GET') {
      const { id, slug, category_id, is_featured, is_active, search } = req.query;
      let query = supabase.from('products').select('*');
      if (id) query = query.eq('id', id);
      if (slug) query = query.eq('slug', slug);
      if (category_id) query = query.eq('category_id', category_id);
      if (is_featured) query = query.eq('is_featured', is_featured === 'true');
      // Public requests only see active products
      if (is_active !== undefined) {
        query = query.eq('is_active', is_active === 'true');
      } else if (!verifyAdminToken(req)) {
        query = query.eq('is_active', true);
      }
      if (search) {
        const sanitizedSearch = (search || '').replace(/[^a-zA-Z0-9ğüşıöçĞÜŞİÖÇ\s\-]/g, '').trim();
        if (sanitizedSearch) query = query.ilike('name', `%${sanitizedSearch}%`);
      }
      query = query.order('sort_order', { ascending: true }).order('created_at', { ascending: false });
      const { data, error } = await query;
      if (error) throw error;

      const { data: categories } = await supabase.from('categories').select('*');
      const catMap = {};
      (categories || []).forEach(c => { catMap[c.id] = c; });

      const products = (data || []).map(p => ({
        ...p,
        categories: p.category_id && catMap[p.category_id] ? { name: catMap[p.category_id].name, slug: catMap[p.category_id].slug } : null
      }));

      if (slug || id) return res.status(200).json(products[0] || null);
      return res.status(200).json(products);
    }

    if (req.method === 'POST') {
      const product = sanitizeInput(req.body);
      const { data, error } = await supabase.from('products').insert(product).select('*').single();
      if (error) throw error;
      if (data.category_id) {
        const { data: cat } = await supabase.from('categories').select('name, slug').eq('id', data.category_id).single();
        data.categories = cat || null;
      }
      return res.status(201).json(data);
    }

    if (req.method === 'PUT') {
      const raw = sanitizeInput(req.body);
      const { id, ...updates } = raw;
      if (!id) return res.status(400).json({ error: 'ID gereklidir' });
      const { data, error } = await supabase.from('products').update(updates).eq('id', id).select('*').single();
      if (error) throw error;
      if (data.category_id) {
        const { data: cat } = await supabase.from('categories').select('name, slug').eq('id', data.category_id).single();
        data.categories = cat || null;
      }
      return res.status(200).json(data);
    }

    if (req.method === 'DELETE') {
      const { id } = req.body;
      if (!id) return res.status(400).json({ error: 'ID gereklidir' });
      const { error } = await supabase.from('products').delete().eq('id', id);
      if (error) throw error;
      return res.status(200).json({ ok: true });
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('API error:', err);
    res.status(500).json({ error: err.message });
  }
}