import { useCallback, useEffect, useRef, useState } from 'react'

const CAMERA_CONSTRAINTS = {
  audio: false,
  video: {
    facingMode: 'user',
    width: { ideal: 1280 },
    height: { ideal: 960 },
  },
}

function isPermissionDenied(error) {
  return (
    error?.name === 'NotAllowedError' ||
    error?.name === 'PermissionDeniedError' ||
    error?.name === 'SecurityError'
  )
}

const supported =
  typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia)

/**
 * Request and manage a front-facing camera stream. The returned video ref must
 * be attached to a <video> element while the state is `ready`.
 *
 * States: `requesting`, `ready`, `denied`, `unavailable`, `unsupported`.
 */
export default function useFrontCamera({ enabled = true } = {}) {
  const [state, setState] = useState('requesting')
  const [stream, setStream] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const videoRef = useRef(null)

  const retry = useCallback(() => {
    if (!supported) return
    setState('requesting')
    setStream(null)
    setAttempt((current) => current + 1)
  }, [])

  useEffect(() => {
    if (!enabled || !supported) return undefined

    let cancelled = false
    let activeStream = null

    navigator.mediaDevices
      .getUserMedia(CAMERA_CONSTRAINTS)
      .then((nextStream) => {
        if (cancelled) {
          nextStream.getTracks().forEach((track) => track.stop())
          return
        }
        activeStream = nextStream
        setStream(nextStream)
        setState('ready')
      })
      .catch((error) => {
        if (cancelled) return
        setStream(null)
        setState(isPermissionDenied(error) ? 'denied' : 'unavailable')
      })

    return () => {
      cancelled = true
      if (activeStream) {
        activeStream.getTracks().forEach((track) => track.stop())
      }
    }
  }, [enabled, attempt])

  const activeStream = enabled ? stream : null
  const activeState = !enabled ? 'idle' : !supported ? 'unsupported' : state

  // Bind the stream to the video element and start playback. Keeping this in a
  // separate effect lets the camera keep running across retakes and re-renders.
  useEffect(() => {
    const video = videoRef.current
    if (!video || !activeStream || activeState !== 'ready') return undefined

    if (video.srcObject !== activeStream) {
      video.srcObject = activeStream
    }
    const played = video.play()
    if (played && typeof played.catch === 'function') {
      played.catch(() => {})
    }

    return () => {
      if (video.srcObject === activeStream) {
        video.srcObject = null
      }
    }
  }, [activeState, activeStream])

  return { videoRef, stream: activeStream, state: activeState, retry }
}
