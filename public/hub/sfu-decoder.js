/* Shared by both TNX6 receivers. The sender repeats SPS and PPS every second.
   Invalid chunks cannot be appended to the next frame. Recovery never restarts
   the preview timer, and never opens another SFU subscription. */
function createReceiver(config, output, fail, track) {
  let decoder, generation = 0, errors = 0, lastId = -1
  let fragments = [], current = -1, header = 0, size = 0, seeking = true
  function clear() {
    fragments = []
    current = -1
    size = 0
  }
  function recover() {
    clear()
    seeking = true
    generation++
    if (decoder && decoder.state !== 'closed') decoder.close()
    decoder = undefined
    if (++errors > 3) fail('decode')
  }
  function startDecoder() {
    const own = ++generation
    decoder = new VideoDecoder({
      output(frame) {
        if (generation !== own) { frame.close(); return }
        errors = 0
        output(frame)
      },
      error() { if (generation === own) recover() }
    })
    decoder.configure(config)
  }
  function receive({data}) {
    try {
      if (!(data instanceof ArrayBuffer) || data.byteLength < 6 || data.byteLength > 12005) return recover()
      const packet = new DataView(data), id = packet.getUint32(0), flags = packet.getUint8(4)
      if (id <= lastId) return
      if (flags & 4) {
        if (fragments.length || (!seeking && id !== lastId + 1)) recover()
        if (seeking && !(flags & 2)) return
        if (!decoder) startDecoder()
        seeking = false
        current = id
        header = flags & 250
      } else if (seeking) return
      if (current !== id || header !== (flags & 250)) return recover()
      size += data.byteLength - 5
      if (size > 256000 || decoder.decodeQueueSize > 48) return recover()
      fragments.push(new Uint8Array(data, 5))
      if (!(flags & 1)) return
      const bytes = new Uint8Array(size)
      let offset = 0
      for (const part of fragments) { bytes.set(part, offset); offset += part.length }
      clear()
      lastId = id
      track(id, flags >>> 3)
      decoder.decode(new EncodedVideoChunk({data:bytes,timestamp:Math.round(id*1e6/24),type:flags & 2 ? 'key' : 'delta'}))
    } catch { recover() }
  }
  return {
    receive,
    close() {
      generation++
      if (decoder && decoder.state !== 'closed') decoder.close()
      clear()
    }
  }
}


export { createReceiver };
