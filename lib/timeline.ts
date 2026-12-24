export type VideoVariant = {url: string; bitrate: number; quality: string};
export type Post = {id: string; text: string; date: string; author: string; displayName?: string; avatar?: string; photos?: {url: string; alt: string}[]; videos: {url: string; poster: string; variants: VideoVariant[]}[]};
export function cdn(value: unknown): string {
  if (typeof value !== 'string') return '';
  try { const url = new URL(value); return url.protocol === 'https:' && ['video.twimg.com','pbs.twimg.com'].includes(url.hostname) ? url.href : ''; } catch { return ''; }
}

function postDate(millis: unknown, legacyDate: unknown): string {
  const timestamp = typeof millis === 'string' && /^[0-9]+$/.test(millis) ? Number(millis) : millis;
  if (typeof timestamp === 'number' && Number.isSafeInteger(timestamp) && timestamp > 0) {
    const date = new Date(timestamp);
    if (Number.isFinite(date.getTime())) return date.toISOString();
  }
  return typeof legacyDate === 'string' && Number.isFinite(Date.parse(legacyDate)) ? legacyDate : '';
}

export function isXPhoto(url: URL) {
  return url.hostname === 'pbs.twimg.com' && /^\/media\/[\w-]+(?:\.(?:jpe?g|png|webp|gif|avif))?$/i.test(url.pathname);
}

function postPhotos(tweet: any): NonNullable<Post['photos']> {
  const photos = new Map<string, {url: string; alt: string}>();
  for (const source of [tweet.media_entities2, tweet.legacy?.extended_entities?.media, tweet.legacy?.entities?.media]) {
    if (!Array.isArray(source)) continue;
    for (const media of source) {
      if (media?.type !== 'photo') continue;
      const address = cdn(media.media_url_https) || cdn(media.media_url) || cdn(media.url);
      if (!address) continue;
      const url = new URL(address);
      if (!isXPhoto(url) || url.username || url.password || url.port) continue;
      const suffix = /\.(\w+)$/.exec(url.pathname)?.[1];
      const key = suffix ? url.pathname.slice(0, -suffix.length - 1) : url.pathname;
      const format = url.searchParams.get('format') ?? suffix;
      url.pathname = format ? key : url.pathname;
      url.search = '';
      url.hash = '';
      if (format) url.searchParams.set('format', format);
      url.searchParams.set('name', 'orig');
      const alt = media.ext_alt_text ?? media.alt_text;
      const existing = photos.get(key);
      if (!existing || (!existing.alt && typeof alt === 'string')) {
        photos.set(key, {url: existing?.url ?? url.href, alt: typeof alt === 'string' ? alt : ''});
      }
    }
  }
  return [...photos.values()];
}

function postVideos(tweet: any): Post['videos'] {
  const groups: {keys: Set<string>; poster: string; formats: Map<string, VideoVariant>}[] = [];
  for (const source of [tweet.media_entities2, tweet.legacy?.extended_entities?.media, tweet.legacy?.entities?.media]) {
    if (!Array.isArray(source)) continue;
    for (const media of source) {
      if (media?.type !== 'video' && media?.type !== 'animated_gif') continue;
      const poster = cdn(media.media_url_https) || cdn(media.media_url) || cdn(media.url);
      const keys = new Set<string>();
      const id = media.id_str || media.id;
      if (id) keys.add(`id:${id}`);
      if (poster) {
        const path = new URL(poster);
        keys.add(path.origin + path.pathname);
      }

      const formats = new Map<string, VideoVariant>();
      for (const variants of [media.video_info?.variants, media.videoInfo?.variants]) {
        if (!Array.isArray(variants)) continue;
        for (const variant of variants) {
          const candidate = cdn(variant?.url);
          if (!candidate) continue;
          const path = new URL(candidate);
          keys.add(path.origin + path.pathname);
          const mime = String(variant.content_type || variant.contentType || '').split(';')[0].trim().toLowerCase();
          const extension = /\.[^/.]+$/.exec(path.pathname)?.[0].toLowerCase();
          if (mime && mime !== 'video/mp4' && mime !== 'application/mp4') continue;
          if (extension !== '.mp4' && (extension || !mime)) continue;
          const rate = Number(variant.bitrate);
          const candidateBitrate = Number.isFinite(rate) && rate > 0 ? rate : 0;
          if (path.hostname !== 'video.twimg.com') continue;
          const dimensions = /\/(\d+x\d+)\//.exec(path.pathname)?.[1];
          const quality = dimensions?.replace('x', ' × ') ?? (candidateBitrate ? (candidateBitrate / 1000) + ' kbps' : 'MP4');
          const key = path.origin + path.pathname;
          if ((formats.get(key)?.bitrate ?? -1) < candidateBitrate) formats.set(key, {url: candidate, bitrate: candidateBitrate, quality});
        }
      }

      const matching = groups.filter(group => [...keys].some(key => group.keys.has(key)));
      const first = matching[0];
      if (!first) {
        groups.push({keys, poster, formats});
        continue;
      }
      for (const group of [{keys, poster, formats}, ...matching.slice(1)]) {
        for (const key of group.keys) first.keys.add(key);
        first.poster ||= group.poster;
        for (const [key, variant] of group.formats) {
          if ((first.formats.get(key)?.bitrate ?? -1) < variant.bitrate) first.formats.set(key, variant);
        }
      }
      for (const duplicate of matching.slice(1)) groups.splice(groups.indexOf(duplicate), 1);
    }
  }
  return groups.map(({formats, poster}) => {
    const variants = [...formats.values()].sort((a, b) => b.bitrate - a.bitrate);
    return {url: variants[0]?.url ?? '', poster, variants};
  });
}

export function parsePost(result: any): Post | undefined {
  const tweet = result?.tweet ?? result;
  const id = tweet?.rest_id ?? tweet?.legacy?.id_str;
  const legacy = tweet?.legacy;
  const author = tweet?.core?.user_results?.result;
  if (typeof id !== 'string' || !/^\d+$/.test(id) || !(legacy || tweet.details) || author?.privacy?.protected === true || author?.legacy?.protected === true) return;
  const text = [tweet.note_tweet?.note_tweet_results?.result?.text, tweet.details?.full_text, legacy?.full_text]
    .find(value => typeof value === 'string' && value.trim()) ?? '';
  const date = postDate(tweet.details?.created_at_ms, legacy?.created_at);
  const displayName = author?.core?.name ?? author?.legacy?.name;
  const avatar = cdn(author?.avatar?.image_url ?? author?.legacy?.profile_image_url_https);
  const photos = postPhotos(tweet);
  return {
    id, text, date,
    author: author?.core?.screen_name ?? author?.legacy?.screen_name ?? '',
    ...(typeof displayName === 'string' && displayName ? {displayName} : {}),
    ...(avatar ? {avatar} : {}),
    ...(photos.length ? {photos} : {}),
    videos: postVideos(tweet),
  };
}

export function readTimeline(payload: unknown) {
  const data = (payload as {data?: Record<string, any>})?.data;
  const user = data?.user_result_by_screen_name?.result ?? data?.user?.result;
  const instructions = [
    user?.profile_with_replies_timeline_v2?.timeline?.instructions,
    user?.timeline_v2?.timeline?.instructions,
    user?.timeline?.timeline?.instructions,
    user?.timeline?.instructions,
  ].find(Array.isArray);
  return {user, instructions};
}

export function parseTimeline(payload: unknown, current: string, username: string) {
  const {user, instructions} = readTimeline(payload);
  if (!instructions) return null;
  const posts = new Map<string, Post>();
  let cursor = '';
  let terminated = false;
  function visit(c: any) {
    if (!c) return;
    if (String(c.cursorType ?? c.cursor_type).toLowerCase() === 'bottom' && typeof c.value === 'string') cursor = c.value;
    const result = c.tweet_results?.result ?? c.tweet_result?.result;
    const post = parsePost(result);
    const tweet = result?.tweet ?? result;
    const targetId = user?.rest_id ?? user?.legacy?.id_str;
    const authorId = tweet?.core?.user_results?.result?.rest_id ?? tweet?.legacy?.user_id_str;
    const matches = targetId && authorId
      ? targetId === authorId
      : post?.author.toLowerCase() === username.toLowerCase();
    if (post && matches) posts.set(post.id, post);
    for (const child of [c.itemContent, c.item_content, c.content, c.item]) visit(child);
    for (const item of c.items ?? []) visit(item);
  }
  for (const i of instructions) {
    const kind = i.type ?? i.__typename;
    if (kind === 'TimelineTerminateTimeline' && String(i.direction).toLowerCase() === 'bottom') terminated = true;
    for (const entry of i.entries ?? []) visit(entry.content);
    visit(i.entry?.content);
    for (const item of i.moduleItems ?? i.module_items ?? []) visit(item);
  }
  return {posts: [...posts.values()], next: !terminated && cursor !== current ? cursor : ''};
}
