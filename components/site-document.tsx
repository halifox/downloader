import '@/app/globals.css';
import { Inter } from "next/font/google";
import { cn } from "cn";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from 'next-themes';
import { Toaster } from '@/components/ui/sonner';
import type {Language} from '@/lib/site-pages';

const inter = Inter({subsets:['latin'],variable:'--font-sans'});

export function SiteDocument({children, language}: {children: React.ReactNode; language: Language}) {
  return <html lang={language} suppressHydrationWarning className={cn('font-sans', inter.variable)}>
    <body><ThemeProvider attribute="class" defaultTheme="system"><TooltipProvider>{children}<Toaster position="top-right" /></TooltipProvider></ThemeProvider></body>
  </html>;
}
