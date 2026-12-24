import {instagramPostPath} from '../../../../lib/instagram-target.ts';

const maxBytes = 4 * 1024 * 1024;

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const path = '/' + params.get('kind') + '/' + params.get('id') + '/';
  if (!instagramPostPath.test(path)) return new Response(null, {status: 400});
  const headers = {'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff'};
  const fail = (status: number) => new Response(null, {status, headers});
  try {
    let url = new URL(path, 'https://www.instagram.com');
    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(15_000)]);
    for (let redirects = 0; redirects < 4; redirects++) {
      const upstream = await fetch(url, {redirect: 'manual', signal, headers: {Accept: 'text/html'}});
      if (upstream.status >= 300 && upstream.status < 400) {
        const location = upstream.headers.get('location');
        await upstream.body?.cancel();
        if (!location) return fail(502);
        const next = new URL(location, url);
        if (next.origin !== url.origin || next.username || next.password) return fail(502);
        if (next.pathname.startsWith('/accounts/login')) return fail(401);
        if (instagramPostPath.exec(next.pathname)?.[2] !== params.get('id')) return fail(502);
        url = next;
        continue;
      }
      if (!upstream.ok || !upstream.body || !upstream.headers.get('content-type')?.startsWith('text/html')) {
        await upstream.body?.cancel();
        return fail([401, 403, 404, 429].includes(upstream.status) ? upstream.status : 502);
      }
      let size = 0;
      const body = upstream.body.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
        transform(chunk, controller) {
          size += chunk.byteLength;
          if (size > maxBytes) controller.error(new Error('Instagram response exceeds size limit'));
          else controller.enqueue(chunk);
        },
      }));
      return new Response(body, {headers: {...headers, 'Content-Type': 'text/plain; charset=utf-8'}});
    }
    return fail(502);
  } catch {
    return fail(502);
  }
}
