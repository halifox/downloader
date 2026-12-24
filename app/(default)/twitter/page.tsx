import {TwitterDownloader} from '@/components/twitter-downloader';
import {PageStructuredData} from '@/components/page-structured-data';
import {pageMetadata} from '@/lib/site-seo';

export const metadata = pageMetadata('twitter', 'en');

export default function TwitterPage() {
  return <>
    <PageStructuredData page="twitter" language="en" />
    <TwitterDownloader language="en" />
  </>;
}
