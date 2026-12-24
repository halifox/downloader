'use client';

import type {ReactNode} from 'react';
import {Sidebar, SidebarContent, SidebarGroup, SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger} from '@/components/ui/sidebar';
import {downloadPlatforms} from '@/lib/download-platforms';

export function DownloaderLayout({active, children}: {active: string; children: ReactNode}) {
 const entries = [
  {id: 'x', label: 'X 下载器', href: '/'},
  ...Object.entries(downloadPlatforms).map(([id, {label}]) => ({id, label, href: '/download/' + id})),
 ];
 const title = entries.find(entry => entry.id === active)?.label ?? '下载器';

 return <SidebarProvider>
  <Sidebar variant="inset">
   <SidebarHeader className="px-4 py-3 font-semibold">Media Downloader</SidebarHeader>
   <SidebarContent>
    <SidebarGroup>
     <nav aria-label="平台下载器">
      <SidebarMenu>
       {entries.map(({id, label, href}) => <SidebarMenuItem key={id}>
        <SidebarMenuButton isActive={id === active} render={<a href={href} aria-current={id === active ? 'page' : undefined} />}>
         {label}
        </SidebarMenuButton>
       </SidebarMenuItem>)}
      </SidebarMenu>
     </nav>
    </SidebarGroup>
   </SidebarContent>
  </Sidebar>
  <SidebarInset>
   <header className="flex h-12 items-center gap-2 border-b px-4">
    <SidebarTrigger aria-label="切换侧栏" />
    <span className="text-sm font-medium">{active === 'x' ? 'X 时间线' : title}</span>
   </header>
   <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-5 py-10">{children}</div>
  </SidebarInset>
 </SidebarProvider>;
}
