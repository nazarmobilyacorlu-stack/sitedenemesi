import { useEffect, useState } from 'react';
import { fetchSettings } from '../lib/api';

const BASE_URL = 'https://shopverse-ecommerce.vercel.app';

interface SEOSettings {
  site_name: string;
  site_description: string;
}

export function useSEO() {
  const [seoSettings, setSeoSettings] = useState<SEOSettings>({
    site_name: 'ShopVerse',
    site_description: 'Kaliteli ürünler, uygun fiyatlar. Online alışverişin yeni adresi.'
  });

  useEffect(() => {
    fetchSettings().then(settings => {
      setSeoSettings({
        site_name: settings.site_name || 'ShopVerse',
        site_description: settings.site_description || seoSettings.site_description
      });
    }).catch(() => {});
  }, []);

  return { seoSettings, BASE_URL };
}

export function productJsonLd(product: any, baseUrl: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description || product.name,
    image: product.image_url || '',
    url: `${baseUrl}/urun/${product.slug}`,
    sku: product.slug,
    brand: {
      '@type': 'Brand',
      name: product.brand || 'ShopVerse'
    },
    offers: {
      '@type': 'Offer',
      price: product.price,
      priceCurrency: 'TRY',
      availability: product.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      seller: {
        '@type': 'Organization',
        name: 'ShopVerse'
      }
    },
    aggregateRating: product.rating ? {
      '@type': 'AggregateRating',
      ratingValue: product.rating,
      reviewCount: product.review_count || 1
    } : undefined
  };
}

export function categoryJsonLd(category: any, baseUrl: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: category.name,
    description: category.description || `${category.name} kategorisindeki ürünler`,
    url: `${baseUrl}/kategori/${category.slug}`,
    isPartOf: {
      '@type': 'WebSite',
      name: 'ShopVerse',
      url: baseUrl
    }
  };
}

export function pageJsonLd(page: any, baseUrl: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: page.title,
    description: page.meta_description || page.content?.substring(0, 160) || '',
    url: `${baseUrl}/sayfa/${page.slug}`,
    isPartOf: {
      '@type': 'WebSite',
      name: 'ShopVerse',
      url: baseUrl
    }
  };
}

export function websiteJsonLd(baseUrl: string, siteName: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: siteName,
    url: baseUrl,
    potentialAction: {
      '@type': 'SearchAction',
      target: `${baseUrl}/urunler?search={search_term_string}`,
      'query-input': 'required name=search_term_string'
    }
  };
}

export function breadcrumbJsonLd(items: { name: string; url: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: item.url
    }))
  };
}