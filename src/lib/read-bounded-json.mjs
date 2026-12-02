// One deadline for the whole upload, not a renewable per-chunk timeout.
export async function readBoundedJson(request, maxBytes, timeoutMs = 10000) {
  if (Number(request.headers.get('content-length')) > maxBytes) throw new Error('body-size')
  const reader = request.body?.getReader()
  if (!reader) throw new Error('body-missing')
  let timer
  const deadline = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('body-timeout')), timeoutMs)
  })
  const chunks = []
  let size = 0
  try {
    for (;;) {
      const { done, value } = await Promise.race([reader.read(), deadline])
      if (done) break
      size += value.byteLength
      if (size > maxBytes) throw new Error('body-size')
      chunks.push(value)
    }
    const bytes = new Uint8Array(size)
    let offset = 0
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength }
    return JSON.parse(new TextDecoder().decode(bytes))
  } catch (error) {
    // A stalled underlying stream must not delay releasing the request handler.
    void reader.cancel().catch(() => {})
    throw error
  } finally {
    clearTimeout(timer)
    reader.releaseLock()
  }
}
