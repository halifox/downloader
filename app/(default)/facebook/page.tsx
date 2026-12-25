import {FacebookDownloader} from '@/components/facebook-downloader';
import {PageStructuredData} from '@/components/page-structured-data';
import {pageMetadata} from '@/lib/site-seo';

export const metadata = pageMetadata('facebook', 'en');

export default function FacebookPage() {
  return <>
    <PageStructuredData page="facebook" language="en" />
    <FacebookDownloader language="en" />
  </>;
}
