import assert from 'node:assert/strict';
import test from 'node:test';
import {GET as lookup} from './app/api/tiktok/post/route.ts';
import {GET as media, HEAD as mediaHead} from './app/api/tiktok/media/route.ts';
import {mediaPreviewUrl} from './lib/media-preview.ts';

const id = '7691066504380452110';
const post = 'https://www.tiktok.com/@nasa/video/' + id;
const short = 'https://vt.tiktok.com/Example/';
const canonical = 'https://www.tiktok.com/@i/video/' + id;
const download = 'https://v16-webapp-prime.tiktok.com/video/tos/download/';
const play = 'https://v16-webapp-prime.tiktok.com/video/tos/play/';
const mirror = 'https://v19.tiktokcdn.com/video/tos/mirror/';
const base = 'https://local.test';
const getLookup = (url = post) => new Request(base + '/api/tiktok/post?' + new URLSearchParams({url, format: 'json'}));
const getMedia = (preview = true, method = 'GET') => new Request(base + (preview ? mediaPreviewUrl('tiktok', post)
  : '/api/tiktok/media?' + new URLSearchParams({post})), {method, headers: {Range: 'bytes=0-1', Cookie: 'sessionid=local'}});

function page(video, cookies = []) {
  const headers = new Headers({'Content-Type': 'text/html'});
  for (const cookie of cookies) headers.append('Set-Cookie', cookie);
  const data = {__DEFAULT_SCOPE__: {'webapp.video-detail': {itemInfo: {itemStruct: {id, video, author: {uniqueId: 'nasa'}}}}}};
  return new Response('<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__">' + JSON.stringify(data) + '</script>', {headers});
}

test('normalizes handleless share redirects and probes creator-provided downloads in the visitor session', async ({mock}) => {
  const upstream = mock.method(globalThis, 'fetch', async (url, options) => {
    const headers = new Headers(options.headers);
    assert.equal(options.redirect, 'manual');
    if (url.href === short) return Response.redirect('https://www.tiktok.com/@/video/' + id + '?tracking=1');
    if (url.href === canonical) return page({downloadAddr: download}, [
      'ttwid=visitor; Domain=.tiktok.com; Path=/; Secure', 'sessionid=private; Domain=.tiktok.com; Path=/',
      'msToken=host-only; Path=/', 'tt_webid=expired; Domain=.tiktok.com; Path=/; Max-Age=0',
    ]);
    assert.equal(url.href, download);
    assert.equal(options.method, 'GET');
    assert.equal(headers.get('Range'), 'bytes=0-1');
    assert.equal(headers.get('Referer'), canonical);
    assert.equal(headers.get('Cookie'), 'ttwid=visitor');
    return new Response('ab', {status: 206, headers: {'Content-Type': 'video/mp4', 'Content-Range': 'bytes 0-1/20'}});
  });
  const response = await lookup(getLookup(short));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('X-TikTok-Video-URL'), canonical);
  assert.equal(response.headers.has('Set-Cookie'), false);
  const data = await response.json();
  assert.equal(data.kind, 'post');
  assert.equal(data.downloadable, true);
  assert.equal(data.post.author, 'nasa');
  assert.equal(data.post.videos[0].url, '');
  assert.doesNotMatch(JSON.stringify(data), /ttwid|v16-webapp/);
  assert.equal(upstream.mock.callCount(), 3);
});

test('tries allowed playback mirrors and keeps TikTok cookies off other domains', async ({mock}) => {
  const seen = [];
  mock.method(globalThis, 'fetch', async (url, options) => {
    seen.push(url.href);
    const headers = new Headers(options.headers);
    if (url.href === post) return page({playAddr: play, downloadAddr: download,
      bitrateInfo: [{PlayAddr: {UrlList: [mirror, 'https://evil.test/video/tos/not-allowed/']}}]},
    ['ttwid=visitor; Domain=.tiktok.com; Path=/']);
    assert.equal(headers.get('Range'), 'bytes=0-1');
    if (url.href === play || url.href === download) {
      assert.equal(headers.get('Cookie'), 'ttwid=visitor');
      return new Response(null, {status: 403});
    }
    assert.equal(url.href, mirror);
    assert.equal(headers.get('Cookie'), null);
    return new Response(options.method === 'HEAD' ? null : 'ab', {status: 206, headers: {
      'Content-Type': 'video/mp4', 'Content-Range': 'bytes 0-1/20', 'Accept-Ranges': 'bytes',
    }});
  });
  const response = await media(getMedia());
  assert.equal(response.status, 206);
  assert.equal(response.headers.get('Content-Disposition'), 'inline');
  assert.equal(response.headers.get('Content-Range'), 'bytes 0-1/20');
  assert.equal(await response.text(), 'ab');
  assert.deepEqual(seen, [post, play, download, mirror]);
  const headerOnly = await mediaHead(getMedia(true, 'HEAD'));
  assert.equal(headerOnly.status, 206);
  assert.equal(headerOnly.body, null);
});

test('offers an MP4 attachment from the playback address when there is no download address', async ({mock}) => {
  mock.method(globalThis, 'fetch', async (url, options) => {
    if (url.href === post) return page({playAddr: play});
    assert.equal(url.href, play);
    const range = new Headers(options.headers).get('Range');
    if (range) {
      assert.equal(range, 'bytes=0-1');
      return new Response('ab', {status: 206, headers: {'Content-Type': 'video/mp4', 'Content-Range': 'bytes 0-1/4'}});
    }
    return new Response('abcd', {headers: {'Content-Type': 'video/mp4', 'Content-Length': '4'}});
  });
  const result = await (await lookup(getLookup())).json();
  assert.equal(result.kind, 'post');
  assert.equal(result.downloadable, true);
  const attachment = await media(getMedia(false));
  assert.equal(attachment.status, 200);
  assert.equal(attachment.headers.get('Content-Disposition'), 'attachment; filename="tiktok-' + id + '.mp4"');
  assert.equal(attachment.headers.get('Content-Length'), '4');
  assert.equal(await attachment.text(), 'abcd');
});

test('falls back from a rejected download address and reports failure if every address is rejected', async ({mock}) => {
  const seen = [];
  const upstream = mock.method(globalThis, 'fetch', async url => {
    seen.push(url.href);
    if (url.href === post) return page({downloadAddr: download, playAddr: play});
    if (url.href === download) return new Response(null, {status: 403});
    assert.equal(url.href, play);
    return new Response('abcd', {headers: {'Content-Type': 'video/mp4'}});
  });
  const response = await media(getMedia(false));
  assert.equal(response.status, 200);
  assert.equal(await response.text(), 'abcd');
  assert.deepEqual(seen, [post, download, play]);
  upstream.mock.mockImplementation(async url => url.href === post ? page({}) : assert.fail('No media to fetch'));
  assert.equal((await (await lookup(getLookup())).json()).downloadable, false);
  assert.equal((await media(getMedia(false))).status, 422);
  upstream.mock.mockImplementation(async url => url.href === post ? page({downloadAddr: download, playAddr: play}) : new Response(null, {status: 403}));
  assert.equal((await (await lookup(getLookup())).json()).downloadable, false);
  assert.equal((await media(getMedia(false))).status, 403);
});
