import { CameraView, useCameraPermissions } from 'expo-camera'
import { File } from 'expo-file-system'
import {
  AlertTriangle,
  CameraOff,
  CheckCircle2,
  Info,
  Loader2,
  XCircle,
} from 'lucide-react-native'
import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react'
import { ActivityIndicator, Image, StyleSheet, View } from 'react-native'
import { useTheme } from '../contexts/ThemeContext'
import { useResponsive } from '../theme/responsive'
import {
  analyzeFacePhoto,
  createFaceStatus,
  FACE_CAPTURE_TIP,
  FACE_CHECK_CONFIG,
  isExpoGo,
  isFaceCheckAvailable,
} from '../utils/faceCheck'
import AppText from './ui/AppText'
import Button from './ui/Button'

function removeTempPhoto(uri) {
  if (!uri) return
  try {
    const file = new File(uri)
    if (file.exists) file.delete()
  } catch {
    // Cache cleanup is best-effort.
  }
}

/**
 * One clean circular camera for face registration, Time In, and Time Out.
 *
 * Expo Camera no longer exposes a live frame processor, so the camera takes
 * small preview snapshots at a low rate and checks them with the same ML Kit
 * rules as the final capture. The ring and the single message below it carry
 * the face-check state: green when the face meets every requirement, amber
 * for minor adjustments (centring, tilt, holding still), and red for problems
 * such as no face, wrong distance, poor lighting, or a face that does not
 * match the registered facial data.
 */
const FaceCamera = forwardRef(function FaceCamera(
  {
    enabled = true,
    previewImage = '',
    referenceFace = null,
    requireReferenceFace = false,
    liveCheck = true,
    onReady,
    onStatusChange,
  },
  ref,
) {
  const { tokens } = useTheme()
  const { isWide } = useResponsive()
  const cameraRef = useRef(null)
  const referenceRef = useRef(referenceFace)
  const pausedRef = useRef(false)
  const busyRef = useRef(false)
  const pollPromiseRef = useRef(null)
  const statusRef = useRef(createFaceStatus('starting'))
  const candidateRef = useRef(createFaceStatus('starting'))
  const candidateSinceRef = useRef(0)
  const greenSinceRef = useRef(0)
  const previousMetricsRef = useRef(null)
  const onStatusChangeRef = useRef(onStatusChange)
  const [permission, requestPermission] = useCameraPermissions()
  const [ready, setReady] = useState(false)
  const [mountError, setMountError] = useState('')
  const [expoGo] = useState(() => isExpoGo())
  const [liveAvailable, setLiveAvailable] = useState(() => isFaceCheckAvailable())
  const liveAvailableRef = useRef(liveAvailable)
  const autoRequestedRef = useRef(false)
  const [liveStatus, setLiveStatus] = useState(() => createFaceStatus('starting'))
  const previewing = Boolean(previewImage)

  useEffect(() => {
    liveAvailableRef.current = liveAvailable
  }, [liveAvailable])

  useEffect(() => {
    referenceRef.current = referenceFace
  }, [referenceFace])

  useEffect(() => {
    onStatusChangeRef.current = onStatusChange
  }, [onStatusChange])

  useEffect(() => {
    if (!permission) return
    if (!permission.granted && permission.canAskAgain && !autoRequestedRef.current) {
      autoRequestedRef.current = true
      requestPermission().catch(() => setMountError('Camera access needed'))
    }
  }, [permission, requestPermission])

  // Clear any previous green state when the camera is hidden or shown again so
  // a stale "ready" result can never unlock capture on a fresh camera mount.
  useEffect(() => {
    const starting = createFaceStatus('starting')
    statusRef.current = starting
    candidateRef.current = starting
    greenSinceRef.current = 0
    previousMetricsRef.current = null
    // oxlint-disable-next-line react/set-state-in-effect
    setLiveStatus(starting)
    setMountError('')
    if (!enabled) setReady(false)
  }, [enabled])

  const publishStatus = useCallback((next) => {
    const now = Date.now()
    if (next.key !== candidateRef.current.key) {
      candidateRef.current = next
      candidateSinceRef.current = now
    }

    if (next.key === statusRef.current.key) {
      if (next.tone === 'good' && !greenSinceRef.current) {
        greenSinceRef.current = now
      }
      return
    }

    const hold =
      next.tone === 'good'
        ? FACE_CHECK_CONFIG.greenHoldMs
        : FACE_CHECK_CONFIG.stateHoldMs
    if (now - candidateSinceRef.current < hold) return

    statusRef.current = next
    greenSinceRef.current = next.tone === 'good' ? now : 0
    setLiveStatus(next)
  }, [])

  useEffect(() => {
    if (!liveCheck || !enabled || previewing || !ready || !liveAvailable) {
      return undefined
    }

    let cancelled = false
    let stopped = false
    let timer = null

    const runPoll = async () => {
      if (cancelled || stopped) return
      const interval = FACE_CHECK_CONFIG.liveIntervalMs

      if (pausedRef.current || busyRef.current || !cameraRef.current) {
        timer = setTimeout(runPoll, interval)
        return
      }

      busyRef.current = true
      let uri = ''
      const task = (async () => {
        try {
          const photo = await cameraRef.current?.takePictureAsync({
            quality: 0.25,
            fastMode: true,
            shutterSound: false,
            // Never mirror the saved photo; analysis must see the real face.
            isImageMirror: false,
          })
          uri = photo?.uri || ''
          if (!uri || cancelled || stopped) return
          const result = await analyzeFacePhoto(uri, FACE_CHECK_CONFIG, {
            referenceFace: referenceRef.current,
            requireReferenceFace,
          })
          if (cancelled || stopped) return
          if (!result.available) {
            // Detection cannot run at runtime (for example ML Kit is missing
            // in Expo Go). Stop polling and fall back to allowing capture,
            // always marked unverified, instead of blocking forever.
            stopped = true
            liveAvailableRef.current = false
            setLiveAvailable(false)
            const unavailable = createFaceStatus('model_error')
            statusRef.current = unavailable
            candidateRef.current = unavailable
            greenSinceRef.current = 0
            setLiveStatus(unavailable)
            return
          }

          let nextStatus = result.status
          const now = Date.now()
          if (nextStatus.key === 'good') {
            const metrics = result.metrics
            const previous = previousMetricsRef.current
            const moved =
              metrics &&
              previous &&
              now - previous.at <= FACE_CHECK_CONFIG.liveIntervalMs * 3 &&
              (Math.abs(metrics.cx - previous.cx) >
                FACE_CHECK_CONFIG.maxMotionCenter ||
                Math.abs(metrics.cy - previous.cy) >
                  FACE_CHECK_CONFIG.maxMotionCenter ||
                Math.abs(metrics.size - previous.size) >
                  FACE_CHECK_CONFIG.maxMotionSize)
            if (moved) nextStatus = createFaceStatus('moving')
            if (metrics) previousMetricsRef.current = { ...metrics, at: now }
          } else {
            previousMetricsRef.current = null
          }
          publishStatus(nextStatus)
        } catch {
          // Ignore transient preview snapshot failures and try again.
        } finally {
          removeTempPhoto(uri)
        }
      })()

      pollPromiseRef.current = task
      try {
        await task
      } finally {
        busyRef.current = false
        pollPromiseRef.current = null
      }

      if (!cancelled && !stopped) {
        timer = setTimeout(runPoll, interval)
      }
    }

    timer = setTimeout(runPoll, 150)
    return () => {
      cancelled = true
      if (timer) clearTimeout(timer)
    }
  }, [
    enabled,
    liveAvailable,
    liveCheck,
    previewing,
    publishStatus,
    ready,
    requireReferenceFace,
  ])

  const capture = useCallback(async () => {
    if (!enabled || !permission?.granted || !cameraRef.current) return null
    // Only allow the full-quality capture once the live indicator is green.
    // When live checking is unavailable, capture stays allowed (unverified).
    if (
      liveCheck &&
      liveAvailable &&
      liveAvailableRef.current &&
      statusRef.current.key !== 'good'
    ) {
      return null
    }
    pausedRef.current = true
    try {
      // Let an in-flight preview check finish so the camera is free for the
      // full-quality attendance/registration photo.
      const pending = pollPromiseRef.current
      if (pending) await pending.catch(() => {})
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.7,
        // Keep the orientation adjustment (no skipProcessing) so the saved
        // photo and facial recognition use the correctly rotated, unmirrored image.
        isImageMirror: false,
      })
      return photo?.uri ? photo : null
    } catch (error) {
      console.warn('Camera capture failed', error)
      return null
    } finally {
      pausedRef.current = false
    }
  }, [enabled, liveAvailable, liveCheck, permission])

  const retry = useCallback(async () => {
    setMountError('')
    try {
      const result = await requestPermission()
      if (!result?.granted) setMountError('Camera access needed')
    } catch {
      setMountError('Camera access needed')
    }
  }, [requestPermission])

  useImperativeHandle(ref, () => ({ capture }), [capture])

  const blocked = Boolean(mountError) || (permission && !permission.granted)
  const requesting = !permission || (!permission.granted && permission.canAskAgain && !blocked)
  const readyNow = ready && enabled

  const display = (() => {
    if (previewing) {
      return { key: 'captured', tone: 'neutral', message: 'Photo captured' }
    }
    if (blocked) {
      return { key: 'blocked', tone: 'error', message: 'Camera access needed' }
    }
    if (requesting || !readyNow) {
      return { key: 'starting', tone: 'neutral', message: 'Starting camera…' }
    }
    if (!liveCheck || !liveAvailable) {
      return {
        key: 'unavailable',
        tone: 'neutral',
        message: 'Center your face in the circle',
      }
    }
    return liveStatus
  })()

  // Capture stays disabled until every live quality condition is green.
  // When the ML Kit module is not installed (Expo Go), capture is allowed
  // without facial verification.
  const faceCheckActive = liveCheck && liveAvailable
  const canCapture =
    !previewing &&
    Boolean(enabled) &&
    readyNow &&
    !blocked &&
    !requesting &&
    (!faceCheckActive || liveStatus.key === 'good')

  useEffect(() => {
    onStatusChangeRef.current?.({
      key: display.key,
      tone: display.tone,
      message: display.message,
      canCapture,
      faceCheckAvailable: liveAvailable,
      liveValidationUnavailable: liveCheck && !liveAvailable,
      expoGo,
    })
  }, [
    canCapture,
    display.key,
    display.message,
    display.tone,
    expoGo,
    liveAvailable,
    liveCheck,
  ])

  const ringTone =
    display.key === 'unavailable' || display.key === 'captured'
      ? 'neutral'
      : display.tone
  const ringColor = {
    neutral: '#9A98A8',
    warning: '#F2B632',
    error: '#E5484D',
    good: '#3FBF8A',
  }[ringTone]
  const palette = statusPalette(display.tone, tokens)
  const StatusIcon = {
    good: CheckCircle2,
    warning: AlertTriangle,
    error: XCircle,
    neutral: Info,
  }[display.tone]

  return (
    <View style={styles.wrap}>
      <View
        style={[
          styles.circle,
          {
            borderColor: ringColor,
            shadowColor: ringColor,
            maxWidth: isWide ? 320 : 290,
          },
        ]}
      >
        {previewing ? (
          <Image
            source={{ uri: previewImage }}
            style={styles.media}
            resizeMode="cover"
            accessibilityLabel="Captured facial photo"
          />
        ) : blocked || requesting || !enabled ? (
          <View style={styles.message}>
            {requesting && !blocked ? (
              <>
                <Loader2 size={26} color="rgba(255,255,255,0.75)" />
                <AppText style={styles.messageTitle}>Starting camera…</AppText>
              </>
            ) : (
              <>
                <CameraOff size={30} color="rgba(255,255,255,0.72)" strokeWidth={1.5} />
                <AppText style={styles.messageTitle}>Camera access needed</AppText>
                <AppText style={styles.messageBody}>
                  Allow camera access for NARSync in your device settings, then try
                  again.
                </AppText>
                <Button variant="secondary" size="sm" onPress={retry}>
                  Try again
                </Button>
              </>
            )}
          </View>
        ) : (
          <CameraView
            ref={cameraRef}
            style={styles.media}
            facing="front"
            mirror={false}
            animateShutter={false}
            onCameraReady={() => {
              setReady(true)
              onReady?.()
            }}
            onMountError={(event) => {
              setMountError(event?.message || 'Camera unavailable')
            }}
          />
        )}
      </View>

      {/* Android's accessibilityRole enum has no "status" value and throws
          "Invalid accessibility role value: status". accessibilityLiveRegion
          already announces status updates to TalkBack. */}
      <View
        accessibilityLiveRegion="polite"
        style={[
          styles.status,
          { backgroundColor: palette.bg, borderColor: palette.border },
        ]}
      >
        {StatusIcon ? (
          <StatusIcon size={15} color={palette.fg} strokeWidth={2.4} />
        ) : (
          <View style={[styles.dot, { backgroundColor: palette.fg }]} />
        )}
        <AppText style={[styles.statusText, { color: palette.fg }]}>
          {display.message}
        </AppText>
        {requesting && !blocked ? (
          <ActivityIndicator size="small" color={palette.fg} />
        ) : null}
      </View>

      {!previewing ? (
        <AppText style={[styles.tip, { color: tokens.muted }]}>
          {FACE_CAPTURE_TIP}
        </AppText>
      ) : null}
    </View>
  )
})

function statusPalette(tone, tokens) {
  switch (tone) {
    case 'good':
      return { bg: tokens.successBg, border: tokens.successBorder, fg: tokens.success }
    case 'error':
      return { bg: tokens.dangerBg, border: tokens.danger, fg: tokens.danger }
    case 'warning':
      return { bg: tokens.warningBg, border: tokens.warningBorder, fg: tokens.warning }
    default:
      return { bg: tokens.surfaceMuted, border: tokens.border, fg: tokens.muted }
  }
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    gap: 10,
    width: '100%',
  },
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    maxWidth: 290,
    aspectRatio: 1,
    overflow: 'hidden',
    borderWidth: 4,
    borderRadius: 999,
    backgroundColor: '#1B1527',
    shadowOpacity: 0.45,
    shadowRadius: 30,
    shadowOffset: { width: 0, height: 0 },
    elevation: 8,
  },
  media: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: '100%',
    height: '100%',
    backgroundColor: '#1B1527',
  },
  message: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 22,
  },
  messageTitle: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '700',
    textAlign: 'center',
  },
  messageBody: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 10.6,
    lineHeight: 15.4,
    textAlign: 'center',
  },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    maxWidth: '100%',
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderRadius: 999,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  statusText: {
    flexShrink: 1,
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 17,
    textAlign: 'center',
  },
  tip: {
    fontSize: 12,
    fontWeight: '500',
    lineHeight: 16,
    textAlign: 'center',
  },
})

export default FaceCamera
