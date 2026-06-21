import supabase from './db-client.js';

function escapeXml(str) {
  return (str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function url(loc, lastmod, changefreq, priority) {
  let xml = `  <url>\n    <loc>${escapeXml(loc)}</loc>`;
  if (lastmod) xml += `\n    <lastmod>${lastmod}</lastmod>`;
  if (changefreq) xml += `\n    <changefreq>${changefreq}</changefreq>`;
  if (priority) xml += `\n    <priority>${priority}</priority>`;
  xml += '\n  </url>';
  return xml;
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  try {
    // Get site settings for base URL
    const { data: settingsData } = await supabase.from('site_settings').select('key,value').in('key', ['site_name', 'address']);
    const settings = {};
    (settingsData || []).forEach(s => { settings[s.key] = s.value; });

    // Determine base URL from request or default
    const baseUrl = `https://${req.headers.host || 'shopverse-ecommerce.vercel.app'}`;

    // Fetch all indexable content
    const [productsResult, categoriesResult, pagesResult] = await Promise.all([
      supabase.from('products').select('slug,created_at,is_active').eq('is_active', true),
      supabase.from('categories').select('slug,created_at'),
      supabase.from('pages').select('slug,created_at,is_active').eq('is_active', true)
    ]);

    const products = productsResult.data || [];
    const categories = categoriesResult.data || [];
    const pages = pagesResult.data || [];

    const today = new Date().toISOString().split('T')[0];

    let urls = [];

    // Static pages
    urls.push(url(baseUrl + '/', today, 'daily', '1.0'));
    urls.push(url(baseUrl + '/urunler', today, 'daily', '0.9'));

    // Product pages
    products.forEach(p => {
      const lastmod = p.created_at ? p.created_at.split('T')[0] : today;
      urls.push(url(baseUrl + '/urun/' + p.slug, lastmod, 'weekly', '0.8'));
    });

    // Category pages
    categories.forEach(c => {
      const lastmod = c.created_at ? c.created_at.split('T')[0] : today;
      urls.push(url(baseUrl + '/kategori/' + c.slug, lastmod, 'weekly', '0.7'));
    });

    // CMS / Blog pages
    pages.forEach(p => {
      const lastmod = p.created_at ? p.created_at.split('T')[0] : today;
      urls.push(url(baseUrl + '/sayfa/' + p.slug, lastmod, 'monthly', '0.6'));
    });

    const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
       xmlns:xhtml="http://www.w3.org/1999/xhtml"
       xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls.join('\n')}
</urlset>`;

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=3600');
    return res.status(200).send(sitemap);
  } catch (err) {
    console.error('Sitemap error:', err);
    res.status(500).json({ error: err.message });
  }
}