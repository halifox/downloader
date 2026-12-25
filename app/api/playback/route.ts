import {playbackSample} from '../../../lib/x-playback.ts';
import {mediaPreviewUrl} from '../../../lib/media-preview.ts';
import {GET as preview, HEAD as previewHeaders} from '../download/route.ts';

function sampleRequest(request: Request) {
  return new Request(new URL(mediaPreviewUrl('x', playbackSample), request.url), {
    method: request.method, headers: request.headers, signal: request.signal,
  });
}

export function GET(request: Request) {
  return preview(sampleRequest(request));
}

export function HEAD(request: Request) {
  return previewHeaders(sampleRequest(request));
}
