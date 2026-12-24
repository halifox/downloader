import {downloaderInstructions} from '@/lib/downloader-instructions';
import {brand, languages, pagePath, sitePages, type Language, type SitePage} from '@/lib/site-pages';
import {shareImage, siteOrigin} from '@/lib/site-seo';

export function PageStructuredData({page, language}: {page: SitePage; language: Language}) {
  if (!siteOrigin) return null;

  const url = siteOrigin + pagePath(page, language);
  const {title, heading, description} = sitePages[page][language];
  const image = siteOrigin + shareImage;
  const websiteId = siteOrigin + '/#website';
  const appId = url + '#application';
  const graph: object[] = [
    {
      '@type': 'WebSite', '@id': websiteId, url: siteOrigin + '/', name: brand.en,
      alternateName: brand['zh-CN'], inLanguage: languages,
    },
    {
      '@type': 'WebPage', '@id': url + '#webpage', url, name: title, description, inLanguage: language,
      image, isPartOf: {'@id': websiteId},
      ...(page !== 'home' && {mainEntity: {'@id': appId}}),
    },
  ];

  if (page !== 'home') {
    const instructions = downloaderInstructions[page][language];
    graph.push(
      {
        '@type': 'WebApplication', '@id': appId, url, name: heading, description, inLanguage: language,
        applicationCategory: 'UtilitiesApplication', operatingSystem: 'Any', isAccessibleForFree: true,
        offers: {'@type': 'Offer', price: 0},
      },
      {
        '@type': 'HowTo', '@id': url + '#how-to', name: instructions.title, inLanguage: language,
        step: instructions.steps.map(([name, text]) => ({'@type': 'HowToStep', name, text})),
      },
    );
  }

  const json = JSON.stringify({'@context': 'https://schema.org', '@graph': graph}).replace(/</g, '\u003c');
  return <script type="application/ld+json" dangerouslySetInnerHTML={{__html: json}} />;
}
