import {playbackSample} from '../../../lib/x-playback.ts';

export async function GET(request: Request) {
  const headers = new Headers();
  const range = request.headers.get('range');
  if (range) headers.set('Range', range);

  try {
    const upstream = await fetch(playbackSample, {
      headers, redirect: 'manual', cache: 'no-store', signal: request.signal,
    });
    const responseHeaders = new Headers({'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff'});
    if (upstream.status === 416) {
      await upstream.body?.cancel();
      const contentRange = upstream.headers.get('content-range');
      if (contentRange) responseHeaders.set('Content-Range', contentRange);
      return new Response(null, {status: 416, headers: responseHeaders});
    }
    const type = upstream.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
    if (![200, 206].includes(upstream.status) || type !== 'video/mp4' || !upstream.body) {
      await upstream.body?.cancel();
      return new Response(null, {status: upstream.status === 403 ? 403 : 502, headers: responseHeaders});
    }
    for (const name of ['Content-Type', 'Content-Range', 'Accept-Ranges']) {
      const value = upstream.headers.get(name);
      if (value) responseHeaders.set(name, value);
    }
    return new Response(upstream.body, {status: upstream.status, headers: responseHeaders});
  } catch {
    return new Response(null, {status: 502});
  }
}
