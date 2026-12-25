'use client';

import {useRef, useState, type FormEvent} from 'react';
import {toast} from 'sonner';
import {DownloaderShell} from '@/components/downloader-shell';
import {DownloaderLayout, DownloaderQuery, PostResultsHeader} from '@/components/downloader-pane';
import {DownloadSteps} from '@/components/download-steps';
import {FaqItem} from '@/components/downloader-guide';
import {PostListItem} from '@/components/post-list-item';
import {Card, CardContent, CardHeader, CardTitle} from '@/components/ui/card';
import type {Language} from '@/lib/site-pages';
import type {Post} from '@/lib/timeline';
import {mediaPreviewUrl} from '@/lib/media-preview';
import {tiktokTarget} from '@/lib/tiktok-target';

export function TikTokDownloader({language}: {language: Language}) {
  const english = language === 'en';
  const t = (chinese: string, translation: string) => english ? translation : chinese;
  const [value, setValue] = useState('');
  const [post, setPost] = useState<Post>();
  const [mediaToken, setMediaToken] = useState<string>();
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState(true);
  const [selected, setSelected] = useState(false);
  const [useOfficialPlayer, setUseOfficialPlayer] = useState(false);
  const querying = useRef(false);
  const input = useRef<HTMLInputElement>(null);
  const unavailable = t('这条 TikTok 视频暂时无法访问。', 'This TikTok video is unavailable.');
  const missingVideo = t('这条帖子当前没有可下载的 MP4。', 'This post currently has no downloadable MP4.');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (querying.current) return;
    const target = tiktokTarget(value);
    if (!target) {
      toast.error(t('请输入 TikTok 视频链接或分享短链接。', 'Enter a TikTok video link or short share link.'));
      return;
    }

    querying.current = true;
    setLoading(true);
    try {
      const response = await fetch('/api/tiktok/post?' + new URLSearchParams({url: target.url.href, format: 'json'}));
      if (response.status === 429) {
        toast.error(t('TikTok 暂时限流，请稍后重试。', 'TikTok is rate-limiting requests. Try again later.'));
        return;
      }
      if ([401, 403, 404, 410, 451].includes(response.status)) {
        toast.error(unavailable);
        return;
      }
      const resolved = tiktokTarget(response.headers.get('X-TikTok-Video-URL') ?? '');
      if (!response.ok || resolved?.kind !== 'video') throw new Error('TikTok lookup failed');
      const result = await response.json() as {kind: 'post'; post: Post; downloadable: boolean; mediaToken?: string} | {kind: 'unavailable' | 'no-video' | 'no-data'};
      if (result.kind !== 'post') {
        if (result.kind === 'no-data') throw new Error('Missing TikTok post data');
        toast.error(result.kind === 'unavailable' ? unavailable : missingVideo);
        return;
      }
      const video = result.post.videos[0];
      const url = resolved.url.href;
      const variants = result.downloadable ? [{url, bitrate: 0, quality: 'MP4'}] : [];
      setPost({...result.post, videos: [{...video, url, variants}]});
      setMediaToken(result.mediaToken);
      setExpanded(true);
      setSelected(false);
      setUseOfficialPlayer(false);
    } catch {
      toast.error(t('暂时无法读取 TikTok 视频，请稍后重试。', 'Could not load the TikTok video. Try again later.'));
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
    const name = 'tiktok-' + post.id + '.mp4';
    const link = document.createElement('a');
    link.href = '/api/tiktok/media?' + new URLSearchParams({post: url, ...(mediaToken && {token: mediaToken})});
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  const downloadable = Boolean(post?.videos[0].variants.length);

  const guide = <aside className="flex min-w-0 flex-col gap-4">
    <DownloadSteps page="tiktok" language={language} />
    <Card size="sm">
      <CardHeader><CardTitle><h2>{t('常见问题', 'Frequently Asked Questions')}</h2></CardTitle></CardHeader>
      <CardContent className="divide-y divide-border">
        <FaqItem title={t('支持哪些链接？', 'Which links are supported?')}>
          <p className="text-muted-foreground">{t('支持公开视频的 /@用户名/video/ 链接，以及 TikTok 分享菜单复制的短链接。', 'Use a public /@username/video/ link or a short link copied from the TikTok Share menu.')}</p>
        </FaqItem>
        <FaqItem title={t('需要登录 TikTok 吗？', 'Do I need to sign in to TikTok?')}>
          <p className="text-muted-foreground">{t('可以直接查询公开视频。TikTok 返回可读取的 MP4 时，可以保存到本地。', 'You can look up public videos directly and save them when TikTok serves an accessible MP4.')}</p>
        </FaqItem>
      </CardContent>
    </Card>
  </aside>;

  return <DownloaderShell page="tiktok" language={language}>
    <DownloaderLayout guide={guide}>
      <DownloaderQuery t={t} input={input} value={value} onChange={setValue} loading={loading}
        label={t('TikTok 链接', 'TikTok link')} placeholder={t('粘贴 TikTok 视频或分享链接', 'Paste a TikTok video or share link')}
        submitLabel={t('查询视频', 'Find videos')} onSubmit={submit} onPaste={paste} />
      {post && <Card>
        <PostResultsHeader t={t} available={Number(downloadable)} selected={Number(selected && downloadable)} postCount={1} expanded={Number(expanded)} busy={loading}
          onSelectAll={setSelected} onExpandAll={() => setExpanded(true)} onCollapseAll={() => setExpanded(false)}
          onDownload={() => download(post.videos[0].url)} />
        <CardContent><ul>
          <PostListItem platform="tiktok" post={post} checked={selected} onCheckedChange={setSelected} english={english} t={t}
            busy={loading} preparing={false} expanded={expanded} onExpandedChange={setExpanded} download={download}
            renderVideo={video => <div className="mt-3 space-y-2">
              {useOfficialPlayer
                ? <iframe src={'https://www.tiktok.com/player/v1/' + post.id} title={t('TikTok 官方播放器', 'TikTok player')}
                    allow="fullscreen" loading="lazy" className="mx-auto h-[30rem] w-full max-w-sm rounded-lg bg-muted" />
                : <video controls playsInline preload="none" src={mediaPreviewUrl('tiktok', video.url, mediaToken)} poster={video.poster || undefined}
                    onError={() => setUseOfficialPlayer(true)} aria-label={t('TikTok 视频', 'TikTok video')}
                    className="aspect-video max-h-80 w-full rounded-lg bg-muted" />}
              {!downloadable && <p className="text-sm text-muted-foreground">{missingVideo}</p>}
              {useOfficialPlayer && <a href={video.url} target="_blank" rel="noreferrer" className="text-sm underline">
                {t('在 TikTok 打开原视频', 'Open the video on TikTok')}
              </a>}
            </div>} />
        </ul></CardContent>
      </Card>}
    </DownloaderLayout>
  </DownloaderShell>;
}
