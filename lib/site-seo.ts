import type {Metadata} from 'next';
import {brand, pagePath, sitePages, type Language, type SitePage} from './site-pages';
import {twitterReferrerPolicy} from './x-playback';

function getSiteOrigin() {
  const value = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!value) return;

  try {
    const url = new URL(value);
    if (url.protocol === 'https:' && url.pathname === '/' && !url.username && !url.password && !url.search && !url.hash) {
      return url.origin;
    }
  } catch { /* Keep indexing disabled until a valid public origin is configured. */ }
}

export const siteOrigin = getSiteOrigin();
export const shareImage = '/social-card.png';

export function pageMetadata(page: SitePage, language: Language): Metadata {
  const {title, description} = sitePages[page][language];
  const canonical = siteOrigin ? siteOrigin + pagePath(page, language) : undefined;
  const alternateLocale = language === 'en' ? 'zh_CN' : 'en_US';
  const images = siteOrigin ? [{url: siteOrigin + shareImage, width: 1200, height: 630, alt: brand.en}] : undefined;

  return {
    title,
    description,
    referrer: page === 'twitter' ? twitterReferrerPolicy : 'strict-origin-when-cross-origin',
    robots: {index: Boolean(siteOrigin), follow: Boolean(siteOrigin)},
    alternates: siteOrigin ? {
      canonical,
      languages: {
        'zh-CN': siteOrigin + pagePath(page, 'zh-CN'),
        en: siteOrigin + pagePath(page, 'en'),
        'x-default': siteOrigin + pagePath(page, 'en'),
      },
    } : undefined,
    openGraph: {
      type: 'website', title, description, url: canonical, siteName: brand[language], images,
      locale: language === 'en' ? 'en_US' : 'zh_CN',
      alternateLocale: [alternateLocale],
    },
    twitter: {card: 'summary_large_image', title, description, images},
  };
}
