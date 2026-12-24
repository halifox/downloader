import { parseTimeline } from '@/lib/timeline';

const bearer = 'AAAAAAAAAAAAAAAAAAAAANRILgAAAAAAnNwIzUejRCOuH5E6I8xnZz4puTs%3D1Zv7ttfk8LF81IUq16cHjhLTvJu4FA33AGWWjCpTnA';
function reply(body: object, status = 200) {
  return Response.json(body, {status, headers: {'Cache-Control':'private, no-store'}});
}

export async function POST(req: Request) {
  if (req.headers.get('origin') !== new URL(req.url).origin || !req.headers.get('content-type')?.startsWith('application/json')) return reply({error:'仅接受本站页面的请求。'}, 403);
  let input;
  try { const raw = await req.text(); if (raw.length > 10000) return reply({error:'请求过长。'},413); input = JSON.parse(raw); } catch { return reply({error:'请求格式不正确。'},400); }
  const username = typeof input?.username === 'string' ? input.username.trim().replace(/^@/,'') : '';
  const cursor = input?.cursor ?? '';
  const validToken = (value: unknown): value is string => typeof value === 'string' && /^[A-Za-z0-9%._~-]{8,512}$/.test(value);
  if (!/^[A-Za-z0-9_]{1,15}$/.test(username) || typeof cursor !== 'string' || cursor.length > 4096 || !validToken(input?.authToken) || !validToken(input?.csrf)) return reply({error:'请检查用户名和两项会话值。'},400);
  const names = ['xclientsfeaturesappviewerisloggedin','xclientsfeaturestranslationgroktranslatedpostenabled','replydownvoteenabled','postctafetchenabled','xclientsfeaturestweetcomponentsgrokanalyzepost','xclientsfeaturestranslationnoteautotranslationenabled','liveeventpostcontextenabled','sportspostcontextenabled'];
  const vars = {screenName:username, cursor, count:100, sortByMostLiked:false, ...Object.fromEntries(names.map((n,i) => ['__relay_internal__pv__'+n+'relayprovider',i<2]))};
  const id = process.env.X_USER_TWEETS_QUERY_ID || 'jiF1DduqwzFSPmvRffg82g';
  const url = new URL('https://x.com');
  url.pathname = '/i/api/graphql/' + encodeURIComponent(id) + '/UserTweets';
  url.searchParams.set('variables',JSON.stringify(vars));
  try {
    const res = await fetch(url, {redirect:'manual', cache:'no-store', signal:AbortSignal.timeout(15000), headers:{
      accept:'application/json', authorization:'Bearer '+bearer, cookie:'auth_token='+input.authToken+'; ct0='+input.csrf,
      'x-csrf-token':input.csrf, 'x-twitter-auth-type':'OAuth2Session', 'x-twitter-active-user':'yes',
    }});
    if (res.status === 429) return reply({error:'X 暂时限制了请求频率，请稍后再试。'},429);
    if ([401,403].includes(res.status)) return reply({error:'X 拒绝了会话或请求。请检查会话是否还有效；也可能是网页接口不再接受此请求。'},res.status);
    if (!res.ok) return reply({error:'X 时间线暂时不可用，未推进分页。'},502);
    const data = await res.json() as {data?: Record<string, any>};
    const user = data?.data?.user_result_by_screen_name?.result ?? data?.data?.user?.result;
    if (user?.privacy?.protected === true || user?.legacy?.protected === true) return reply({error:'此版本仅展示公开账号。'},403);
    return reply(parseTimeline(data,cursor));
  } catch { return reply({error:'无法读取 X 的时间线结构，可能是请求超时、账号不可见或接口已变更。'},502); }
}
