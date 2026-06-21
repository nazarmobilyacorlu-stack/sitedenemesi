import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { FileText } from 'lucide-react';
import SEO from '../../components/SEO';
import { fetchPageBySlug } from '../../lib/api';

const BASE_URL = 'https://shopverse-ecommerce.vercel.app';

export default function CmsPage() {
  const { slug } = useParams();
  const [page, setPage] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    fetchPageBySlug(slug).then(data => {
      setPage(data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [slug]);

  if (loading) return <div className="flex justify-center py-20"><div className="spinner w-10 h-10 border-4 border-emerald-400 border-t-transparent rounded-full" /></div>;
  if (!page) return <div className="text-center py-20 text-gray-400">Sayfa bulunamadı.</div>;

  const pageJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: page.title,
    description: page.content?.substring(0, 160) || page.title,
    url: `${BASE_URL}/sayfa/${page.slug}`,
    isPartOf: {
      '@type': 'WebSite',
      name: 'ShopVerse',
      url: BASE_URL
    }
  };

  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Ana Sayfa', item: BASE_URL },
      { '@type': 'ListItem', position: 2, name: page.title, item: `${BASE_URL}/sayfa/${page.slug}` }
    ]
  };

  return (
    <>
      <SEO
        title={`${page.title} - ShopVerse`}
        description={page.meta_description || page.content?.substring(0, 160) || page.title}
        keywords={`${page.title}, ShopVerse, blog, sayfa`}
        canonical={`${BASE_URL}/sayfa/${page.slug}`}
        ogType="article"
        jsonLd={[pageJsonLd, breadcrumbLd]}
      />
      <article className="max-w-4xl mx-auto px-4 py-6">
        <div className="flex items-center gap-3 mb-6">
          <FileText className="text-emerald-400" size={28} />
          <h1 className="text-3xl font-bold text-white">{page.title}</h1>
        </div>
        <div className="bg-gray-800 rounded-xl border border-gray-700 p-6 md:p-8">
          <div className="text-gray-300 whitespace-pre-wrap leading-relaxed">{page.content}</div>
        </div>
      </article>
    </>
  );
}