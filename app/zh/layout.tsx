import {SiteDocument} from '@/components/site-document';

export const metadata = {icons: {icon: {url: '/icon.svg', type: 'image/svg+xml'}}};

export default function ChineseLayout({children}: {children: React.ReactNode}) {
  return <SiteDocument language="zh-CN">{children}</SiteDocument>;
}
