const hosts = new Set(['facebook.com', 'www.facebook.com', 'm.facebook.com', 'web.facebook.com']);
const idPattern = /^[0-9]{1,25}$/;
const videoPath = /^\/(?:reel|videos|[\w.-]+\/videos(?:\/[\w.-]+)?)\/([0-9]{1,25})\/?$/;
const watchPath = /^\/(?:watch\/?|video\.php|video\/video\.php)$/;
const sharePath = /^\/share\/(?:[rv]\/)?[A-Za-z0-9_-]{1,64}\/?$/;
const cdnHost = /^(?:[a-z0-9-]+\.)+fbcdn\.net$/;

export type FacebookTarget = {kind: 'video'; id: string; url: URL} | {kind: 'share'; url: URL};

export function facebookTarget(value: string, base?: URL): FacebookTarget | undefined {
  if (value.length > 2048) return;
  try {
    const url = new URL(value.trim(), base);
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return;
    const {hostname, pathname} = url;
    url.hash = '';
    if (hostname === 'fb.watch' || hostname === 'www.fb.watch') {
      if (!/^\/[A-Za-z0-9_-]{1,64}\/?$/.test(pathname)) return;
      url.search = '';
      return {kind: 'share', url};
    }
    if (!hosts.has(hostname)) return;

    const id = videoPath.exec(pathname)?.[1] ?? (watchPath.test(pathname) ? url.searchParams.get('v') : null);
    if (id && idPattern.test(id)) {
      url.search = watchPath.test(pathname) ? '?v=' + id : '';
      return {kind: 'video', id, url};
    }
    if (sharePath.test(pathname)) {
      url.search = '';
      return {kind: 'share', url};
    }
  } catch { /* Invalid URL. */ }
}

export function isFacebookVideo(url: URL) {
  return cdnHost.test(url.hostname) && (/\.mp4$/i.test(url.pathname) || /^\/o1\/v\/[^/]/.test(url.pathname));
}

export function facebookMediaUrl(value: unknown, video = false) {
  if (typeof value !== 'string' || value.length > 4096) return '';
  try {
    const url = new URL(value, 'https://www.facebook.com');
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return '';
    if (!(video ? isFacebookVideo(url) : cdnHost.test(url.hostname))) return '';
    url.hash = '';
    return url.href;
  } catch { return ''; }
}
