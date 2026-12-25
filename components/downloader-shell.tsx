'use client';

import type {ReactNode} from 'react';
import Link from 'next/link';
import {CameraIcon, HomeIcon, PlayIcon, VideoIcon} from 'lucide-react';
import {SiteHeader} from '@/components/site-header';
import {Sidebar, SidebarContent, SidebarGroup, SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider} from '@/components/ui/sidebar';
import {brand, pagePath, sitePages, type Language, type SitePage} from '@/lib/site-pages';

export function DownloaderShell({page, language, children}: {
  page: SitePage;
  language: Language;
  children: ReactNode;
}) {
  const home = page === 'home';
  return <SidebarProvider style={{'--sidebar-width': 'calc(var(--spacing) * 72)', '--header-height': 'calc(var(--spacing) * 12)'} as React.CSSProperties}>
    <Sidebar variant="inset">
      <SidebarHeader className="flex-row items-center gap-2 px-4 py-3 font-semibold">
        <img src="/icon.svg" width={24} height={24} alt="" />
        {brand[language]}
      </SidebarHeader>
      <SidebarContent><SidebarGroup><SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton isActive={home} render={<Link href={pagePath('home', language)} aria-current={home ? 'page' : undefined} />}>
          <HomeIcon aria-hidden="true" />{language === 'en' ? 'Home' : '首页'}
        </SidebarMenuButton>
      </SidebarMenuItem>
      <SidebarMenuItem>
        <SidebarMenuButton className="h-auto min-h-8" isActive={page === 'twitter'} render={<Link href={pagePath('twitter', language)} aria-current={page === 'twitter' ? 'page' : undefined} />}>
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M23 3a10.9 10.9 0 0 1-3.14 1.53 4.48 4.48 0 0 0-7.86 3v1A10.66 10.66 0 0 1 3 4s-4 9 5 13a11.64 11.64 0 0 1-7 2c9 5 20 0 20-11.5a4.5 4.5 0 0 0-.08-.83A7.72 7.72 0 0 0 23 3Z" />
          </svg>
          <span className="whitespace-normal">{sitePages.twitter[language].heading}</span>
        </SidebarMenuButton>
      </SidebarMenuItem>
      <SidebarMenuItem>
        <SidebarMenuButton className="h-auto min-h-8" isActive={page === 'instagram'} render={<Link href={pagePath('instagram', language)} aria-current={page === 'instagram' ? 'page' : undefined} />}>
          <CameraIcon aria-hidden="true" />
          <span className="whitespace-normal">{sitePages.instagram[language].heading}</span>
        </SidebarMenuButton>
      </SidebarMenuItem>
      <SidebarMenuItem>
        <SidebarMenuButton className="h-auto min-h-8" isActive={page === 'tiktok'} render={<Link href={pagePath('tiktok', language)} aria-current={page === 'tiktok' ? 'page' : undefined} />}>
          <PlayIcon aria-hidden="true" />
          <span className="whitespace-normal">{sitePages.tiktok[language].heading}</span>
        </SidebarMenuButton>
      </SidebarMenuItem>
      <SidebarMenuItem>
        <SidebarMenuButton className="h-auto min-h-8" isActive={page === 'facebook'} render={<Link href={pagePath('facebook', language)} aria-current={page === 'facebook' ? 'page' : undefined} />}>
          <VideoIcon aria-hidden="true" />
          <span className="whitespace-normal">{sitePages.facebook[language].heading}</span>
        </SidebarMenuButton>
      </SidebarMenuItem></SidebarMenu></SidebarGroup></SidebarContent>
    </Sidebar>
    <SidebarInset className="min-w-0">
      <SiteHeader page={page} language={language} />
      {children}
    </SidebarInset>
  </SidebarProvider>;
}
