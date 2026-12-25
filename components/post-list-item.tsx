'use client';

import {Button} from '@/components/ui/button';
import {DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger} from '@/components/ui/dropdown-menu';
import {Avatar, AvatarFallback, AvatarImage} from '@/components/ui/avatar';
import {Collapsible, CollapsibleContent, CollapsibleTrigger} from '@/components/ui/collapsible';
import {Checkbox} from '@/components/ui/checkbox';
import {mediaPreviewUrl} from '@/lib/media-preview';

import type {Post} from '@/lib/timeline';
import type {ReactNode} from 'react';
import {LoaderCircleIcon} from 'lucide-react';

export function PostListItem({platform = "x", post, checked, onCheckedChange, english, t, download, busy, preparing, expanded, onExpandedChange, renderVideo}: {
  platform?: "x" | "instagram" | "tiktok" | "facebook"; post: Post; checked: boolean; onCheckedChange: (checked: boolean) => void; english: boolean; t: Translate;
  download: (url: string, name: string, source: string) => void; busy: boolean; preparing: boolean;
  expanded: boolean; onExpandedChange: (open: boolean) => void;
  renderVideo?: (video: Post['videos'][number]) => ReactNode;
}) {
  const photos = post.photos ?? [];
  return <li className="flex items-start gap-3 py-3">
    <Checkbox className="mt-2" checked={checked} disabled={!photos.length && !post.videos.some(video => video.variants.length)}
      aria-label={t('选择帖子 ', 'Select post ') + post.id} onCheckedChange={onCheckedChange} />
    <Avatar>
      {post.avatar && <AvatarImage src={post.avatar} alt="" />}
      <AvatarFallback>{(post.displayName || post.author  || platform).slice(0, 1).toUpperCase()}</AvatarFallback>
    </Avatar>
    <Collapsible open={expanded} onOpenChange={onExpandedChange} className="min-w-0 flex-1">
      <div className="flex items-start gap-2 sm:flex-wrap sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1 sm:flex sm:flex-initial sm:flex-wrap sm:items-baseline sm:gap-x-2">
          <div className="flex h-7 min-w-0 items-center gap-x-2 sm:contents">
            <span className="min-w-0 shrink-0 max-w-full truncate font-medium sm:shrink sm:whitespace-normal sm:wrap-anywhere">{post.displayName || post.author || t('帖子', 'Post')}</span>
            {post.author && <span className="min-w-0 truncate text-muted-foreground sm:whitespace-normal sm:wrap-anywhere">@{post.author}</span>}
          </div>
          {post.date && <time dateTime={new Date(post.date).toISOString()} className="block text-muted-foreground">{new Date(post.date).toLocaleString(english ? 'en' : 'zh-CN')}</time>}
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-2">
        <DropdownMenu>
          <DropdownMenuTrigger disabled={busy || (!photos.length && !post.videos.some(video => video.variants.length))}
            render={<Button type="button" size="sm" aria-busy={preparing} />}>
            {preparing ? <><LoaderCircleIcon className="animate-spin" aria-hidden="true" />{t('准备中…', 'Preparing…')}</> : t('下载', 'Download')}
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {post.videos.map((video, index) => video.variants.length > 0 && <DropdownMenuGroup key={index}>
              {post.videos.length > 1 && <DropdownMenuLabel>{t('视频', 'Video')} {index + 1}</DropdownMenuLabel>}
              {video.variants.map((variant, qualityIndex) => <DropdownMenuItem key={variant.url}
                onClick={() => download(variant.url, platform + '-' + post.id + '-' + (index + 1) + '-' + (qualityIndex + 1) + '.mp4', post.id)}>
                {variant.quality}
              </DropdownMenuItem>)}
            </DropdownMenuGroup>)}
            {photos.length > 0 && <DropdownMenuGroup>
              {photos.map((photo, index) => <DropdownMenuItem key={photo.url}
                onClick={() => download(photo.url, platform + '-' + post.id + '-photo-' + (index + 1), post.id)}>
                {t('图片', 'Photo')} {index + 1}
              </DropdownMenuItem>)}
            </DropdownMenuGroup>}
          </DropdownMenuContent>
        </DropdownMenu>
        </div>
      </div>
      <div className={expanded ? 'block' : 'flex items-baseline gap-2'}>
        {!expanded && <p className="min-w-0 truncate">{post.text}</p>}
        <CollapsibleContent>
          <p className="whitespace-pre-wrap wrap-anywhere">{post.text}</p>
        </CollapsibleContent>
        <CollapsibleTrigger render={<Button type="button" size="sm" variant="link" className="h-auto shrink-0 cursor-pointer p-0 text-sidebar-primary" />}>
          {expanded ? t('收起', 'Show less') : t('展开', 'Show more')}
        </CollapsibleTrigger>
      </div>
          {expanded && photos.length > 0 && <div className="mt-3 flex gap-3 overflow-x-auto">
            {photos.map((photo, index) => <div key={photo.url} className={photos.length === 1 ? 'w-full' : 'w-64 max-w-full shrink-0'}>
              <div className="relative aspect-video max-h-80 overflow-hidden rounded-lg bg-muted">
                <img src={photo.url} loading="lazy" decoding="async" alt={photo.alt || t('帖子图片 ', 'Post photo ') + (index + 1)}
                  className="absolute inset-0 size-full object-contain" />
              </div>
            </div>)}
          </div>}
          {expanded && post.videos.length > 0 && <div className="mt-3 flex gap-3 overflow-x-auto">
            {post.videos.map((video, index) => <div key={index} className={post.videos.length === 1 ? 'w-full' : 'w-64 max-w-full shrink-0'}>
              {renderVideo ? renderVideo(video) : <div className="relative aspect-video max-h-80 overflow-hidden rounded-lg bg-muted">
                {video.url ? <video controls playsInline preload="none" src={mediaPreviewUrl(platform, video.url)} poster={video.poster || undefined}
                  aria-label={t('视频 ', 'Video ') + (index + 1)} className="absolute inset-0 size-full object-contain" />
                  : <p className="p-3 text-muted-foreground">{t('视频暂不可用', 'Video unavailable')}</p>}
              </div>}
            </div>)}
          </div>}
    </Collapsible>
  </li>;
}

type Translate = (chinese: string, english: string) => string;


