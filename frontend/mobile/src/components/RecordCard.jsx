import { ChevronRight, LogIn, LogOut } from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  formatDayParts,
  formatTime,
  philippinesDateKey,
} from '../utils/format'
import { getRecordStatus, STATUS_META } from '../utils/attendance'
import StatusPill from './StatusPill'

function HistoryRecordCard({ record }) {
  const day = formatDayParts(record.date)
  const statusKey = getRecordStatus(record)
  const historyStatus = statusKey === 'in_progress' ? 'incomplete' : statusKey
  const status = STATUS_META[historyStatus] ?? STATUS_META.absent
  const isToday = record.date === philippinesDateKey()

  const range = (() => {
    if (historyStatus === 'absent') return 'No time in or out'
    if (historyStatus === 'incomplete') {
      return `${record.timeIn ? formatTime(record.timeIn.at) : 'No time in'} – No time out`
    }
    return `${record.timeIn ? formatTime(record.timeIn.at) : '—'} – ${
      record.timeOut ? formatTime(record.timeOut.at) : '—'
    }`
  })()

  const rangeTone =
    historyStatus === 'incomplete'
      ? 'record-card__range--warning'
      : historyStatus === 'absent'
        ? 'record-card__range--danger'
        : ''

  return (
    <Link
      className={`record-card record-card--history ${isToday ? 'is-today' : ''}`.trim()}
      to={`/history/${record.id}`}
    >
      <div className="record-card__date" aria-hidden="true">
        <span className="record-card__day">{day.day}</span>
        <span className="record-card__weekday-name">
          {day.weekday.charAt(0) + day.weekday.slice(1).toLowerCase()}
        </span>
      </div>
      <div className="record-card__body">
        <h3 className="record-card__hospital">
          {record.duty?.facility || 'Clinical duty'}
        </h3>
        <div className="record-card__meta">
          <span className={`badge badge--${status.tone}`}>{status.label}</span>
          <span className={`record-card__range ${rangeTone}`.trim()}>{range}</span>
        </div>
      </div>
    </Link>
  )
}

export default function RecordCard({ record, showTimes = true, variant = 'default' }) {
  if (variant === 'history') {
    return <HistoryRecordCard record={record} />
  }

  const day = formatDayParts(record.date)

  return (
    <Link className="record-card" to={`/history/${record.id}`}>
      <div className="record-card__date" aria-hidden="true">
        <span className="record-card__day">{day.day}</span>
        <span className="record-card__month">{day.month}</span>
      </div>
      <div className="record-card__body">
        <div className="record-card__heading">
          <div>
            <p className="record-card__weekday">{day.weekday}</p>
            <h3>{record.duty?.facility || 'Clinical duty'}</h3>
          </div>
          <StatusPill record={record} />
        </div>
        {showTimes && (
          <div className="record-card__times">
            <span>
              <LogIn size={14} aria-hidden="true" />
              {record.timeIn ? formatTime(record.timeIn.at) : 'No time in'}
            </span>
            <span>
              <LogOut size={14} aria-hidden="true" />
              {record.timeOut ? formatTime(record.timeOut.at) : 'No time out'}
            </span>
          </div>
        )}
      </div>
      <ChevronRight className="record-card__chevron" size={18} aria-hidden="true" />
    </Link>
  )
}
