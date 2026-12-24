'use client';

import {useEffect, useRef, useState, type FormEvent} from 'react';
import {Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle} from '@/components/ui/dialog';
import {Button} from '@/components/ui/button';
import {DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger} from '@/components/ui/dropdown-menu';
import {Card, CardContent, CardFooter, CardHeader, CardTitle} from '@/components/ui/card';
import {Avatar, AvatarFallback, AvatarImage} from '@/components/ui/avatar';
import {Collapsible, CollapsibleContent, CollapsibleTrigger} from '@/components/ui/collapsible';
import {Checkbox} from '@/components/ui/checkbox';
import {Field, FieldGroup, FieldLabel} from '@/components/ui/field';
import {InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput} from '@/components/ui/input-group';
import {toast} from 'sonner';
import {DownloaderGuide} from '@/components/downloader-guide';
import {SiteHeader} from '@/components/site-header';
import {Sidebar, SidebarContent, SidebarGroup, SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider} from '@/components/ui/sidebar';
import {ClipboardPasteIcon, EyeIcon, EyeOffIcon, LoaderCircleIcon} from 'lucide-react';
import {parsePost, parseTimeline, type Post} from '@/lib/timeline';
import {parseTarget, type Target} from '@/lib/x-target';
import {playbackUrl} from '@/lib/x-playback';

type Session = {authToken: string; csrf: string};
const emptySession = {authToken: '', csrf: ''};
const storagePrefix = 'x_downloader:session:';
const cookieStorageKey = 'x_downloader:cookies';

function PostListItem({post, checked, onCheckedChange, english, t, download, busy, preparing, expanded, onExpandedChange}: {
  post: Post; checked: boolean; onCheckedChange: (checked: boolean) => void; english: boolean; t: Translate;
  download: (url: string, name: string, source: string) => void; busy: boolean; preparing: boolean;
  expanded: boolean; onExpandedChange: (open: boolean) => void;
}) {
  const photos = post.photos ?? [];
  return <li className="flex items-start gap-3 py-3">
    <Checkbox className="mt-2" checked={checked} disabled={!photos.length && !post.videos.some(video => video.url)}
      aria-label={t('选择帖子 ', 'Select post ') + post.id} onCheckedChange={onCheckedChange} />
    <Avatar>
      {post.avatar && <AvatarImage src={post.avatar} alt="" />}
      <AvatarFallback>{(post.displayName || post.author || 'X').slice(0, 1).toUpperCase()}</AvatarFallback>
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
                onClick={() => download(variant.url, 'x-' + post.id + '-' + (index + 1) + '-' + (qualityIndex + 1) + '.mp4', post.id)}>
                {variant.quality}
              </DropdownMenuItem>)}
            </DropdownMenuGroup>)}
            {photos.length > 0 && <DropdownMenuGroup>
              {photos.map((photo, index) => <DropdownMenuItem key={photo.url}
                onClick={() => download(photo.url, 'x-' + post.id + '-photo-' + (index + 1), post.id)}>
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
              <div className="relative aspect-video max-h-80 overflow-hidden rounded-lg bg-muted">
                {video.url ? <video controls playsInline preload="none" src={playbackUrl(video.url)} poster={video.poster || undefined}
                  aria-label={t('视频 ', 'Video ') + (index + 1)} className="absolute inset-0 size-full object-contain" />
                  : <p className="p-3 text-muted-foreground">{t('视频暂不可用', 'Video unavailable')}</p>}
              </div>
            </div>)}
          </div>}
    </Collapsible>
  </li>;
}

type Translate = (chinese: string, english: string) => string;
const twitterTitle = 'Twitter Video Downloader (X Downloader)';

export default function TwitterDownloader() {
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
  const [value, setValue] = useState('');
  const searchInput = useRef<HTMLInputElement>(null);
  const [session, setSession] = useState<Session>(emptySession);
  const [cookieOpen, setCookieOpen] = useState(false);
  const [visibleCookies, setVisibleCookies] = useState({authToken: false, csrf: false});
  const [draft, setDraft] = useState<Session>(emptySession);
  const [posts, setPosts] = useState<Post[]>([]);
  const [next, setNext] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [progress, setProgress] = useState<{source: string; current: number; total: number}>();
  const downloading = useRef(false);
  const busy = Boolean(progress);
  const [selected, setSelected] = useState(new Set<string>());
  const [expandedPosts, setExpandedPosts] = useState(new Set<string>());
  const active = useRef<Target | null>(null);
  const seen = useRef(new Set<string>());
  const target = parseTarget(value);

  useEffect(() => {
    try {
      const persisted = localStorage.getItem(cookieStorageKey);
      if (persisted !== null) {
        const saved = JSON.parse(persisted);
        if (typeof saved?.authToken === 'string' && typeof saved?.csrf === 'string') setSession(saved);
        return;
      }
      const previous = {authToken: sessionStorage.getItem(storagePrefix + 'authToken') ?? '', csrf: sessionStorage.getItem(storagePrefix + 'csrf') ?? ''};
      setSession(previous);
      if (previous.authToken || previous.csrf) {
        localStorage.setItem(cookieStorageKey, JSON.stringify(previous));
        sessionStorage.removeItem(storagePrefix + 'authToken');
        sessionStorage.removeItem(storagePrefix + 'csrf');
      }
    } catch { /* The form also works without storage. */ }
  }, []);

  function openCookies() {
    setDraft(session);
    setVisibleCookies({authToken: false, csrf: false});
    setCookieOpen(true);
  }

  function saveCookies(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const saved = {authToken: draft.authToken.trim(), csrf: draft.csrf.trim()};
    try {
      localStorage.setItem(cookieStorageKey, JSON.stringify(saved));
    } catch {
      toast.error(t('浏览器无法持久保存 Cookie，本次填写仅在当前页面生效。', 'The browser could not save the cookies. They are available on this page until it closes or reloads.'));
    }
    setSession(saved);
    setCookieOpen(false);
  }

  async function load(query: Target, cursor = '') {
    setLoading(true);
    try {
      const response = await fetch('/api/posts', {
        method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({...session, ...(query.kind === 'post' ? {postId: query.id} : {username: query.username}), cursor}),
      });
      const data = await response.json() as {error?: string; data?: Record<string, any>};
      if (!response.ok) throw new Error(data.error || t("读取失败。", "Could not load results."));
      const result = query.kind === 'post'
        ? (() => {
          const post = parsePost(data.data?.tweetResult?.result ?? data.data?.tweet_result?.result);
          if (!post || post.id !== query.id) throw new Error(t('找不到可读取的公开帖子。', 'Could not find a readable public post.'));
          return {posts: [post], next: ''};
        })()
        : parseTimeline(data, cursor, query.username);
      if (!cursor) {
        active.current = query;
        seen.current.clear();
        setSelected(new Set());
        setExpandedPosts(new Set(query.kind === 'post' ? result.posts.map(post => post.id) : []));
      }
      setPosts(previous => [...new Map([...(cursor ? previous : []), ...result.posts].map(post => [post.id, post])).values()]);
      if (cursor) seen.current.add(cursor);
      const nextCursor = result.next;
      setNext(seen.current.has(nextCursor) ? '' : nextCursor);
      setDone(true);
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : t("读取失败。", "Could not load results."));
    } finally {
      setLoading(false);
    }
  }

  async function pasteSearch() {
    try {
      const pasted = (await navigator.clipboard.readText()).trim();
      if (pasted) setValue(pasted.slice(0, 2048));
      else toast.error(t('剪贴板没有可粘贴的文字。', 'There is no text to paste.'));
    } catch {
      toast.error(t('无法读取剪贴板，请长按输入框手动粘贴。', 'Could not read the clipboard. Touch and hold the input to paste manually.'));
      searchInput.current?.focus();
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    if (!target) { toast.error(t("请输入 X 帖子链接、用户主页链接或用户名。", "Enter an X post URL, profile URL, or username.")); return; }
    if (!session.authToken || !session.csrf) { openCookies(); return; }
    void load(target);
  }

  async function downloadFiles(files: {url: string; name: string}[], source: string) {
    if (downloading.current || !files.length) return;
    downloading.current = true;
    let completed = 0;
    for (const [index, {url, name}] of files.entries()) {
      setProgress({source, current: index + 1, total: files.length});
      try {
        const response = await fetch('/api/download', {method: 'POST', body: new URLSearchParams({platform: 'x', url})});
        if (!response.ok) continue;
        const objectUrl = URL.createObjectURL(await response.blob());
        const link = document.createElement('a');
        link.href = objectUrl;
        const extension = response.headers.get('content-disposition')?.match(/\.(jpg|png|webp|gif|avif)"$/i)?.[1];
        link.download = extension ? name + '.' + extension : name;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(objectUrl), 30_000);
        completed += 1;
      } catch { /* Keep processing the remaining files. */ }
    }
    if (completed < files.length) toast.error(t('下载失败，请重试。', 'Download failed. Try again.'));
    downloading.current = false;
    setProgress(undefined);
  }

  function downloadPosts(items: Post[]) {
    const files = items.flatMap(post => [
      ...post.videos.flatMap((video, index) => video.url ? [{url: video.url, name: 'x-' + post.id + '-' + (index + 1) + '.mp4'}] : []),
      ...(post.photos ?? []).map((photo, index) => ({url: photo.url, name: 'x-' + post.id + '-photo-' + (index + 1)})),
    ]);
    void downloadFiles(files, 'batch');
  }

  const available = posts.filter(post => post.photos?.length || post.videos.some(video => video.url));
  const allExpanded = posts.length > 0 && posts.every(post => expandedPosts.has(post.id));
  const download = (url: string, name: string, source = name) => void downloadFiles([{url, name}], source);

  return <SidebarProvider style={{'--sidebar-width': 'calc(var(--spacing) * 72)', '--header-height': 'calc(var(--spacing) * 12)'} as React.CSSProperties}>
    <Sidebar variant="inset">
      <SidebarHeader className="flex-row items-center gap-2 px-4 py-3 font-semibold">
        <img src="/icon.svg" width={24} height={24} alt="" />
        {t('哈狸下载站', 'HaliDownloader')}
      </SidebarHeader>
      <SidebarContent><SidebarGroup><SidebarMenu><SidebarMenuItem>
        <SidebarMenuButton className="h-auto min-h-8" isActive render={<a href="/twitter" aria-current="page" />}>
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M23 3a10.9 10.9 0 0 1-3.14 1.53 4.48 4.48 0 0 0-7.86 3v1A10.66 10.66 0 0 1 3 4s-4 9 5 13a11.64 11.64 0 0 1-7 2c9 5 20 0 20-11.5a4.5 4.5 0 0 0-.08-.83A7.72 7.72 0 0 0 23 3Z" />
          </svg>
          <span className="whitespace-normal" lang="en">{twitterTitle}</span>
        </SidebarMenuButton>
      </SidebarMenuItem></SidebarMenu></SidebarGroup></SidebarContent>
    </Sidebar>
    <SidebarInset className="min-w-0">
      <SiteHeader title={twitterTitle} english={english} onLanguageChange={changeLanguage} />
      <div className="@container/main flex flex-1 flex-col">
      <div className="mx-auto grid w-full max-w-7xl items-start gap-4 px-4 py-4 md:gap-6 md:py-6 lg:px-6 @min-[56rem]/main:grid-cols-[minmax(0,1fr)_20rem]">
    <div className="flex min-w-0 flex-col gap-4">
    <Card className="mx-auto w-full max-w-5xl">
      <CardContent>
        <form onSubmit={submit}>
          <FieldGroup><Field>
            <FieldLabel htmlFor="target" className="sr-only">{t("X 链接或用户名", "X link or username")}</FieldLabel>
            <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
              <InputGroup className="basis-full sm:min-w-0 sm:flex-1">
                <InputGroupInput id="target" ref={searchInput} className="min-w-0" placeholder={t('粘贴帖子或主页链接，或输入 @用户名', 'Paste a post or profile link, or enter @username')} value={value} onChange={event => setValue(event.target.value)}
                  maxLength={2048} autoComplete="off" spellCheck={false} required disabled={loading} />
                <InputGroupAddon align="inline-end">
                  <InputGroupButton type="button" size="icon-xs" aria-label={t('粘贴', 'Paste')} title={t('粘贴', 'Paste')} disabled={loading} onClick={pasteSearch}>
                    <ClipboardPasteIcon aria-hidden="true" />
                  </InputGroupButton>
                </InputGroupAddon>
              </InputGroup>
              <Button type="submit" className="w-28 shrink-0" disabled={loading}>{loading ? t("正在读取…", "Loading…") : target?.kind === 'user' ? t("查看帖子", "View posts") : t("查询视频", "Find videos")}</Button>
              <Button type="button" variant="outline" className="shrink-0" aria-haspopup="dialog" onClick={openCookies}>{t("Cookie 设置", "Cookie settings")}</Button>
            </div>
          </Field></FieldGroup>
        </form>
      </CardContent>
    </Card>

    {done && <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Checkbox aria-label={t('全选可下载帖子', 'Select all downloadable posts')}
              disabled={!available.length} checked={available.length > 0 && selected.size === available.length}
              indeterminate={selected.size > 0 && selected.size < available.length}
              onCheckedChange={checked => setSelected(new Set(checked ? available.map(post => post.id) : []))} />
            <CardTitle>{t('帖子', 'Posts')}</CardTitle>
          </div>
          <div className="flex flex-wrap items-center gap-2">
          <Button type="button" size="sm" variant="outline" disabled={!posts.length || allExpanded}
            onClick={() => setExpandedPosts(new Set(posts.map(post => post.id)))}>
            {t('全部展开', 'Expand all')}
          </Button>
          <Button type="button" size="sm" variant="outline" disabled={expandedPosts.size === 0}
            onClick={() => setExpandedPosts(new Set())}>
            {t('全部折叠', 'Collapse all')}
          </Button>
          <Button type="button" size="sm" disabled={busy || selected.size === 0} aria-busy={progress?.source === 'batch'}
            onClick={() => downloadPosts(available.filter(post => selected.has(post.id)))}>
            {progress?.source === 'batch' ? <><LoaderCircleIcon className="animate-spin" aria-hidden="true" />{t('准备中', 'Preparing')} {progress.current} / {progress.total}</> : selected.size > 0
              ? t(`批量下载（${selected.size} 条）`, `Download selected (${selected.size})`)
              : t('批量下载', 'Batch download')}
          </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <ul className="divide-y divide-border">
          {posts.map(post => <PostListItem key={post.id} post={post} checked={selected.has(post.id)} english={english} t={t}
            expanded={expandedPosts.has(post.id)}
            onExpandedChange={open => setExpandedPosts(previous => {
              const updated = new Set(previous);
              if (open) updated.add(post.id);
              else updated.delete(post.id);
              return updated;
            })}
            download={download} busy={busy} preparing={progress?.source === post.id}
            onCheckedChange={checked => setSelected(previous => {
              const updated = new Set(previous);
              if (checked) updated.add(post.id);
              else updated.delete(post.id);
              return updated;
            })} />)}
          {!posts.length && <li>{t('没有找到帖子。', 'No posts found.')}</li>}
        </ul>
      </CardContent>
      <CardFooter className="min-h-16">
        {next ? <Button variant="outline" className="w-28" disabled={loading} onClick={() => { if (active.current) void load(active.current, next); }}>{loading ? t("正在读取…", "Loading…") : t("加载更多", "Load more")}</Button>
          : <p className="text-sm text-muted-foreground">{t("帖子已经全部加载完毕", "All posts have been loaded.")}</p>}
      </CardFooter>
    </Card>}
    </div>
    <DownloaderGuide english={english} />

    <Dialog open={cookieOpen} onOpenChange={setCookieOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("X Cookie 设置", "X Cookie settings")}</DialogTitle>
          <DialogDescription>{t("登录 x.com 后，打开开发者工具 → Application → Storage → Cookies → https://x.com，复制 auth_token 和 ct0 的 Value。", "Sign in to x.com. In Developer Tools, open Application → Storage → Cookies → https://x.com and copy the values of auth_token and ct0.")}</DialogDescription>
        </DialogHeader>
        <form id="x-cookie-form" onSubmit={saveCookies} autoComplete="off">
          <FieldGroup>{(['authToken', 'csrf'] as const).map(key => {
            const label = key === 'authToken' ? 'auth_token' : 'ct0';
            const visible = visibleCookies[key];
            const toggleLabel = visible ? t('隐藏', 'Hide') : t('显示', 'Show');
            return <Field key={key}>
              <FieldLabel htmlFor={key}>{label}</FieldLabel>
              <InputGroup>
                <InputGroupInput id={key} type={visible ? 'text' : 'password'} autoComplete="off" autoCapitalize="none" spellCheck={false}
                  maxLength={512} value={draft[key]} onChange={event => setDraft({...draft, [key]: event.target.value})} />
                <InputGroupAddon align="inline-end">
                  <InputGroupButton type="button" size="icon-xs" aria-controls={key} aria-label={toggleLabel + ' ' + label}
                    onClick={() => setVisibleCookies(previous => ({...previous, [key]: !previous[key]}))}>
                    {visible ? <EyeOffIcon aria-hidden="true" /> : <EyeIcon aria-hidden="true" />}
                  </InputGroupButton>
                </InputGroupAddon>
              </InputGroup>
            </Field>;
          })}</FieldGroup>
        </form>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" type="button" />}>{t("取消", "Cancel")}</DialogClose>
          <Button type="submit" form="x-cookie-form">{t("保存", "Save")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>


      </div>
      </div>
    </SidebarInset>
  </SidebarProvider>;
}
