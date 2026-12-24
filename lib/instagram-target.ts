export const instagramPostPath = /^\/(p|reels?)\/([A-Za-z0-9_-]{1,64})\/?$/;

export function instagramTarget(value: string) {
  try {
    const url = new URL(value.trim());
    if (url.protocol !== 'https:' || url.username || url.password || url.port ||
      !['instagram.com', 'www.instagram.com'].includes(url.hostname)) return;
    const match = instagramPostPath.exec(url.pathname);
    if (match) return {kind: match[1] === 'p' ? 'p' : 'reel', id: match[2]};
  } catch { /* Invalid URL. */ }
}

export function isInstagramMedia(url: URL) {
  return /^(?:[a-z0-9-]+\.)+(?:cdninstagram\.com|fbcdn\.net)$/.test(url.hostname);
}

export function instagramMediaId(shortcode: string) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  let id = BigInt(0);
  const base = BigInt(64);
  for (const character of shortcode) id = id * base + BigInt(alphabet.indexOf(character));
  return id.toString();
}

export function validInstagramSession(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Za-z0-9%:_=-]{1,512}$/.test(value);
}
