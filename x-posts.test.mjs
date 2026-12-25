import assert from 'node:assert/strict';
import test from 'node:test';
import {POST} from './app/api/posts/route.ts';
import {xPostErrorMessage} from './lib/x-post-errors.ts';

const origin = 'https://local.test';
const request = (body, headers = {}) => new Request(origin + '/api/posts', {
  method: 'POST', body, duplex: 'half', headers: {Origin: origin, 'Content-Type': 'application/json', ...headers},
});

test('rejects an oversized X request while reading its stream and measures bytes', async ({mock}) => {
  const fetch = mock.method(globalThis, 'fetch', () => assert.fail('Unexpected X request'));
  let cancelled = false;
  const encoder = new TextEncoder();
  const body = new ReadableStream({
    start(controller) {
      controller.enqueue(encoder.encode('好'.repeat(3000)));
      controller.enqueue(encoder.encode('好'.repeat(500)));
    },
    cancel() { cancelled = true; },
  });
  const response = await POST(request(body));
  assert.equal(response.status, 413);
  assert.equal((await response.json()).code, 'request_too_large');
  assert.equal(cancelled, true);
  assert.equal(fetch.mock.callCount(), 0);

  const invalid = await POST(request('{'));
  assert.equal(invalid.status, 400);
  assert.equal((await invalid.json()).code, 'invalid_json');
});

test('provides localized X error codes for guest access, rejected sessions, and rate limits', async ({mock}) => {
  const fetch = mock.method(globalThis, 'fetch', async () => new Response(null, {status: 429}));
  const post = {postId: '1234'};
  const check = async (body, status, code) => {
    const response = await POST(request(JSON.stringify(body)));
    assert.equal(response.status, status);
    assert.equal((await response.json()).code, code);
    assert.match(xPostErrorMessage(code, 'zh-CN'), /[\u4e00-\u9fff]/u);
    assert.doesNotMatch(xPostErrorMessage(code, 'en'), /[\u4e00-\u9fff]/u);
  };
  await check(post, 429, 'rate_limited');
  fetch.mock.mockImplementation(async () => new Response(null, {status: 404}));
  await check(post, 503, 'guest_unavailable');
  fetch.mock.mockImplementation(async url => String(url).includes('/guest/activate')
    ? Response.json({guest_token: '123'}) : Response.json({errors: [{code: 220}]}, {status: 401}));
  await check(post, 401, 'login_required');
  fetch.mock.mockImplementation(async () => new Response(null, {status: 403}));
  await check({...post, authToken: 'fixture-token', csrf: 'fixture-csrf'}, 403, 'session_rejected');
  assert.equal(xPostErrorMessage('__proto__', 'en'), xPostErrorMessage('upstream_error', 'en'));
});
