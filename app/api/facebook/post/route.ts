import {boundedText} from '../../../../lib/bounded-text.ts';
import {facebookTarget, type FacebookTarget} from '../../../../lib/facebook-target.ts';

const headers = {'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff'};
const fail = (status: number) => new Response(null, {status, headers});
const pageHeaders = {
  Accept: 'text/html',
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36',
};

export async function GET(request: Request) {
  const initial = facebookTarget(new URL(request.url).searchParams.get('url') ?? '');
  if (!initial) return fail(400);
  let target: FacebookTarget = initial;

  try {
    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(20_000)]);
    for (let redirects = 0; redirects <= 4; redirects++) {
      const page = await fetch(target.url, {redirect: 'manual', cache: 'no-store', signal, headers: pageHeaders});
      if ([301, 302, 303, 307, 308].includes(page.status)) {
        const location = page.headers.get('location');
        await page.body?.cancel();
        const next = location ? facebookTarget(location, target.url) : undefined;
        if (!next) return fail(404);
        if (target.kind === 'video' && (next.kind !== 'video' || next.id !== target.id)) return fail(404);
        target = next;
        continue;
      }
      if (!page.ok || !page.body || !/^text\/html\b/i.test(page.headers.get('content-type') ?? '')) {
        await page.body?.cancel();
        return fail([401, 403, 404, 410, 429, 451].includes(page.status) ? page.status : 502);
      }

      const html = await boundedText(page, 6 * 1024 * 1024);
      return new Response(html, {headers: {
        ...headers, 'Content-Type': 'text/plain; charset=utf-8', 'X-Facebook-Video-URL': target.url.href,
      }});
    }
    return fail(502);
  } catch { return fail(502); }
}
