import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  CheckCircle2,
  RotateCcw,
  ScanFace,
} from 'lucide-react'
import AttendanceProgress from '../components/AttendanceProgress'
import InlineNotice from '../components/InlineNotice'
import PageHeader from '../components/PageHeader'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import EmptyState from '../components/ui/EmptyState'
import { useApp } from '../contexts/AppContext'
import { useToast } from '../contexts/ToastContext'
import { getLocationShortName } from '../services/sampleData'
import { getDutyTimingStatus } from '../utils/attendance'
import { formatDateLong, formatTime } from '../utils/format'
import { formatDistance } from '../utils/geo'

const VALID_TYPES = ['time-in', 'time-out']

export default function ReviewPage() {
  const { type } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { toast } = useToast()
  const {
    student,
    draft,
    clearDraft,
    submitAttendance,
  } = useApp()

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const submitTimer = useRef(null)
  const submittingRef = useRef(false)

  useEffect(() => {
    return () => {
      if (submitTimer.current) window.clearTimeout(submitTimer.current)
    }
  }, [])

  const isValidType = VALID_TYPES.includes(type)
  const isTimeOut = type === 'time-out'
  const typeLabel = isTimeOut ? 'Time out' : 'Time in'
  const groupId = searchParams.get('group') || draft?.groupId || student.group.id
  const group = student.groups.find((item) => item.id === groupId) ?? null
  const capturePath = `/attendance/${isValidType ? type : 'time-in'}/capture?group=${groupId}`
  const draftMatches =
    draft && draft.type === type && (!draft.groupId || draft.groupId === group?.id)
  const dutyTiming = draftMatches
    ? getDutyTimingStatus(group, draft.capturedAt, type)
    : null
  const locationShortName = draftMatches
    ? draft.locationShortName || getLocationShortName(draft.locationName)
    : ''
  const dutyNote =
    dutyTiming?.key === 'outside'
      ? "You're outside your scheduled duty hours. You can still submit."
      : dutyTiming?.warning || ''
  const locationDistance = draftMatches
    ? formatDistance(draft.distanceToFacility)
    : null
  const locationOk = Boolean(
    draftMatches && draft.locationAvailable && draft.withinGeofence !== false,
  )
  const locationNote = !draftMatches
    ? ''
    : !draft.locationAvailable
      ? draft.locationError ||
        'Your current location could not be retrieved. Move to an open area and try again.'
      : draft.withinGeofence === false
        ? `Your photo was taken ${locationDistance ?? 'outside the allowed radius'} from ${locationShortName}. Move closer to your duty facility before submitting.`
        : draft.locationVerified === false
          ? 'This duty facility does not have a GPS pin and check-in radius yet.'
          : ''

  if (!isValidType || !group || !draftMatches) {
    return (
      <div className="screen">
        <PageHeader
          title="Check and submit"
          eyebrow="Attendance review"
          backTo={capturePath}
          backLabel="Back to capture"
        />
        <EmptyState
          icon={ScanFace}
          title="No evidence captured"
          description="Capture or select your own photo before reviewing attendance evidence."
          action={
            <Button
              variant="secondary"
              onClick={() => navigate(capturePath)}
            >
              Open camera capture
            </Button>
          }
        />
      </div>
    )
  }

  const handleSubmit = () => {
    if (submittingRef.current) return
    submittingRef.current = true
    setError('')
    setSubmitting(true)
    submitTimer.current = window.setTimeout(() => {
      try {
        const record = submitAttendance({
          type,
          groupId: group.id,
          evidence: {
            at: draft.capturedAt,
            locationName: draft.locationName,
            address: draft.address,
            coords: draft.coords,
            accuracy: draft.accuracy,
            available: draft.locationAvailable,
            withinGeofence: draft.withinGeofence,
            distanceToFacility: draft.distanceToFacility,
            photoLabel: 'Individual photo',
            studentId: draft.studentId,
            faceVerified: true,
          },
        })
        clearDraft()
        toast(`${typeLabel} recorded.`, 'success')
        navigate(`/attendance/success/${record.id}?type=${type}`, { replace: true })
      } catch (submissionError) {
        submittingRef.current = false
        setError(submissionError.message)
        setSubmitting(false)
      }
    }, 900)
  }

  return (
    <div className="screen review-screen">
      <PageHeader
        className="review-header"
        title="Check and submit"
        eyebrow={group.name}
        backTo={capturePath}
        backLabel="Back to photo"
        right={<AttendanceProgress current={2} />}
      />

      <div className="review-photo-circle">
        {draft.image ? (
          <img src={draft.image} alt="Your attendance photo" />
        ) : null}
      </div>

      <Card className="review-time">
        <p className="review-time__label">{typeLabel}</p>
        <p className="review-time__clock">{formatTime(draft.capturedAt)}</p>
        <p className="review-time__date">{formatDateLong(draft.capturedAt)}</p>
      </Card>

      <Card className="review-checks">
        <div className="review-check">
          <span className="review-check__icon" aria-hidden="true">
            <CheckCircle2 size={16} />
          </span>
          <strong>Face matched</strong>
        </div>
        <div className="review-check">
          <span
            className={`review-check__icon ${locationOk ? '' : 'is-warning'}`.trim()}
            aria-hidden="true"
          >
            {locationOk ? (
              <CheckCircle2 size={16} />
            ) : (
              <AlertTriangle size={16} />
            )}
          </span>
          <strong>Location: {locationShortName}</strong>
        </div>
      </Card>

      {locationNote && (
        <div className="review-hours-note" role="status">
          <AlertTriangle size={18} aria-hidden="true" />
          <p>{locationNote}</p>
        </div>
      )}

      {dutyNote && (
        <div className="review-hours-note" role="status">
          <AlertTriangle size={18} aria-hidden="true" />
          <p>{dutyNote}</p>
        </div>
      )}

      {error && <InlineNotice tone="danger">{error}</InlineNotice>}

      <div className="review-footer">
        <Button
          block
          onClick={handleSubmit}
          disabled={submitting}
          loading={submitting}
        >
          Submit {typeLabel.toLowerCase()}
        </Button>
        <Button
          variant="outline"
          block
          icon={RotateCcw}
          onClick={() => navigate(capturePath)}
          disabled={submitting}
        >
          Retake photo
        </Button>
        <p className="review-footer__hint">
          Your photo and location are saved when you submit.
        </p>
      </div>
    </div>
  )
}
