import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { CheckCircle2 } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import Button from '../components/ui/Button'
import EmptyState from '../components/ui/EmptyState'
import { useApp } from '../contexts/AppContext'
import { useToast } from '../contexts/ToastContext'
import { getLocationShortName } from '../services/sampleData'
import { getTimeOutAccess } from '../utils/attendance'
import { exportRecordCsv, exportRecordPdf } from '../utils/exportRecord'
import {
  formatDateMediumWeekday,
  formatTime,
  formatTimer,
} from '../utils/format'

export default function SuccessPage() {
  const { recordId } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { toast } = useToast()
  const { records, student } = useApp()
  const [now, setNow] = useState(() => Date.now())
  const [exportOpen, setExportOpen] = useState(false)
  const exportRef = useRef(null)

  const record = records.find((item) => item.id === recordId)
  const isTimeOut = searchParams.get('type') === 'time-out'
  const evidence = isTimeOut ? record?.timeOut : record?.timeIn
  const group = record
    ? student.groups.find(
        (item) => item.id === (record.groupId || student.group.id),
      ) ?? student.groups[0]
    : null
  const isOpenSession = Boolean(record?.timeIn && !record?.timeOut)
  const timeOutAccess = getTimeOutAccess(group, now)
  const onDutyMs = record?.timeIn
    ? Math.max(
        0,
        (record.timeOut ? new Date(record.timeOut.at).getTime() : now) -
          new Date(record.timeIn.at).getTime(),
      )
    : 0
  const locationShortName = evidence?.available
    ? getLocationShortName(evidence.locationName)
    : 'Location unavailable'
  const timeOutLabel = timeOutAccess.hasSchedule
    ? `Time out opens at ${timeOutAccess.label}`
    : 'Time out opens when your duty ends'

  useEffect(() => {
    if (!isOpenSession) return undefined
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [isOpenSession])

  useEffect(() => {
    if (!exportOpen) return undefined
    const handlePointerDown = (event) => {
      if (!exportRef.current?.contains(event.target)) setExportOpen(false)
    }
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setExportOpen(false)
    }
    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [exportOpen])

  if (!record || !evidence) {
    return (
      <div className="screen">
        <PageHeader
          title="Submission status"
          eyebrow="Attendance"
          backTo="/attendance"
          backLabel="Back to attendance"
        />
        <EmptyState
          icon={CheckCircle2}
          title="Submission not found"
          description="This record is not available in the current session. It may have been reset."
          action={
            <Button variant="secondary" onClick={() => navigate('/attendance')}>
              Back to attendance
            </Button>
          }
        />
      </div>
    )
  }

  const handleExport = (format) => {
    setExportOpen(false)
    if (format === 'csv') {
      exportRecordCsv(record, student)
      toast('CSV export started.', 'success')
      return
    }
    const opened = exportRecordPdf(record, student)
    toast(
      opened
        ? 'Choose Save as PDF in the print dialog.'
        : 'Allow pop-ups to export as PDF.',
      opened ? 'success' : 'warning',
    )
  }

  return (
    <div className="success-screen">
      <div className="success-hero">
        <span className="success-mark" aria-hidden="true">
          <CheckCircle2 size={38} strokeWidth={1.8} />
        </span>
        <h1>{isTimeOut ? "You're timed out" : "You're timed in"}</h1>
        <p className="success-time">
          {formatTime(evidence.at)} · {formatDateMediumWeekday(evidence.at)}
        </p>
      </div>

      {isOpenSession && (
        <div
          className="success-timer"
          role="timer"
          aria-label={`You've been on duty for ${formatTimer(onDutyMs)}`}
        >
          <span className="success-timer__label">You&apos;ve been on duty for</span>
          <strong>{formatTimer(onDutyMs)}</strong>
        </div>
      )}

      <div className="success-card">
        <dl className="review-details">
          <div className="review-row">
            <dt>Location</dt>
            <dd>{locationShortName}</dd>
          </div>
          <div className="review-row">
            <dt>Photo</dt>
            <dd className="success-submitted">Submitted</dd>
          </div>
        </dl>
      </div>

      <div className="success-actions">
        <Button block onClick={() => navigate('/dashboard')}>
          Back to dashboard
        </Button>
        {isOpenSession && (
          <Button variant="outline" block disabled>
            {timeOutLabel}
          </Button>
        )}
        <div className="success-links">
          <button
            type="button"
            className="text-link success-link"
            onClick={() => navigate(`/history/${record.id}`)}
          >
            View attendance record
          </button>
          <div className="success-export" ref={exportRef}>
            <button
              type="button"
              className="text-link success-link"
              aria-haspopup="menu"
              aria-expanded={exportOpen}
              aria-controls="record-export-menu"
              onClick={() => setExportOpen((open) => !open)}
            >
              Export
            </button>
            {exportOpen && (
              <div
                className="success-export__menu"
                id="record-export-menu"
                role="menu"
                aria-label="Export attendance record"
              >
                <button
                  type="button"
                  className="success-export__item"
                  role="menuitem"
                  onClick={() => handleExport('pdf')}
                >
                  PDF
                </button>
                <button
                  type="button"
                  className="success-export__item"
                  role="menuitem"
                  onClick={() => handleExport('csv')}
                >
                  CSV
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
