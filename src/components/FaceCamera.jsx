import { forwardRef, useCallback, useImperativeHandle, useRef } from 'react'
import { CameraOff, Loader2 } from 'lucide-react'
import useFaceCheck from '../hooks/useFaceCheck'
import Button from './ui/Button'

const CAMERA_BLOCKED_COPY = {
  denied: { tone: 'error', message: 'Camera access needed' },
  unavailable: { tone: 'error', message: 'Camera access needed' },
  unsupported: { tone: 'error', message: 'Camera not supported' },
}

/**
 * One clean circular camera for face registration, Time In, and Time Out. The
 * live video has no guides or overlays; the ring and the single message below
 * it carry the face-check state.
 */
const FaceCamera = forwardRef(function FaceCamera(
  {
    videoRef = null,
    cameraState = 'ready',
    onRetry,
    enabled = true,
    previewImage = '',
    previewLabel = 'Photo captured',
    ariaLabel = 'Live front camera preview',
  },
  ref,
) {
  const circleRef = useRef(null)
  const previewing = Boolean(previewImage)
  const { status, error, getCaptureReady } = useFaceCheck({
    videoRef,
    enabled: enabled && !previewing,
  })

  const cameraBlocked = Boolean(CAMERA_BLOCKED_COPY[cameraState])

  const display = (() => {
    if (previewing) return { tone: 'good', message: previewLabel }
    if (cameraBlocked) return CAMERA_BLOCKED_COPY[cameraState]
    if (cameraState === 'requesting') {
      return { tone: 'neutral', message: 'Looking for your face' }
    }
    if (error) return { tone: 'error', message: 'Face check unavailable' }
    return status
  })()

  const requestCapture = useCallback(() => {
    if (getCaptureReady()) return true

    const circle = circleRef.current
    if (circle) {
      circle.classList.remove('is-shaking')
      void circle.offsetWidth
      circle.classList.add('is-shaking')
    }
    return false
  }, [getCaptureReady])

  useImperativeHandle(ref, () => ({ requestCapture }), [requestCapture])

  const handleShakeEnd = (event) => {
    event.currentTarget.classList.remove('is-shaking')
  }

  return (
    <div className="face-cam-wrap">
      <div
        ref={circleRef}
        className={`face-cam is-${display.tone}`.trim()}
        aria-label={previewing ? 'Captured facial photo' : ariaLabel}
        onAnimationEnd={handleShakeEnd}
      >
        {previewing ? (
          <img className="face-cam__photo" src={previewImage} alt="Captured photo" />
        ) : cameraState === 'ready' ? (
          <video
            ref={videoRef}
            className="face-cam__video"
            autoPlay
            muted
            playsInline
            aria-label="Live front camera preview"
          />
        ) : cameraState === 'requesting' ? (
          <div className="face-cam__message" role="status">
            <Loader2 className="spinner" size={26} aria-hidden="true" />
            <strong>Starting camera…</strong>
          </div>
        ) : cameraBlocked ? (
          <div className="face-cam__message" role="alert">
            <CameraOff size={30} strokeWidth={1.5} aria-hidden="true" />
            <strong>
              {cameraState === 'unsupported'
                ? 'Camera not supported'
                : 'Camera access needed'}
            </strong>
            <p>
              {cameraState === 'unsupported'
                ? 'This browser cannot open a camera. Try a recent version of Chrome, Edge, or Safari.'
                : 'Allow camera access in your browser, then try again.'}
            </p>
            <Button variant="secondary" size="sm" onClick={onRetry}>
              Try again
            </Button>
          </div>
        ) : null}
      </div>

      <p
        className={`face-cam__status is-${display.tone}`.trim()}
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {display.message}
      </p>
    </div>
  )
})

export default FaceCamera
