import {TikTokDownloader} from '@/components/tiktok-downloader';
import {PageStructuredData} from '@/components/page-structured-data';
import {pageMetadata} from '@/lib/site-seo';

export const metadata = pageMetadata('tiktok', 'zh-CN');

export default function TikTokPage() {
  return <>
    <PageStructuredData page="tiktok" language="zh-CN" />
    <TikTokDownloader language="zh-CN" />
  </>;
}
