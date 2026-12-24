'use client';

import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { CheckIcon, Languages, SunMoon } from 'lucide-react';
import { useTheme } from 'next-themes';
import { Button, buttonVariants } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuRadioGroup, DropdownMenuRadioItem } from '@/components/ui/dropdown-menu';
import {languages, pagePath, repositoryUrl, sitePages, type Language, type SitePage} from '@/lib/site-pages';

export function SiteHeader({page, language}: {page: SitePage; language: Language}) {
  const {theme, setTheme} = useTheme();
  const english = language === 'en';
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
        <h1 className="min-w-0 text-sm leading-tight font-medium sm:text-base">{sitePages[page][language].heading}</h1>
        <div className="ml-auto flex shrink-0 items-center gap-1">
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={languageLabel} title={languageLabel} />}><Languages /></DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {languages.map(locale => <DropdownMenuItem key={locale} nativeButton={false} render={
                <a href={pagePath(page, locale)} hrefLang={locale} lang={locale} aria-current={locale === language ? 'page' : undefined} />
              }>
                {locale === 'en' ? 'English' : '简体中文'}
                {locale === language && <CheckIcon className="ml-auto" aria-hidden="true" />}
              </DropdownMenuItem>)}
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
          <a
            className={buttonVariants({variant: 'ghost', size: 'icon-sm'})}
            href={repositoryUrl}
            aria-label="GitHub"
            title="GitHub"
            target="_blank"
            rel="noopener noreferrer"
          >
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 .75a11.25 11.25 0 0 0-3.56 21.92c.56.1.77-.24.77-.54v-2.1c-3.13.68-3.79-1.33-3.79-1.33-.51-1.3-1.25-1.65-1.25-1.65-1.03-.7.08-.69.08-.69 1.13.08 1.72 1.16 1.72 1.16 1 1.72 2.64 1.22 3.28.93.1-.73.39-1.22.71-1.5-2.5-.28-5.13-1.25-5.13-5.56 0-1.23.44-2.23 1.16-3.02-.12-.28-.5-1.43.11-2.98 0 0 .95-.3 3.1 1.15a10.8 10.8 0 0 1 5.62 0c2.15-1.45 3.09-1.15 3.09-1.15.61 1.55.23 2.7.11 2.98.72.79 1.16 1.79 1.16 3.02 0 4.32-2.63 5.27-5.14 5.55.4.35.76 1.04.76 2.09v3.1c0 .3.2.65.77.54A11.25 11.25 0 0 0 12 .75Z" />
            </svg>
          </a>
        </div>
      </div>
    </header>
  )
}
