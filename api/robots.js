export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const baseUrl = `https://${req.headers.host || 'shopverse-ecommerce.vercel.app'}`;

    const robotsTxt = `User-agent: *
Allow: /
Allow: /urunler
Allow: /urun/
Allow: /kategori/
Allow: /sayfa/
Disallow: /admin
Disallow: /admin/
Disallow: /sepet
Disallow: /odeme

Sitemap: ${baseUrl}/api/sitemap

# ShopVerse E-Ticaret
# Sitemap otomatik olarak güncellenir`;

    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    return res.status(200).send(robotsTxt);
  } catch (err) {
    console.error('Robots error:', err);
    res.status(500).json({ error: err.message });
  }
}