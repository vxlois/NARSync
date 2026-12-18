import { useNavigation } from '@react-navigation/native'
import { CheckCircle2 } from 'lucide-react-native'
import { useRef, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import FaceCamera from '../components/FaceCamera'
import FaceShutter from '../components/FaceShutter'
import InlineNotice from '../components/InlineNotice'
import PageHeader from '../components/PageHeader'
import AppText from '../components/ui/AppText'
import Button from '../components/ui/Button'
import Screen from '../components/ui/Screen'
import { useApp } from '../contexts/AppContext'
import { useTheme } from '../contexts/ThemeContext'
import { captureVerifiedFace } from '../utils/faceCheck'
import { formatDateMedium } from '../utils/format'

export default function FaceRegistrationPage() {
  const navigation = useNavigation()
  const { tokens } = useTheme()
  const {
    faceCompleted,
    faceCompletedAt,
    completeFaceRegistration,
  } = useApp()

  const faceCameraRef = useRef(null)
  const [cameraReady, setCameraReady] = useState(false)
  const [canCapture, setCanCapture] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const handleCapture = async () => {
    if (saving || !cameraReady || !canCapture) return
    setError('')
    setSaving(true)

    const { photo, faceResult, error: captureError } =
      await captureVerifiedFace(faceCameraRef)
    if (captureError || !photo?.uri) {
      setSaving(false)
      setError(captureError || 'The photo could not be captured. Please try again.')
      return
    }

    try {
      await completeFaceRegistration({
        imageUri: photo.uri,
        signature: faceResult?.signature ?? null,
        verified: Boolean(faceResult?.verified),
        faceCheckAvailable: faceResult?.available !== false,
      })
    } catch (completionError) {
      setSaving(false)
      setError(completionError.message)
    }
  }

  if (faceCompleted) {
    return (
      <Screen>
        <PageHeader
          title="Face registration"
          eyebrow="Identity setup"
          backTo="Dashboard"
          backLabel="Back to dashboard"
        />

        <View style={[styles.completePanel, { backgroundColor: tokens.surface, borderColor: tokens.border }]}>
          <View style={styles.completeHead}>
            <CheckCircle2 size={20} color={tokens.success} />
            <View style={styles.completeCopy}>
              <AppText style={[styles.completeTitle, { color: tokens.ink }]}>
                Facial Registration Successful!
              </AppText>
              <AppText style={[styles.completeText, { color: tokens.muted }]}>
                Completed {formatDateMedium(faceCompletedAt)}. Your facial image and
                embedding are stored on this device. Facial registration is done once and
                is now locked. Time In and Time Out use a new camera photo to verify your
                face each time.
              </AppText>
            </View>
          </View>
          <Button block variant="secondary" onPress={() => navigation.navigate('Dashboard')}>
            Back to dashboard
          </Button>
        </View>
      </Screen>
    )
  }

  return (
    <Screen contentContainerStyle={styles.content}>
      <PageHeader
        title="Face registration"
        subtitle="Look straight at the camera"
        backTo="Dashboard"
        backLabel="Back to dashboard"
      />

      <FaceCamera
        ref={faceCameraRef}
        onReady={() => setCameraReady(true)}
        onStatusChange={(status) => setCanCapture(status.canCapture)}
      />

      {error ? <InlineNotice tone="danger">{error}</InlineNotice> : null}

      <View style={styles.footer}>
        <FaceShutter
          onPress={handleCapture}
          disabled={!cameraReady || !canCapture || saving}
          loading={saving}
          label={
            saving
              ? 'Registering your face…'
              : !cameraReady
                ? 'Starting camera…'
                : canCapture
                  ? 'Tap to take photo'
                  : 'Center your face to capture'
          }
        />
      </View>
    </Screen>
  )
}

const styles = StyleSheet.create({
  content: {
    gap: 16,
  },
  completePanel: {
    gap: 16,
    padding: 18,
    borderWidth: 1,
    borderRadius: 20,
  },
  completeHead: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  completeCopy: {
    flex: 1,
    gap: 4,
  },
  completeTitle: {
    fontSize: 14.7,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  completeText: {
    fontSize: 11.4,
    lineHeight: 17.1,
  },
  footer: {
    gap: 10,
    marginTop: 'auto',
  },
})
