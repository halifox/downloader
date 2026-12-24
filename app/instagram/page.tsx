'use client';

import {useRef, useState, type FormEvent} from 'react';
import {ClipboardPasteIcon, LoaderCircleIcon} from 'lucide-react';
import {toast} from 'sonner';
import {DownloaderShell, useDownloaderLanguage} from '@/components/downloader-shell';
import {PostListItem} from '@/components/post-list-item';
import {Button} from '@/components/ui/button';
import {Card, CardContent, CardHeader, CardTitle} from '@/components/ui/card';
import {InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput} from '@/components/ui/input-group';
import {instagramTarget} from '@/lib/instagram-target';
import {parseInstagramPost} from '@/lib/instagram-post';
import type {Post} from '@/lib/timeline';

export default function InstagramDownloader() {
  const language = useDownloaderLanguage();
  const {english, t} = language;
  const [value, setValue] = useState('');
  const [post, setPost] = useState<Post>();
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState(true);
  const [selected, setSelected] = useState(false);
  const [progress, setProgress] = useState<{batch: boolean; current: number; total: number}>();
  const querying = useRef(false);
  const downloading = useRef(false);
  const input = useRef<HTMLInputElement>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (querying.current || downloading.current) return;
    const target = instagramTarget(value);
    if (!target) {
      toast.error(t('请输入 Instagram Reel 或帖子链接。', 'Enter an Instagram Reel or post URL.'));
      return;
    }
    querying.current = true;
    setLoading(true);
    try {
      const response = await fetch('/api/instagram/post?' + new URLSearchParams(target));
      if (response.status === 401 || response.status === 403) {
        toast.error(t('Instagram 要求登录或拒绝了访问。', 'Instagram requires login or denied access.'));
        return;
      }
      if (response.status === 429) {
        toast.error(t('Instagram 暂时限流，请稍后重试。', 'Instagram is rate-limiting requests. Try again later.'));
        return;
      }
      if (response.status === 404) {
        toast.error(t('找不到这条帖子。', 'This post could not be found.'));
        return;
      }
      if (!response.ok) throw new Error('Instagram request failed');
      const result = parseInstagramPost(await response.text(), target.id);
      if (!result) {
        toast.error(t('Instagram 没有提供可解析的公开帖子数据。', 'Instagram did not provide readable public post data.'));
        return;
      }
      setPost(result);
      setExpanded(true);
      setSelected(false);
      if (!result.videos.length) toast.error(t('帖子中没有可下载的 MP4 视频。', 'This post has no downloadable MP4 videos.'));
    } catch {
      toast.error(t('读取失败，请稍后重试。', 'Could not load the post. Try again later.'));
    } finally {
      querying.current = false;
      setLoading(false);
    }
  }

  async function paste() {
    try {
      const pasted = (await navigator.clipboard.readText()).trim();
      if (pasted) setValue(pasted.slice(0, 2048));
      else toast.error(t('剪贴板没有可粘贴的文字。', 'There is no text to paste.'));
    } catch {
      toast.error(t('无法读取剪贴板，请手动粘贴。', 'Could not read the clipboard. Paste manually.'));
      input.current?.focus();
    }
  }

  async function download(files: {url: string; name: string}[], batch = false) {
    if (downloading.current || querying.current || !files.length) return;
    downloading.current = true;
    let failed = false;
    try {
      for (const [index, file] of files.entries()) {
        setProgress({batch, current: index + 1, total: files.length});
        try {
          const response = await fetch('/api/download', {method: 'POST', body: new URLSearchParams({platform: 'instagram', url: file.url})});
          if (!response.ok) throw new Error('Download failed');
          const url = URL.createObjectURL(await response.blob());
          const link = document.createElement('a');
          link.href = url;
          link.download = file.name;
          document.body.appendChild(link);
          link.click();
          link.remove();
          setTimeout(() => URL.revokeObjectURL(url), 30_000);
        } catch { failed = true; }
      }
      if (failed) toast.error(t('有视频下载失败，请重新查询并重试。', 'A video failed to download. Look up the post and try again.'));
    } finally {
      downloading.current = false;
      setProgress(undefined);
    }
  }

  const busy = loading || Boolean(progress);
  return <DownloaderShell page="instagram" language={language}>
    <div className="@container/main flex flex-1 flex-col">
      <div className="mx-auto grid w-full max-w-7xl items-start gap-4 px-4 py-4 md:gap-6 md:py-6 lg:px-6 @min-[56rem]/main:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-4">
          <Card><CardContent>
            <form onSubmit={submit} className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
              <InputGroup className="basis-full sm:min-w-0 sm:flex-1">
                <InputGroupInput ref={input} aria-label={t('Instagram 链接', 'Instagram link')}
                  placeholder={t('粘贴 Instagram Reel 或帖子链接', 'Paste an Instagram Reel or post URL')}
                  value={value} onChange={event => setValue(event.target.value)} maxLength={2048} autoComplete="off" spellCheck={false} required disabled={busy} />
                <InputGroupAddon align="inline-end">
                  <InputGroupButton type="button" size="icon-xs" aria-label={t('粘贴', 'Paste')} disabled={busy} onClick={paste}>
                    <ClipboardPasteIcon aria-hidden="true" />
                  </InputGroupButton>
                </InputGroupAddon>
              </InputGroup>
              <Button type="submit" className="w-28 shrink-0" disabled={busy} aria-busy={loading}>
                {loading ? t('正在读取…', 'Loading…') : t('查询视频', 'Find videos')}
              </Button>
            </form>
          </CardContent></Card>
          {post && <Card>
            <CardHeader><div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle>{t('帖子', 'Posts')}</CardTitle>
              <Button type="button" size="sm" disabled={busy || !selected} aria-busy={progress?.batch}
                onClick={() => void download(post.videos.map((video, index) => ({url: video.url, name: 'instagram-' + post.id + '-' + (index + 1) + '.mp4'})), true)}>
                {progress?.batch ? <><LoaderCircleIcon className="animate-spin" aria-hidden="true" />{t('准备中', 'Preparing')} {progress.current} / {progress.total}</> : t('批量下载', 'Batch download')}
              </Button>
            </div></CardHeader>
            <CardContent><ul>
              <PostListItem platform="instagram" post={post} checked={selected} onCheckedChange={setSelected}
                english={english} t={t} busy={busy} preparing={Boolean(progress && !progress.batch)} expanded={expanded}
                onExpandedChange={setExpanded} download={(url, name) => void download([{url, name}])} />
            </ul></CardContent>
          </Card>}
        </div>
        <aside>
          <Card size="sm">
            <CardHeader><CardTitle>{t('支持的链接', 'Supported links')}</CardTitle></CardHeader>
            <CardContent>{t('支持可匿名读取的公开 Reel 和含视频的帖子。轮播里的视频可逐个保存，也可勾选帖子批量保存为 MP4。', 'Use a public Reel or video post accessible without signing in. Save carousel videos individually or select the post to save all videos as MP4.')}</CardContent>
          </Card>
        </aside>
      </div>
    </div>
  </DownloaderShell>;
}
