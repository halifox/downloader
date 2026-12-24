import assert from 'node:assert/strict';
import { extractWebVideo } from './lib/download-web.ts';

const video = 'https://cdn.example.test/video.mp4?a=1&b=2';
const json = data => '<script type="application/json">' + JSON.stringify(data) + '</script>';
const meta = '<META content="https://cdn.example.test/video.mp4?a=1&amp;b=2" property="og:video:url">';
assert.deepEqual(extractWebVideo('instagram', meta + json({media: {video_versions: [{url: video}]}})), [video]);
assert.deepEqual(extractWebVideo('facebook', json({videoDeliveryLegacyFields: {playable_url: video}})), [video]);
assert.deepEqual(extractWebVideo('pinterest', json({videos: {video_list: {mp4: {url: video}, hls: {url: 'https://cdn.example.test/live.m3u8'}}}})), [video]);
assert.deepEqual(extractWebVideo('tiktok', '<script id="SIGI_STATE">' + JSON.stringify({ItemModule: {one: {video: {downloadAddr: video}}}}) + '</script>'), [video]);
assert.deepEqual(extractWebVideo('instagram', '<!--' + meta + '--><script type="application/json">broken</script>' + json({video_url: 'https://user:secret@cdn.example.test/video.mp4'})), []);
console.log('Public HTML video extraction fixtures passed');
