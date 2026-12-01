import type { MetadataRoute } from 'next';
import { absoluteUrl, getSiteUrl } from '@/lib/site';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/admin', '/admin/', '/api/', '/api'],
      },
    ],
    host: getSiteUrl(),
    sitemap: absoluteUrl('/sitemap.xml'),
  };
}
