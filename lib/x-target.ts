export type Target = {kind: 'user'; username: string} | {kind: 'post'; id: string};

const username = /^[A-Za-z0-9_]{1,15}$/;
const hosts = new Set(['x.com', 'www.x.com', 'mobile.x.com', 'twitter.com', 'www.twitter.com', 'mobile.twitter.com']);

export function parseTarget(value: string): Target | null {
  const input = value.trim();
  const handle = input.replace(/^@/, '');
  if (username.test(handle)) return {kind: 'user', username: handle};
  try {
    const url = new URL(/^https?:\/\//i.test(input) ? input : 'https://' + input);
    if (!hosts.has(url.hostname) || url.username || url.password || url.port) return null;
    const post = /^\/(?:[A-Za-z0-9_]{1,15}|i(?:\/web)?)\/status\/(\d{1,20})(?:\/(?:video|photo)\/\d+)?\/?$/.exec(url.pathname);
    if (post) return {kind: 'post', id: post[1]};
    const profile = /^\/([A-Za-z0-9_]{1,15})\/?$/.exec(url.pathname);
    if (profile) return {kind: 'user', username: profile[1]};
  } catch { /* Unrecognized input. */ }
  return null;
}
