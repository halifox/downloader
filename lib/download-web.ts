const videoMetaFields = new Set(['og:video:secure_url', 'og:video:url', 'og:video', 'twitter:player:stream']);

type JsonRecord = Record<string, unknown>;

function record(value: unknown): JsonRecord | undefined {
  if (value && typeof value === 'object' && !Array.isArray(value)) return value as JsonRecord;
}

function decodeHtml(value: string): string {
  return value.replace(/&(?:amp|quot|apos|#(?:x[0-9a-f]+|[0-9]+));/gi, entity => {
    const name = entity.slice(1, -1).toLowerCase();
    if (name === 'amp') return '&';
    if (name === 'quot') return '"';
    if (name === 'apos') return "'";
    const point = name[1] === 'x' ? Number.parseInt(name.slice(2), 16) : Number(name.slice(1));
    return point > 0 && point <= 0x10ffff ? String.fromCodePoint(point) : entity;
  });
}

function attributes(tag: string): Map<string, string> {
  const attrs = new Map<string, string>();
  for (const [, name, quoted, singleQuoted, bare] of tag.matchAll(/([^\s=<>/]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s'"=<>]+))/g)) {
    const key = name.toLowerCase();
    if (!attrs.has(key)) attrs.set(key, decodeHtml(quoted ?? singleQuoted ?? bare));
  }
  return attrs;
}

function collectJson(platform: string, root: unknown, add: (value: unknown) => void) {
  const stack = [root];
  for (let checked = 0; stack.length && checked < 100_000; checked++) {
    const value = stack.pop();
    if (Array.isArray(value)) {
      for (const child of value) stack.push(child);
      continue;
    }
    const item = record(value);
    if (!item) continue;

    if (platform === 'instagram') {
      add(item.video_url);
      if (Array.isArray(item.video_versions)) {
        for (const version of item.video_versions) add(record(version)?.url);
      }
    } else if (platform === 'facebook') {
      add(item.playable_url_quality_hd);
      add(item.browser_native_hd_url);
      add(item.playable_url);
      add(item.browser_native_sd_url);
    } else if (platform === 'pinterest') {
      for (const version of Object.values(record(item.video_list) ?? {})) {
        add(record(version)?.url);
      }
    } else if (platform === 'bilibili') {
      if (Array.isArray(item.durl) && item.durl.length === 1) add(record(item.durl[0])?.url);
    }
    const types = Array.isArray(item['@type']) ? item['@type'] : [item['@type']];
    if (types.includes('VideoObject')) add(item.contentUrl);
    for (const child of Object.values(item)) {
      if (child && typeof child === 'object') stack.push(child);
    }
  }
}

/** Returns untrusted candidates. The caller must validate the CDN and response type. */
export function extractWebVideo(platform: string, html: string): string[] {
  const candidates = new Set<string>();
  const add = (value: unknown) => {
    if (typeof value !== 'string') return;
    try {
      const url = new URL(value.startsWith('//') ? 'https:' + value : value);
      if (url.protocol !== 'https:' || url.username || url.password || url.port) return;
      if (/\.(?:m3u8|mpd|m4s|ts)$/i.test(url.pathname)) return;
      url.hash = '';
      candidates.add(url.href);
    } catch {
      // Ignore malformed and relative addresses.
    }
  };

  const scripts = /<script\b((?:"[^"]*"|'[^']*'|[^'">])*)>([\s\S]*?)<\/script\s*>/gi;
  const markup = html.replace(scripts, ' ').replace(/<!--[\s\S]*?-->/g, ' ');
  for (const [, tag] of markup.matchAll(/<meta\b((?:"[^"]*"|'[^']*'|[^'">])*)>/gi)) {
    const attrs = attributes(tag);
    const field = attrs.get('property') ?? attrs.get('name');
    if (field && videoMetaFields.has(field.toLowerCase())) add(attrs.get('content'));
  }

  for (const [, tag, source] of html.replace(/<!--[\s\S]*?-->/g, ' ').matchAll(scripts)) {
    const attrs = attributes(tag);
    const id = attrs.get('id');
    const type = attrs.get('type')?.toLowerCase();
    const tiktokState = platform === 'tiktok' && (id === '__UNIVERSAL_DATA_FOR_REHYDRATION__' || id === 'SIGI_STATE');
    const bilibiliState = platform === 'bilibili' && /^\s*window\.__playinfo__\s*=/.test(source);
    if (bilibiliState) {
      try { collectJson(platform, JSON.parse(source.replace(/^\s*window\.__playinfo__\s*=\s*/, '').trim().replace(/;$/, '')), add); } catch { /* Ignore invalid state. */ }
      continue;
    }
    if (!tiktokState && type !== 'application/json' && type !== 'application/ld+json') continue;
    let data: unknown;
    try { data = JSON.parse(source); } catch { continue; }
    if (tiktokState) {
      const state = record(data);
      const scope = record(record(state?.__DEFAULT_SCOPE__)?.['webapp.video-detail']);
      const detail = record(record(scope?.itemInfo)?.itemStruct);
      const items = detail ? [detail] : Object.values(record(state?.ItemModule) ?? {});
      for (const item of items) {
        const video = record(record(item)?.video);
        add(video?.downloadAddr);
        add(video?.playAddr);
      }
    } else {
      collectJson(platform, data, add);
    }
  }
  return [...candidates];
}
