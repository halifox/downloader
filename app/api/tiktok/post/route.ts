import {tiktokTarget} from '../../../../lib/tiktok-target.ts';
import {fetchTikTokMedia, loadTikTok} from '../../../../lib/tiktok-upstream.ts';
import {storeTikTokMedia} from '../../../../lib/tiktok-media-cache.ts';

const headers = {'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff'};

export async function GET(request: Request) {
  const {origin, searchParams: params} = new URL(request.url);
  const value = params.get('url') ?? '';
  const initial = value.length <= 2048 ? tiktokTarget(value) : undefined;
  if (!initial) return new Response(null, {status: 400, headers});

  try {
    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(20_000)]);
    const lookup = await loadTikTok(initial, signal);
    if (!lookup.target) return new Response(null, {status: lookup.status, headers});
    const {target, html, jar, result} = lookup;
    const pageHeaders = {...headers, 'X-TikTok-Video-URL': target.url.href};
    if (params.get('format') !== 'json') return new Response(html, {headers: {...pageHeaders, 'Content-Type': 'text/plain; charset=utf-8'}});
    if (result.kind !== 'post') return Response.json(result, {headers: pageHeaders});

    const download = await fetchTikTokMedia(result.media.download, target.url, jar, {method: 'GET', range: 'bytes=0-1', signal});
    await download.response?.body?.cancel();
    const token = crypto.randomUUID();
    const saved = await storeTikTokMedia(origin, target.url, token, {
      source: target.url.href, cookies: [...jar], preview: result.media.preview.slice(0, 8),
      download: (download.address ? [download.address, ...result.media.download.filter(address => address !== download.address)]
        : result.media.download).slice(0, 8),
    });
    return Response.json({kind: 'post', post: result.post, downloadable: Boolean(download.response), ...(saved && {mediaToken: token})}, {headers: pageHeaders});
  } catch {
    return new Response(null, {status: 502, headers});
  }
}
