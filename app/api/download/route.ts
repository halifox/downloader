import {isXPhoto} from '../../../lib/timeline.ts';
import {isInstagramMedia} from '../../../lib/instagram-target.ts';
import {isTikTokVideo} from '../../../lib/tiktok-target.ts';
import {isFacebookVideo} from '../../../lib/facebook-target.ts';
import {boundedText} from '../../../lib/bounded-text.ts';

const imageExtensions = new Map([
  ['image/jpeg', 'jpg'], ['image/png', 'png'], ['image/webp', 'webp'], ['image/gif', 'gif'], ['image/avif', 'avif'],
]);
const platformMedia = new Map<string, {allows: (url: URL) => boolean; referer: string}>([
  ['x', {allows: isXMedia, referer: 'https://x.com/'}],
  ['instagram', {allows: isInstagramMedia, referer: 'https://www.instagram.com/'}],
  ['tiktok', {allows: isTikTokVideo, referer: 'https://www.tiktok.com/'}],
  ['facebook', {allows: isFacebookVideo, referer: 'https://www.facebook.com/'}],
]);

function isXMedia(url: URL) {
  return url.hostname === 'video.twimg.com' && (/\.mp4$/i.test(url.pathname)
    || /^\/(?:ext_tw_video|amplify_video|tweet_video)\/(?:[^/]+\/)*[^/.]+$/i.test(url.pathname));
}

function https(value: string, base?: URL) {
  try {
    const url = new URL(value, base);
    if (url.protocol === 'https:' && !url.username && !url.password && !url.port) return url;
  } catch { /* Invalid URL. */ }
}

async function get(url: URL, allowed: (url: URL) => boolean, options: RequestInit) {
  for (let redirects = 0; redirects <= 4; redirects++) {
    if (!allowed(url)) return;
    const response = await fetch(url, {...options, redirect: 'manual', cache: 'no-store'});
    if (![301, 302, 303, 307, 308].includes(response.status)) return response;
    const location = response.headers.get('location');
    await response.body?.cancel();
    const next = location && https(location, url);
    if (!next) return;
    url = next;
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
  if (form.get('platform') === 'x' && form.get('preview') !== '1') return error('不支持该平台。', 400);
  if (form.toString().length > 8192) return error('请求过长。', 400);
  return download(request, form);
}

export async function HEAD(request: Request) {
  const response = await GET(request);
  return new Response(null, {status: response.status, headers: response.headers});
}

async function download(request: Request, form: URLSearchParams) {
  const platform = form.get('platform') ?? '';
  const source = platformMedia.get(platform);
  if (!source) return error('不支持该平台。', 400);
  const media = https(form.get('url')?.trim() ?? '');
  const preview = form.get('preview') === '1';
  const photo = !preview && platform === 'x' && !!media && isXPhoto(media);
  const allowed = photo ? isXPhoto : source.allows;
  if (!media || !allowed(media)) return error('媒体链接无效。', 400);
  media.hash = '';

  const head = request.method === 'HEAD';
  const headers = new Headers(photo ? undefined : {Referer: source.referer});
  const range = preview ? request.headers.get('range') : null;
  if (range && /^bytes=(?:\d{1,20}-\d{0,20}|-\d{1,20})$/i.test(range)) headers.set('Range', range);

  try {
    const file = await get(media, allowed, {method: head ? 'HEAD' : 'GET', signal: request.signal, headers});
    const contentRange = file?.headers.get('content-range');
    if (preview && file?.status === 416) {
      await file.body?.cancel();
      return new Response(null, {status: 416, headers: {
        ...(contentRange ? {'Content-Range': contentRange} : {}), 'Cache-Control': 'private, no-store',
      }});
    }
    const upstreamType = file?.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
    const type = upstreamType === 'application/mp4' ? 'video/mp4' : upstreamType;
    const extension = photo ? imageExtensions.get(type ?? '') : type === 'video/mp4' ? 'mp4' : undefined;
    const partial = preview && file?.status === 206 && Boolean(contentRange);
    if (!file || (!head && !file.body) || (file.status !== 200 && !partial) || !type || !extension) {
      await file?.body?.cancel();
      const status = preview && file && [401, 403, 404, 410, 429, 451].includes(file.status) ? file.status : 422;
      return error('没有找到可用的媒体文件。', status);
    }
    const requestedName = platform === 'x' ? null : form.get('name');
    const filename = requestedName && /^[A-Za-z0-9_-]{1,100}\.mp4$/.test(requestedName)
      ? requestedName : platform + '-' + (photo ? 'photo' : 'video') + '.' + extension;
    const length = file.headers.get('content-length');
    const acceptRanges = preview ? file.headers.get('accept-ranges') : null;
    return new Response(head ? null : file.body, { status: file.status, headers: {
      'Content-Type': type,
      'Content-Disposition': preview ? 'inline' : 'attachment; filename="' + filename + '"',
      ...(partial && contentRange ? {'Content-Range': contentRange} : {}),
      ...(acceptRanges ? {'Accept-Ranges': acceptRanges} : {}),
      ...(length && !file.headers.has('content-encoding') ? {'Content-Length': length} : {}),
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    } });
  } catch {
    return error('读取媒体失败，请稍后重试。', 502);
  }
}
