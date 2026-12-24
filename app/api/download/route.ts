import {isXPhoto} from '../../../lib/timeline.ts';
import {isInstagramMedia} from '../../../lib/instagram-target.ts';

const imageExtensions = new Map([
  ['image/jpeg', 'jpg'], ['image/png', 'png'], ['image/webp', 'webp'], ['image/gif', 'gif'], ['image/avif', 'avif'],
]);

function isXMedia(url: URL) {
  return url.hostname === 'video.twimg.com' && /^\/(?:ext_tw_video|amplify_video|tweet_video)\/.+\.mp4$/i.test(url.pathname);
}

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
  return download(request, form);
}

export function GET(request: Request) {
  const form = new URL(request.url).searchParams;
  if (form.get('platform') !== 'instagram') return error('不支持该平台。', 400);
  if (form.toString().length > 8192) return error('请求过长。', 400);
  return download(request, form);
}

async function download(request: Request, form: URLSearchParams) {
  const platform = form.get('platform');
  if (platform !== 'x' && platform !== 'instagram') return error('不支持该平台。', 400);
  const media = https(form.get('url')?.trim() ?? '');
  const photo = platform === 'x' && !!media && isXPhoto(media);
  const allowed = platform === 'instagram' ? isInstagramMedia : photo ? isXPhoto : isXMedia;
  if (!media || !allowed(media)) return error('媒体链接无效。', 400);
  media.hash = '';

  try {
    const file = await get(media, allowed, request.signal);
    const type = file?.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
    const extension = photo ? imageExtensions.get(type ?? '') : type === 'video/mp4' ? 'mp4' : undefined;
    if (file?.status !== 200 || !file.body || !type || !extension) {
      await file?.body?.cancel();
      return error('没有找到可直接下载的媒体文件。', 422);
    }
    const requestedName = platform === 'instagram' ? form.get('name') : null;
    const filename = requestedName && /^[A-Za-z0-9_-]{1,100}\.mp4$/.test(requestedName)
      ? requestedName : platform + '-' + (photo ? 'photo' : 'video') + '.' + extension;
    const length = file.headers.get('content-length');
    return new Response(file.body, { headers: {
      'Content-Type': type,
      'Content-Disposition': 'attachment; filename="' + filename + '"',
      ...(length && !file.headers.has('content-encoding') ? {'Content-Length': length} : {}),
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    } });
  } catch {
    return error('读取媒体失败，请稍后重试。', 502);
  }
}
