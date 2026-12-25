import type {Language} from './site-pages.ts';

const messages = {
  request_rejected: ['仅接受本站页面的 JSON 请求。', 'This endpoint accepts JSON requests from this site only.'],
  request_too_large: ['请求过长。', 'The request is too large.'],
  invalid_json: ['请求格式不正确。', 'The request format is invalid.'],
  invalid_input: ['请检查帖子链接、用户名和两项会话值。', 'Check the post link, username, and both session values.'],
  rate_limited: ['X 暂时限制了请求频率，请稍后再试。', 'X is rate-limiting requests. Try again later.'],
  guest_unavailable: ['X 访客查询暂时不可用，请使用自己的 X Cookie 继续。', 'X guest access is unavailable. Use your own X cookies to continue.'],
  guest_activation_failed: ['暂时无法获取 X 访客令牌，请稍后重试。', 'Could not start an X guest session. Try again later.'],
  guest_token_invalid: ['X 未返回有效的访客令牌。', 'X did not return a valid guest token.'],
  guest_rejected: ['X 拒绝了访客查询，请稍后重试。', 'X rejected the guest request. Try again later.'],
  session_rejected: ['X 拒绝了会话或请求，请检查 Cookie 是否有效。', 'X rejected the session or request. Check that your cookies are still valid.'],
  post_unavailable: ['找不到可读取的公开帖子。', 'Could not find a readable public post.'],
  account_unavailable: ['找不到可读取的公开账号。', 'Could not find a readable public account.'],
  query_unavailable: ['X 帖子查询暂时不可用。', 'X post lookup is temporarily unavailable.'],
  public_only: ['此版本仅展示公开账号。', 'Only posts from public accounts are supported.'],
  login_required: ['X 要求登录后才能查看请求的内容。', 'X requires you to sign in to see the requested content.'],
  timeline_unavailable: ['X 未返回可读取的用户时间线，请稍后重试。', 'X did not return a readable timeline. Try again later.'],
  upstream_error: ['无法读取 X 的帖子数据，请稍后重试。', 'Could not read the X post data. Try again later.'],
} satisfies Record<string, [string, string]>;

export type XPostErrorCode = keyof typeof messages;

export function xPostErrorMessage(code: unknown, language: Language) {
  const message = typeof code === 'string' && Object.hasOwn(messages, code)
    ? messages[code as XPostErrorCode] : messages.upstream_error;
  return message[language === 'en' ? 1 : 0];
}
