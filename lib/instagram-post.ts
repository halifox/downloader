import type {Post, VideoVariant} from './timeline.ts';
import {isInstagramMedia} from './instagram-target.ts';

type Json = Record<string, unknown>;
const record = (value: unknown): Json => value && typeof value === 'object' && !Array.isArray(value) ? value as Json : {};
const list = (value: unknown): unknown[] => Array.isArray(value) ? value : [];
const text = (value: unknown) => typeof value === 'string' ? value : '';

function mediaUrl(value: unknown) {
  try {
    const url = new URL(text(value));
    if (url.protocol === 'https:' && !url.username && !url.password && !url.port && isInstagramMedia(url)) return url.href;
  } catch { /* Invalid media URL. */ }
  return '';
}

function video(media: Json): Post['videos'][number][] {
  const versions = list(media.video_versions).map(record);
  if (!versions.length && media.video_url) versions.push({url: media.video_url});
  const variants = new Map<string, VideoVariant & {pixels: number}>();
  for (const version of versions) {
    const url = mediaUrl(version.url);
    if (!url || variants.has(url)) continue;
    const width = Number(version.width) || 0;
    const height = Number(version.height) || 0;
    variants.set(url, {url, bitrate: 0, pixels: width * height, quality: width && height ? width + ' × ' + height : 'MP4'});
  }
  const sorted = [...variants.values()].sort((a, b) => b.pixels - a.pixels);
  const poster = mediaUrl(record(list(record(media.image_versions2).candidates)[0]).url ?? media.display_url);
  return sorted.length ? [{url: sorted[0].url, poster, variants: sorted}] : [];
}

export function parseInstagramPost(html: string, id: string): Post | undefined {
  for (const script of html.matchAll(/<script\b[^>]*\stype=["']application\/json["'][^>]*>([\s\S]*?)<\/script\s*>/gi)) {
    let data: unknown;
    try { data = JSON.parse(script[1]); } catch { continue; }
    const pending = [data];
    while (pending.length) {
      const node = pending.pop();
      const entry = record(node);
      const products = entry.if_not_gated_logged_out;
      if (products) {
        const post = toPost(record(Array.isArray(products) ? products[0] : products), id);
        if (post) return post;
      }
      if (node && typeof node === 'object') {
        for (const value of Object.values(node)) if (value && typeof value === 'object') pending.push(value);
      }
    }
  }
}

function toPost(media: Json, id: string): Post | undefined {
  if (media.code !== id && media.shortcode !== id) return;
  const children = list(media.carousel_media).map(record);
  const videos = (children.length ? children : [media]).flatMap(video);
  const user = record(media.user);
  const timestamp = Number(media.taken_at) * 1000;
  const date = new Date(timestamp);
  return {id, videos, text: text(record(media.caption).text), author: text(user.username),
    displayName: text(user.full_name), avatar: mediaUrl(user.profile_pic_url),
    date: Number.isFinite(date.getTime()) ? date.toISOString() : ''};
}
