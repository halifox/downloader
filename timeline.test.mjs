import assert from 'node:assert/strict';
import {parsePost, parseTimeline} from './lib/timeline.ts';
const tweet={rest_id:'1234',core:{user_results:{result:{rest_id:'10',core:{screen_name:'example'}}}},legacy:{full_text:'hello',extended_entities:{media:[{type:'video',video_info:{variants:[{content_type:'video/mp4',url:'https://video.twimg.com/video.mp4'}]}}]}}};
const instructions=[{entries:[{content:{itemContent:{tweet_results:{result:tweet}}}},{content:{cursorType:'Bottom',value:'next'}}]}];
const data={data:{user:{result:{timeline_v2:{timeline:{instructions}}}}}};
assert.equal(parseTimeline(data,'','example').posts[0].videos[0].url,'https://video.twimg.com/video.mp4');
assert.equal(parseTimeline(data,'','example').next,'next');
assert.equal(parseTimeline(data,'next','example').next,'');
const relay={data:{user_result_by_screen_name:{result:{profile_with_replies_timeline_v2:{timeline:{instructions:[
  {entries:[{content:{content:{tweet_results:{result:tweet}}}},{content:{cursor_type:'Bottom',value:'older'}}]},
  {module_items:[{item:{item:{content:{tweet_results:{result:{...tweet,rest_id:'5678'}}}}}}]},
]}}}}}};
assert.deepEqual(parseTimeline(relay,'','EXAMPLE').posts.map(p=>p.id),['1234','5678']);
assert.equal(parseTimeline(relay,'','EXAMPLE').next,'older');
const other = {rest_id:'9000', legacy:{full_text:'Conversation context', user_id_str:'20'}};
const mixed = {data:{user:{result:{rest_id:'10',timeline_v2:{timeline:{instructions:[
  {moduleItems:[{item:{tweet_results:{result:other}}},{item:{tweet_results:{result:tweet}}}]},
  {entries:[{content:{cursorType:'Bottom',value:'next'}}]},
]}}}}}};
assert.deepEqual(parseTimeline(mixed,'','example').posts.map(post => post.id), ['1234']);
assert.equal(parseTimeline(mixed,'','example').next,'next');



const legacyDate = 'Wed Jan 01 00:00:00 +0000 2025';
const poster = 'https://pbs.twimg.com/example.jpg';
const mp4 = 'https://video.twimg.com/example.mp4';
const modernMedia = {
  id_str: '42', type: 'video', media_url_https: poster,
  videoInfo: {variants: [
    {contentType: 'application/x-mpegURL', url: 'https://video.twimg.com/example.m3u8', bitrate: 9999},
    {contentType: 'video/mp4', url: 'https://invalid.example/example.mp4', bitrate: 9999},
    {contentType: 'video/mp4', url: mp4, bitrate: 100},
  ]},
};
const modern = {
  rest_id: '2000', legacy: {full_text: '', created_at: '', extended_entities: {media: []}},
  details: {full_text: 'Details text', created_at_ms: '1735689600123'},
  note_tweet: {note_tweet_results: {result: {text: ''}}},
  media_entities2: [modernMedia],
};
assert.deepEqual(parsePost(modern), {
  id: '2000', author: '', text: 'Details text', date: '2025-01-01T00:00:00.123Z', videos: [{url: mp4, poster, variants: [{url: mp4, bitrate: 100, quality: '0.1 kbps'}]}],
});
assert.equal(parsePost({...modern, note_tweet: {note_tweet_results: {result: {text: 'Full note text'}}}}).text, 'Full note text');
assert.equal(parsePost({...modern, details: {...modern.details, created_at_ms: 1735689600123}}).date, '2025-01-01T00:00:00.123Z');
assert.deepEqual(parsePost({rest_id: '2001', legacy: {full_text: 'Text only', created_at: legacyDate}}), {
  id: '2001', author: '', text: 'Text only', date: legacyDate, videos: [],
});
for (const created_at_ms of ['bad', '1.5', 0, 8640000000000001]) {
  const details = {created_at_ms};
  assert.equal(parsePost({...tweet, details, legacy: {...tweet.legacy, created_at: legacyDate}}).date, legacyDate);
  assert.equal(parsePost({...tweet, details, legacy: {...tweet.legacy, created_at: 'bad'}}).date, '');
}

const legacyMedia = {id_str: '42', type: 'video', video_info: {variants: [
  {content_type: 'video/mp4', url: 'https://video.twimg.com/better.mp4', bitrate: 200},
]}};
const merged = parsePost({...modern, legacy: {
  extended_entities: {media: [{id_str: '42', type: 'video'}]},
  entities: {media: [legacyMedia]},
}});
assert.deepEqual(merged.videos, [{url: 'https://video.twimg.com/better.mp4', poster, variants: [{url: 'https://video.twimg.com/better.mp4', bitrate: 200, quality: '0.2 kbps'}, {url: mp4, bitrate: 100, quality: '0.1 kbps'}]}]);
assert.equal(parsePost({rest_id: '2002', legacy: {entities: {media: [legacyMedia]}}}).videos[0].url, 'https://video.twimg.com/better.mp4');
assert.deepEqual(parsePost({...modern, media_entities2: [{...modernMedia, videoInfo: {variants: [modernMedia.videoInfo.variants[0]]}}]}).videos, [{url: '', poster, variants: []}]);

assert.equal(parseTimeline({}, '', 'example'), null);
assert.deepEqual(parseTimeline({data: {user: {result: {timeline: {instructions: []}}}}}, '', 'example'), {posts: [], next: ''});
console.log('Timeline fixture passed');
