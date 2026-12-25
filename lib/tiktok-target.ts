const videoPath = /^\/@([A-Za-z0-9_.-]{0,64})\/video\/([0-9]{1,25})\/?$/;
const sharePath = /^\/[A-Za-z0-9_]{1,32}\/?$/;
const tiktokOrigin = 'https://www.tiktok.com';
const cdnHost = /^(?:[a-z0-9-]+\.)+tiktokcdn(?:-us|-eu)?\.com$/;
const videoHost = /^v[0-9][a-z0-9-]*(?:\.(?:us|eu))?\.(?:tiktok\.com|tiktokcdn(?:-us|-eu)?\.com)$/;

export function tiktokTarget(value: string, base?: URL) {
  try {
    const url = new URL(value.trim(), base);
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return;
    if (url.hostname === 'tiktok.com' || url.hostname === 'www.tiktok.com' || url.hostname === 'm.tiktok.com') {
      const match = videoPath.exec(url.pathname);
      if (match) {
        const [, author, id] = match;
        return {kind: 'video' as const, author, id, url: new URL('/@' + (author || 'i') + '/video/' + id, tiktokOrigin)};
      }
      if (!url.pathname.startsWith('/t/') || !sharePath.test(url.pathname.slice(2))) return;
    } else if (!['vm.tiktok.com', 'vt.tiktok.com'].includes(url.hostname) || !sharePath.test(url.pathname)) {
      return;
    }
    url.search = '';
    url.hash = '';
    return {kind: 'share' as const, url};
  } catch { /* Invalid URL. */ }
}

export function isTikTokVideo(url: URL) {
  return videoHost.test(url.hostname) && /^(?:\/[a-f0-9]{32}\/[a-f0-9]{8})?\/video\/tos\//i.test(url.pathname);
}

export function tiktokMediaUrl(value: unknown, video = false) {
  if (typeof value !== 'string' || value.length > 4096) return '';
  try {
    const url = new URL(value, tiktokOrigin);
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return '';
    if (!(video ? isTikTokVideo(url) : cdnHost.test(url.hostname))) return '';
    url.hash = '';
    return url.href;
  } catch { return ''; }
}
