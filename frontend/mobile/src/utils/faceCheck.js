import { Image } from 'react-native'

/**
 * Native facial checks run with ML Kit against the photo captured by
 * expo-camera. Expo Camera no longer exposes a live frame processor, so the
 * on-screen guidance is approximate and the actual geometry / eye checks run
 * once the shutter is pressed.
 *
 * ML Kit is a native module that is NOT bundled in Expo Go. It is loaded
 * lazily so the app still boots in Expo Go; when the native module is missing
 * (Expo Go) `analyzeFacePhoto` reports `available: false` and the pages fall
 * back to accepting the captured photo. A development/production build is
 * required for the ML Kit checks to actually run.
 */
let faceDetectionModule
let faceDetectionLoaded = false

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

const FACE_CHECK_CONFIG = {
  minFaceSize: 0.22,
  maxHeadTurnDegrees: 15,
  maxTiltDegrees: 10,
  eyeClosedScore: 0.45,
  maxCenterOffsetRatio: 0.2,
}

const FACE_STATUS_COPY = {
  starting: { tone: 'neutral', message: 'Look straight at the camera' },
  checking: { tone: 'neutral', message: 'Checking your photo…' },
  no_face: { tone: 'error', message: 'No face detected' },
  multiple_faces: { tone: 'error', message: 'Only one person, please' },
  eyes_closed: { tone: 'error', message: 'Open your eyes' },
  head_turned: { tone: 'error', message: 'Look straight ahead' },
  too_far: { tone: 'warning', message: 'Move a little closer' },
  off_center: { tone: 'warning', message: 'Center your face' },
  tilted: { tone: 'warning', message: 'Keep your head straight' },
  good: { tone: 'good', message: 'Face verified' },
  model_error: { tone: 'warning', message: 'Face check unavailable' },
}

function createFaceStatus(key) {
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

/**
 * Detect a single, centred, forward-facing face in a captured photo.
 * The caller can always fall back to submitting the photo when the native
 * module is unavailable (for example in Expo Go).
 */
async function analyzeFacePhoto(uri, config = FACE_CHECK_CONFIG) {
  if (!uri) {
    return faceResult('model_error', { available: false, faceCount: 0 })
  }

  const FaceDetection = loadFaceDetection()
  if (!FaceDetection || typeof FaceDetection.detect !== 'function') {
    return faceResult('model_error', {
      available: false,
      faceCount: null,
      error: 'ML Kit face detection requires an Expo development build.',
    })
  }

  try {
    const faces = await FaceDetection.detect(uri, {
      performanceMode: 'accurate',
      landmarkMode: 'none',
      contourMode: 'none',
      classificationMode: 'all',
      minFaceSize: config.minFaceSize,
    })

    if (!faces || faces.length === 0) {
      return faceResult('no_face', { faceCount: 0 })
    }
    if (faces.length > 1) {
      return faceResult('multiple_faces', { faceCount: faces.length })
    }

    const face = faces[0]
    const leftEye = face.leftEyeOpenProbability
    const rightEye = face.rightEyeOpenProbability
    const eyesClosed = Math.max(
      typeof leftEye === 'number' ? 1 - leftEye : 0,
      typeof rightEye === 'number' ? 1 - rightEye : 0,
    )
    if (eyesClosed > config.eyeClosedScore) return faceResult('eyes_closed')
    if (Math.abs(face.rotationY || 0) > config.maxHeadTurnDegrees) {
      return faceResult('head_turned')
    }
    if (Math.abs(face.rotationZ || 0) > config.maxTiltDegrees) {
      return faceResult('tilted')
    }

    const imageSize = await getImageSize(uri)
    if (imageSize && face.frame) {
      const centerX = face.frame.left + face.frame.width / 2
      const centerY = face.frame.top + face.frame.height / 2
      const offsetX = Math.abs(centerX / imageSize.width - 0.5)
      const offsetY = Math.abs(centerY / imageSize.height - 0.5)
      if (Math.max(offsetX, offsetY) > config.maxCenterOffsetRatio) {
        return faceResult('off_center')
      }
    }

    return faceResult('good', { verified: true })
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
export async function captureVerifiedFace(cameraRef) {
  const photo = await cameraRef.current?.capture()
  if (!photo?.uri) {
    return {
      photo: null,
      faceResult: null,
      error: 'The photo could not be captured. Please try again.',
    }
  }

  const faceResult = await analyzeFacePhoto(photo.uri)
  if (faceResult.available && !faceResult.verified) {
    return {
      photo: null,
      faceResult,
      error: `${faceResult.status.message}. Adjust and take the photo again.`,
    }
  }

  return { photo, faceResult, error: '' }
}
