import supabase from './db-client.js';
import { verifyAdminToken, sanitizeInput } from './admin-middleware.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method !== 'GET') {
      const admin = verifyAdminToken(req);
      if (!admin) return res.status(401).json({ error: 'Yetkilendirme gerekli' });
    }

    if (req.method === 'GET') {
      const { slug } = req.query;
      if (slug) {
        const { data, error } = await supabase.from('pages').select('*').eq('slug', slug).eq('is_active', true).single();
        if (error) throw error;
        return res.status(200).json(data);
      }
      // List all pages - admin only
      const admin = verifyAdminToken(req);
      if (!admin) return res.status(401).json({ error: 'Yetkilendirme gerekli' });
      const { data, error } = await supabase.from('pages').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      return res.status(200).json(data);
    }

    if (req.method === 'POST') {
      const page = sanitizeInput(req.body);
      const { data, error } = await supabase.from('pages').insert(page).select().single();
      if (error) throw error;
      return res.status(201).json(data);
    }

    if (req.method === 'PUT') {
      const raw = sanitizeInput(req.body);
      const { id, ...updates } = raw;
      if (!id) return res.status(400).json({ error: 'ID gereklidir' });
      const { data, error } = await supabase.from('pages').update(updates).eq('id', id).select().single();
      if (error) throw error;
      return res.status(200).json(data);
    }

    if (req.method === 'DELETE') {
      const { id } = req.body;
      if (!id) return res.status(400).json({ error: 'ID gereklidir' });
      const { error } = await supabase.from('pages').delete().eq('id', id);
      if (error) throw error;
      return res.status(200).json({ ok: true });
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('API error:', err);
    res.status(500).json({ error: err.message });
  }
}