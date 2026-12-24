import type {MetadataRoute} from 'next';
import {siteOrigin} from '@/lib/site-seo';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {userAgent: '*', disallow: '/api/'},
    sitemap: siteOrigin ? siteOrigin + '/sitemap.xml' : undefined,
  };
}
