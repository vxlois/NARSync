import { useNavigation, useRoute } from '@react-navigation/native'
import { AlertTriangle, Loader2, Lock, RefreshCw } from 'lucide-react-native'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import AttendanceProgress from '../components/AttendanceProgress'
import FaceCamera from '../components/FaceCamera'
import InlineNotice from '../components/InlineNotice'
import PageHeader from '../components/PageHeader'
import AppText from '../components/ui/AppText'
import Button from '../components/ui/Button'
import EmptyState from '../components/ui/EmptyState'
import Screen from '../components/ui/Screen'
import { useApp } from '../contexts/AppContext'
import { useTheme } from '../contexts/ThemeContext'
import { getGroupLocation } from '../services/sampleData'
import {
  ATTENDANCE_TYPES,
  formatCountdown,
  getTimeInAccess,
  getTimeOutAccess,
  TIME_IN_EARLY_MINUTES,
} from '../utils/attendance'
import { captureVerifiedFace } from '../utils/faceCheck'
import { evaluateGeofence, formatDistance } from '../utils/geo'
import { getCurrentPosition, locationErrorMessage } from '../utils/geolocation'

export default function CapturePage() {
  const navigation = useNavigation()
  const route = useRoute()
  const { tokens } = useTheme()
  const { type, groupId: groupParam } = route.params || {}
  const { student, getTodayRecord, setDraft, faceCompleted } = useApp()

  const faceCameraRef = useRef(null)
  const [capturing, setCapturing] = useState(false)
  const [cameraReady, setCameraReady] = useState(false)
  const [error, setError] = useState('')
  const [locationState, setLocationState] = useState('loading')
  const [locationReading, setLocationReading] = useState(null)
  const [locationError, setLocationError] = useState('')
  const [locationAttempt, setLocationAttempt] = useState(0)
  const [now, setNow] = useState(() => Date.now())

  const isValidType = ATTENDANCE_TYPES.includes(type)
  const isTimeOut = type === 'time-out'
  const typeLabel = isTimeOut ? 'Time out' : 'Time in'
  const groupId = groupParam || student.group.id
  const group = student.groups.find((item) => item.id === groupId) ?? null
  const groupRecord = group ? getTodayRecord(group.id) : null
  const alreadyTimedIn = Boolean(groupRecord?.timeIn)
  const alreadyTimedOut = Boolean(groupRecord?.timeOut)
  const hasValidSchedule = Boolean(group?.session?.valid)
  const retrievedLocation = useMemo(() => (group ? getGroupLocation(group) : null), [group])
  const timeInAccess = getTimeInAccess(group, now)
  const timeOutAccess = getTimeOutAccess(group, now)
  const locationWarning = [
    'outside',
    'denied',
    'unavailable',
    'timeout',
    'unsupported',
    'invalid',
    'unverified',
  ].includes(locationState)

  useEffect(() => {
    if (!isValidType) return undefined
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [isValidType])

  const blockedReason = (() => {
    if (!isValidType) {
      return {
        title: 'Attendance type not found',
        description: 'This page is not available. Return to attendance to start again.',
      }
    }
    if (!group) {
      return {
        title: 'Group not available',
        description: 'Attendance can only be taken for your assigned RLE groups.',
      }
    }
    if (!faceCompleted) {
      return {
        title: 'Add your face photos first',
        description:
          'Finish your facial registration before taking attendance. Time In and Time Out stay locked until it is complete.',
        actionLabel: 'Open facial registration',
        actionRoute: 'FaceRegistration',
      }
    }
    if (!hasValidSchedule) {
      return {
        title: 'Your schedule is not ready yet',
        description:
          'You can take attendance once your RLE Coordinator publishes your duty schedule for today.',
      }
    }
    if (type === 'time-in' && alreadyTimedIn) {
      return {
        title: 'You have already timed in',
        description:
          'Your time in for today is saved. Come back here when your duty ends to time out.',
      }
    }
    if (type === 'time-in' && !timeInAccess.hasSchedule) {
      return {
        title: 'Your duty time is not set yet',
        description: `Time In opens ${TIME_IN_EARLY_MINUTES} minutes before your duty starts. Please check your schedule.`,
      }
    }
    if (type === 'time-in' && !timeInAccess.isOpen) {
      return {
        title: 'Time In is not open yet',
        description: `Time In opens at ${timeInAccess.label}, ${TIME_IN_EARLY_MINUTES} minutes before your ${timeInAccess.startLabel} duty. It opens in ${formatCountdown(
          timeInAccess.remainingMs,
        )}.`,
      }
    }
    if (type === 'time-out' && !alreadyTimedIn) {
      return {
        title: 'Time Out is locked',
        description: 'Please time in first. Time Out unlocks after you have timed in.',
      }
    }
    if (type === 'time-out' && alreadyTimedOut) {
      return {
        title: 'You have already timed out',
        description:
          'Your time in and time out are both saved for today. You can review them in your history.',
      }
    }
    if (type === 'time-out' && !timeOutAccess.hasSchedule) {
      return {
        title: 'Your duty end time is not set yet',
        description: 'Time Out opens automatically once your duty end time is published.',
      }
    }
    if (type === 'time-out' && !timeOutAccess.isOpen) {
      return {
        title: 'Time Out is not open yet',
        description: `Time Out opens at ${timeOutAccess.label}, when your duty ends. It opens in ${formatCountdown(
          timeOutAccess.remainingMs,
        )}.`,
      }
    }
    return null
  })()
  const cameraBlocked = Boolean(blockedReason)
  const locationLoading = locationState === 'loading'

  useEffect(() => {
    if (cameraBlocked) return undefined
    let cancelled = false

    getCurrentPosition()
      .then((position) => {
        if (cancelled) return
        const geofence = evaluateGeofence(position, retrievedLocation)
        setLocationReading({ ...position, geofence })
        if (!geofence.verified) {
          setLocationState('unverified')
          return
        }
        setLocationState(geofence.inside ? 'inside' : 'outside')
      })
      .catch((locationFailure) => {
        if (cancelled) return
        setLocationError(locationErrorMessage(locationFailure))
        setLocationState(locationFailure?.code || 'unavailable')
      })

    return () => {
      cancelled = true
    }
  }, [cameraBlocked, retrievedLocation, locationAttempt])

  const handleRefreshLocation = () => {
    if (locationLoading) return
    setLocationError('')
    setLocationReading(null)
    setLocationState('loading')
    setLocationAttempt((attempt) => attempt + 1)
  }

  const handleCapture = async () => {
    if (capturing || blockedReason || locationLoading || !cameraReady) return
    setError('')
    setCapturing(true)

    const { photo, faceResult, error: captureError } =
      await captureVerifiedFace(faceCameraRef)
    if (captureError) {
      setCapturing(false)
      setError(captureError)
      return
    }

    const available = Boolean(locationReading)
    const geofence = locationReading?.geofence ?? null
    setDraft({
      type,
      groupId: group.id,
      groupName: group.name,
      studentId: student.id,
      studentName: student.name,
      faceVerified: faceResult.available ? faceResult.verified : true,
      faceCheckAvailable: faceResult.available,
      capturedAt: new Date().toISOString(),
      image: photo.uri,
      method: 'Camera capture',
      locationAvailable: available,
      locationVerified: Boolean(geofence?.verified),
      withinGeofence: Boolean(geofence?.inside),
      distanceToFacility: geofence?.distance ?? null,
      locationRadius: geofence?.radius ?? retrievedLocation?.radius ?? null,
      locationError: available ? '' : locationError,
      locationName: available ? retrievedLocation.name : 'Location unavailable',
      locationShortName: available
        ? retrievedLocation.shortName
        : 'Location unavailable',
      address: available ? retrievedLocation.address : 'No location was retrieved.',
      coords: available ? { ...locationReading.coords } : null,
      accuracy: available ? locationReading.accuracy : null,
    })

    setCapturing(false)
    navigation.navigate('Review', { type, groupId: group.id })
  }

  const locationDistance = formatDistance(locationReading?.geofence?.distance)
  const locationRadius = locationReading?.geofence?.radius ?? retrievedLocation?.radius
  const locationShortName = retrievedLocation?.shortName ?? 'your duty facility'

  const locationContent = (() => {
    switch (locationState) {
      case 'inside':
        return {
          lead: "You're at ",
          strong: locationShortName,
          tail: locationDistance ? ` · ${locationDistance}` : '',
          shortName: locationShortName,
        }
      case 'outside':
        return {
          lead: "You're ",
          strong: locationDistance ?? 'too far',
          tail: ` from ${locationShortName}${locationRadius ? ` (${locationRadius} m radius)` : ''}`,
        }
      case 'denied':
        return { text: 'Location permission needed' }
      case 'unsupported':
        return { text: 'Location not supported' }
      case 'unverified':
        return { text: 'Location could not be verified' }
      case 'timeout':
      case 'unavailable':
      case 'invalid':
      default:
        return { text: 'Location unavailable' }
    }
  })()

  if (blockedReason) {
    return (
      <Screen>
        <PageHeader
          title={typeLabel}
          eyebrow="Attendance"
          backTo="AttendanceHub"
          backLabel="Back to attendance"
        />
        <EmptyState
          icon={Lock}
          title={blockedReason.title}
          description={blockedReason.description}
          action={
            <Button
              variant="secondary"
              onPress={() =>
                navigation.navigate(blockedReason.actionRoute || 'AttendanceHub')
              }
            >
              {blockedReason.actionLabel || 'Back to attendance'}
            </Button>
          }
        />
      </Screen>
    )
  }

  return (
    <Screen contentContainerStyle={styles.content}>
      <PageHeader
        title={typeLabel}
        eyebrow={group.name}
        backTo="AttendanceHub"
        backLabel="Back to attendance"
        right={<AttendanceProgress current={1} />}
      />

      <Pressable
        accessibilityLabel="Your location"
        onPress={locationWarning && locationState !== 'unsupported' ? handleRefreshLocation : undefined}
        style={[
          styles.locationPill,
          {
            backgroundColor: locationWarning ? tokens.warningBg : tokens.surface,
            borderColor: locationWarning ? tokens.warningBorder : tokens.border,
          },
        ]}
      >
        {locationLoading ? (
          <>
            <Loader2 size={15} color={tokens.muted} />
            <AppText style={[styles.locationText, { color: tokens.muted }]}>
              Checking your location…
            </AppText>
          </>
        ) : (
          <>
            {locationWarning ? (
              <AlertTriangle size={15} color={tokens.warning} />
            ) : (
              <View style={[styles.locationDot, { backgroundColor: tokens.success }]} />
            )}
            <AppText
              style={[
                styles.locationText,
                { color: locationWarning ? tokens.warning : tokens.inkSoft },
              ]}
            >
              {'text' in locationContent ? (
                locationContent.text
              ) : (
                <>
                  {locationContent.lead}
                  <AppText style={styles.locationStrong}>{locationContent.strong}</AppText>
                  {locationContent.tail}
                </>
              )}
            </AppText>
            {locationWarning && locationState !== 'unsupported' ? (
              <RefreshCw size={14} color={tokens.warning} />
            ) : null}
          </>
        )}
      </Pressable>

      <View style={styles.intro}>
        <AppText style={[styles.introTitle, { color: tokens.ink }]}>
          Center your face in the circle
        </AppText>
        <AppText style={[styles.introText, { color: tokens.muted }]}>
          Look straight at the camera
        </AppText>
      </View>

      <FaceCamera ref={faceCameraRef} onReady={() => setCameraReady(true)} />

      <AppText style={[styles.tip, { color: tokens.muted }]}>
        Tip: no mask, hat or glasses
      </AppText>

      {error ? <InlineNotice tone="danger">{error}</InlineNotice> : null}

      <View style={styles.shutter}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Take photo"
          disabled={capturing || locationLoading || !cameraReady}
          onPress={handleCapture}
          style={({ pressed }) => [
            styles.shutterButton,
            { borderColor: tokens.white },
            pressed && !capturing && styles.shutterPressed,
            (capturing || locationLoading || !cameraReady) && styles.shutterDisabled,
          ]}
        >
          <View style={[styles.shutterInner, { backgroundColor: tokens.white }]} />
        </Pressable>
        <AppText style={[styles.shutterText, { color: tokens.muted }]}>
          {locationLoading
            ? 'Checking your location…'
            : capturing
              ? 'Checking your photo…'
              : cameraReady
                ? 'Tap to take photo'
                : 'Starting camera…'}
        </AppText>
      </View>
    </Screen>
  )
}

const styles = StyleSheet.create({
  content: {
    gap: 15,
  },
  locationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderRadius: 999,
    alignSelf: 'center',
    maxWidth: '100%',
  },
  locationDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  locationText: {
    flexShrink: 1,
    fontSize: 11.1,
    fontWeight: '600',
    lineHeight: 15.5,
    textAlign: 'center',
  },
  locationStrong: {
    fontSize: 11.1,
    fontWeight: '800',
  },
  intro: {
    alignItems: 'center',
    gap: 2,
  },
  introTitle: {
    fontSize: 16.5,
    fontWeight: '750',
    letterSpacing: -0.4,
  },
  introText: {
    fontSize: 11.4,
  },
  tip: {
    fontSize: 10.5,
    textAlign: 'center',
  },
  shutter: {
    alignItems: 'center',
    gap: 8,
    marginTop: 'auto',
    paddingTop: 4,
  },
  shutterButton: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 74,
    height: 74,
    borderWidth: 4,
    borderRadius: 37,
    backgroundColor: '#171221',
    shadowColor: '#171221',
    shadowOpacity: 0.35,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 5,
  },
  shutterPressed: {
    transform: [{ scale: 0.96 }],
  },
  shutterDisabled: {
    opacity: 0.5,
  },
  shutterInner: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  shutterText: {
    fontSize: 11.1,
    fontWeight: '600',
  },
})
