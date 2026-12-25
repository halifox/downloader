import type {Post} from './timeline.ts';
import {tiktokMediaUrl} from './tiktok-target.ts';

type Json = Record<string, unknown>;
const record = (value: unknown): Json => value && typeof value === 'object' && !Array.isArray(value) ? value as Json : {};
const text = (value: unknown) => typeof value === 'string' ? value : '';

export function parseTikTokPage(html: string, id: string, author: string):
  {kind: 'post'; post: Post} | {kind: 'unavailable' | 'no-video' | 'no-data'} {
  let hasPost = false;
  for (const script of html.matchAll(/<script\b[^>]*\sid\s*=\s*(["'])(__UNIVERSAL_DATA_FOR_REHYDRATION__|SIGI_STATE|sigi-persisted-data)\1[^>]*>([\s\S]*?)<\/script\s*>/gi)) {
    let root: Json;
    try { root = record(JSON.parse(script[3])); } catch { continue; }
    const detail = record(record(root.__DEFAULT_SCOPE__)['webapp.video-detail']);
    if (typeof detail.statusCode === 'number' && detail.statusCode !== 0) return {kind: 'unavailable'};
    const item = script[2] === '__UNIVERSAL_DATA_FOR_REHYDRATION__'
      ? record(record(detail.itemInfo).itemStruct) : record(record(root.ItemModule)[id]);
    if (item.id !== id) continue;
    const username = text(record(item.author).uniqueId) || text(item.author) || author;
    const user = typeof item.author === 'string' ? record(record(record(root.UserModule).users)[username]) : record(item.author);
    if (item.privateItem === true || user.privateAccount === true) return {kind: 'unavailable'};
    if (item.imagePost) return {kind: 'no-video'};
    hasPost = true;
    const video = record(item.video);
    const url = tiktokMediaUrl(video.downloadAddr, true) || tiktokMediaUrl(record(video.download).url, true);
    if (!url) continue;

    const time = item.createTime;
    const seconds = typeof time === 'number' ? time : /^\d+$/.test(text(time)) ? Number(time) : NaN;
    const date = new Date(seconds * 1000);
    return {kind: 'post', post: {
      id, author: username, displayName: text(user.nickname), avatar: tiktokMediaUrl(user.avatarThumb),
      text: text(item.desc), date: Number.isFinite(date.getTime()) ? date.toISOString() : '',
      videos: [{url, poster: tiktokMediaUrl(video.cover) || tiktokMediaUrl(video.originCover), variants: [{url, bitrate: 0, quality: 'MP4'}]}],
    }};
  }
  return {kind: hasPost ? 'no-video' : 'no-data'};
}
