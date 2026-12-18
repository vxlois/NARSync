import Constants from 'expo-constants'
import { readAsStringAsync } from 'expo-file-system/legacy'
import { Image, NativeModules } from 'react-native'
import { estimateFaceBrightness } from './imageBrightness'

/**
 * Native facial checks run with ML Kit against photos captured by
 * expo-camera. Expo Camera no longer exposes a live frame processor, so the
 * live guide captures small preview photos at a low rate and evaluates them
 * with the same checks used for the final shutter capture.
 *
 * ML Kit is a native module that is NOT bundled in Expo Go. It is loaded
 * lazily so the app still boots in Expo Go; when the native module is missing
 * (Expo Go) `analyzeFacePhoto` reports `available: false` and the pages fall
 * back to accepting the captured photo. A development/production build is
 * required for the ML Kit checks to actually run.
 */
let faceDetectionModule
let faceDetectionLoaded = false
let expoGoCache

function loadFaceDetection() {
  if (faceDetectionLoaded) return faceDetectionModule
  faceDetectionLoaded = true
  try {
    const mod = require('@react-native-ml-kit/face-detection')
    faceDetectionModule = mod?.default ?? mod ?? null
  } catch {
    faceDetectionModule = null
  }
  return faceDetectionModule
}

// The ML Kit package always exposes a JS `detect` wrapper, even when the
// native module is missing (for example in Expo Go), because its Proxy only
// throws when the native module is actually accessed. Probe NativeModules
// first so availability reflects whether native detection can really run.
function hasNativeFaceDetection() {
  try {
    const nativeModule = NativeModules?.FaceDetection
    return Boolean(
      nativeModule && typeof nativeModule.detect === 'function',
    )
  } catch {
    return false
  }
}

function hasDetectFunction(FaceDetection) {
  if (!FaceDetection) return false
  try {
    return typeof FaceDetection.detect === 'function'
  } catch {
    faceDetectionModule = null
    return false
  }
}

export function isFaceCheckAvailable() {
  return hasNativeFaceDetection() && hasDetectFunction(loadFaceDetection())
}

/**
 * True only inside the Expo Go client, where native ML Kit is unavailable and
 * captures are allowed for UI/workflow testing without facial verification.
 */
export function isExpoGo() {
  if (expoGoCache !== undefined) return expoGoCache
  try {
    const environment = Constants?.executionEnvironment
    const ownership = Constants?.appOwnership
    expoGoCache = environment === 'storeClient' || ownership === 'expo'
  } catch {
    expoGoCache = false
  }
  return expoGoCache
}

export const FACE_CHECK_CONFIG = {
  // Lower than the accepted face width so too-far faces are still detected
  // and can receive the "move closer" guidance instead of "no face".
  detectorMinFaceSize: 0.1,
  minFaceSize: 0.22,
  maxFaceSize: 0.62,
  maxHeadTurnDegrees: 15,
  maxTiltDegrees: 10,
  eyeClosedScore: 0.45,
  maxCenterOffsetRatio: 0.2,
  minBrightness: 55,
  maxSignatureDistance: 0.18,
  // Movement between consecutive live checks (normalized to the image).
  maxMotionCenter: 0.045,
  maxMotionSize: 0.06,
  liveIntervalMs: 850,
  stateHoldMs: 220,
  greenHoldMs: 500,
}

export const FACE_STATUS_COPY = {
  starting: { tone: 'neutral', message: 'Center your face in the circle' },
  checking: { tone: 'neutral', message: 'Checking your photo…' },
  no_face: { tone: 'error', message: 'Center your face.' },
  multiple_faces: { tone: 'error', message: 'Only one person, please.' },
  eyes_closed: { tone: 'error', message: 'Open your eyes.' },
  head_turned: { tone: 'error', message: 'Look straight ahead.' },
  too_far: { tone: 'error', message: 'Move closer.' },
  too_close: { tone: 'error', message: 'Move farther away.' },
  too_dark: { tone: 'error', message: 'Find a brighter area.' },
  off_center: { tone: 'warning', message: 'Center your face.' },
  tilted: { tone: 'warning', message: 'Keep your head straight.' },
  moving: { tone: 'warning', message: 'Hold still.' },
  face_mismatch: {
    tone: 'error',
    message: 'Face does not match your registration.',
  },
  good: { tone: 'good', message: 'Ready to capture' },
  reference_missing: {
    tone: 'error',
    message: 'No registered facial embedding on this device.',
  },
  model_error: { tone: 'warning', message: 'Face check unavailable' },
}

export const FACE_CAPTURE_TIP = 'No mask, hat, or glasses'

export function createFaceStatus(key) {
  const copy = FACE_STATUS_COPY[key] ?? FACE_STATUS_COPY.starting
  return { key, ...copy }
}

function faceResult(statusKey, overrides = {}) {
  return {
    available: true,
    faceCount: 1,
    verified: false,
    status: createFaceStatus(statusKey),
    ...overrides,
  }
}

function getImageSize(uri) {
  return new Promise((resolve) => {
    Image.getSize(
      uri,
      (width, height) => resolve({ width, height }),
      () => resolve(null),
    )
  })
}

const SIGNATURE_LANDMARKS = [
  'leftEye',
  'rightEye',
  'noseBase',
  'mouthLeft',
  'mouthRight',
  'mouthBottom',
  'leftCheek',
  'rightCheek',
]

/**
 * Build a small, scale-independent facial geometry record relative to the
 * detected face box. It is stored with the facial registration and reused to
 * check that Time In / Time Out photos belong to the registered face.
 */
function createFaceSignature(face) {
  const frame = face?.frame
  const landmarks = face?.landmarks
  if (!frame?.width || !frame?.height || !landmarks) return null

  const positions = {}
  let count = 0
  SIGNATURE_LANDMARKS.forEach((key) => {
    const point = landmarks[key]?.position
    if (!point) return
    positions[key] = {
      x: Math.round(((point.x - frame.left) / frame.width) * 1000) / 1000,
      y: Math.round(((point.y - frame.top) / frame.height) * 1000) / 1000,
    }
    count += 1
  })

  return count >= 4 ? { landmarks: positions } : null
}

function matchesReferenceFace(referenceFace, signature, config) {
  const reference = referenceFace?.landmarks
  const current = signature?.landmarks
  if (!reference || !current) return true

  const shared = Object.keys(reference).filter((key) => current[key])
  if (shared.length < 3) return true

  const totalDistance = shared.reduce((sum, key) => {
    const dx = reference[key].x - current[key].x
    const dy = reference[key].y - current[key].y
    return sum + Math.hypot(dx, dy)
  }, 0)

  return totalDistance / shared.length <= config.maxSignatureDistance
}

async function measureFaceBrightness(uri, faceFrame) {
  try {
    const base64 = await readAsStringAsync(uri, { encoding: 'base64' })
    const result = estimateFaceBrightness(base64, faceFrame)
    return result?.face ?? null
  } catch {
    // Lighting guidance is best-effort; never block capture when it cannot be measured.
    return null
  }
}

/**
 * Detect a single, centred, forward-facing face in a photo and classify any
 * positioning problem so the camera ring can show colour-based guidance.
 * The caller can always fall back to submitting the photo when the native
 * module is unavailable (for example in Expo Go).
 */
export async function analyzeFacePhoto(uri, config = FACE_CHECK_CONFIG, options = {}) {
  if (!uri) {
    return faceResult('model_error', { available: false, faceCount: 0 })
  }

  const FaceDetection = loadFaceDetection()
  if (!hasNativeFaceDetection() || !hasDetectFunction(FaceDetection)) {
    return faceResult('model_error', {
      available: false,
      faceCount: null,
      error: 'ML Kit face detection requires an Expo development build.',
    })
  }

  // Time In / Time Out must never report a successful identity match when the
  // registered embedding is missing (for example a registration made in Expo
  // Go, where no native facial embedding could be produced).
  if (options.requireReferenceFace && !options.referenceFace) {
    return faceResult('reference_missing', { faceCount: null })
  }

  try {
    const faces = await FaceDetection.detect(uri, {
      performanceMode: 'fast',
      landmarkMode: 'all',
      contourMode: 'none',
      classificationMode: 'all',
      minFaceSize: config.detectorMinFaceSize ?? 0.1,
    })

    if (!faces || faces.length === 0) {
      return faceResult('no_face', { faceCount: 0 })
    }
    if (faces.length > 1) {
      return faceResult('multiple_faces', { faceCount: faces.length })
    }

    const face = faces[0]
    const signature = createFaceSignature(face)
    const imageSize = face.frame ? await getImageSize(uri) : null

    let metrics = null
    if (imageSize && face.frame?.width && face.frame?.height) {
      metrics = {
        cx: (face.frame.left + face.frame.width / 2) / imageSize.width,
        cy: (face.frame.top + face.frame.height / 2) / imageSize.height,
        size: face.frame.width / imageSize.width,
      }
    }
    const details = { signature, metrics }

    const leftEye = face.leftEyeOpenProbability
    const rightEye = face.rightEyeOpenProbability
    const eyesClosed = Math.max(
      typeof leftEye === 'number' ? 1 - leftEye : 0,
      typeof rightEye === 'number' ? 1 - rightEye : 0,
    )
    if (eyesClosed > config.eyeClosedScore) {
      return faceResult('eyes_closed', details)
    }
    if (Math.abs(face.rotationY || 0) > config.maxHeadTurnDegrees) {
      return faceResult('head_turned', details)
    }
    if (Math.abs(face.rotationZ || 0) > config.maxTiltDegrees) {
      return faceResult('tilted', details)
    }

    if (imageSize && face.frame) {
      const faceWidthRatio = face.frame.width / imageSize.width
      if (faceWidthRatio < config.minFaceSize) {
        return faceResult('too_far', details)
      }
      if (faceWidthRatio > config.maxFaceSize) {
        return faceResult('too_close', details)
      }

      const centerX = face.frame.left + face.frame.width / 2
      const centerY = face.frame.top + face.frame.height / 2
      const offsetX = Math.abs(centerX / imageSize.width - 0.5)
      const offsetY = Math.abs(centerY / imageSize.height - 0.5)
      if (Math.max(offsetX, offsetY) > config.maxCenterOffsetRatio) {
        return faceResult('off_center', details)
      }
    }

    // Only measure lighting once the face is found and positioned; this keeps
    // the live check fast while the student is still moving into the circle.
    const brightness =
      config.minBrightness > 0 && face.frame
        ? await measureFaceBrightness(uri, face.frame)
        : null
    if (brightness != null && brightness < config.minBrightness) {
      return faceResult('too_dark', { ...details, brightness })
    }

    if (
      options.referenceFace &&
      !matchesReferenceFace(options.referenceFace, signature, config)
    ) {
      return faceResult('face_mismatch', details)
    }

    return faceResult('good', { ...details, verified: true, brightness })
  } catch (error) {
    return faceResult('model_error', {
      available: false,
      faceCount: null,
      error: error?.message || 'Face checking could not start.',
    })
  }
}

/**
 * Capture a photo from FaceCamera and run the native face check when available.
 * Returns an error message when no photo was captured or the face was rejected.
 */
export async function captureVerifiedFace(cameraRef, options = {}) {
  const photo = await cameraRef.current?.capture()
  if (!photo?.uri) {
    return {
      photo: null,
      faceResult: null,
      error: 'The photo could not be captured. Please try again.',
    }
  }

  const faceResult = await analyzeFacePhoto(photo.uri, FACE_CHECK_CONFIG, options)
  if (!faceResult.available) {
    // When ML Kit is not installed (Expo Go) or cannot run, capture is still
    // allowed for workflow testing and explicitly kept unverified. The result
    // carries available:false so the UI never implies facial verification.
    return { photo, faceResult, error: '' }
  }
  if (!faceResult.verified) {
    return {
      photo: null,
      faceResult,
      error: `${faceResult.status.message}. Adjust and take the photo again.`,
    }
  }

  return { photo, faceResult, error: '' }
}
