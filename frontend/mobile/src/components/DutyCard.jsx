import { useEffect, useState } from 'react'
import { CalendarDays, Check, ChevronRight, Clock3, LogIn, LogOut, MapPin, ScanFace } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useApp } from '../contexts/AppContext'
import {
  getTimeInAccess,
  getTimeOutAccess,
} from '../utils/attendance'
import { formatTime, parseDateKey, philippinesDateKey } from '../utils/format'
import Badge from './ui/Badge'
import Button from './ui/Button'

const STATUS_META = {
  upcoming: { label: 'Upcoming', tone: 'warning' },
  onDuty: { label: 'On duty', tone: 'success' },
  completed: { label: 'Completed', tone: 'violet' },
}

function formatDutyDate(dateKey) {
  const date = parseDateKey(dateKey)
  const label = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })
    .format(date)
    .replace(',', '')
  return dateKey === philippinesDateKey() ? `Today, ${label}` : label
}

function formatDutyDuration(timeIn, timeOut) {
  const elapsed = Math.max(0, new Date(timeOut).getTime() - new Date(timeIn).getTime())
  const hours = Math.floor(elapsed / (60 * 60 * 1000))
  const minutes = Math.floor((elapsed % (60 * 60 * 1000)) / (60 * 1000))
  return `${hours} h ${minutes} min on duty`
}

export default function DutyCard({ link = true, className = '', compact = false }) {
  const navigate = useNavigate()
  const { student, todayRecord, faceCompleted } = useApp()
  const { duty, group } = student
  const scheduleGroup =
    student.groups.find((item) => item.id === group.id) ??
    { session: { date: duty.date, shift: duty.shift } }
  const [now, setNow] = useState(() => Date.now())
  const timeInAccess = getTimeInAccess(scheduleGroup, now)
  const timeOutAccess = getTimeOutAccess(scheduleGroup, now)

  const status = todayRecord?.timeOut
    ? 'completed'
    : todayRecord?.timeIn
      ? 'onDuty'
      : 'upcoming'
  const statusMeta = STATUS_META[status]
  const needsFaceRegistration = !faceCompleted
  const waitingForTimeIn =
    status === 'upcoming' && timeInAccess.hasSchedule && !timeInAccess.isOpen
  const waitingForTimeOut =
    status === 'onDuty' && timeOutAccess.hasSchedule && !timeOutAccess.isOpen

  useEffect(() => {
    if (!waitingForTimeIn && !waitingForTimeOut) return undefined
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [waitingForTimeIn, waitingForTimeOut])

  const actionHint = (() => {
    if (needsFaceRegistration) {
      return 'Complete facial registration to unlock Time In and Time Out.'
    }
    if (status === 'onDuty') {
      return timeOutAccess.isOpen
        ? 'Available now'
        : timeOutAccess.hasSchedule
          ? `Available from ${timeOutAccess.label}`
          : 'Waiting for your duty end time'
    }
    if (!timeInAccess.hasSchedule) return 'Schedule not published yet'
    return timeInAccess.isOpen
      ? 'Available now'
      : `Opens at ${timeInAccess.label}`
  })()

  const actionLabel = needsFaceRegistration
    ? 'Register Face'
    : status === 'onDuty'
      ? 'Time out'
      : 'Time in'

  const actionIcon = needsFaceRegistration
    ? ScanFace
    : status === 'onDuty'
      ? LogOut
      : LogIn

  const subtitle = (() => {
    if (status === 'completed') {
      return formatDutyDuration(todayRecord.timeIn.at, todayRecord.timeOut.at)
    }
    if (status === 'onDuty') return `Timed in ${formatTime(todayRecord.timeIn.at)}`
    return ''
  })()

  const handleAttendanceAction = () => {
    // Facial registration happens once during onboarding. Every Time In or
    // Time Out after that opens the camera for facial verification instead.
    if (needsFaceRegistration) {
      navigate('/face-registration')
      return
    }

    const type = status === 'onDuty' ? 'time-out' : 'time-in'
    navigate(`/attendance/${type}/capture?group=${encodeURIComponent(group.id)}`)
  }

  return (
    <section
      className={`duty-card ${compact ? 'duty-card--compact' : ''} ${className}`.trim()}
      aria-label="Today's assigned duty"
    >
      <div className="duty-card__top">
        <div>
          {compact ? (
            <Badge tone={statusMeta.tone} dot className="duty-card__status">
              {statusMeta.label}
            </Badge>
          ) : (
            <p className="duty-card__eyebrow">Today&apos;s assigned duty</p>
          )}
          {!compact && <p className="duty-card__area">{duty.clinicalArea}</p>}
        </div>
        <Badge tone="light" className="duty-card__badge">
          {group.name}
        </Badge>
      </div>

      <div className="duty-card__main">
        <h2>{duty.facility}</h2>
        {!compact && (
          <p className="duty-card__address">
            <MapPin size={14} aria-hidden="true" />
            {duty.address}
          </p>
        )}
      </div>

      <div className="duty-card__meta">
        <span>
          <CalendarDays size={15} aria-hidden="true" />
          {formatDutyDate(duty.date)}
        </span>
        <span>
          <Clock3 size={15} aria-hidden="true" />
          {duty.shift}
        </span>
      </div>

      {subtitle && <p className="duty-card__subtitle">{subtitle}</p>}

      {status === 'completed' ? (
        <p className="duty-card__recorded">
          <Check size={17} aria-hidden="true" />
          Attendance recorded. See you next duty.
        </p>
      ) : (
        <div className="duty-card__action">
          <Button
            block
            className="duty-card__action-button"
            icon={actionIcon}
            onClick={handleAttendanceAction}
          >
            {actionLabel}
          </Button>
          <p className="duty-card__hint">{actionHint}</p>
        </div>
      )}

      {link && (
        <Link className="duty-card__link" to="/duty">
          View duty details
          <ChevronRight size={16} aria-hidden="true" />
        </Link>
      )}
    </section>
  )
}
