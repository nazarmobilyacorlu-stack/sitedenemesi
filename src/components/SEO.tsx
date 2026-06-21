import { useEffect } from 'react';

interface SEOProps {
  title?: string;
  description?: string;
  keywords?: string;
  canonical?: string;
  ogType?: string;
  ogImage?: string;
  ogUrl?: string;
  jsonLd?: object | object[];
  noindex?: boolean;
}

export default function SEO({
  title = 'ShopVerse - Online Alışveriş',
  description = 'ShopVerse - Kaliteli ürünler, uygun fiyatlar. Online alışverişin yeni adresi.',
  keywords = 'online alışveriş, e-ticaret, indirimli ürünler, ShopVerse',
  canonical,
  ogType = 'website',
  ogImage = '/og-image.jpg',
  ogUrl,
  jsonLd,
  noindex = false
}: SEOProps) {
  useEffect(() => {
    // Title
    document.title = title;

    // Helper to set meta tag
    const setMeta = (attr: string, key: string, content: string) => {
      let el = document.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement;
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    // Standard meta
    setMeta('name', 'description', description);
    setMeta('name', 'keywords', keywords);
    setMeta('name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow');

    // Open Graph
    setMeta('property', 'og:title', title);
    setMeta('property', 'og:description', description);
    setMeta('property', 'og:type', ogType);
    setMeta('property', 'og:image', ogImage);
    setMeta('property', 'og:locale', 'tr_TR');
    setMeta('property', 'og:site_name', 'ShopVerse');
    if (ogUrl) setMeta('property', 'og:url', ogUrl);

    // Twitter Card
    setMeta('name', 'twitter:card', 'summary_large_image');
    setMeta('name', 'twitter:title', title);
    setMeta('name', 'twitter:description', description);
    setMeta('name', 'twitter:image', ogImage);

    // Canonical
    let canonicalEl = document.querySelector('link[rel="canonical"]') as HTMLLinkElement;
    if (!canonicalEl) {
      canonicalEl = document.createElement('link');
      canonicalEl.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalEl);
    }
    if (canonical) {
      canonicalEl.setAttribute('href', canonical);
    }

    // JSON-LD Structured Data
    const existingLd = document.getElementById('seo-jsonld');
    if (existingLd) existingLd.remove();

    if (jsonLd) {
      const script = document.createElement('script');
      script.type = 'application/ld+json';
      script.id = 'seo-jsonld';
      const ldData = Array.isArray(jsonLd) ? jsonLd : [jsonLd];
      script.textContent = JSON.stringify(ldData.length === 1 ? ldData[0] : ldData);
      document.head.appendChild(script);
    }

    return () => {
      // Cleanup JSON-LD on unmount
      const ld = document.getElementById('seo-jsonld');
      if (ld) ld.remove();
    };
  }, [title, description, keywords, canonical, ogType, ogImage, ogUrl, jsonLd, noindex]);

  return null;
}