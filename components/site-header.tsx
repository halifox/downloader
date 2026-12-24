'use client';

import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { Languages, SunMoon } from 'lucide-react';
import { useTheme } from 'next-themes';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem } from '@/components/ui/dropdown-menu';

export function SiteHeader({english, onLanguageChange}: {
  english: boolean;
  onLanguageChange: (english: boolean) => void;
}) {
  const {theme, setTheme} = useTheme();
  const languageLabel = english ? 'Language' : '语言';
  const themeLabel = english ? 'Theme' : '主题';
  return (
    <header className="flex h-(--header-height) shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-(--header-height)">
      <div className="flex w-full items-center gap-1 px-4 lg:gap-2 lg:px-6">
        <SidebarTrigger className="-ml-1" />
        <Separator
          orientation="vertical"
          className="mx-2 h-4 data-vertical:self-auto"
        />
        <span className="min-w-0 truncate text-base font-medium">Twitter Video Downloader (X Downloader)</span>
        <div className="ml-auto flex shrink-0 items-center gap-1">
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={languageLabel} title={languageLabel} />}><Languages /></DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuRadioGroup value={english ? 'en' : 'zh-CN'} onValueChange={value => onLanguageChange(value === 'en')}>
                <DropdownMenuRadioItem value="zh-CN" lang="zh-CN">简体中文</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="en" lang="en">English</DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={themeLabel} title={themeLabel} />}><SunMoon /></DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuRadioGroup value={theme ?? 'system'} onValueChange={setTheme}>
                <DropdownMenuRadioItem value="light">{english ? 'Light' : '浅色'}</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="dark">{english ? 'Dark' : '深色'}</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="system">{english ? 'System' : '跟随系统'}</DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  )
}
