import {FacebookDownloader} from '@/components/facebook-downloader';
import {PageStructuredData} from '@/components/page-structured-data';
import {pageMetadata} from '@/lib/site-seo';

export const metadata = pageMetadata('facebook', 'zh-CN');

export default function FacebookPage() {
  return <>
    <PageStructuredData page="facebook" language="zh-CN" />
    <FacebookDownloader language="zh-CN" />
  </>;
}
