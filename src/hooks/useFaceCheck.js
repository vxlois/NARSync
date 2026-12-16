import { useCallback, useEffect, useRef, useState } from 'react'
import {
  FACE_CHECK_CONFIG,
  createFaceStatus,
  evaluateFaceFrame,
  getFaceLandmarker,
} from '../utils/faceCheck'

/**
 * Run MediaPipe face checks about five times per second and only publish a new
 * status after it has been stable for the configured hold time.
 */
export default function useFaceCheck({
  videoRef,
  enabled = true,
  config = FACE_CHECK_CONFIG,
}) {
  const [status, setStatus] = useState(() => createFaceStatus('starting'))
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')

  const statusRef = useRef(status)
  const candidateRef = useRef(status)
  const candidateSinceRef = useRef(0)
  const greenSinceRef = useRef(0)
  const landmarkerRef = useRef(null)
  const busyRef = useRef(false)

  const publishCandidate = useCallback((next, activeConfig) => {
    const now = performance.now()

    if (next.key !== candidateRef.current.key) {
      candidateRef.current = next
      candidateSinceRef.current = now
    }

    if (next.key === statusRef.current.key) return
    if (now - candidateSinceRef.current < activeConfig.stateHoldMs) return

    statusRef.current = next
    greenSinceRef.current = next.tone === 'good' ? now : 0
    setStatus(next)
  }, [])

  useEffect(() => {
    let cancelled = false

    getFaceLandmarker()
      .then((landmarker) => {
        if (cancelled) return
        landmarkerRef.current = landmarker
        setReady(true)
        setError('')
      })
      .catch((loadError) => {
        if (cancelled) return
        setError(loadError?.message || 'Face checking could not start.')
        publishCandidate(createFaceStatus('model_error'), config)
      })

    return () => {
      cancelled = true
    }
  }, [config, publishCandidate])

  useEffect(() => {
    if (!enabled || !ready) return undefined

    let stopped = false
    const intervalMs = Math.round(1000 / config.checksPerSecond)

    const runCheck = () => {
      if (stopped || busyRef.current) return
      const landmarker = landmarkerRef.current
      if (!landmarker) return

      const video = videoRef?.current
      if (!video || video.readyState < 2 || !video.videoWidth) {
        publishCandidate(createFaceStatus('starting'), config)
        return
      }

      busyRef.current = true
      try {
        const result = landmarker.detectForVideo(video, performance.now())
        const next = evaluateFaceFrame({
          result,
          video,
          config,
        })
        publishCandidate(next, config)
      } catch {
        publishCandidate(createFaceStatus('model_error'), config)
      } finally {
        busyRef.current = false
      }
    }

    runCheck()
    const timer = window.setInterval(runCheck, intervalMs)

    return () => {
      stopped = true
      window.clearInterval(timer)
    }
  }, [config, enabled, publishCandidate, ready, videoRef])

  const getCaptureReady = useCallback(() => {
    if (statusRef.current.tone !== 'good') return false
    if (!greenSinceRef.current) return false
    return performance.now() - greenSinceRef.current >= config.greenHoldMs
  }, [config])

  return { status, ready, error, getCaptureReady }
}
