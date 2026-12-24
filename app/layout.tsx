import type {Metadata} from 'next';
import './globals.css';
import { Inter } from "next/font/google";
import { cn } from "cn";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from 'next-themes';
import { Toaster } from '@/components/ui/sonner';

const inter = Inter({subsets:['latin'],variable:'--font-sans'});

export const metadata: Metadata = {
  title: '哈狸下载站',
  description: '多平台媒体下载工具，目前支持 X（Twitter）帖子视频查询和下载。',
  robots: {index: false, follow: false},
  icons: {icon: {url: '/icon.svg', type: 'image/svg+xml'}},
};
export default function RootLayout({children}:{children:React.ReactNode}) {
  return <html lang="zh-CN" suppressHydrationWarning className={cn('font-sans', inter.variable)}>
    <body><ThemeProvider attribute="class" defaultTheme="system"><TooltipProvider>{children}<Toaster position="top-right" /></TooltipProvider></ThemeProvider></body>
  </html>;
}
