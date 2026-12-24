import {InstagramDownloader} from '@/components/instagram-downloader';
import {PageStructuredData} from '@/components/page-structured-data';
import {pageMetadata} from '@/lib/site-seo';

export const metadata = pageMetadata('instagram', 'zh-CN');

export default function InstagramPage() {
  return <>
    <PageStructuredData page="instagram" language="zh-CN" />
    <InstagramDownloader language="zh-CN" />
  </>;
}
