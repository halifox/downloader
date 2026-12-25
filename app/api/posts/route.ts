import {BodySizeLimitError, boundedText} from '../../../lib/bounded-text.ts';
import {readTimeline} from '../../../lib/timeline.ts';
import {xPostErrorMessage, type XPostErrorCode} from '../../../lib/x-post-errors.ts';

const bearer = 'AAAAAAAAAAAAAAAAAAAAANRILgAAAAAAnNwIzUejRCOuH5E6I8xnZz4puTs%3D1Zv7ttfk8LF81IUq16cHjhLTvJu4FA33AGWWjCpTnA';
function reply(body: object, status = 200) {
  return Response.json(body, {status, headers: {'Cache-Control':'private, no-store'}});
}

function fail(code: XPostErrorCode, status: number) {
  return reply({code, error: xPostErrorMessage(code, 'zh-CN')}, status);
}

export async function POST(req: Request) {
  if (req.headers.get('origin') !== new URL(req.url).origin || req.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') return fail('request_rejected', 403);
  let input;
  try { input = JSON.parse(await boundedText(req, 10_000)); }
  catch (error) { return error instanceof BodySizeLimitError ? fail('request_too_large', 413) : fail('invalid_json', 400); }
  const username = typeof input?.username === 'string' ? input.username.trim().replace(/^@/,'') : '';
  const postId = input?.postId;
  const single = typeof postId === 'string' && /^\d{1,20}$/.test(postId);
  const cursor = input?.cursor ?? '';
  const validToken = (value: unknown): value is string => typeof value === 'string' && /^[A-Za-z0-9%._~-]{8,512}$/.test(value);
  const guest = input?.authToken === undefined && input?.csrf === undefined;
  if ((!single && (postId !== undefined || !/^[A-Za-z0-9_]{1,15}$/.test(username))) || typeof cursor !== 'string' || cursor.length > 4096 || (!guest && (!validToken(input?.authToken) || !validToken(input?.csrf)))) return fail('invalid_input', 400);
  const names = ['xclientsfeaturesappviewerisloggedin','xclientsfeaturestranslationgroktranslatedpostenabled','replydownvoteenabled','postctafetchenabled','xclientsfeaturestweetcomponentsgrokanalyzepost','xclientsfeaturestranslationnoteautotranslationenabled','liveeventpostcontextenabled','sportspostcontextenabled'];
  const vars = {screenName:username, cursor, count:100, sortByMostLiked:false, ...Object.fromEntries(names.map((n,i) => ['__relay_internal__pv__'+n+'relayprovider',i<2 && !(guest && i === 0)]))};
  const id = single
    ? guest ? process.env.X_GUEST_POST_QUERY_ID || '2ICDjqPd81tulZcYrtpTuQ' : process.env.X_POST_QUERY_ID || 'U8lc5aomF5krJzZ9vJ9wxg'
    : process.env.X_USER_TWEETS_QUERY_ID || 'jiF1DduqwzFSPmvRffg82g';
  const url = new URL('https://x.com');
  url.pathname = '/i/api/graphql/' + encodeURIComponent(id) + (single ? '/TweetResultByRestId' : '/UserTweets');
  url.searchParams.set('variables',JSON.stringify(single ? {tweetId:postId, withCommunity:false, includePromotedContent:false, withVoice:false, withBirdwatchNotes:true} : vars));
  if (single) {
    const enabled = 'creator_subscriptions_tweet_preview_api_enabled communities_web_enable_tweet_community_results_fetch c9s_tweet_anatomy_moderator_badge_enabled responsive_web_grok_analyze_post_followups_enabled rweb_cashtags_composer_attachment_enabled responsive_web_jetfuel_frame rweb_sports_post_context_enabled x_elections_post_context_enabled responsive_web_grok_share_attachment_enabled responsive_web_grok_annotations_enabled articles_preview_enabled responsive_web_edit_tweet_api_enabled graphql_is_translatable_rweb_tweet_is_translatable_enabled view_counts_everywhere_api_enabled longform_notetweets_consumption_enabled responsive_web_twitter_article_tweet_consumption_enabled content_disclosure_indicator_enabled content_disclosure_ai_generated_indicator_enabled responsive_web_grok_show_grok_translated_post responsive_web_grok_analysis_button_from_backend post_ctas_fetch_enabled rweb_cashtags_enabled freedom_of_speech_not_reach_fetch_enabled standardized_nudges_misinfo tweet_with_visibility_results_prefer_gql_limited_actions_policy_enabled longform_notetweets_rich_text_read_enabled profile_label_improvements_pcf_label_in_post_enabled responsive_web_profile_redirect_enabled responsive_web_nested_quote_preview_enabled responsive_web_grok_image_annotation_enabled responsive_web_grok_imagine_annotation_enabled responsive_web_made_on_x_label_enabled responsive_web_grok_community_note_auto_translation_is_enabled responsive_web_graphql_timeline_navigation_enabled';
    const disabled = 'premium_content_api_read_enabled responsive_web_grok_analyze_button_fetch_trends_enabled rweb_conversational_replies_downvote_enabled longform_notetweets_inline_media_enabled rweb_tipjar_consumption_enabled verified_phone_label_enabled';
    url.searchParams.set('features', JSON.stringify(Object.fromEntries([ ...enabled.split(' ').map(key => [key, true]), ...disabled.split(' ').map(key => [key, false]) ])));
  }
  try {
    const signal = AbortSignal.any([req.signal, AbortSignal.timeout(15_000)]);
    const headers = new Headers({accept:'application/json', authorization:'Bearer '+bearer});
    if (guest) {
      const activation = await fetch('https://api.x.com/1.1/guest/activate.json', {method:'POST', redirect:'manual', cache:'no-store', signal, headers});
      if (!activation.ok) {
        await activation.body?.cancel();
        if (activation.status === 429) return fail('rate_limited', 429);
        if (activation.status === 404) return fail('guest_unavailable', 503);
        return fail('guest_activation_failed', 502);
      }
      const {guest_token: token} = await activation.json() as {guest_token?: unknown};
      if (typeof token !== 'string' || !/^\d+$/.test(token)) return fail('guest_token_invalid', 502);
      headers.set('x-guest-token', token);
    } else {
      headers.set('cookie', 'auth_token='+input.authToken+'; ct0='+input.csrf);
      headers.set('x-csrf-token', input.csrf);
      headers.set('x-twitter-auth-type', 'OAuth2Session');
      headers.set('x-twitter-active-user', 'yes');
    }
    const res = await fetch(url, {redirect:'manual', cache:'no-store', signal, headers});
    const rejected = res.status === 401 || res.status === 403;
    const guestErrorJson = guest && rejected && res.headers.get('content-type')?.includes('json');
    if (!res.ok && !guestErrorJson) {
      await res.body?.cancel();
      if (res.status === 429) return fail('rate_limited', 429);
      if (rejected) return guest ? fail('guest_rejected', 502) : fail('session_rejected', res.status);
      if (res.status === 404) return fail(single ? 'post_unavailable' : 'account_unavailable', 404);
      return fail('query_unavailable', 502);
    }
    const data = await res.json() as {data?: Record<string, any>; errors?: {code?: number; message?: string}[]};
    const requiresLogin = guest && data.errors?.some(error => error.code === 220 || /not authorized to (?:see|view)|(?:login|log in|sign in) (?:is )?required/i.test(error.message ?? ''));
    if (single) {
      const result = data.data?.tweetResult?.result ?? data.data?.tweet_result?.result;
      const author = (result?.tweet ?? result)?.core?.user_results?.result;
      if (result?.reason === 'Protected' || author?.privacy?.protected === true || author?.legacy?.protected === true) return fail('public_only', 403);
      if (guest && (result?.reason === 'NsfwLoggedOut' || result?.reason === 'NsfwViewerHasNoStatedAge' || requiresLogin)) {
        return fail('login_required', 401);
      }
      if (!res.ok) return fail('guest_rejected', 502);
      return reply(data);
    }
    const {user, instructions} = readTimeline(data);
    if (user?.privacy?.protected === true || user?.legacy?.protected === true) return fail('public_only', 403);
    if (requiresLogin) return fail('login_required', 401);
    if (!res.ok) return fail('guest_rejected', 502);
    if (user?.__typename === 'UserUnavailable') return fail('timeline_unavailable', 404);
    if (!instructions) {
      return guest ? fail('guest_unavailable', 503) : fail('timeline_unavailable', 502);
    }
    return reply(data);
  } catch { return fail('upstream_error', 502); }
}
