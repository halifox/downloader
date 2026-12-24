import {DownloaderHome} from '@/components/downloader-home';
import {PageStructuredData} from '@/components/page-structured-data';
import {pageMetadata} from '@/lib/site-seo';

export const metadata = pageMetadata('home', 'en');

export default function Home() {
  return <>
    <PageStructuredData page="home" language="en" />
    <DownloaderHome language="en" />
  </>;
}
