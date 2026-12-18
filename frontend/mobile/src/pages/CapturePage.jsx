import { useNavigation, useRoute } from '@react-navigation/native'
import { AlertTriangle, Loader2, Lock, RefreshCw } from 'lucide-react-native'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import AttendanceProgress from '../components/AttendanceProgress'
import FaceCamera from '../components/FaceCamera'
import FaceShutter from '../components/FaceShutter'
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
import { getCurrentPosition, getSamplePosition } from '../utils/geolocation'

export default function CapturePage() {
  const navigation = useNavigation()
  const route = useRoute()
  const { tokens } = useTheme()
  const { type, groupId: groupParam } = route.params || {}
  const {
    student,
    getTodayRecord,
    submitAttendance,
    faceCompleted,
    faceSignature,
    settings,
  } = useApp()

  const faceCameraRef = useRef(null)
  const [capturing, setCapturing] = useState(false)
  const [cameraReady, setCameraReady] = useState(false)
  const [canCapture, setCanCapture] = useState(false)
  const [error, setError] = useState('')
  const [locationState, setLocationState] = useState('loading')
  const [locationReading, setLocationReading] = useState(null)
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
  const bypassSchedule = Boolean(settings.localTestMode)
  const timeInAccess = getTimeInAccess(group, now, { bypassSchedule })
  const timeOutAccess = getTimeOutAccess(group, now, { bypassSchedule })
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

        // Local testing fallback: use the saved duty-facility pin only when
        // real GPS is unavailable, and mark the reading as a sample so it is
        // never presented as a verified device location.
        if (settings.localTestMode && settings.useSampleLocation) {
          try {
            const sample = getSamplePosition(retrievedLocation)
            const geofence = evaluateGeofence(sample, retrievedLocation)
            setLocationReading({ ...sample, geofence })
            setLocationState('sample')
            return
          } catch {
            // Fall through to the normal location error.
          }
        }

        setLocationState(locationFailure?.code || 'unavailable')
      })

    return () => {
      cancelled = true
    }
  }, [
    cameraBlocked,
    retrievedLocation,
    locationAttempt,
    settings.localTestMode,
    settings.useSampleLocation,
  ])

  const handleRefreshLocation = () => {
    if (locationLoading) return
    setLocationReading(null)
    setLocationState('loading')
    setLocationAttempt((attempt) => attempt + 1)
  }

  const handleCapture = async () => {
    if (
      capturing ||
      blockedReason ||
      locationLoading ||
      !cameraReady ||
      !canCapture
    ) {
      return
    }
    setError('')
    setCapturing(true)

    const { photo, faceResult, error: captureError } =
      await captureVerifiedFace(faceCameraRef, {
        referenceFace: faceSignature,
        requireReferenceFace: true,
      })
    if (captureError || !photo?.uri) {
      setCapturing(false)
      setError(captureError || 'The photo could not be captured. Please try again.')
      return
    }

    const available = Boolean(locationReading)
    const geofence = locationReading?.geofence ?? null
    try {
      const record = await submitAttendance({
        type,
        groupId: group.id,
        evidence: {
          at: new Date().toISOString(),
          locationName: available ? retrievedLocation.name : 'Location unavailable',
          address: available ? retrievedLocation.address : 'No location was retrieved.',
          coords: available ? { ...locationReading.coords } : null,
          accuracy: available ? locationReading.accuracy : null,
          available,
          withinGeofence: Boolean(geofence?.inside),
          distanceToFacility: geofence?.distance ?? null,
          locationSource: locationReading?.source || 'device',
          photoLabel: 'Individual photo',
          studentId: student.id,
          faceVerified: Boolean(faceResult?.verified),
          faceCheckAvailable: Boolean(faceResult?.available),
          imageUri: photo.uri,
        },
      })
      navigation.replace('Success', { recordId: record.id, type })
    } catch (submissionError) {
      setCapturing(false)
      setError(
        submissionError?.message ||
          `${typeLabel} could not be submitted. Please try again.`,
      )
    }
  }

  const locationDistance = formatDistance(locationReading?.geofence?.distance)
  const locationRadius = locationReading?.geofence?.radius ?? retrievedLocation?.radius
  const locationShortName = retrievedLocation?.shortName ?? 'your duty facility'

  const locationContent = (() => {
    switch (locationState) {
      case 'inside':
      case 'sample':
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

      <FaceCamera
        ref={faceCameraRef}
        referenceFace={faceSignature}
        requireReferenceFace
        onReady={() => setCameraReady(true)}
        onStatusChange={(status) => setCanCapture(status.canCapture)}
      />

      {error ? <InlineNotice tone="danger">{error}</InlineNotice> : null}

      <View style={styles.footer}>
        <FaceShutter
          onPress={handleCapture}
          disabled={capturing || locationLoading || !cameraReady || !canCapture}
          loading={capturing}
          label={
            locationLoading
              ? 'Checking your location…'
              : capturing
                ? 'Checking your photo…'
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
  footer: {
    marginTop: 'auto',
  },
})
