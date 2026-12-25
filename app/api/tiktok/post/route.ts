import {tiktokTarget} from '../../../../lib/tiktok-target.ts';
import {fetchTikTokMedia, loadTikTok} from '../../../../lib/tiktok-upstream.ts';

const headers = {'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff'};

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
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

    // Try the creator's download address with the visitor cookies from this lookup.
    const download = await fetchTikTokMedia(result.media.download, target.url, jar, {method: 'GET', range: 'bytes=0-1', signal});
    await download.response?.body?.cancel();
    return Response.json({kind: 'post', post: result.post, downloadable: Boolean(download.response)}, {headers: pageHeaders});
  } catch {
    return new Response(null, {status: 502, headers});
  }
}
