import { formatDateLong } from './format'

const SNAPSHOT_WIDTH = 720
const SNAPSHOT_HEIGHT = 960

function pad(value) {
  return String(value).padStart(2, '0')
}

function formatStampTime(iso) {
  return new Date(iso).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  })
}

function formatFileStamp(iso) {
  const date = new Date(iso)
  return [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate()),
    '-',
    pad(date.getHours()),
    pad(date.getMinutes()),
    pad(date.getSeconds()),
  ].join('')
}

function wrapLines(context, text, maxWidth) {
  const words = String(text || '').split(/\s+/).filter(Boolean)
  if (words.length === 0) return ['']

  const lines = []
  let line = words[0]
  for (let index = 1; index < words.length; index += 1) {
    const next = `${line} ${words[index]}`
    if (context.measureText(next).width > maxWidth) {
      lines.push(line)
      line = words[index]
    } else {
      line = next
    }
  }
  lines.push(line)
  return lines
}

/**
 * Build a clean snapshot of the live camera feed. The returned data URL is
 * what is shown on screen and submitted; the timestamp stamp is only drawn on
 * the downloaded copy. Falls back to a placeholder only if no frame is ready.
 */
export function createCaptureSnapshot(video = null) {
  const canvas = document.createElement('canvas')

  if (video && video.readyState >= 2 && video.videoWidth > 0) {
    const width = video.videoWidth
    const height = video.videoHeight
    canvas.width = width
    canvas.height = height

    const context = canvas.getContext('2d')

    // Save the full camera frame as a normal, unmirrored rectangle.
    context.drawImage(video, 0, 0, width, height)
    return canvas.toDataURL('image/jpeg', 0.92)
  }

  canvas.width = SNAPSHOT_WIDTH
  canvas.height = SNAPSHOT_HEIGHT

  const context = canvas.getContext('2d')
  const { width, height } = canvas
  const centerX = width / 2

  const backdrop = context.createLinearGradient(0, 0, 0, height)
  backdrop.addColorStop(0, '#2c2244')
  backdrop.addColorStop(0.6, '#1f1830')
  backdrop.addColorStop(1, '#15101f')
  context.fillStyle = backdrop
  context.fillRect(0, 0, width, height)

  const glow = context.createRadialGradient(
    centerX,
    height * 0.4,
    20,
    centerX,
    height * 0.4,
    width * 0.5,
  )
  glow.addColorStop(0, 'rgba(185, 167, 255, 0.14)')
  glow.addColorStop(1, 'rgba(185, 167, 255, 0)')
  context.fillStyle = glow
  context.fillRect(0, 0, width, height)

  context.fillStyle = 'rgba(255, 255, 255, 0.09)'
  context.beginPath()
  context.ellipse(centerX, height * 1.02, width * 0.52, height * 0.3, 0, 0, Math.PI * 2)
  context.fill()

  context.fillStyle = 'rgba(255, 255, 255, 0.13)'
  context.beginPath()
  context.ellipse(centerX, height * 0.46, width * 0.25, height * 0.19, 0, 0, Math.PI * 2)
  context.fill()

  context.fillStyle = 'rgba(255, 255, 255, 0.08)'
  context.fillRect(centerX - width * 0.09, height * 0.64, width * 0.18, height * 0.12)

  return canvas.toDataURL('image/jpeg', 0.92)
}

/**
 * Download the capture with the attendance stamp: capture time, date, facility,
 * and address. The on-screen capture itself stays clean.
 */
export function downloadStampedCapture({
  imageSrc,
  capturedAt,
  facility,
  address,
  type = 'time-in',
}) {
  if (!imageSrc || !capturedAt) return

  const image = new Image()
  image.onload = () => {
    const canvas = document.createElement('canvas')
    canvas.width = image.naturalWidth || SNAPSHOT_WIDTH
    canvas.height = image.naturalHeight || SNAPSHOT_HEIGHT

    const context = canvas.getContext('2d')
    const { width, height } = canvas
    context.drawImage(image, 0, 0, width, height)

    const gradient = context.createLinearGradient(0, height * 0.48, 0, height)
    gradient.addColorStop(0, 'rgba(12, 9, 20, 0)')
    gradient.addColorStop(0.45, 'rgba(12, 9, 20, 0.55)')
    gradient.addColorStop(1, 'rgba(12, 9, 20, 0.94)')
    context.fillStyle = gradient
    context.fillRect(0, height * 0.46, width, height * 0.54)

    const left = 44
    const maxWidth = width - left * 2
    let cursor = height * 0.63

    context.textBaseline = 'top'
    context.fillStyle = 'rgba(255, 255, 255, 0.68)'
    context.font = "600 20px 'Plus Jakarta Sans', 'Segoe UI', sans-serif"
    context.fillText(type === 'time-out' ? 'TIME OUT' : 'TIME IN', left, cursor)
    cursor += 30

    context.fillStyle = '#ffffff'
    context.font = "700 62px 'Plus Jakarta Sans', 'Segoe UI', sans-serif"
    context.fillText(formatStampTime(capturedAt), left, cursor)
    cursor += 76

    context.fillStyle = 'rgba(255, 255, 255, 0.82)'
    context.font = "500 25px 'Plus Jakarta Sans', 'Segoe UI', sans-serif"
    context.fillText(formatDateLong(capturedAt), left, cursor)
    cursor += 38

    context.fillStyle = '#ffffff'
    context.font = "700 27px 'Plus Jakarta Sans', 'Segoe UI', sans-serif"
    wrapLines(context, facility, maxWidth).forEach((line) => {
      context.fillText(line, left, cursor)
      cursor += 33
    })
    cursor += 4

    context.fillStyle = 'rgba(255, 255, 255, 0.78)'
    context.font = "400 22px 'Plus Jakarta Sans', 'Segoe UI', sans-serif"
    wrapLines(context, address, maxWidth).forEach((line) => {
      context.fillText(line, left, cursor)
      cursor += 28
    })

    const link = document.createElement('a')
    link.download = `narsync-${type}-${formatFileStamp(capturedAt)}.jpg`
    link.href = canvas.toDataURL('image/jpeg', 0.92)
    link.click()
  }
  image.src = imageSrc
}
