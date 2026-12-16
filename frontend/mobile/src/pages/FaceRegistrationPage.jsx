import { useNavigation } from '@react-navigation/native'
import { Camera, Check, CheckCircle2, ShieldCheck } from 'lucide-react-native'
import { useRef, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import FaceCamera from '../components/FaceCamera'
import InlineNotice from '../components/InlineNotice'
import PageHeader from '../components/PageHeader'
import AppText from '../components/ui/AppText'
import Button from '../components/ui/Button'
import Screen from '../components/ui/Screen'
import { useApp } from '../contexts/AppContext'
import { useTheme } from '../contexts/ThemeContext'
import { useToast } from '../contexts/ToastContext'
import { FACE_VIEWS } from '../services/sampleData'
import { captureVerifiedFace } from '../utils/faceCheck'
import { formatDateMedium } from '../utils/format'

const CHECKLIST = ['Neutral expression', 'Good, even lighting', 'No mask, hat, or glasses']

export default function FaceRegistrationPage() {
  const navigation = useNavigation()
  const { tokens } = useTheme()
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
  const [cameraReady, setCameraReady] = useState(false)
  const [checking, setChecking] = useState(false)
  const [error, setError] = useState('')

  const isReview = stage === 'review'

  const handleCapture = async () => {
    if (checking) return
    setError('')
    setChecking(true)

    const { photo, error: captureError } = await captureVerifiedFace(faceCameraRef)
    if (captureError) {
      setChecking(false)
      setError(captureError)
      return
    }

    setChecking(false)
    setCapturedImage(photo.uri)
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
      navigation.navigate('Dashboard')
    } catch (completionError) {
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
                Facial registration complete
              </AppText>
              <AppText style={[styles.completeText, { color: tokens.muted }]}>
                Completed {formatDateMedium(faceCompletedAt)}. Facial registration is done
                once and is now locked. Time In and Time Out use a new camera photo to
                verify your face each time.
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
        title={isReview ? 'Check your photo' : 'Face registration'}
        subtitle={
          isReview
            ? 'Make sure your face is clear and well lit.'
            : 'Look straight at the camera'
        }
        backTo="Dashboard"
        backLabel="Back to dashboard"
      />

      <FaceCamera
        ref={faceCameraRef}
        onReady={() => setCameraReady(true)}
        enabled={!isReview}
        previewImage={isReview ? capturedImage : ''}
      />

      <View style={styles.checklist}>
        {CHECKLIST.map((item) => (
          <View key={item} style={styles.checkItem}>
            <View style={[styles.checkIcon, { backgroundColor: tokens.violet050 }]}>
              <Check size={12} strokeWidth={3} color={tokens.violet700} />
            </View>
            <AppText style={[styles.checkText, { color: tokens.muted }]}>{item}</AppText>
          </View>
        ))}
      </View>

      {error ? <InlineNotice tone="danger">{error}</InlineNotice> : null}

      <View style={styles.footer}>
        <View style={styles.privacy}>
          <ShieldCheck size={15} color={tokens.mutedSoft} style={styles.privacyIcon} />
          <AppText style={[styles.privacyText, { color: tokens.muted }]}>
            Your photo is used only for identity verification and stored securely.{' '}
            <AppText
              style={[styles.privacyLink, { color: tokens.violet700 }]}
              onPress={() =>
                toast(
                  'Your facial photo is stored securely and used only for identity verification.',
                  'info',
                )
              }
            >
              Learn more
            </AppText>
            .
          </AppText>
        </View>

        {isReview ? (
          <>
            <Button block icon={CheckCircle2} onPress={handleUsePhoto}>
              Use this photo
            </Button>
            <Button block variant="secondary" onPress={handleRetake}>
              Retake
            </Button>
          </>
        ) : (
          <Button
            block
            icon={Camera}
            onPress={handleCapture}
            disabled={!cameraReady || checking}
            loading={checking}
          >
            {checking
              ? 'Checking your photo…'
              : cameraReady
                ? 'Capture photo'
                : 'Starting camera…'}
          </Button>
        )}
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
    fontWeight: '750',
    letterSpacing: -0.3,
  },
  completeText: {
    fontSize: 11.4,
    lineHeight: 17.1,
  },
  checklist: {
    gap: 7,
  },
  checkItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  checkIcon: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 18,
    height: 18,
    borderRadius: 9,
  },
  checkText: {
    fontSize: 11.4,
  },
  footer: {
    gap: 10,
    marginTop: 'auto',
  },
  privacy: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
  },
  privacyIcon: {
    marginTop: 1,
  },
  privacyText: {
    flex: 1,
    fontSize: 10.2,
    lineHeight: 15.8,
  },
  privacyLink: {
    fontSize: 10.2,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
})
