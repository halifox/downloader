import assert from 'node:assert/strict';
import test from 'node:test';
import {GET as lookup} from './app/api/facebook/post/route.ts';
import {GET as download, HEAD as downloadHeaders, POST as postDownload} from './app/api/download/route.ts';
import {GET as legacyPlayback} from './app/api/playback/route.ts';
import {parseFacebookPage} from './lib/facebook-post.ts';
import {facebookTarget} from './lib/facebook-target.ts';
import {mediaPreviewUrl} from './lib/media-preview.ts';
import {playbackSample} from './lib/x-playback.ts';

const id = '1234567890123456789';
const watch = 'https://www.facebook.com/watch/?v=' + id;
const reel = 'https://www.facebook.com/reel/' + id + '/';
const share = 'https://www.facebook.com/share/r/Example123/';
const short = 'https://fb.watch/Example123/';
const hd = 'https://video-test.xx.fbcdn.net/o1/v/clip-hd.mp4?signature=mock&part=1';
const sd = 'https://scontent-test.xx.fbcdn.net/o1/v/clip-sd.mp4?signature=mock';
const poster = 'https://scontent-test.xx.fbcdn.net/photo.jpg';
const source = {__typename: 'Video', id, videoDeliveryLegacyFields: {browser_native_hd_url: hd, browser_native_sd_url: sd},
  owner: {name: 'Example'}, savable_description: {text: 'Example video'}, thumbnailImage: {uri: poster}, publish_time: 1760000000};
const html = (data, canonical = '') => '<!doctype html><html><head>' + canonical + '</head>'
  + '<body><script type="application/json" data-sjs>' + JSON.stringify(data) + '</script></body></html>';
const canonical = '<link rel="canonical" href="' + reel + '">';
const page = html({video: source}, canonical);
const lookupRequest = url => new Request('https://local.test/api/facebook/post?' + new URLSearchParams({url}));
const mediaRequest = (url = hd, preview = false, headers, platform = 'facebook') =>
  new Request('https://local.test/api/download?' + new URLSearchParams({platform, url, name: 'facebook-' + id + '.mp4', preview: preview ? '1' : '0'}), {headers});

test('recognizes Facebook video and share links and strips tracking parameters', () => {
  for (const url of [watch, reel, 'https://m.facebook.com/video.php?v=' + id,
    'https://facebook.com/example/videos/' + id, 'https://web.facebook.com/example/videos/a-title/' + id + '/']) {
    const target = facebookTarget(url + (url.includes('?') ? '&' : '?') + 'tracking=1#fragment');
    assert.equal(target?.kind, 'video');
    assert.equal(target.id, id);
    assert.equal(target.url.href, url);
  }
  for (const url of [share, short, 'https://www.facebook.com/share/v/Example123/', 'https://www.facebook.com/share/Example123/']) {
    assert.equal(facebookTarget(url + '?tracking=1')?.kind, 'share');
  }
  for (const url of [watch.replace('www.facebook.com', 'www.facebook.com.example.test'), watch.replace('https:', 'http:'),
    watch.replace('www.facebook.com', 'name@www.facebook.com'), watch.replace('www.facebook.com', 'www.facebook.com:81'),
    'https://www.facebook.com/watch/?v=invalid', 'https://www.facebook.com/watch/live/?v=' + id, 'https://www.facebook.com/groups/example']) {
    assert.equal(facebookTarget(url), undefined);
  }
});

test('extracts the requested video and deduplicates its progressive HD and SD versions', () => {
  const other = {...source, id: '100', videoDeliveryLegacyFields: {browser_native_hd_url: hd.replace('clip-hd', 'other')}};
  const data = {video: {...source, videoDeliveryResponseFragment: {videoDeliveryResponseResult: {progressive_urls: [
    {progressive_url: sd, metadata: {quality: 'sd'}}, {progressive_url: hd, metadata: {quality: 'hd'}},
    {progressive_url: 'https://example.test/not-facebook.mp4', metadata: {quality: 'hd'}},
  ]}}}, related: [other]};
  const result = parseFacebookPage(html(data, canonical), id);
  assert.equal(result.kind, 'post');
  assert.equal(result.post.id, id);
  assert.equal(result.post.displayName, 'Example');
  assert.equal(result.post.text, 'Example video');
  assert.equal(result.post.date, '2025-10-09T08:53:20.000Z');
  assert.equal(result.post.videos[0].poster, poster);
  assert.equal(result.post.videos[0].url, hd);
  assert.deepEqual(result.post.videos[0].variants.map(({url, quality}) => [url, quality]), [[hd, 'HD'], [sd, 'SD']]);
  const modernOnly = {...data.video, videoDeliveryLegacyFields: undefined};
  assert.deepEqual(parseFacebookPage(html({video: modernOnly}), id).post.videos[0].variants.map(({url}) => url), [hd, sd]);
  assert.equal(parseFacebookPage(html({video: other}, canonical), id).kind, 'no-video');
  assert.equal(parseFacebookPage(page, '100').kind, 'no-data');
});

test('handles legacy player data, inline share metadata, and unavailable videos', () => {
  const legacy = '<script>handleServerJS(' + JSON.stringify({video_id: id, videoData: [
    {video_id: '100', hd_src: hd.replace('clip-hd', 'other')}, {sd_src: sd},
  ]}) + ');</script>';
  assert.equal(parseFacebookPage(legacy, id).post.videos[0].url, sd);

  const og = '<meta property="og:video:secure_url" content="' + hd.replaceAll('&', '&amp;') + '">'
    + '<meta content="video/mp4" property="og:video:type"><meta property="og:title" content="Example &amp; test">';
  const shared = parseFacebookPage(html({}, canonical + og));
  assert.equal(shared.post.text, 'Example & test');
  assert.equal(shared.post.videos[0].url, hd);
  assert.equal(parseFacebookPage(html({}, og), id).kind, 'no-data');
  assert.equal(parseFacebookPage(html({video: {...source, is_private: true}}, canonical), id).kind, 'unavailable');
  assert.equal(parseFacebookPage(html({video: {...source, is_live_streaming: true}}, canonical), id).kind, 'unavailable');
  assert.equal(parseFacebookPage('<form id="login_form"></form>', id).kind, 'unavailable');
  const dashOnly = {__typename: 'Video', id, playable_url_dash: 'https://video-test.xx.fbcdn.net/manifest.mpd'};
  assert.equal(parseFacebookPage(html({video: dashOnly}) + '<form id="login_form"></form>', id).kind, 'no-video');
});

test('looks up video pages through bounded, allowlisted redirects', async ({mock}) => {
  const upstream = mock.method(globalThis, 'fetch', async (url, {redirect, headers}) => {
    assert.equal(redirect, 'manual');
    assert.equal(headers.Cookie, undefined);
    if (url.href === short) return Response.redirect(share + '?tracking=1');
    if (url.href === share) return Response.redirect(reel + '?tracking=1');
    assert.equal(url.href, reel);
    return new Response(page, {headers: {'Content-Type': 'text/html'}});
  });
  const response = await lookup(lookupRequest(short));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('X-Facebook-Video-URL'), reel);
  assert.equal(response.headers.get('content-type'), 'text/plain; charset=utf-8');
  assert.equal(parseFacebookPage(await response.text(), id).kind, 'post');
  assert.equal(upstream.mock.callCount(), 3);
  assert.equal((await lookup(lookupRequest('https://example.test/'))).status, 400);
  assert.equal(upstream.mock.callCount(), 3);

  upstream.mock.mockImplementation(async () => Response.redirect('https://example.test/video.mp4'));
  assert.equal((await lookup(lookupRequest(reel))).status, 404);
  assert.equal(upstream.mock.callCount(), 4);
  upstream.mock.mockImplementation(async () => Response.redirect(reel.replace(id, '100')));
  assert.equal((await lookup(lookupRequest(reel))).status, 404);
  upstream.mock.mockImplementation(async () => Response.redirect(reel));
  assert.equal((await lookup(lookupRequest(reel))).status, 502);
  assert.equal(upstream.mock.callCount(), 10);
  upstream.mock.mockImplementation(async () => new Response(null, {status: 429}));
  assert.equal((await lookup(lookupRequest(reel))).status, 429);
  upstream.mock.mockImplementation(async () => new Response('x'.repeat(6 * 1024 * 1024 + 1), {headers: {'Content-Type': 'text/html'}}));
  assert.equal((await lookup(lookupRequest(reel))).status, 502);
});

test('streams Facebook attachments and range previews and validates media redirects', async ({mock}) => {
  const bytes = new Uint8Array([0, 0, 0, 24, 102, 116, 121, 112]);
  const upstream = mock.method(globalThis, 'fetch', async (url, {headers, redirect}) => {
    assert.equal(url.href, hd);
    assert.equal(headers.get('referer'), 'https://www.facebook.com/');
    assert.equal(redirect, 'manual');
    if (headers.get('Range') === 'bytes=0-7') {
      return new Response(bytes, {status: 206, headers: {'Content-Type': 'video/mp4', 'Content-Range': 'bytes 0-7/100', 'Accept-Ranges': 'bytes'}});
    }
    return new Response(bytes, {headers: {'Content-Type': 'video/mp4'}});
  });
  const file = await download(mediaRequest());
  assert.equal(file.status, 200);
  assert.equal(file.headers.get('Content-Disposition'), 'attachment; filename="facebook-' + id + '.mp4"');
  assert.deepEqual(new Uint8Array(await file.arrayBuffer()), bytes);
  const preview = await download(mediaRequest(hd, true, {Range: 'bytes=0-7'}));
  assert.equal(preview.status, 206);
  assert.equal(preview.headers.get('Content-Disposition'), 'inline');
  assert.equal(preview.headers.get('Content-Range'), 'bytes 0-7/100');
  assert.equal(preview.headers.get('Accept-Ranges'), 'bytes');
  assert.deepEqual(new Uint8Array(await preview.arrayBuffer()), bytes);

  upstream.mock.mockImplementation(async url => url.href === hd ? Response.redirect(sd) : new Response(bytes, {headers: {'Content-Type': 'video/mp4'}}));
  const redirected = await download(mediaRequest());
  assert.equal(redirected.status, 200);
  assert.deepEqual(new Uint8Array(await redirected.arrayBuffer()), bytes);
  upstream.mock.mockImplementation(async () => Response.redirect('https://example.test/clip.mp4'));
  assert.equal((await download(mediaRequest())).status, 422);
  upstream.mock.mockImplementation(async () => new Response('Not a video', {headers: {'Content-Type': 'text/html'}}));
  assert.equal((await download(mediaRequest())).status, 422);
  upstream.mock.mockImplementation(async () => new Response(null, {status: 416, headers: {'Content-Range': 'bytes */100'}}));
  assert.equal((await download(mediaRequest(hd, true, {Range: 'bytes=101-'}))).status, 416);
  assert.equal((await download(mediaRequest('https://video-test.xx.fbcdn.net.example.test/clip.mp4'))).status, 400);
  assert.equal((await download(mediaRequest(poster))).status, 400);
});

test('preserves media download entry points for X and Instagram', async ({mock}) => {
  const upstream = mock.method(globalThis, 'fetch', async () => new Response('test', {headers: {'Content-Type': 'video/mp4'}}));
  const x = 'https://video.twimg.com/tweet_video/test.mp4';
  const ig = 'https://scontent.example.cdninstagram.com/test.mp4';
  const legacy = await postDownload(new Request('https://local.test/api/download', {
    method: 'POST', headers: {Origin: 'https://local.test'}, body: new URLSearchParams({platform: 'x', url: x}),
  }));
  assert.equal(legacy.status, 200);
  assert.equal(legacy.headers.get('Content-Disposition'), 'attachment; filename="x-video.mp4"');
  assert.equal((await download(mediaRequest(ig, false, undefined, 'instagram'))).headers.get('Content-Disposition')?.startsWith('attachment'), true);
  assert.equal(upstream.mock.callCount(), 2);
});

test('streams named X video and photo attachments before the upstream body closes', async ({mock}) => {
  for (const [url, name, type, filename] of [
    ['https://video.twimg.com/tweet_video/test.mp4', 'x-123-1-2.mp4', 'video/mp4', 'x-123-1-2.mp4'],
    ['https://pbs.twimg.com/media/test?name=orig', 'x-123-photo-1', 'image/webp', 'x-123-photo-1.webp'],
    ['https://pbs.twimg.com/media/test?name=orig', 'photo with spaces', 'image/jpeg', 'x-photo.jpg'],
  ]) {
    let stream;
    const body = new ReadableStream({start(controller) { stream = controller; }});
    const upstream = mock.method(globalThis, 'fetch', async () => new Response(body, {headers: {'Content-Type': type}}));
    const request = new Request('https://local.test/api/download?' + new URLSearchParams({platform: 'x', url, name}));
    const file = await download(request);
    assert.equal(file.status, 200);
    assert.equal(file.headers.get('Content-Disposition'), 'attachment; filename="' + filename + '"');
    assert.equal(file.body, body);
    const reader = file.body.getReader();
    const first = new Uint8Array([1, 2]);
    stream.enqueue(first);
    assert.deepEqual(await reader.read(), {value: first, done: false});
    stream.close();
    assert.equal((await reader.read()).done, true);
    upstream.mock.restore();
  }
});

test('sets the platform referrer and forwards byte ranges for all video previews', async ({mock}) => {
  const samples = new Map([
    ['x', ['https://video.twimg.com/amplify_video/test/vid/avc1/720x1280/clip.mp4?tag=29', 'https://x.com/']],
    ['instagram', ['https://scontent.example.cdninstagram.com/test.mp4', 'https://www.instagram.com/']],
    ['tiktok', ['https://v16-webapp-prime.us.tiktok.com/video/tos/example/', 'https://www.tiktok.com/']],
    ['facebook', [hd, 'https://www.facebook.com/']],
  ]);
  const upstream = mock.method(globalThis, 'fetch', async (url, {method, headers, redirect}) => {
    assert.equal(redirect, 'manual');
    assert.equal(headers.get('Range'), 'bytes=1-2');
    assert.equal(headers.get('Cookie'), null);
    assert.equal(headers.get('Origin'), null);
    assert.equal(headers.get('Authorization'), null);
    const sample = [...samples.values()].find(([address]) => address === url.href);
    assert.ok(sample || url.href === playbackSample);
    assert.equal(headers.get('Referer'), sample?.[1] ?? 'https://x.com/');
    return new Response(method === 'HEAD' ? null : 'ab', {status: 206, headers: {
      'Content-Type': 'application/mp4', 'Content-Range': 'bytes 1-2/10', 'Content-Length': '2', 'Accept-Ranges': 'bytes',
    }});
  });
  const headers = {Range: 'bytes=1-2', Referer: 'https://local.test/', Origin: 'https://local.test', Cookie: 'test=fixture', Authorization: 'Bearer fixture'};
  for (const [platform, [url]] of samples) {
    const requestUrl = platform === 'tiktok' ? mediaRequest(url, true, headers, platform).url
      : new URL(mediaPreviewUrl(platform, url), 'https://local.test');
    const response = await download(new Request(requestUrl, {headers}));
    assert.equal(response.status, 206, platform);
    assert.equal(response.headers.get('Content-Disposition'), 'inline');
    assert.equal(response.headers.get('Content-Range'), 'bytes 1-2/10');
    assert.equal(response.headers.get('Content-Type'), 'video/mp4');
    assert.equal(await response.text(), 'ab');
    const head = await downloadHeaders(new Request(requestUrl, {method: 'HEAD', headers}));
    assert.equal(head.status, 206, platform);
    assert.equal(head.headers.get('Content-Length'), '2');
    assert.equal(head.body, null);
  }
  const legacy = await legacyPlayback(new Request('https://local.test/api/playback', {headers}));
  assert.equal(legacy.status, 206);
  assert.equal(await legacy.text(), 'ab');
  upstream.mock.mockImplementation(async () => new Response(null, {status: 403}));
  assert.equal((await download(mediaRequest(hd, true))).status, 403);
  assert.equal((await download(mediaRequest(hd))).status, 422);
});
