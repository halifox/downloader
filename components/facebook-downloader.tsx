'use client';

import {useRef, useState, type FormEvent} from 'react';
import {toast} from 'sonner';
import {DownloaderShell} from '@/components/downloader-shell';
import {DownloaderLayout, DownloaderQuery, PostResultsHeader} from '@/components/downloader-pane';
import {DownloadSteps} from '@/components/download-steps';
import {FaqItem} from '@/components/downloader-guide';
import {PostListItem} from '@/components/post-list-item';
import {Card, CardContent, CardHeader, CardTitle} from '@/components/ui/card';
import {parseFacebookPage} from '@/lib/facebook-post';
import {facebookTarget} from '@/lib/facebook-target';
import type {Language} from '@/lib/site-pages';
import type {Post} from '@/lib/timeline';

export function FacebookDownloader({language}: {language: Language}) {
  const english = language === 'en';
  const t = (chinese: string, translation: string) => english ? translation : chinese;
  const [value, setValue] = useState('');
  const [post, setPost] = useState<Post>();
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState(true);
  const [selected, setSelected] = useState(false);
  const querying = useRef(false);
  const input = useRef<HTMLInputElement>(null);
  const unavailable = t('这条 Facebook 视频暂时无法访问。', 'This Facebook video is unavailable.');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (querying.current) return;
    const target = facebookTarget(value);
    if (!target) {
      toast.error(t('请输入 Facebook 视频、Reel 或分享链接。', 'Enter a Facebook video, Reel, or share link.'));
      return;
    }
    querying.current = true;
    setLoading(true);
    try {
      const response = await fetch('/api/facebook/post?' + new URLSearchParams({url: target.url.href}));
      if (response.status === 429) {
        toast.error(t('Facebook 暂时限流，请稍后重试。', 'Facebook is rate-limiting requests. Try again later.'));
        return;
      }
      if ([401, 403, 404, 410, 451].includes(response.status)) {
        toast.error(unavailable);
        return;
      }
      const resolved = facebookTarget(response.headers.get('X-Facebook-Video-URL') ?? '');
      if (!response.ok || !resolved) throw new Error('Facebook lookup failed');
      const result = parseFacebookPage(await response.text(), resolved.kind === 'video' ? resolved.id : undefined);
      if (result.kind !== 'post') {
        if (result.kind === 'no-data') throw new Error('Missing Facebook video data');
        toast.error(result.kind === 'unavailable' ? unavailable : t('这条 Facebook 视频没有可用的 MP4 版本。', 'This Facebook video has no available MP4 version.'));
        return;
      }
      setPost(result.post);
      setExpanded(true);
      setSelected(false);
    } catch {
      toast.error(t('暂时无法读取 Facebook 视频，请稍后重试。', 'Could not load the Facebook video. Try again later.'));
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

  function download(url: string) {
    if (!post || querying.current) return;
    const quality = post.videos[0].variants.find(variant => variant.url === url)?.quality;
    const suffix = quality === 'HD' || quality === 'SD' ? '-' + quality.toLowerCase() : '';
    const name = 'facebook-' + post.id + suffix + '.mp4';
    const link = document.createElement('a');
    link.href = '/api/download?' + new URLSearchParams({platform: 'facebook', url, name});
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  const guide = <aside className="flex min-w-0 flex-col gap-4">
    <DownloadSteps page="facebook" language={language} />
    <Card size="sm">
      <CardHeader><CardTitle><h2>{t('常见问题', 'Frequently Asked Questions')}</h2></CardTitle></CardHeader>
      <CardContent className="divide-y divide-border">
        <FaqItem title={t('支持哪些链接？', 'Which links are supported?')}>
          <p className="text-muted-foreground">{t('支持公开的 Watch、Reel、视频页面和 Facebook 分享短链接。', 'Use a public Watch, Reel, video page, or Facebook short share link.')}</p>
        </FaqItem>
        <FaqItem title={t('为什么没有下载选项？', 'Why is there no download option?')}>
          <p className="text-muted-foreground">{t('视频需要能在未登录时打开，并由 Facebook 提供可直接保存的 MP4 版本。', 'The video must be visible without signing in and have an MP4 version available from Facebook.')}</p>
        </FaqItem>
      </CardContent>
    </Card>
  </aside>;

  return <DownloaderShell page="facebook" language={language}>
    <DownloaderLayout guide={guide}>
      <DownloaderQuery t={t} input={input} value={value} onChange={setValue} loading={loading}
        label={t('Facebook 链接', 'Facebook link')} placeholder={t('粘贴 Facebook 视频或分享链接', 'Paste a Facebook video or share link')}
        submitLabel={t('查询视频', 'Find videos')} onSubmit={submit} onPaste={paste} />
      {post && <Card>
        <PostResultsHeader t={t} available={1} selected={Number(selected)} postCount={1} expanded={Number(expanded)} busy={loading}
          onSelectAll={setSelected} onExpandAll={() => setExpanded(true)} onCollapseAll={() => setExpanded(false)}
          onDownload={() => download(post.videos[0].url)} />
        <CardContent><ul>
          <PostListItem platform="facebook" post={post} checked={selected} onCheckedChange={setSelected} english={english} t={t}
            busy={loading} preparing={false} expanded={expanded} onExpandedChange={setExpanded} download={download} />
        </ul></CardContent>
      </Card>}
    </DownloaderLayout>
  </DownloaderShell>;
}
