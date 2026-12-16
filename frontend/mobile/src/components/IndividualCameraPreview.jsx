import { useEffect } from 'react'
import { CameraOff, Loader2, UserRound } from 'lucide-react'
import Button from './ui/Button'

/**
 * Oval live front-camera preview for individual attendance photos. Only the
 * oval is visible; the preview stays clean with no timestamp burned in.
 */
export default function IndividualCameraPreview({
  tone = 'looking',
  videoRef = null,
  stream = null,
  cameraState = 'ready',
  onRetry,
}) {
  const cameraBlocked =
    cameraState === 'denied' ||
    cameraState === 'unavailable' ||
    cameraState === 'unsupported'

  useEffect(() => {
    const video = videoRef?.current
    if (!video || !stream || cameraState !== 'ready') return undefined
    if (Reflect.get(video, 'srcObject') !== stream) {
      Reflect.set(video, 'srcObject', stream)
    }
    const played = video.play()
    if (played && typeof played.catch === 'function') played.catch(() => {})
    return () => {
      if (Reflect.get(video, 'srcObject') === stream) {
        Reflect.set(video, 'srcObject', null)
      }
    }
  }, [cameraState, stream, videoRef])

  return (
    <div className={`camera-oval is-${tone}`.trim()}>
      {cameraState === 'ready' ? (
        <video
          ref={videoRef}
          className="camera-oval__video"
          autoPlay
          muted
          playsInline
          aria-label="Live front camera preview"
        />
      ) : cameraState === 'requesting' ? (
        <div className="camera-oval__message" role="status">
          <Loader2 className="spinner" size={26} aria-hidden="true" />
          <strong>Starting camera…</strong>
        </div>
      ) : cameraBlocked ? (
        <div className="camera-oval__message" role="alert">
          <CameraOff size={30} strokeWidth={1.5} aria-hidden="true" />
          <strong>Camera access needed</strong>
          <p>Allow camera access in your browser, then try again.</p>
          <Button variant="secondary" size="sm" onClick={onRetry}>
            Try again
          </Button>
        </div>
      ) : (
        <>
          <span className="camera-oval__feed" aria-hidden="true" />
          <div className="individual-silhouette" aria-hidden="true">
            <UserRound size={84} strokeWidth={1.1} />
          </div>
        </>
      )}
    </div>
  )
}
