import type {MetadataRoute} from 'next';
import {languages, pagePath, sitePages, type SitePage} from '@/lib/site-pages';
import {siteOrigin} from '@/lib/site-seo';

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = siteOrigin;
  if (!origin) return [];

  return (Object.keys(sitePages) as SitePage[]).flatMap(page =>
    languages.map(language => ({url: origin + pagePath(page, language)})),
  );
}
