import {SiteDocument} from '@/components/site-document';

export const metadata = {icons: {icon: {url: '/icon.svg', type: 'image/svg+xml'}}};

export default function EnglishLayout({children}: {children: React.ReactNode}) {
  return <SiteDocument language="en">{children}</SiteDocument>;
}
