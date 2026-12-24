import { extractWebVideo } from '@/lib/download-web';

const platforms = {
  instagram: { hosts: ['instagram.com', 'www.instagram.com'], path: /^\/(?:reel|reels|p)\/[\w-]+\/?$/, cdn: ['cdninstagram.com', 'fbcdn.net'] },
  tiktok: { hosts: ['www.tiktok.com', 'tiktok.com', 'vm.tiktok.com', 'vt.tiktok.com'], path: /^\/(?:@[\w.-]+\/video\/\d+|(?:t\/)?[\w-]+)\/?$/, cdn: ['tiktokcdn.com', 'tiktokcdn-us.com', 'tiktokv.com'] },
  facebook: { hosts: ['facebook.com', 'www.facebook.com', 'm.facebook.com', 'fb.watch'], path: /^\/(?:reels?\/\d+|watch\/?|(?:[\w.-]+\/)?videos\/\d+|[\w-]+\/?$)/, cdn: ['fbcdn.net'] },
  pinterest: { hosts: ['www.pinterest.com', 'pinterest.com', 'pin.it'], path: /^\/(?:pin\/\d+|[\w-]+)\/?$/, cdn: ['pinimg.com'] },
  peertube: { hosts: ['framatube.org'], path: /^\/(?:w\/|videos\/watch\/)[\w-]+\/?$/, cdn: ['framatube.org'] },
  twitch: { hosts: ['clips.twitch.tv', 'www.twitch.tv'], path: /^\/(?:[\w-]+\/clip\/)?[\w-]+\/?$/, cdn: ['twitch.tv', 'twitchcdn.net'] },
  archive: { hosts: ['archive.org'], path: /^\/download\/[\w.-]+\/[^/]+\.(?:mp4|webm)$/i, cdn: ['archive.org'] },
  imgur: { hosts: ['imgur.com', 'i.imgur.com'], path: /^\/[a-z0-9]+(?:\.mp4)?\/?$/i, cdn: ['i.imgur.com'] },
  bilibili: { hosts: ['www.bilibili.com'], path: /^\/video\/(?:BV[\w]+|av\d+)\/?$/, cdn: ['bilivideo.com', 'bilivideo.cn'] },
  bluesky: { hosts: ['bsky.app'], path: /^\/profile\/[\w.:%-]+\/post\/[\w-]+\/?$/, cdn: ['video.bsky.app'] },
  dailymotion: { hosts: ['www.dailymotion.com', 'dailymotion.com'], path: /^\/video\/[\w-]+\/?$/, cdn: ['dmcdn.net', 'dailymotion.com'] },
  x: { hosts: ['video.twimg.com'], path: /^\/(?:ext_tw_video|amplify_video|tweet_video)\/.+\.mp4$/i, cdn: ['video.twimg.com'] },
};

function https(value: string, base?: URL) {
  try {
    const url = new URL(value, base);
    if (url.protocol === 'https:' && !url.username && !url.password && !url.port) return url;
  } catch { /* Invalid URL. */ }
}

async function get(url: URL, allowed: (url: URL) => boolean, signal: AbortSignal) {
  for (let redirects = 0; redirects <= 4; redirects++) {
    if (!allowed(url)) return;
    const response = await fetch(url, { redirect: 'manual', cache: 'no-store', signal });
    if (![301, 302, 303, 307, 308].includes(response.status)) return response;
    const location = response.headers.get('location');
    await response.body?.cancel();
    const next = location && https(location, url);
    if (!next) return;
    url = next;
  }
}

async function boundedText(response: Response | Request, limit: number) {
  const reader = response.body?.getReader();
  if (!reader) return '';
  const decoder = new TextDecoder();
  let size = 0;
  let value = '';
  try {
    for (;;) {
      const chunk = await reader.read();
      if (chunk.done) return value + decoder.decode();
      size += chunk.value.byteLength;
      if (size > limit) throw new Error('size limit');
      value += decoder.decode(chunk.value, { stream: true });
    }
  } finally {
    await reader.cancel();
    reader.releaseLock();
  }
}

function error(message: string, status: number) {
  return new Response(message, { status, headers: {
    'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff',
  } });
}

export async function POST(request: Request) {
  if (request.headers.get('origin') !== new URL(request.url).origin) return error('仅接受本站请求。', 403);
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/x-www-form-urlencoded') return error('表单格式不正确。', 415);
  let form: URLSearchParams;
  try { form = new URLSearchParams(await boundedText(request, 8192)); }
  catch { return error('请求过长或无法读取。', 400); }
  const platform = form.get('platform') ?? '';
  if (!Object.hasOwn(platforms, platform)) return error('不支持该平台。', 400);
  const config = platforms[platform as keyof typeof platforms];
  const page = https(form.get('url')?.trim() ?? '');
  const allowedPage = (url: URL) => config.hosts.includes(url.hostname) && config.path.test(url.pathname);
  if (!page || !allowedPage(page)) return error('请输入对应平台的公开视频链接。', 400);
  page.hash = '';
  if (platform !== 'facebook' && platform !== 'x') page.search = '';

  try {
    const lookupSignal = AbortSignal.timeout(15000);
    const source = platform === 'peertube'
      ? new URL('/api/v1/videos/' + page.pathname.split('/').filter(Boolean).at(-1), page.origin)
      : page;
    let candidates: string[];
    if (platform === 'archive' || platform === 'x') {
      candidates = [page.href];
    } else if (platform === 'imgur') {
      const id = page.pathname.replace(/^\/|\/$|\.mp4$/gi, '');
      candidates = ['https://i.imgur.com/' + id + '.mp4'];
    } else {
      const response = await get(source, platform === 'peertube' ? url => url.href === source.href : allowedPage, lookupSignal);
      if (!response?.ok) {
        await response?.body?.cancel();
        return error('平台暂未返回可读取的公开视频页面。', 502);
      }
      const payload = await boundedText(response, 4 * 1024 * 1024);
      candidates = platform === 'peertube' ? peerTubeFiles(payload) : extractWebVideo(platform, payload);
    }
    const allowedMedia = (url: URL) => config.cdn.some(host => url.hostname === host || url.hostname.endsWith('.' + host));

    for (const candidate of candidates.slice(0, 5)) {
      const media = https(candidate);
      if (!media || !allowedMedia(media) || /\.(?:m3u8|mpd)$/i.test(media.pathname)) continue;
      const file = await get(media, allowedMedia, request.signal);
      const type = file?.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
      const extension = type === 'video/mp4' ? 'mp4' : platform === 'archive' && type === 'video/webm' ? 'webm' : '';
      if (file?.status !== 200 || !file.body || !extension) {
        await file?.body?.cancel();
        continue;
      }
      return new Response(file.body, { headers: {
        'Content-Type': 'video/' + extension,
        'Content-Disposition': 'attachment; filename="' + platform + '-video.' + extension + '"',
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
      } });
    }
    return error('没有找到可直接下载的完整视频文件。', 422);
  } catch {
    return error('读取媒体失败，请稍后重试。', 502);
  }
}

function peerTubeFiles(payload: string): string[] {
  const data = JSON.parse(payload) as { privacy?: { id?: number }; files?: unknown };
  if (data.privacy?.id !== 1 || !Array.isArray(data.files)) return [];
  return data.files.flatMap(file => typeof file?.fileUrl === 'string' && Number(file.resolution?.id) > 0 ? [file.fileUrl] : []);
}
