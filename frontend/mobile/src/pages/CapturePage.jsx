import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  Loader2,
  Lock,
  RefreshCw,
} from 'lucide-react'
import AttendanceProgress from '../components/AttendanceProgress'
import FaceCamera from '../components/FaceCamera'
import PageHeader from '../components/PageHeader'
import Button from '../components/ui/Button'
import EmptyState from '../components/ui/EmptyState'
import { useApp } from '../contexts/AppContext'
import { getGroupLocation } from '../services/sampleData'
import useFrontCamera from '../hooks/useFrontCamera'
import { formatCountdown, getTimeInAccess, getTimeOutAccess, TIME_IN_EARLY_MINUTES } from '../utils/attendance'
import { createCaptureSnapshot } from '../utils/capturePhoto'
import { evaluateGeofence, formatDistance } from '../utils/geo'
import { getCurrentPosition, locationErrorMessage } from '../utils/geolocation'

const VALID_TYPES = ['time-in', 'time-out']

export default function CapturePage() {
  const { type } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { student, getTodayRecord, setDraft, faceCompleted } = useApp()

  const [capturing, setCapturing] = useState(false)
  const faceCameraRef = useRef(null)
  const [locationState, setLocationState] = useState('loading')
  const [locationReading, setLocationReading] = useState(null)
  const [locationError, setLocationError] = useState('')
  const [locationAttempt, setLocationAttempt] = useState(0)
  const [now, setNow] = useState(() => Date.now())

  const isValidType = VALID_TYPES.includes(type)
  const isTimeOut = type === 'time-out'
  const typeLabel = isTimeOut ? 'Time out' : 'Time in'
  const groupId = searchParams.get('group') || student.group.id
  const group = student.groups.find((item) => item.id === groupId) ?? null
  const groupRecord = group ? getTodayRecord(group.id) : null
  const alreadyTimedIn = Boolean(groupRecord?.timeIn)
  const alreadyTimedOut = Boolean(groupRecord?.timeOut)
  const hasValidSchedule = Boolean(group?.session?.valid)
  const retrievedLocation = useMemo(
    () => (group ? getGroupLocation(group) : null),
    [group],
  )
  const attendancePath = '/attendance'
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
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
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
        description:
          'Attendance can only be taken for your assigned RLE groups.',
      }
    }
    if (!faceCompleted) {
      return {
        title: 'Add your face photos first',
        description:
          'Finish your facial registration before taking attendance. Time In and Time Out stay locked until it is complete.',
        actionLabel: 'Open facial registration',
        actionTo: '/face-registration',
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
        description:
          'Time Out opens automatically once your duty end time is published.',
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
      .catch((error) => {
        if (cancelled) return
        setLocationError(locationErrorMessage(error))
        setLocationState(error?.code || 'unavailable')
      })

    return () => {
      cancelled = true
    }
  }, [cameraBlocked, retrievedLocation, locationAttempt])

  const {
    videoRef,
    state: cameraState,
    retry: retryCamera,
  } = useFrontCamera({ enabled: !cameraBlocked })

  const cameraReady = cameraState === 'ready'

  const handleRefreshLocation = () => {
    if (locationLoading) return
    setLocationError('')
    setLocationReading(null)
    setLocationState('loading')
    setLocationAttempt((attempt) => attempt + 1)
  }

  const handleCapture = () => {
    if (capturing || blockedReason || locationLoading || !cameraReady) return
    if (!faceCameraRef.current?.requestCapture()) return
    const video = videoRef.current
    if (!video || video.readyState < 2 || !video.videoWidth) return
    setCapturing(true)

    const available = Boolean(locationReading)
    const geofence = locationReading?.geofence ?? null
    setDraft({
      type,
      groupId: group.id,
      groupName: group.name,
      studentId: student.id,
      studentName: student.name,
      faceVerified: true,
      capturedAt: new Date().toISOString(),
      image: createCaptureSnapshot(video),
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
      address: available
        ? retrievedLocation.address
        : 'No location was retrieved.',
      coords: available ? { ...locationReading.coords } : null,
      accuracy: available ? locationReading.accuracy : null,
    })

    navigate(`/attendance/${type}/review?group=${group.id}`)
  }

  const locationDistance = formatDistance(locationReading?.geofence?.distance)
  const locationRadius = locationReading?.geofence?.radius ?? retrievedLocation?.radius
  const locationShortName = retrievedLocation?.shortName ?? 'your duty facility'

  const locationLabel = (() => {
    switch (locationState) {
      case 'inside':
        return (
          <>
            You&apos;re at <strong>{locationShortName}</strong>
            {locationDistance ? ` · ${locationDistance}` : ''}
          </>
        )
      case 'outside':
        return (
          <>
            You&apos;re {locationDistance ?? 'too far'} from{' '}
            <strong>{locationShortName}</strong>
            {locationRadius ? ` (${locationRadius} m radius)` : ''}
          </>
        )
      case 'denied':
        return 'Location permission needed'
      case 'unsupported':
        return 'Location not supported'
      case 'timeout':
      case 'unavailable':
      case 'invalid':
        return 'Location unavailable'
      case 'unverified':
        return 'Location could not be verified'
      default:
        return 'Location unavailable'
    }
  })()

  if (blockedReason) {
    return (
      <div className="screen">
        <PageHeader
          title={typeLabel}
          eyebrow="Attendance"
          backTo={attendancePath}
          backLabel="Back to attendance"
        />
        <EmptyState
          icon={Lock}
          title={blockedReason.title}
          description={blockedReason.description}
          action={
            <Button
              variant="secondary"
              onClick={() => navigate(blockedReason.actionTo || attendancePath)}
            >
              {blockedReason.actionLabel || 'Back to attendance'}
            </Button>
          }
        />
      </div>
    )
  }

  return (
    <div className="screen capture-screen">
      <PageHeader
        className="capture-header"
        title={typeLabel}
        eyebrow={group.name}
        backTo={attendancePath}
        backLabel="Back to attendance"
        right={<AttendanceProgress current={1} />}
      />

      <section
        className={`capture-location-pill ${locationWarning ? 'is-outside' : ''}`.trim()}
        aria-label="Your location"
        title={locationError || undefined}
      >
        {locationLoading ? (
          <span className="capture-location-pill__loading" role="status">
            <Loader2 size={15} aria-hidden="true" />
            Checking your location…
          </span>
        ) : (
          <>
            {locationWarning ? (
              <AlertTriangle size={15} aria-hidden="true" />
            ) : (
              <span className="capture-location-pill__dot" aria-hidden="true" />
            )}
            <span>{locationLabel}</span>
            {locationWarning && locationState !== 'unsupported' && (
              <button
                type="button"
                className="capture-location-pill__refresh"
                onClick={handleRefreshLocation}
                aria-label="Refresh location"
              >
                <RefreshCw size={14} aria-hidden="true" />
              </button>
            )}
          </>
        )}
      </section>

      <div className="capture-intro">
        <h2>Center your face in the circle</h2>
        <p>Look straight at the camera</p>
      </div>

      <FaceCamera
        ref={faceCameraRef}
        videoRef={videoRef}
        cameraState={cameraState}
        onRetry={retryCamera}
      />

      <p className="capture-tip">Tip: no mask, hat or glasses</p>

      <div className="capture-shutter">
        <button
          type="button"
          className="capture-shutter__button"
          onClick={handleCapture}
          disabled={capturing || locationLoading || !cameraReady}
          aria-label="Take photo"
        >
          <span className="capture-shutter__inner" aria-hidden="true" />
        </button>
        <p>
          {locationLoading
            ? 'Checking your location…'
            : cameraReady
              ? 'Tap to take photo'
              : 'Starting camera…'}
        </p>
      </div>
    </div>
  )
}
