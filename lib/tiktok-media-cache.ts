import type {GuestCookie} from './tiktok-upstream.ts';

const cacheName = 'tiktok-guest-media-v1';
const maxAge = 120;

export type TikTokMediaMetadata = {
  source: string;
  preview: string[];
  download: string[];
  cookies: [string, GuestCookie][];
};

function cacheKey(origin: string, post: URL, token: string) {
  const key = new URL('/api/tiktok/media', origin);
  key.search = new URLSearchParams({post: post.href, token}).toString();
  return key.href;
}

export function validTikTokMediaToken(value: string | null): value is string {
  return value !== null && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(value);
}

export async function readTikTokMedia(origin: string, post: URL, token: string) {
  try {
    const cache = await globalThis.caches?.open(cacheName);
    const entry = await cache?.match(cacheKey(origin, post, token));
    if (!entry) return;
    const {expires, metadata} = await entry.json() as {expires: number; metadata: TikTokMediaMetadata};
    if (expires > Date.now()) return metadata;
  } catch { /* Re-resolve the public post if the regional cache is unavailable. */ }
}

export async function storeTikTokMedia(origin: string, post: URL, token: string, metadata: TikTokMediaMetadata) {
  try {
    const cache = await globalThis.caches?.open(cacheName);
    if (!cache) return false;
    await cache.put(cacheKey(origin, post, token), Response.json({expires: Date.now() + maxAge * 1000, metadata}, {
      headers: {'Cache-Control': 'max-age=' + maxAge},
    }));
    return true;
  } catch { return false; }
}
