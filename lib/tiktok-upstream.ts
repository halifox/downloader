import {boundedText} from './bounded-text.ts';
import {parseTikTokPage} from './tiktok-post.ts';
import {isTikTokVideo, tiktokTarget} from './tiktok-target.ts';

const userAgent = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36';
const redirects = new Set([301, 302, 303, 307, 308]);
const guestNames = new Set(['ttwid', 'tt_webid', 'tt_webid_v2', 'tt_chain_token', 'msToken', 'odin_tt', 'tt_csrf_token',
  'tt-target-idc', 'store-idc', 'store-country-code', 'store-country-code-src', 'tt_csrf_token_v2']);

export type GuestCookie = {name: string; value: string; domain: string; hostOnly: boolean; path: string; expires: number};
type Target = NonNullable<ReturnType<typeof tiktokTarget>>;

function receiveCookies(jar: Map<string, GuestCookie>, headers: Headers, source: URL) {
  for (const entry of headers.getSetCookie()) {
    const [pair, ...parts] = entry.split(';');
    const separator = pair.indexOf('=');
    if (separator < 1) continue;
    const name = pair.slice(0, separator).trim();
    const value = pair.slice(separator + 1).trim();
    if (!guestNames.has(name) || !/^[\x21\x23-\x2b\x2d-\x3a\x3c-\x5b\x5d-\x7e]{0,2048}$/.test(value)) continue;
    const attrs = new Map(parts.map(part => {
      const [key, ...value] = part.trim().split('=');
      return [key.toLowerCase(), value.join('=')];
    }));
    const hostOnly = !attrs.has('domain');
    const domain = hostOnly ? source.hostname : attrs.get('domain')?.replace(/^\./, '').toLowerCase();
    if (!domain || (domain !== 'tiktok.com' && domain !== source.hostname)
      || !(source.hostname === domain || source.hostname.endsWith('.' + domain))) continue;
    const specifiedPath = attrs.get('path');
    const path = specifiedPath?.startsWith('/') ? specifiedPath : source.pathname.slice(0, source.pathname.lastIndexOf('/')) || '/';
    const maxAge = attrs.get('max-age');
    const now = Date.now();
    const explicitExpiry = Date.parse(attrs.get('expires') ?? '');
    const expires = maxAge && /^-?\d+$/.test(maxAge) ? now + Number(maxAge) * 1000
      : Number.isFinite(explicitExpiry) ? explicitExpiry : Number.MAX_SAFE_INTEGER;
    const key = name + ':' + domain + ':' + path;
    if (!value || expires <= now) jar.delete(key);
    else if (jar.has(key) || jar.size < 24) jar.set(key, {name, value, domain, hostOnly, path, expires});
  }
}

function guestHeader(jar: Map<string, GuestCookie>, url: URL) {
  return [...jar.values()].filter(cookie => cookie.expires > Date.now()
    && (url.hostname === cookie.domain || (!cookie.hostOnly && url.hostname.endsWith('.' + cookie.domain)))
    && (url.pathname === cookie.path || url.pathname.startsWith(cookie.path.endsWith('/') ? cookie.path : cookie.path + '/')))
    .sort((a, b) => b.path.length - a.path.length).slice(0, 8).map(cookie => cookie.name + '=' + cookie.value).join('; ');
}

export async function loadTikTok(initial: Target, signal: AbortSignal) {
  const jar = new Map<string, GuestCookie>();
  let target = initial;
  for (let hop = 0; hop <= 4; hop++) {
    const cookie = guestHeader(jar, target.url);
    const page = await fetch(target.url, {redirect: 'manual', cache: 'no-store', signal,
      headers: {Accept: 'text/html', 'User-Agent': userAgent, ...(cookie ? {Cookie: cookie} : {})}});
    receiveCookies(jar, page.headers, target.url);
    if (redirects.has(page.status)) {
      const location = page.headers.get('location');
      await page.body?.cancel();
      const next = location ? tiktokTarget(location, target.url) : undefined;
      if (!next || (target.kind === 'video' && (next.kind !== 'video' || next.id !== target.id))) return {status: 404};
      target = next;
      continue;
    }
    if (!page.ok || target.kind !== 'video' || !page.body || !/^text\/html\b/i.test(page.headers.get('content-type') ?? '')) {
      await page.body?.cancel();
      return {status: [401, 403, 404, 410, 429, 451].includes(page.status) ? page.status : target.kind === 'share' && page.ok ? 404 : 502};
    }
    const html = await boundedText(page, 4 * 1024 * 1024);
    return {status: 200, target, html, jar, result: parseTikTokPage(html, target.id, target.author)};
  }
  return {status: 502};
}

export async function fetchTikTokMedia(addresses: string[], source: URL, jar: Map<string, GuestCookie>,
  options: {method: 'GET' | 'HEAD'; range?: string; signal: AbortSignal}) {
  let status = 422;
  const deadline = Date.now() + 15_000;
  for (const address of addresses.slice(0, 8)) {
    let url = new URL(address);
    for (let hop = 0; hop <= 2; hop++) {
      if (url.protocol !== 'https:' || url.username || url.password || url.port || !isTikTokVideo(url)) break;
      const cookie = guestHeader(jar, url);
      let response: Response;
      const remaining = deadline - Date.now();
      if (remaining <= 0) return {status};
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), Math.min(6000, remaining));
      try {
        response = await fetch(url, {method: options.method, redirect: 'manual', cache: 'no-store',
          signal: AbortSignal.any([options.signal, controller.signal]),
          headers: {'User-Agent': userAgent, Referer: source.href, ...(cookie ? {Cookie: cookie} : {}),
            ...(options.range ? {Range: options.range} : {})}});
      } catch {
        if (options.signal.aborted) return {status: 502};
        break;
      } finally {
        clearTimeout(timer);
      }
      if (redirects.has(response.status)) {
        const location = response.headers.get('location');
        await response.body?.cancel();
        if (!location) break;
        try { url = new URL(location, url); } catch { break; }
        continue;
      }
      const type = response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
      const range = response.headers.get('content-range');
      const mp4 = type === 'video/mp4' || type === 'application/mp4';
      if (mp4 && (options.method === 'HEAD' || response.body)
        && (response.status === 200 || (response.status === 206 && options.range && range))) return {status: response.status, response, address};
      await response.body?.cancel();
      if (response.status === 416 && options.range && range) return {status: 416, range};
      if ([401, 403, 404, 410, 429, 451].includes(response.status)) status = response.status;
      if (status === 429) return {status};
      break;
    }
  }
  return {status};
}
