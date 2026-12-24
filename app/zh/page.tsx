import {DownloaderHome} from '@/components/downloader-home';
import {PageStructuredData} from '@/components/page-structured-data';
import {pageMetadata} from '@/lib/site-seo';

export const metadata = pageMetadata('home', 'zh-CN');

export default function Home() {
  return <>
    <PageStructuredData page="home" language="zh-CN" />
    <DownloaderHome language="zh-CN" />
  </>;
}
