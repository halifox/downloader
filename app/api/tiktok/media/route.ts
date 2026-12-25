import {tiktokTarget} from '../../../../lib/tiktok-target.ts';
import {fetchTikTokMedia, loadTikTok} from '../../../../lib/tiktok-upstream.ts';
import {readTikTokMedia, storeTikTokMedia, validTikTokMediaToken} from '../../../../lib/tiktok-media-cache.ts';

const baseHeaders = {'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff'};
const fail = (status: number) => new Response(null, {status, headers: baseHeaders});

export async function GET(request: Request) {
  const {origin, searchParams: params} = new URL(request.url);
  const value = params.get('post') ?? '';
  const target = value.length <= 2048 ? tiktokTarget(value) : undefined;
  if (target?.kind !== 'video') return fail(400);
  const preview = params.get('preview') === '1';
  const range = preview ? request.headers.get('range') : null;
  if (range && !/^bytes=(?:\d{1,20}-\d{0,20}|-\d{1,20})$/i.test(range)) return fail(400);
  const method: 'GET' | 'HEAD' = request.method === 'HEAD' ? 'HEAD' : 'GET';
  const token = params.get('token');
  const options = {method, range: range ?? undefined, signal: request.signal};

  try {
    const cacheToken = validTikTokMediaToken(token) ? token : undefined;
    const cached = cacheToken ? await readTikTokMedia(origin, target.url, cacheToken) : undefined;
    const cachedAddresses = cached && (preview ? cached.preview : cached.download);
    if (cachedAddresses?.length === 0) return fail(422);
    let media = cached && cachedAddresses && await fetchTikTokMedia(cachedAddresses, new URL(cached.source), new Map(cached.cookies), options);
    if (!media || (!media.response && [401, 403, 404, 410, 422].includes(media.status))) {
      const signal = AbortSignal.any([request.signal, AbortSignal.timeout(20_000)]);
      const lookup = await loadTikTok(target, signal);
      if (!lookup.target) return fail(lookup.status);
      if (lookup.result.kind !== 'post') return fail(lookup.result.kind === 'unavailable' ? 403 : 422);
      const addresses = preview ? lookup.result.media.preview : lookup.result.media.download;
      media = await fetchTikTokMedia(addresses, lookup.target.url, lookup.jar, options);
      if (cacheToken && media.response) {
        await storeTikTokMedia(origin, target.url, cacheToken, {
          source: lookup.target.url.href, cookies: [...lookup.jar],
          preview: lookup.result.media.preview.slice(0, 8), download: lookup.result.media.download.slice(0, 8),
        });
      }
    }
    if (media.status === 416 && media.range) return new Response(null, {status: 416, headers: {...baseHeaders, 'Content-Range': media.range}});
    const file = media.response;
    if (!file) return fail(media.status);

    const headers = new Headers({...baseHeaders, 'Content-Type': 'video/mp4',
      'Content-Disposition': preview ? 'inline' : 'attachment; filename="tiktok-' + target.id + '.mp4"'});
    for (const name of ['Content-Range', 'Accept-Ranges', 'Content-Length']) {
      const value = file.headers.get(name);
      if (value && !(name === 'Content-Length' && file.headers.has('Content-Encoding'))) headers.set(name, value);
    }
    return new Response(method === 'HEAD' ? null : file.body, {status: file.status, headers});
  } catch {
    return fail(502);
  }
}

export const HEAD = GET;
