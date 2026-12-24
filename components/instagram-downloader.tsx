'use client';

import {useEffect, useRef, useState, type FormEvent} from 'react';
import {EyeIcon, EyeOffIcon} from 'lucide-react';
import {toast} from 'sonner';
import {DownloaderShell} from '@/components/downloader-shell';
import {DownloaderLayout, DownloaderQuery, PostResultsHeader} from '@/components/downloader-pane';
import {InstagramGuide} from '@/components/instagram-guide';
import {PostListItem} from '@/components/post-list-item';
import {Button} from '@/components/ui/button';
import {Card, CardContent} from '@/components/ui/card';
import {Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle} from '@/components/ui/dialog';
import {Field, FieldLabel} from '@/components/ui/field';
import {InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput} from '@/components/ui/input-group';
import {instagramTarget, validInstagramSession} from '@/lib/instagram-target';
import {parseInstagramPage, parseInstagramPost} from '@/lib/instagram-post';
import type {Post} from '@/lib/timeline';
import type {Language} from '@/lib/site-pages';

const cookieKey = 'instagram_downloader:sessionid';

export function InstagramDownloader({language}: {language: Language}) {
  const english = language === 'en';
  const t = (chinese: string, translation: string) => english ? translation : chinese;
  const [value, setValue] = useState('');
  const [sessionId, setSessionId] = useState('');
  const [cookieOpen, setCookieOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [visible, setVisible] = useState(false);
  const [post, setPost] = useState<Post>();
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState(true);
  const [selected, setSelected] = useState(false);
  const [progress, setProgress] = useState<{batch: boolean; current: number; total: number}>();
  const querying = useRef(false);
  const downloading = useRef(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(cookieKey);
      if (validInstagramSession(saved)) setSessionId(saved);
    } catch { /* Storage is optional. */ }
  }, []);

  function openCookies() {
    setDraft(sessionId);
    setVisible(false);
    setCookieOpen(true);
  }

  function saveCookies(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = draft.trim();
    if (value && !validInstagramSession(value)) {
      toast.error(t('请输入有效的 sessionid 值。', 'Enter a valid sessionid value.'));
      return;
    }
    try {
      if (value) localStorage.setItem(cookieKey, value);
      else localStorage.removeItem(cookieKey);
    } catch {
      toast.error(t('无法更新浏览器中的 Cookie 设置。', 'Could not update the saved cookie settings.'));
    }
    setSessionId(value);
    setCookieOpen(false);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (querying.current || downloading.current) return;
    const target = instagramTarget(value);
    if (!target) {
      toast.error(t('请输入 Instagram Reel 或帖子链接。', 'Enter an Instagram Reel or post URL.'));
      return;
    }
    if (!sessionId) { openCookies(); return; }
    querying.current = true;
    setLoading(true);
    try {
      const response = await fetch('/api/instagram/post', {
        method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({...target, sessionId}),
      });
      if (response.status === 401) {
        toast.error(t('Instagram 会话已失效，请更新 Cookie。', 'The Instagram session has expired. Update your cookie.'));
        openCookies();
        return;
      }
      if (response.status === 403) {
        toast.error(t('Instagram 拒绝访问，请检查该会话是否能查看这条帖子。', 'Instagram denied access. Check that this session can view the post.'));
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
      if (response.status === 503) {
        toast.error(t('Instagram 返回了网页，未返回登录接口的媒体数据。', 'Instagram returned a webpage instead of media data.'));
        return;
      }
      if (!response.ok) throw new Error('Instagram request failed');
      const webpage = response.headers.get('content-type')?.startsWith('text/plain');
      const data = webpage ? null : await response.json() as {message?: unknown} | null;
      if (data?.message === 'login_required') {
        toast.error(t('Instagram 会话已失效，请更新 Cookie。', 'The Instagram session has expired. Update your cookie.'));
        openCookies();
        return;
      }
      const result = webpage ? parseInstagramPage(await response.text(), target.id) : parseInstagramPost(data, target.id);
      if (!result) {
        toast.error(t('Instagram 没有返回这条帖子的媒体数据。', 'Instagram did not return media data for this post.'));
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
    try {
      for (const [index, file] of files.entries()) {
        setProgress({batch, current: index + 1, total: files.length});
        const link = document.createElement('a');
        link.href = '/api/download?' + new URLSearchParams({platform: 'instagram', url: file.url, name: file.name});
        link.download = file.name;
        document.body.appendChild(link);
        link.click();
        link.remove();
        if (index + 1 < files.length) await new Promise(resolve => setTimeout(resolve, 250));
      }
    } finally {
      downloading.current = false;
      setProgress(undefined);
    }
  }

  const busy = loading || Boolean(progress);
  const downloadable = post?.videos.some(video => video.url) ?? false;
  return <DownloaderShell page="instagram" language={language}>
    <DownloaderLayout guide={<InstagramGuide english={english} />}>
      <DownloaderQuery t={t} input={input} value={value} onChange={setValue} loading={loading} disabled={busy}
        label={t('Instagram 链接', 'Instagram link')}
        placeholder={t('粘贴 Instagram Reel 或帖子链接', 'Paste an Instagram Reel or post URL')}
        submitLabel={t('查询视频', 'Find videos')} onSubmit={submit} onPaste={paste} onCookies={openCookies} />
          {post && <Card>
            <PostResultsHeader t={t} available={Number(downloadable)} selected={Number(downloadable && selected)}
              postCount={1} expanded={Number(expanded)} busy={busy} progress={progress?.batch ? progress : undefined}
              onSelectAll={setSelected} onExpandAll={() => setExpanded(true)} onCollapseAll={() => setExpanded(false)}
              onDownload={() => void download(post.videos.flatMap((video, index) => video.url ? [{url: video.url, name: 'instagram-' + post.id + '-' + (index + 1) + '.mp4'}] : []), true)} />
            <CardContent><ul>
              <PostListItem platform="instagram" post={post} checked={selected} onCheckedChange={setSelected}
                english={english} t={t} busy={busy} preparing={Boolean(progress && !progress.batch)} expanded={expanded}
                onExpandedChange={setExpanded} download={(url, name) => void download([{url, name}])} />
            </ul></CardContent>
          </Card>}
    </DownloaderLayout>
    <Dialog open={cookieOpen} onOpenChange={setCookieOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('Instagram Cookie 设置', 'Instagram Cookie settings')}</DialogTitle>
          <DialogDescription>{t('登录 instagram.com 后，在开发者工具的 Application → Storage → Cookies 中复制 sessionid 的值。该值保存在当前浏览器，清空并保存即可移除。', 'Sign in to instagram.com and copy the sessionid value from Developer Tools → Application → Storage → Cookies. It is saved in this browser. Clear the field and save to remove it.')}</DialogDescription>
        </DialogHeader>
        <form id="instagram-cookie-form" onSubmit={saveCookies} autoComplete="off">
          <Field>
            <FieldLabel htmlFor="instagram-sessionid">sessionid</FieldLabel>
            <InputGroup>
              <InputGroupInput id="instagram-sessionid" type={visible ? 'text' : 'password'} autoComplete="off" autoCapitalize="none" spellCheck={false}
                value={draft} onChange={event => setDraft(event.target.value)} maxLength={512} />
              <InputGroupAddon align="inline-end">
                <InputGroupButton type="button" size="icon-xs" aria-controls="instagram-sessionid" aria-label={visible ? t('隐藏 sessionid', 'Hide sessionid') : t('显示 sessionid', 'Show sessionid')} onClick={() => setVisible(!visible)}>
                  {visible ? <EyeOffIcon aria-hidden="true" /> : <EyeIcon aria-hidden="true" />}
                </InputGroupButton>
              </InputGroupAddon>
            </InputGroup>
          </Field>
        </form>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" type="button" />}>{t('取消', 'Cancel')}</DialogClose>
          <Button type="submit" form="instagram-cookie-form">{t('保存', 'Save')}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </DownloaderShell>;
}
