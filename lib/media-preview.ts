export function mediaPreviewUrl(platform: string, url: string) {
  return '/api/download?' + new URLSearchParams({platform, url, preview: '1'});
}
