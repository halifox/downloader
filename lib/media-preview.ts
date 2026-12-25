export function mediaPreviewUrl(platform: string, url: string) {
  if (platform === 'tiktok') return '/api/tiktok/media?' + new URLSearchParams({post: url, preview: '1'});
  return '/api/download?' + new URLSearchParams({platform, url, preview: '1'});
}
