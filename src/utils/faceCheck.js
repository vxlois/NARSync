import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision'

const WASM_PATH =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.4.0/wasm'
const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task'

/**
 * Every face-check threshold lives here. Distances are relative to the visible
 * circular camera area, while the angles and image scores are measured from the
 * raw (unmirrored) camera frame.
 */
export const FACE_CHECK_CONFIG = {
  checksPerSecond: 5,
  stateHoldMs: 300,
  greenHoldMs: 500,
  minFaceWidthRatio: 0.35,
  maxFaceWidthRatio: 0.55,
  maxCenterOffsetRatio: 0.12,
  maxHeadTurnDegrees: 15,
  maxTiltDegrees: 10,
  eyeClosedScore: 0.5,
  minBrightness: 45,
  maxBrightness: 225,
  minSharpness: 35,
  statsSize: 128,
}

export const FACE_STATUS_COPY = {
  starting: { tone: 'neutral', message: 'Looking for your face' },
  no_face: { tone: 'error', message: 'No face detected' },
  multiple_faces: { tone: 'error', message: 'Only one person, please' },
  eyes_closed: { tone: 'error', message: 'Open your eyes' },
  head_turned: { tone: 'error', message: 'Look straight ahead' },
  too_far: { tone: 'warning', message: 'Move a little closer' },
  too_close: { tone: 'warning', message: 'Move back a little' },
  off_center: { tone: 'warning', message: 'Center your face' },
  tilted: { tone: 'warning', message: 'Keep your head straight' },
  bad_lighting: { tone: 'warning', message: 'Find better lighting' },
  blurry: { tone: 'warning', message: 'Hold still' },
  good: { tone: 'good', message: 'Perfect, hold still' },
  model_error: { tone: 'error', message: 'Face check unavailable' },
}

// MediaPipe landmark indexes used for the geometric checks.
const LEFT_CHEEK = 234
const RIGHT_CHEEK = 454
const NOSE_TIP = 1
const RIGHT_EYE = 33
const LEFT_EYE = 263

let landmarkerPromise = null
let statsCanvas = null
let statsContext = null

export function createFaceStatus(key) {
  const copy = FACE_STATUS_COPY[key] ?? FACE_STATUS_COPY.starting
  return { key, ...copy }
}

export async function getFaceLandmarker() {
  if (!landmarkerPromise) {
    landmarkerPromise = (async () => {
      const vision = await FilesetResolver.forVisionTasks(WASM_PATH)
      const options = {
        baseOptions: {
          modelAssetPath: MODEL_URL,
          delegate: 'GPU',
        },
        runningMode: 'VIDEO',
        numFaces: 2,
        minFaceDetectionConfidence: 0.5,
        minFacePresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
        outputFaceBlendshapes: true,
        outputFacialTransformationMatrixes: false,
      }

      try {
        return await FaceLandmarker.createFromOptions(vision, options)
      } catch {
        return FaceLandmarker.createFromOptions(vision, {
          ...options,
          baseOptions: {
            modelAssetPath: MODEL_URL,
            delegate: 'CPU',
          },
        })
      }
    })().catch((error) => {
      landmarkerPromise = null
      throw error
    })
  }

  return landmarkerPromise
}

function getFaceBox(landmarks) {
  let minX = Infinity
  let maxX = -Infinity
  let minY = Infinity
  let maxY = -Infinity

  landmarks.forEach((point) => {
    minX = Math.min(minX, point.x)
    maxX = Math.max(maxX, point.x)
    minY = Math.min(minY, point.y)
    maxY = Math.max(maxY, point.y)
  })

  return { minX, maxX, minY, maxY }
}

function getBlendshapeScores(faceBlendshapes) {
  const categories = faceBlendshapes?.[0]?.categories ?? []
  const scores = new Map()
  categories.forEach((category) => {
    scores.set(category.categoryName, category.score)
  })
  return scores
}

function measureFaceImage(video, box, config) {
  const width = video.videoWidth
  const height = video.videoHeight
  if (!width || !height || typeof document === 'undefined') return null

  const padX = (box.maxX - box.minX) * 0.08
  const padY = (box.maxY - box.minY) * 0.08
  const sourceX = Math.max(0, Math.floor((box.minX - padX) * width))
  const sourceY = Math.max(0, Math.floor((box.minY - padY) * height))
  const sourceWidth = Math.min(
    width - sourceX,
    Math.ceil((box.maxX - box.minX + padX * 2) * width),
  )
  const sourceHeight = Math.min(
    height - sourceY,
    Math.ceil((box.maxY - box.minY + padY * 2) * height),
  )

  if (sourceWidth < 8 || sourceHeight < 8) return null

  const size = config.statsSize
  if (!statsCanvas || statsCanvas.width !== size) {
    statsCanvas = document.createElement('canvas')
    statsCanvas.width = size
    statsCanvas.height = size
    statsContext = statsCanvas.getContext('2d', { willReadFrequently: true })
  }
  if (!statsContext) return null

  statsContext.drawImage(
    video,
    sourceX,
    sourceY,
    sourceWidth,
    sourceHeight,
    0,
    0,
    size,
    size,
  )

  const { data } = statsContext.getImageData(0, 0, size, size)
  const gray = new Float32Array(size * size)
  let brightness = 0

  for (let index = 0; index < gray.length; index += 1) {
    const offset = index * 4
    const luminance =
      data[offset] * 0.299 + data[offset + 1] * 0.587 + data[offset + 2] * 0.114
    gray[index] = luminance
    brightness += luminance
  }
  brightness /= gray.length

  let laplacianSum = 0
  let laplacianSquareSum = 0
  let count = 0

  for (let y = 1; y < size - 1; y += 1) {
    for (let x = 1; x < size - 1; x += 1) {
      const index = y * size + x
      const laplacian =
        gray[index - size] +
        gray[index + size] +
        gray[index - 1] +
        gray[index + 1] -
        gray[index] * 4
      laplacianSum += laplacian
      laplacianSquareSum += laplacian * laplacian
      count += 1
    }
  }

  const laplacianMean = laplacianSum / count
  const sharpness =
    laplacianSquareSum / count - laplacianMean * laplacianMean

  return { brightness, sharpness }
}

/**
 * Turn one Face Landmarker result into the single highest-priority status.
 * Red problems are checked before yellow problems.
 */
export function evaluateFaceFrame({
  result,
  video,
  config = FACE_CHECK_CONFIG,
}) {
  const faces = result?.faceLandmarks ?? []

  if (faces.length === 0) return createFaceStatus('no_face')
  if (faces.length > 1) return createFaceStatus('multiple_faces')

  // TODO: Glasses, mask, and hat detection is intentionally skipped. The Face
  // Landmarker blendshapes do not classify those occlusions reliably enough;
  // wire in a dedicated classifier before enabling those red states.

  const landmarks = faces[0]
  const width = video.videoWidth
  const height = video.videoHeight
  const visibleSize = Math.min(width, height)
  const box = getFaceBox(landmarks)

  const blendshapes = getBlendshapeScores(result.faceBlendshapes)
  const eyesClosed = Math.max(
    blendshapes.get('eyeBlinkLeft') ?? 0,
    blendshapes.get('eyeBlinkRight') ?? 0,
  )
  if (eyesClosed > config.eyeClosedScore) return createFaceStatus('eyes_closed')

  const leftCheek = landmarks[LEFT_CHEEK]
  const rightCheek = landmarks[RIGHT_CHEEK]
  const nose = landmarks[NOSE_TIP]
  const cheekSpan = Math.abs(rightCheek.x - leftCheek.x)
  const cheekHalf = cheekSpan / 2
  const noseOffset = Math.abs(nose.x - (leftCheek.x + rightCheek.x) / 2)
  const yawSin = cheekHalf > 0 ? Math.min(1, noseOffset / cheekHalf) : 1
  const headTurn = (Math.asin(yawSin) * 180) / Math.PI
  if (headTurn > config.maxHeadTurnDegrees) {
    return createFaceStatus('head_turned')
  }

  const faceWidthRatio =
    ((box.maxX - box.minX) * width) / Math.max(1, visibleSize)
  if (faceWidthRatio < config.minFaceWidthRatio) {
    return createFaceStatus('too_far')
  }
  if (faceWidthRatio > config.maxFaceWidthRatio) {
    return createFaceStatus('too_close')
  }

  const centerX = (box.minX + box.maxX) / 2
  const centerY = (box.minY + box.maxY) / 2
  const offsetX = (Math.abs(centerX - 0.5) * width) / Math.max(1, visibleSize)
  const offsetY = (Math.abs(centerY - 0.5) * height) / Math.max(1, visibleSize)
  if (Math.max(offsetX, offsetY) > config.maxCenterOffsetRatio) {
    return createFaceStatus('off_center')
  }

  const rightEye = landmarks[RIGHT_EYE]
  const leftEye = landmarks[LEFT_EYE]
  const tilt =
    (Math.abs(
      Math.atan2(
        (leftEye.y - rightEye.y) * height,
        (leftEye.x - rightEye.x) * width,
      ),
    ) *
      180) /
    Math.PI
  if (tilt > config.maxTiltDegrees) return createFaceStatus('tilted')

  const imageStats = measureFaceImage(video, box, config)
  if (imageStats) {
    if (
      imageStats.brightness < config.minBrightness ||
      imageStats.brightness > config.maxBrightness
    ) {
      return createFaceStatus('bad_lighting')
    }
    if (imageStats.sharpness < config.minSharpness) {
      return createFaceStatus('blurry')
    }
  }

  return createFaceStatus('good')
}
