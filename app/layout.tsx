import type {Metadata} from 'next';
import './globals.css';
import { Inter } from "next/font/google";
import { cn } from "cn";
import { TooltipProvider } from "@/components/ui/tooltip";

const inter = Inter({subsets:['latin'],variable:'--font-sans'});

export const metadata:Metadata={title:'Media Downloader',description:'私有 X 帖子时间线浏览器',robots:{index:false,follow:false}};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="zh-CN" className={cn("font-sans", inter.variable)}><body><TooltipProvider>{children}</TooltipProvider></body></html>;}
