export const playbackSample = 'https://video.twimg.com/amplify_video/2130931141905362944/vid/avc1/1280x720/X1lkpyNXnggir28Z.mp4?tag=14';

export function playbackUrl(url: string) {
  return url === playbackSample ? '/api/playback' : url;
}
