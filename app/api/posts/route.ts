const bearer = 'AAAAAAAAAAAAAAAAAAAAANRILgAAAAAAnNwIzUejRCOuH5E6I8xnZz4puTs%3D1Zv7ttfk8LF81IUq16cHjhLTvJu4FA33AGWWjCpTnA';
function reply(body: object, status = 200) {
  return Response.json(body, {status, headers: {'Cache-Control':'private, no-store'}});
}

export async function POST(req: Request) {
  if (req.headers.get('origin') !== new URL(req.url).origin || !req.headers.get('content-type')?.startsWith('application/json')) return reply({error:'仅接受本站页面的请求。'}, 403);
  let input;
  try { const raw = await req.text(); if (raw.length > 10000) return reply({error:'请求过长。'},413); input = JSON.parse(raw); } catch { return reply({error:'请求格式不正确。'},400); }
  const username = typeof input?.username === 'string' ? input.username.trim().replace(/^@/,'') : '';
  const postId = input?.postId;
  const single = typeof postId === 'string' && /^\d{1,20}$/.test(postId);
  const cursor = input?.cursor ?? '';
  const validToken = (value: unknown): value is string => typeof value === 'string' && /^[A-Za-z0-9%._~-]{8,512}$/.test(value);
  if ((!single && (postId !== undefined || !/^[A-Za-z0-9_]{1,15}$/.test(username))) || typeof cursor !== 'string' || cursor.length > 4096 || !validToken(input?.authToken) || !validToken(input?.csrf)) return reply({error:'请检查帖子链接、用户名和两项会话值。'},400);
  const names = ['xclientsfeaturesappviewerisloggedin','xclientsfeaturestranslationgroktranslatedpostenabled','replydownvoteenabled','postctafetchenabled','xclientsfeaturestweetcomponentsgrokanalyzepost','xclientsfeaturestranslationnoteautotranslationenabled','liveeventpostcontextenabled','sportspostcontextenabled'];
  const vars = {screenName:username, cursor, count:100, sortByMostLiked:false, ...Object.fromEntries(names.map((n,i) => ['__relay_internal__pv__'+n+'relayprovider',i<2]))};
  const id = single ? process.env.X_POST_QUERY_ID || 'U8lc5aomF5krJzZ9vJ9wxg' : process.env.X_USER_TWEETS_QUERY_ID || 'jiF1DduqwzFSPmvRffg82g';
  const url = new URL('https://x.com');
  url.pathname = '/i/api/graphql/' + encodeURIComponent(id) + (single ? '/TweetResultByRestId' : '/UserTweets');
  url.searchParams.set('variables',JSON.stringify(single ? {tweetId:postId, withCommunity:false, includePromotedContent:false, withVoice:false, withBirdwatchNotes:true} : vars));
  if (single) {
    const enabled = 'creator_subscriptions_tweet_preview_api_enabled communities_web_enable_tweet_community_results_fetch c9s_tweet_anatomy_moderator_badge_enabled responsive_web_grok_analyze_post_followups_enabled rweb_cashtags_composer_attachment_enabled responsive_web_jetfuel_frame rweb_sports_post_context_enabled x_elections_post_context_enabled responsive_web_grok_share_attachment_enabled responsive_web_grok_annotations_enabled articles_preview_enabled responsive_web_edit_tweet_api_enabled graphql_is_translatable_rweb_tweet_is_translatable_enabled view_counts_everywhere_api_enabled longform_notetweets_consumption_enabled responsive_web_twitter_article_tweet_consumption_enabled content_disclosure_indicator_enabled content_disclosure_ai_generated_indicator_enabled responsive_web_grok_show_grok_translated_post responsive_web_grok_analysis_button_from_backend post_ctas_fetch_enabled rweb_cashtags_enabled freedom_of_speech_not_reach_fetch_enabled standardized_nudges_misinfo tweet_with_visibility_results_prefer_gql_limited_actions_policy_enabled longform_notetweets_rich_text_read_enabled profile_label_improvements_pcf_label_in_post_enabled responsive_web_profile_redirect_enabled responsive_web_nested_quote_preview_enabled responsive_web_grok_image_annotation_enabled responsive_web_grok_imagine_annotation_enabled responsive_web_made_on_x_label_enabled responsive_web_grok_community_note_auto_translation_is_enabled responsive_web_graphql_timeline_navigation_enabled';
    const disabled = 'premium_content_api_read_enabled responsive_web_grok_analyze_button_fetch_trends_enabled rweb_conversational_replies_downvote_enabled longform_notetweets_inline_media_enabled rweb_tipjar_consumption_enabled verified_phone_label_enabled';
    url.searchParams.set('features', JSON.stringify(Object.fromEntries([ ...enabled.split(' ').map(key => [key, true]), ...disabled.split(' ').map(key => [key, false]) ])));
  }
  try {
    const res = await fetch(url, {redirect:'manual', cache:'no-store', signal:AbortSignal.timeout(15000), headers:{
      accept:'application/json', authorization:'Bearer '+bearer, cookie:'auth_token='+input.authToken+'; ct0='+input.csrf,
      'x-csrf-token':input.csrf, 'x-twitter-auth-type':'OAuth2Session', 'x-twitter-active-user':'yes',
    }});
    if (res.status === 429) return reply({error:'X 暂时限制了请求频率，请稍后再试。'},429);
    if ([401,403].includes(res.status)) return reply({error:'X 拒绝了会话或请求。请检查会话是否还有效；也可能是网页接口不再接受此请求。'},res.status);
    if (!res.ok) return reply({error:'X 时间线暂时不可用，未推进分页。'},502);
    const data = await res.json() as {data?: Record<string, any>};
    if (single) {
      const result = data.data?.tweetResult?.result ?? data.data?.tweet_result?.result;
      const author = (result?.tweet ?? result)?.core?.user_results?.result;
      if (author?.privacy?.protected === true || author?.legacy?.protected === true) return reply({error:'此版本仅展示公开账号。'},403);
      return reply(data);
    }
    const user = data?.data?.user_result_by_screen_name?.result ?? data?.data?.user?.result;
    if (user?.privacy?.protected === true || user?.legacy?.protected === true) return reply({error:'此版本仅展示公开账号。'},403);
    return reply(data);
  } catch { return reply({error:'无法读取 X 的帖子数据，可能是请求超时或接口已变更。'},502); }
}
