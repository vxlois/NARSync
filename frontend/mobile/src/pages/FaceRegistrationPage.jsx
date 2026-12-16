import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Camera, Check, CheckCircle2, ShieldCheck } from 'lucide-react'
import InlineNotice from '../components/InlineNotice'
import FaceCamera from '../components/FaceCamera'
import PageHeader from '../components/PageHeader'
import Button from '../components/ui/Button'
import { useApp } from '../contexts/AppContext'
import { useToast } from '../contexts/ToastContext'
import { FACE_VIEWS } from '../services/sampleData'
import useFrontCamera from '../hooks/useFrontCamera'
import { formatDateMedium } from '../utils/format'
import { createCaptureSnapshot } from '../utils/capturePhoto'

const STATUS_COPY = {
  requesting: 'Starting camera…',
  ready: 'Center your face inside the guide',
  denied: 'Camera access needed',
  unavailable: 'Camera unavailable',
  unsupported: 'Camera not supported',
  captured: 'Photo captured',
}

const CHECKLIST = [
  'Neutral expression',
  'Good, even lighting',
  'No mask, hat, or glasses',
]

export default function FaceRegistrationPage() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const {
    faceCompleted,
    faceCompletedAt,
    captureFaceView,
    completeFaceRegistration,
  } = useApp()

  const viewId = FACE_VIEWS[0].id
  const faceCameraRef = useRef(null)
  const [stage, setStage] = useState('camera')
  const [capturedImage, setCapturedImage] = useState('')
  const [error, setError] = useState('')

  const { videoRef, stream, state: cameraState, retry } = useFrontCamera({
    enabled: !faceCompleted,
  })

  const isReview = stage === 'review'
  const cameraReady = cameraState === 'ready'

  const handleCapture = () => {
    if (!faceCameraRef.current?.requestCapture()) return

    if (!cameraReady || !stream) {
      setError('The camera is not ready yet. Wait a moment and try again.')
      return
    }

    const video = videoRef.current
    if (!video || video.readyState < 2 || !video.videoWidth) {
      setError('The camera is still starting. Wait a moment, then take the photo.')
      return
    }

    const image = createCaptureSnapshot(video)
    if (!image) {
      setError('The photo could not be captured. Please try again.')
      return
    }

    setError('')
    setCapturedImage(image)
    setStage('review')
    captureFaceView(viewId)
  }

  const handleRetake = () => {
    setError('')
    setCapturedImage('')
    setStage('camera')
  }

  const handleUsePhoto = () => {
    setError('')
    try {
      completeFaceRegistration()
      toast('Facial registration marked complete.', 'success')
      navigate('/dashboard')
    } catch (completionError) {
      setError(completionError.message)
    }
  }

  if (faceCompleted) {
    return (
      <div className="screen">
        <PageHeader
          title="Face registration"
          eyebrow="Identity setup"
          backTo="/dashboard"
          backLabel="Back to dashboard"
        />

        <div className="face-complete-panel">
          <div className="face-complete-panel__head">
            <CheckCircle2 size={20} aria-hidden="true" />
            <div>
              <h2>Facial registration complete</h2>
              <p>
                Completed {formatDateMedium(faceCompletedAt)}. Facial registration is
                done once and is now locked. Time In and Time Out use a new camera
                photo to verify your face each time.
              </p>
            </div>
          </div>
          <Button block variant="secondary" onClick={() => navigate('/dashboard')}>
            Back to dashboard
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="screen face-reg-screen">
      <PageHeader
        title={isReview ? 'Check your photo' : 'Face registration'}
        subtitle={
          isReview
            ? 'Make sure your face is clear and well lit.'
            : 'Look straight at the camera'
        }
        backTo="/dashboard"
        backLabel="Back to dashboard"
      />

      <FaceCamera
        ref={faceCameraRef}
        videoRef={videoRef}
        cameraState={cameraState}
        onRetry={retry}
        enabled={!isReview}
        previewImage={isReview ? capturedImage : ''}
        ariaLabel="Live camera preview for face registration"
      />

      <ul className="face-checklist" aria-label="Photo guidelines">
        {CHECKLIST.map((item) => (
          <li key={item}>
            <span className="face-checklist__icon" aria-hidden="true">
              <Check size={12} strokeWidth={3} />
            </span>
            {item}
          </li>
        ))}
      </ul>

      {error && <InlineNotice tone="danger">{error}</InlineNotice>}

      <div className="face-reg-footer">
        <p className="face-privacy">
          <ShieldCheck size={15} aria-hidden="true" />
          <span>
            Your photo is used only for identity verification and stored securely.{' '}
            <button
              type="button"
              className="face-privacy__link"
              onClick={() =>
                toast(
                  'Your facial photo is stored securely and used only for identity verification.',
                  'info',
                )
              }
            >
              Learn more
            </button>
            .
          </span>
        </p>

        {isReview ? (
          <>
            <Button block icon={CheckCircle2} onClick={handleUsePhoto}>
              Use this photo
            </Button>
            <Button block variant="secondary" onClick={handleRetake}>
              Retake
            </Button>
          </>
        ) : (
          <Button
            block
            icon={Camera}
            onClick={handleCapture}
            disabled={!cameraReady}
            loading={cameraState === 'requesting'}
          >
            {cameraReady ? 'Capture photo' : STATUS_COPY[cameraState]}
          </Button>
        )}
      </div>
    </div>
  )
}
