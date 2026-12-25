import {TikTokDownloader} from '@/components/tiktok-downloader';
import {PageStructuredData} from '@/components/page-structured-data';
import {pageMetadata} from '@/lib/site-seo';

export const metadata = pageMetadata('tiktok', 'en');

export default function TikTokPage() {
  return <>
    <PageStructuredData page="tiktok" language="en" />
    <TikTokDownloader language="en" />
  </>;
}
