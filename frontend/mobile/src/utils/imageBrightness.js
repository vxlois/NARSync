/**
 * Lightweight luminance check for camera JPEGs.
 *
 * React Native and ML Kit face detection do not expose pixel brightness, and
 * there is no native image library in the app. A baseline JPEG stores the
 * average brightness of every 8x8 block in its DC coefficient, so we only
 * decode the DC value of each luma (Y) block and ignore colour/AC data. That
 * gives a real, measured brightness for the detected face region at a fraction
 * of the cost of decoding the whole image.
 *
 * Only baseline/extended-sequential JPEGs are supported. When a file cannot be
 * parsed (for example a progressive JPEG from another source) the helper
 * returns null and the caller skips the lighting rule instead of guessing.
 */

const BASE64_ALPHABET =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
let base64Lookup = null

function getBase64Lookup() {
  if (base64Lookup) return base64Lookup
  const table = new Int16Array(128).fill(-1)
  for (let i = 0; i < BASE64_ALPHABET.length; i += 1) {
    table[BASE64_ALPHABET.charCodeAt(i)] = i
  }
  base64Lookup = table
  return table
}

export function decodeBase64(base64) {
  const clean = base64
    .replace(/^data:image\/[a-z0-9.+-]+;base64,/i, '')
    .replace(/\s+/g, '')
  const lookup = getBase64Lookup()
  let padding = 0
  if (clean.endsWith('==')) padding = 2
  else if (clean.endsWith('=')) padding = 1

  const out = new Uint8Array((clean.length * 3) / 4 - padding)
  let offset = 0
  for (let i = 0; i < clean.length; i += 4) {
    const c0 = lookup[clean.charCodeAt(i)] ?? -1
    const c1 = lookup[clean.charCodeAt(i + 1)] ?? -1
    const c2 = clean.charCodeAt(i + 2) === 61
      ? 0
      : (lookup[clean.charCodeAt(i + 2)] ?? -1)
    const c3 = clean.charCodeAt(i + 3) === 61
      ? 0
      : (lookup[clean.charCodeAt(i + 3)] ?? -1)
    if (c0 < 0 || c1 < 0 || c2 < 0 || c3 < 0) {
      throw new Error('Invalid base64 image data')
    }
    out[offset] = (c0 << 2) | (c1 >> 4)
    if (offset + 1 < out.length) out[offset + 1] = ((c1 & 15) << 4) | (c2 >> 2)
    if (offset + 2 < out.length) out[offset + 2] = ((c2 & 3) << 6) | c3
    offset += 3
  }
  return out
}

function buildHuffmanTable(counts, symbols) {
  const minCode = new Int32Array(17)
  const maxCode = new Int32Array(17).fill(-1)
  const valPtr = new Int32Array(17)
  let code = 0
  let symbolIndex = 0

  for (let length = 1; length <= 16; length += 1) {
    const count = counts[length]
    valPtr[length] = symbolIndex
    minCode[length] = code
    if (count > 0) maxCode[length] = code + count - 1
    code = (code + count) << 1
    symbolIndex += count
  }

  return { minCode, maxCode, valPtr, symbols }
}

function decodeJpegDc(bytes, faceFrame) {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null

  const quantDC = new Float64Array(4)
  const dcTables = new Array(4).fill(null)
  const acTables = new Array(4).fill(null)
  let components = []
  let width = 0
  let height = 0
  let restartInterval = 0
  let pos = 2

  const uint16 = (index) => (bytes[index] << 8) | bytes[index + 1]

  while (pos + 1 < bytes.length) {
    if (bytes[pos] !== 0xff) {
      pos += 1
      continue
    }
    const marker = bytes[pos + 1]
    pos += 2
    if (marker === 0xff) {
      pos -= 1
      continue
    }
    if (marker === 0xd9) return null
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      continue
    }
    if (pos + 1 >= bytes.length) return null

    const segmentLength = uint16(pos)
    const segmentEnd = pos + segmentLength
    if (segmentLength < 2 || segmentEnd > bytes.length) return null
    const payloadStart = pos + 2

    if (marker === 0xdb) {
      let p = payloadStart
      while (p < segmentEnd) {
        const pqTq = bytes[p]
        p += 1
        const precision = pqTq >> 4
        const tableId = pqTq & 15
        if (precision === 0) {
          if (tableId < 4) quantDC[tableId] = bytes[p]
          p += 64
        } else {
          if (tableId < 4) quantDC[tableId] = uint16(p)
          p += 128
        }
      }
    } else if (marker === 0xc0 || marker === 0xc1) {
      if (segmentLength < 8) return null
      height = uint16(payloadStart + 1)
      width = uint16(payloadStart + 3)
      const count = bytes[payloadStart + 5]
      let p = payloadStart + 6
      components = []
      for (let i = 0; i < count; i += 1) {
        const id = bytes[p]
        const sampling = bytes[p + 1]
        const quantTable = bytes[p + 2]
        p += 3
        components.push({
          id,
          index: i,
          h: Math.max(1, sampling >> 4),
          v: Math.max(1, sampling & 15),
          quantTable,
        })
      }
      if (!width || !height || components.length === 0) return null
    } else if (marker >= 0xc2 && marker <= 0xcf && marker !== 0xc4) {
      // Progressive or lossless JPEGs do not expose a single DC per block.
      return null
    } else if (marker === 0xc4) {
      let p = payloadStart
      while (p < segmentEnd) {
        const tcTh = bytes[p]
        const isDC = (tcTh >> 4) === 0
        const tableId = tcTh & 15
        p += 1
        const counts = new Int32Array(17)
        let total = 0
        for (let length = 1; length <= 16; length += 1) {
          counts[length] = bytes[p]
          total += counts[length]
          p += 1
        }
        const symbols = bytes.subarray(p, p + total)
        p += total
        if (tableId < 4) {
          const table = buildHuffmanTable(counts, symbols)
          if (isDC) dcTables[tableId] = table
          else acTables[tableId] = table
        }
      }
    } else if (marker === 0xdd) {
      if (segmentLength >= 4) restartInterval = uint16(payloadStart)
    } else if (marker === 0xda) {
      if (segmentLength < 6 || components.length === 0) return null
      const scanCount = bytes[payloadStart]
      let p = payloadStart + 1
      const scanComponents = []
      for (let i = 0; i < scanCount; i += 1) {
        const id = bytes[p]
        const tables = bytes[p + 1]
        p += 2
        scanComponents.push({ id, dc: tables >> 4, ac: tables & 15 })
      }
      const spectralStart = bytes[p]
      const spectralEnd = bytes[p + 1]
      const approx = bytes[p + 2]
      if (spectralStart !== 0 || spectralEnd !== 63 || approx !== 0) return null

      const componentById = new Map()
      components.forEach((component) => componentById.set(component.id, component))
      const scan = scanComponents
        .map((item) => {
          const component = componentById.get(item.id)
          if (!component) return null
          const dc = dcTables[item.dc]
          const ac = acTables[item.ac]
          if (!dc || !ac || quantDC[component.quantTable] <= 0) return null
          return { component, dc, ac }
        })
      if (scan.some((item) => !item)) return null

      if (scan.length === 1 && components.length > 1) return null
      if (scan.length !== 1 && scan.length !== components.length) return null

      const yComponent = components[0]
      const yScan = scan.find((item) => item.component === yComponent)
      if (!yScan) return null

      let maxH = 1
      let maxV = 1
      if (scan.length > 1) {
        components.forEach((component) => {
          if (component.h > maxH) maxH = component.h
          if (component.v > maxV) maxV = component.v
        })
      }

      const mcuCols = Math.ceil(width / (8 * maxH))
      const mcuRows = Math.ceil(height / (8 * maxV))
      const predictors = new Int32Array(components.length)

      // Face region in image pixels, clamped to the encoded frame.
      let regionLeft = 0
      let regionTop = 0
      let regionRight = width
      let regionBottom = height
      if (
        faceFrame &&
        faceFrame.width > 0 &&
        faceFrame.height > 0 &&
        Number.isFinite(faceFrame.left) &&
        Number.isFinite(faceFrame.top)
      ) {
        regionLeft = Math.max(0, Math.floor(faceFrame.left))
        regionTop = Math.max(0, Math.floor(faceFrame.top))
        regionRight = Math.min(width, Math.ceil(faceFrame.left + faceFrame.width))
        regionBottom = Math.min(height, Math.ceil(faceFrame.top + faceFrame.height))
      }
      const hasRegion = regionRight > regionLeft && regionBottom > regionTop

      let entropyPos = segmentEnd
      let bitBuffer = 0
      let bitCount = 0

      const nextDataByte = () => {
        while (entropyPos < bytes.length) {
          const value = bytes[entropyPos]
          entropyPos += 1
          if (value !== 0xff) return value
          const next = bytes[entropyPos]
          if (next === 0x00) {
            entropyPos += 1
            return 0xff
          }
          // A marker was reached before the scan ended unexpectedly.
          return -1
        }
        return -1
      }

      const readBits = (count) => {
        while (bitCount < count) {
          const value = nextDataByte()
          bitBuffer = (bitBuffer << 8) | (value < 0 ? 0 : value)
          bitCount += 8
        }
        bitCount -= count
        const result = (bitBuffer >>> bitCount) & ((1 << count) - 1)
        bitBuffer &= bitCount > 0 ? (1 << bitCount) - 1 : 0
        return result
      }

      const decodeSymbol = (table) => {
        let code = 0
        for (let length = 1; length <= 16; length += 1) {
          code = (code << 1) | readBits(1)
          if (code >= table.minCode[length] && code <= table.maxCode[length]) {
            return table.symbols[table.valPtr[length] + code - table.minCode[length]]
          }
        }
        return -1
      }

      const decodeBlock = (entry) => {
        const component = entry.component
        const dcSize = decodeSymbol(entry.dc)
        if (dcSize < 0 || dcSize > 11) throw new Error('Invalid DC code')
        let diff = 0
        if (dcSize > 0) {
          const value = readBits(dcSize)
          diff =
            value < 1 << (dcSize - 1) ? value - ((1 << dcSize) - 1) : value
        }
        predictors[component.index] += diff

        // Skip the AC coefficients; only the DC term is needed for luminance.
        let k = 1
        while (k < 64) {
          const rs = decodeSymbol(entry.ac)
          if (rs < 0) throw new Error('Invalid AC code')
          const size = rs & 15
          const run = rs >> 4
          if (size === 0) {
            if (run === 15) {
              k += 16
              continue
            }
            break
          }
          k += run
          if (k >= 64) break
          readBits(size)
          k += 1
        }

        return predictors[component.index] * quantDC[component.quantTable]
      }

      let fullSum = 0
      let fullWeight = 0
      let faceSum = 0
      let faceWeight = 0
      let mcuIndex = 0

      const consumeRestart = () => {
        bitCount = 0
        bitBuffer = 0
        while (entropyPos + 1 < bytes.length) {
          if (
            bytes[entropyPos] === 0xff &&
            bytes[entropyPos + 1] >= 0xd0 &&
            bytes[entropyPos + 1] <= 0xd7
          ) {
            entropyPos += 2
            break
          }
          entropyPos += 1
        }
        predictors.fill(0)
      }

      for (let mcuRow = 0; mcuRow < mcuRows; mcuRow += 1) {
        for (let mcuCol = 0; mcuCol < mcuCols; mcuCol += 1) {
          if (restartInterval > 0 && mcuIndex > 0 && mcuIndex % restartInterval === 0) {
            consumeRestart()
          }

          for (const entry of scan) {
            const component = entry.component
            const blocksH = scan.length > 1 ? component.h : 1
            const blocksV = scan.length > 1 ? component.v : 1
            for (let by = 0; by < blocksV; by += 1) {
              for (let bx = 0; bx < blocksH; bx += 1) {
                const dc = decodeBlock(entry)
                if (component !== yComponent) continue

                const blockLuminance = Math.max(0, Math.min(255, dc / 8 + 128))
                fullSum += blockLuminance * 64
                fullWeight += 64

                if (hasRegion) {
                  const blockCol =
                    scan.length > 1 ? mcuCol * component.h + bx : mcuCol
                  const blockRow =
                    scan.length > 1 ? mcuRow * component.v + by : mcuRow
                  const blockLeft = blockCol * 8
                  const blockTop = blockRow * 8
                  const overlapX =
                    Math.min(blockLeft + 8, regionRight) -
                    Math.max(blockLeft, regionLeft)
                  const overlapY =
                    Math.min(blockTop + 8, regionBottom) -
                    Math.max(blockTop, regionTop)
                  if (overlapX > 0 && overlapY > 0) {
                    const weight = overlapX * overlapY
                    faceSum += blockLuminance * weight
                    faceWeight += weight
                  }
                }
              }
            }
          }
          mcuIndex += 1
        }
      }

      const full = fullWeight > 0 ? fullSum / fullWeight : null
      const face = faceWeight > 0 ? faceSum / faceWeight : full
      if (face == null) return null
      return { width, height, full, face }
    }

    pos = segmentEnd
  }

  return null
}

/**
 * Measure average brightness (0-255) of the detected face region in a JPEG.
 * Returns null when the image cannot be parsed so callers can fail open.
 */
export function estimateFaceBrightness(base64OrBytes, faceFrame) {
  try {
    const bytes =
      typeof base64OrBytes === 'string'
        ? decodeBase64(base64OrBytes)
        : base64OrBytes
    if (!bytes || bytes.length === 0) return null
    return decodeJpegDc(bytes, faceFrame)
  } catch {
    return null
  }
}
