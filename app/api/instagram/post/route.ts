import {instagramMediaId, instagramPostPath, validInstagramSession} from '../../../../lib/instagram-target.ts';

const origin = 'https://www.instagram.com';
const headers = {'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff'};
const fail = (status: number) => new Response(null, {status, headers});
const browserHeaders = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'en-us,en;q=0.5', 'Sec-Fetch-Mode': 'navigate',
};
const apiHeaders = {'X-IG-App-ID': '936619743392459', 'X-ASBD-ID': '359341', 'X-IG-WWW-Claim': '0', Origin: origin};

function boundedBody(body: ReadableStream<Uint8Array>, limit: number) {
  let size = 0;
  return body.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      size += chunk.byteLength;
      if (size > limit) controller.error(new Error('Instagram response exceeds size limit'));
      else controller.enqueue(chunk);
    },
  }));
}

async function publicPage(id: string, signal: AbortSignal) {
  const cookies = new Map<string, string>();
  async function get(path: string, extra = {}) {
    const cookie = [...cookies].map(([name, value]) => name + '=' + value).join('; ');
    const response = await fetch(origin + path, {redirect: 'manual', signal,
      headers: {...browserHeaders, ...extra, ...(cookie ? {Cookie: cookie} : {})}});
    for (const entry of response.headers.getSetCookie()) {
      const match = /^(csrftoken|mid|ig_did|ig_nrcb|datr|dpr)=([^;,\s]*)/.exec(entry);
      if (match) cookies.set(match[1], match[2]);
    }
    return response;
  }
  const home = await get('/');
  await home.body?.cancel();
  if (!home.ok) return fail(home.status === 429 ? 429 : 503);
  const ruling = await get('/api/v1/web/get_ruling_for_content/?' + new URLSearchParams({content_type: 'MEDIA', target_id: instagramMediaId(id)}),
    {...apiHeaders, Accept: '*/*'});
  await ruling.body?.cancel();
  if (ruling.status === 429 || ruling.status === 403 || ruling.status === 401) return fail(ruling.status);
  const page = await get('/p/' + id);
  if (!page.ok || !page.body || !page.headers.get('content-type')?.includes('text/html')) {
    await page.body?.cancel();
    return fail([401, 403, 404, 429].includes(page.status) ? page.status : 503);
  }
  return new Response(boundedBody(page.body, 4 * 1024 * 1024), {headers: {...headers, 'Content-Type': 'text/plain; charset=utf-8'}});
}

export async function POST(request: Request) {
  if (request.headers.get('origin') !== new URL(request.url).origin) return fail(403);
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') return fail(415);
  let input: {kind?: unknown; id?: unknown; sessionId?: unknown} | null;
  try {
    if (!request.body) return fail(400);
    input = await new Response(boundedBody(request.body, 4096)).json() as typeof input;
  } catch { return fail(400); }
  if (typeof input?.kind !== 'string' || typeof input?.id !== 'string' ||
    !instagramPostPath.test('/' + input.kind + '/' + input.id + '/')) return fail(400);
  if (!validInstagramSession(input.sessionId)) return fail(400);

  try {
    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(20_000)]);
    const upstream = await fetch(origin + '/api/v1/media/' + instagramMediaId(input.id) + '/info/', {
      redirect: 'manual',
      signal,
      headers: {
        ...browserHeaders, ...apiHeaders, Accept: '*/*', Cookie: 'sessionid=' + input.sessionId,
      },
    });
    const location = upstream.headers.get('location');
    if (location) {
      await upstream.body?.cancel();
      const next = new URL(location, origin);
      return fail(next.origin === origin && next.pathname.startsWith('/accounts/login') ? 401 : 502);
    }
    if (!upstream.ok || !upstream.body || !upstream.headers.get('content-type')?.includes('application/json')) {
      await upstream.body?.cancel();
      if (upstream.ok && upstream.headers.get('content-type')?.includes('text/html')) return await publicPage(input.id, signal);
      return fail([401, 403, 404, 429].includes(upstream.status) ? upstream.status : 502);
    }
    return new Response(boundedBody(upstream.body, 4 * 1024 * 1024), {headers: {...headers, 'Content-Type': 'application/json'}});
  } catch {
    return fail(502);
  }
}
