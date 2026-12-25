import type {Post} from './timeline.ts';
import {facebookMediaUrl, facebookTarget} from './facebook-target.ts';

type Json = Record<string, unknown>;
type Quality = 'HD' | 'SD' | 'MP4';
const object = (value: unknown): Json => value && typeof value === 'object' && !Array.isArray(value) ? value as Json : {};
const text = (value: unknown) => typeof value === 'string' ? value : '';
const entities = new Map([['amp', '&'], ['quot', '"'], ['apos', "'"], ['lt', '<'], ['gt', '>'], ['nbsp', ' ']]);

function htmlText(value: string) {
  return value.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, name: string) => {
    if (name[0] !== '#') return entities.get(name) ?? match;
    const code = name[1].toLowerCase() === 'x' ? Number.parseInt(name.slice(2), 16) : Number(name.slice(1));
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match;
  });
}

function pageMetadata(html: string) {
  const meta = new Map<string, string>();
  const head = html.match(/<head\b[^>]*>([\s\S]*?)<\/head\s*>/i)?.[1] ?? '';
  for (const [, tag, attributes] of head.matchAll(/<(meta|link)\b((?:"[^"]*"|'[^']*'|[^'">])*)>/gi)) {
    const attrs = new Map<string, string>();
    for (const [, name, double, single] of attributes.matchAll(/\s([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
      attrs.set(name.toLowerCase(), htmlText(double ?? single));
    }
    if (tag.toLowerCase() === 'link') {
      const href = attrs.get('href');
      if (attrs.get('rel') === 'canonical' && href) meta.set('canonical', href);
    } else {
      const property = attrs.get('property') ?? attrs.get('name');
      const value = attrs.get('content');
      if (property && value && !meta.has(property)) meta.set(property, value);
    }
  }
  return meta;
}

function addVideo(add: (value: unknown, quality: Quality) => void, video: Json) {
  for (const fields of [video, object(video.videoDeliveryLegacyFields)]) {
    add(fields.browser_native_hd_url, 'HD');
    add(fields.playable_url_quality_hd, 'HD');
    add(fields.hd_src, 'HD');
    add(fields.browser_native_sd_url, 'SD');
    add(fields.playable_url, 'SD');
    add(fields.sd_src, 'SD');
  }
  const delivery = object(object(video.videoDeliveryResponseFragment).videoDeliveryResponseResult);
  if (Array.isArray(delivery.progressive_urls)) {
    for (const item of delivery.progressive_urls) {
      const format = object(item);
      const quality = text(object(format.metadata).quality).toUpperCase();
      add(format.progressive_url, quality === 'HD' || quality === 'SD' ? quality : 'MP4');
    }
  }
}

export function parseFacebookPage(html: string, requestedId?: string):
  {kind: 'post'; post: Post} | {kind: 'unavailable' | 'no-video' | 'no-data'} {
  const meta = pageMetadata(html);
  const pageIds = new Set<string>();
  for (const address of [meta.get('og:url'), meta.get('canonical')]) {
    const target = address && facebookTarget(address);
    if (target && target.kind === 'video') pageIds.add(target.id);
  }
  if (pageIds.size > 1) return {kind: 'no-data'};
  const pageId = [...pageIds][0];
  const id = requestedId ?? pageId;
  const needsLogin = /\bid\s*=\s*["'](?:login_form|loginbutton|checkpointSubmitButton)["']/i.test(html);
  if (!id || (pageId && pageId !== id)) return {kind: needsLogin ? 'unavailable' : 'no-data'};

  const rank = {HD: 2, SD: 1, MP4: 0};
  const variants = new Map<string, Quality>();
  const add = (value: unknown, quality: Quality) => {
    const url = facebookMediaUrl(value, true);
    const existing = variants.get(url);
    if (url && (!existing || rank[quality] > rank[existing])) variants.set(url, quality);
  };
  let matched = false;
  let description = '';
  let author = '';
  let poster = '';
  let date = '';
  for (const [, script] of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi)) {
    if (!/"(?:id|video_id|videoId|__typename)"\s*:/.test(script)) continue;
    const json = script.trim().replace(/^(?:handleServerJS|s\.handle)\(([\s\S]+)\);$/, '$1');
    let root: unknown;
    try { root = JSON.parse(json); } catch { continue; }
    const pending = [root];
    while (pending.length) {
      const value = pending.pop();
      if (!value || typeof value !== 'object') continue;
      for (const child of Object.values(value)) if (child && typeof child === 'object') pending.push(child);
      const video = object(value);
      const videoId = video.videoId ?? video.video_id ?? video.id;
      const hasTypedId = video.__typename === 'Video' || video.videoId != null || video.video_id != null;
      const hasDelivery = video.videoDeliveryLegacyFields || video.videoDeliveryResponseFragment || video.playable_url || video.browser_native_sd_url || video.browser_native_hd_url;
      if ((!hasTypedId && !hasDelivery) || (videoId !== id && !(Number.isSafeInteger(videoId) && String(videoId) === id))) continue;
      if (video.is_private === true || video.is_live_streaming === true || video.is_live_now === true) return {kind: 'unavailable'};
      matched = true;
      addVideo(add, video);
      if (Array.isArray(video.videoData)) {
        for (const entry of video.videoData) {
          const source = object(entry);
          const sourceId = source.video_id ?? source.videoId ?? source.id;
          if (sourceId == null || sourceId === id || (Number.isSafeInteger(sourceId) && String(sourceId) === id)) addVideo(add, source);
        }
      }
      description ||= text(object(video.savable_description).text) || text(video.name);
      author ||= text(object(video.owner).name);
      poster ||= facebookMediaUrl(object(video.thumbnailImage).uri)
        || facebookMediaUrl(object(object(video.preferred_thumbnail).image).uri);
      const timestamp = video.publish_time ?? video.creation_time;
      const seconds = typeof timestamp === 'number' ? timestamp : /^\d+$/.test(text(timestamp)) ? Number(timestamp) : NaN;
      const published = new Date(seconds * 1000);
      if (Number.isFinite(published.getTime())) date ||= published.toISOString();
    }
  }

  if (!variants.size && needsLogin && !matched) return {kind: 'unavailable'};
  if (!variants.size && pageId === id && meta.get('og:video:type') === 'video/mp4') {
    add(meta.get('og:video:secure_url') ?? meta.get('og:video:url') ?? meta.get('og:video'), 'MP4');
  }
  if (!variants.size) return {kind: matched || pageId === id ? 'no-video' : 'no-data'};

  const qualities = new Set<Quality>();
  const versions = [...variants].sort((a, b) => rank[b[1]] - rank[a[1]])
    .flatMap(([url, quality]) => {
      if (qualities.has(quality)) return [];
      qualities.add(quality);
      return [{url, quality, bitrate: 0}];
    });
  return {kind: 'post', post: {id, author: '', displayName: author, date,
    text: description || (pageId === id ? meta.get('og:description') || meta.get('og:title') || '' : ''),
    videos: [{url: versions[0].url, poster: poster || (pageId === id ? facebookMediaUrl(meta.get('og:image')) : ''), variants: versions}],
  }};
}
