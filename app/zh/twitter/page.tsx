import {TwitterDownloader} from '@/components/twitter-downloader';
import {PageStructuredData} from '@/components/page-structured-data';
import {pageMetadata} from '@/lib/site-seo';

export const metadata = pageMetadata('twitter', 'zh-CN');

export default function TwitterPage() {
  return <>
    <PageStructuredData page="twitter" language="zh-CN" />
    <TwitterDownloader language="zh-CN" />
  </>;
}
