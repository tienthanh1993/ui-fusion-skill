// Local screenshot PNGs, not a general-purpose image converter. Compare the
// stored 8-bit samples, including straight alpha, without canvas premultiplication.
import { crc32, deflateSync, inflateSync } from 'node:zlib'

const signature = Buffer.from('89504e470d0a1a0a', 'hex')
const maxPixels = 32 * 1024 * 1024

function chunk(type, data = Buffer.alloc(0)) {
  const bytes = Buffer.alloc(12 + data.length)
  bytes.writeUInt32BE(data.length, 0)
  bytes.write(type, 4, 4, 'ascii')
  data.copy(bytes, 8)
  bytes.writeUInt32BE(crc32(bytes.subarray(4, -4)), bytes.length - 4)
  return bytes
}

function encodeDiff(width, height, rows) {
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width, 0)
  header.writeUInt32BE(height, 4)
  header[8] = 8
  header[9] = 6 // RGBA
  return Buffer.concat([signature, chunk('IHDR', header), chunk('IDAT', deflateSync(rows)), chunk('IEND')])
}

function paeth(a, b, c) {
  const p = a + b - c
  const da = Math.abs(p - a), db = Math.abs(p - b), dc = Math.abs(p - c)
  return da <= db && da <= dc ? a : db <= dc ? b : c
}

// Reconstruct rows in place. Keep one filter byte (now None) per scanline
// so the after image can be reused as the diff buffer even for long pages.
function rgbaRows(raw, width, height, channels) {
  const stride = 1 + width * channels
  const rgba = channels === 4 ? raw : Buffer.alloc((1 + width * 4) * height)
  for (let y = 0; y < height; y++) {
    const start = y * stride
    const filter = raw[start]
    if (filter > 4) throw new Error(`invalid PNG filter on row ${y}`)
    raw[start] = 0
    if (filter) {
      for (let i = start + 1; i < start + stride; i++) {
        const left = i > start + channels ? raw[i - channels] : 0
        const above = y ? raw[i - stride] : 0
        const corner = y && i > start + channels ? raw[i - stride - channels] : 0
        // Buffer assignment wraps the sum modulo 256.
        raw[i] += filter === 1 ? left : filter === 2 ? above : filter === 3
          ? (left + above) >> 1 : paeth(left, above, corner)
      }
    }
    if (channels === 4) continue
    let out = y * (1 + width * 4) + 1
    for (let i = start + 1; i < start + stride; i += channels) {
      rgba[out++] = raw[i]
      rgba[out++] = channels === 3 ? raw[i + 1] : raw[i]
      rgba[out++] = channels === 3 ? raw[i + 2] : raw[i]
      rgba[out++] = channels === 2 ? raw[i + 1] : 255
    }
  }
  return rgba
}

export function decodePng(bytes) {
  if (!bytes.subarray(0, 8).equals(signature)) throw new Error('invalid PNG signature')
  const parts = []
  let width, height, channels, palette = false, dataEnded = false, complete = false
  let chunks = 0
  for (let offset = 8; offset < bytes.length;) {
    // Also bound the work and number of retained views for tiny chunks.
    if (++chunks > 65536) throw new Error('too many PNG chunks; recapture with audit.mjs')
    if (offset + 12 > bytes.length) throw new Error('truncated PNG chunk')
    const length = bytes.readUInt32BE(offset)
    const type = bytes.toString('latin1', offset + 4, offset + 8)
    const end = offset + 8 + length
    if (end + 4 > bytes.length || !/^[A-Za-z]{2}[A-Z][A-Za-z]$/.test(type)) throw new Error('invalid PNG chunk')
    if (crc32(bytes.subarray(offset + 4, end)) !== bytes.readUInt32BE(end)) throw new Error(`bad PNG ${type} CRC`)
    const data = bytes.subarray(offset + 8, end)
    if (offset === 8 && type !== 'IHDR') throw new Error('missing PNG header')
    if (parts.length && type !== 'IDAT') dataEnded = true
    if (type === 'IHDR') {
      if (offset !== 8 || length !== 13) throw new Error('invalid PNG header')
      width = data.readUInt32BE(0)
      height = data.readUInt32BE(4)
      if (!width || !height || width * height > maxPixels) throw new Error(`PNG dimensions ${width}x${height} outside 1..${maxPixels} pixels`)
      channels = ({ 0: 1, 2: 3, 4: 2, 6: 4 })[data[9]]
      if (!channels || data[8] !== 8 || data[10] || data[11] || data[12]) {
        throw new Error('expected non-interlaced 8-bit RGB or grayscale PNG, with or without alpha')
      }
    } else if (type === 'PLTE') {
      // An optional suggested palette on truecolor PNGs does not supply pixels.
      if (palette || parts.length || channels < 3 || !length || length % 3 || length > 768) throw new Error('invalid PNG palette')
      palette = true
    } else if (type === 'IDAT') {
      if (dataEnded) throw new Error('non-consecutive PNG data chunks')
      parts.push(data) // Even an empty chunk starts the consecutive IDAT sequence.
    } else if (type === 'IEND') {
      if (length || end + 4 !== bytes.length) throw new Error('invalid PNG end or trailing data')
      complete = true
    } else if (/^[A-Z]/.test(type) || ['tRNS', 'acTL', 'fcTL', 'fdAT'].includes(type)) {
      throw new Error(`unsupported PNG chunk ${type}; recapture with audit.mjs`)
    }
    offset = end + 4
  }
  if (!complete || !parts.length) throw new Error('missing PNG data or end chunk')
  const packed = parts.length === 1 ? parts[0] : Buffer.concat(parts)
  const expected = (1 + width * channels) * height
  const { buffer, engine } = inflateSync(packed, { info: true, maxOutputLength: expected })
  if (buffer.length !== expected || engine.bytesWritten !== packed.length) throw new Error('invalid PNG data length')
  return { width, height, rows: rgbaRows(buffer, width, height, channels) }
}

// Consumes the decoded after buffer, never either input file.
export function comparePixels(before, after, tolerance) {
  const { width, height, rows: a } = before
  const { rows: b } = after
  if (width !== after.width || height !== after.height) {
    throw new Error(`dimension mismatch: ${width}x${height} vs ${after.width}x${after.height}; recapture at the same size`)
  }
  let changedPixels = 0, left = width, top = height, right = -1, bottom = -1
  for (let y = 0, i = 0; y < height; y++) {
    i++ // filter byte
    for (let x = 0; x < width; x++, i += 4) {
      if (Math.abs(a[i] - b[i]) > tolerance || Math.abs(a[i + 1] - b[i + 1]) > tolerance ||
          Math.abs(a[i + 2] - b[i + 2]) > tolerance || Math.abs(a[i + 3] - b[i + 3]) > tolerance) {
        changedPixels++
        left = Math.min(left, x)
        top = Math.min(top, y)
        right = Math.max(right, x)
        bottom = y
        b.writeUInt32BE(0xff00ffff, i) // opaque magenta
        // Keep the precise 1:1 mask; bounds also locate a lone pixel in a long shot.
      } else {
        const brightness = (b[i] + 2 * b[i + 1] + b[i + 2]) >> 2
        b[i] = b[i + 1] = b[i + 2] = 224 - (((255 - brightness) * b[i + 3]) >> 9)
        b[i + 3] = 255
      }
    }
  }
  const totalPixels = width * height
  const bounds = changedPixels ? { x: left, y: top, width: right - left + 1, height: bottom - top + 1 } : null
  return { width, height, changedPixels, totalPixels, ratio: changedPixels / totalPixels, bounds, png: encodeDiff(width, height, b) }
}
