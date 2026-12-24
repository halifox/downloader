'use client';

import {useEffect, useState, type ReactNode} from 'react';
import Link from 'next/link';
import {CameraIcon, HomeIcon} from 'lucide-react';
import {SiteHeader} from '@/components/site-header';
import {Sidebar, SidebarContent, SidebarGroup, SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider} from '@/components/ui/sidebar';

const twitterTitle = 'Twitter Video Downloader (X Downloader)';
const instagramTitle = 'Instagram Video Downloader';
type Translate = (chinese: string, english: string) => string;

export function useDownloaderLanguage() {
  const [english, setEnglish] = useState(false);
  const t: Translate = (chinese, translation) => english ? translation : chinese;

  useEffect(() => {
    try { setEnglish(localStorage.getItem('x-downloader-language') === 'en'); } catch { /* Storage is optional. */ }
  }, []);

  useEffect(() => {
    document.documentElement.lang = english ? 'en' : 'zh-CN';
  }, [english]);

  function changeLanguage(next: boolean) {
    setEnglish(next);
    try { localStorage.setItem('x-downloader-language', next ? 'en' : 'zh-CN'); } catch { /* Storage is optional. */ }
  }
  return {english, t, changeLanguage};
}

export function DownloaderShell({page, language, children}: {
  page: 'home' | 'twitter' | 'instagram';
  language: ReturnType<typeof useDownloaderLanguage>;
  children: ReactNode;
}) {
  const {english, t, changeLanguage} = language;
  const home = page === 'home';
  return <SidebarProvider style={{'--sidebar-width': 'calc(var(--spacing) * 72)', '--header-height': 'calc(var(--spacing) * 12)'} as React.CSSProperties}>
    <Sidebar variant="inset">
      <SidebarHeader className="flex-row items-center gap-2 px-4 py-3 font-semibold">
        <img src="/icon.svg" width={24} height={24} alt="" />
        {t('哈狸下载站', 'HaliDownloader')}
      </SidebarHeader>
      <SidebarContent><SidebarGroup><SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton isActive={home} render={<Link href="/" aria-current={home ? 'page' : undefined} />}>
          <HomeIcon aria-hidden="true" />{t('首页', 'Home')}
        </SidebarMenuButton>
      </SidebarMenuItem>
      <SidebarMenuItem>
        <SidebarMenuButton className="h-auto min-h-8" isActive={page === 'twitter'} render={<Link href="/twitter" aria-current={page === 'twitter' ? 'page' : undefined} />}>
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M23 3a10.9 10.9 0 0 1-3.14 1.53 4.48 4.48 0 0 0-7.86 3v1A10.66 10.66 0 0 1 3 4s-4 9 5 13a11.64 11.64 0 0 1-7 2c9 5 20 0 20-11.5a4.5 4.5 0 0 0-.08-.83A7.72 7.72 0 0 0 23 3Z" />
          </svg>
          <span className="whitespace-normal" lang="en">{twitterTitle}</span>
        </SidebarMenuButton>
      </SidebarMenuItem>
      <SidebarMenuItem>
        <SidebarMenuButton className="h-auto min-h-8" isActive={page === 'instagram'} render={<Link href="/instagram" aria-current={page === 'instagram' ? 'page' : undefined} />}>
          <CameraIcon aria-hidden="true" />
          <span className="whitespace-normal" lang="en">{instagramTitle}</span>
        </SidebarMenuButton>
      </SidebarMenuItem></SidebarMenu></SidebarGroup></SidebarContent>
    </Sidebar>
    <SidebarInset className="min-w-0">
      <SiteHeader title={home ? t('首页', 'Home') : page === 'twitter' ? twitterTitle : instagramTitle} english={english} onLanguageChange={changeLanguage} />
      {children}
    </SidebarInset>
  </SidebarProvider>;
}
