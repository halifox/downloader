export async function boundedText(response: Response | Request, limit: number) {
  const reader = response.body?.getReader();
  if (!reader) return '';
  const decoder = new TextDecoder();
  let size = 0;
  let value = '';
  try {
    for (;;) {
      const chunk = await reader.read();
      if (chunk.done) return value + decoder.decode();
      size += chunk.value.byteLength;
      if (size > limit) throw new Error('size limit');
      value += decoder.decode(chunk.value, {stream: true});
    }
  } finally {
    await reader.cancel();
    reader.releaseLock();
  }
}
