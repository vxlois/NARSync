import { CameraView, useCameraPermissions } from 'expo-camera'
import { CameraOff, Loader2 } from 'lucide-react-native'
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
import AppText from './ui/AppText'
import Button from './ui/Button'

/**
 * One clean circular camera for face registration, Time In, and Time Out.
 *
 * Expo Camera no longer exposes a live frame processor, so the ring and the
 * single message below it provide approximate on-screen guidance. The actual
 * face checks run on the captured photo with ML Kit (see utils/faceCheck.js).
 */
const FaceCamera = forwardRef(function FaceCamera(
  {
    enabled = true,
    previewImage = '',
    onReady,
  },
  ref,
) {
  const { tokens } = useTheme()
  const { isWide } = useResponsive()
  const cameraRef = useRef(null)
  const [permission, requestPermission] = useCameraPermissions()
  const [ready, setReady] = useState(false)
  const [mountError, setMountError] = useState('')
  const previewing = Boolean(previewImage)

  useEffect(() => {
    if (!permission) return
    if (!permission.granted && permission.canAskAgain) {
      requestPermission().catch(() => setMountError('Camera access needed'))
    }
  }, [permission, requestPermission])

  const capture = useCallback(async () => {
    if (!enabled || !permission?.granted || !cameraRef.current) return null
    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.7 })
      return photo?.uri ? photo : null
    } catch {
      return null
    }
  }, [enabled, permission])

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
    if (previewing) return { tone: 'good', message: 'Photo captured' }
    if (blocked) return { tone: 'error', message: 'Camera access needed' }
    if (requesting || !readyNow) return { tone: 'neutral', message: 'Starting camera…' }
    return { tone: 'neutral', message: 'Center your face in the circle' }
  })()

  const ringColor = {
    neutral: '#9A98A8',
    warning: '#F2B632',
    error: '#E5484D',
    good: '#3FBF8A',
  }[display.tone]
  const palette = statusPalette(display.tone, tokens)

  return (
    <View style={styles.wrap}>
      <View style={[styles.circle, { borderColor: ringColor, maxWidth: isWide ? 320 : 290 }]}>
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
        <View style={[styles.dot, { backgroundColor: palette.fg }]} />
        <AppText style={[styles.statusText, { color: palette.fg }]}>
          {display.message}
        </AppText>
        {requesting && !blocked ? (
          <ActivityIndicator size="small" color={palette.fg} />
        ) : null}
      </View>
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
    borderWidth: 3,
    borderRadius: 999,
    backgroundColor: '#1B1527',
    shadowColor: '#171221',
    shadowOpacity: 0.5,
    shadowRadius: 44,
    shadowOffset: { width: 0, height: 26 },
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
    fontWeight: '750',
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
    fontSize: 12.5,
    fontWeight: '750',
    lineHeight: 15,
    textAlign: 'center',
  },
})

export default FaceCamera
