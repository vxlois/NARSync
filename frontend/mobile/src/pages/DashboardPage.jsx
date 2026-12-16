import { useMemo } from 'react'
import { Activity, Bell, ChevronRight, Flag, LogIn, LogOut } from 'lucide-react'
import { Link } from 'react-router-dom'
import DutyCard from '../components/DutyCard'
import Badge from '../components/ui/Badge'
import EmptyState from '../components/ui/EmptyState'
import { useApp } from '../contexts/AppContext'
import { statusMeta } from '../utils/attendance'
import {
  formatTime,
  greeting,
  parseDateKey,
  philippinesDateKey,
} from '../utils/format'

function isFlagged(record) {
  return record?.flag?.status === 'Open'
}

function getLogStatus(record) {
  if (isFlagged(record)) {
    return { label: 'Flagged for review', tone: 'warning' }
  }
  return statusMeta(record)
}

function formatActivityDate(dateKey) {
  const date = parseDateKey(dateKey)
  if (dateKey === philippinesDateKey()) {
    const label = new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
    }).format(date)
    return `Today, ${label}`
  }
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(date)
}

function buildAttendanceLogs(records) {
  const logs = []

  records.forEach((record) => {
    const status = getLogStatus(record)
    if (record.timeIn?.at) {
      logs.push({
        id: `${record.id}-in`,
        recordId: record.id,
        type: 'in',
        at: record.timeIn.at,
        title: `Timed in ${formatTime(record.timeIn.at)}`,
        date: formatActivityDate(record.date),
        status,
      })
    }
    if (record.timeOut?.at) {
      logs.push({
        id: `${record.id}-out`,
        recordId: record.id,
        type: 'out',
        at: record.timeOut.at,
        title: `Timed out ${formatTime(record.timeOut.at)}`,
        date: formatActivityDate(record.date),
        status,
      })
    }
  })

  return logs
    .sort((a, b) => String(b.at).localeCompare(String(a.at)))
    .slice(0, 2)
}

export default function DashboardPage() {
  const { student, todayRecord, records, settings } = useApp()

  const notifications = useMemo(() => {
    const items = []

    if (!todayRecord?.timeIn && settings.reminders) {
      items.push({
        id: 'call-time',
        icon: Bell,
        tone: 'violet',
        title: `Call time ${student.duty.callTime}`,
        description: 'Be at the ward before time in.',
        unread: true,
      })
    }

    const flaggedRecord = records.find((record) => isFlagged(record))
    if (flaggedRecord) {
      items.push({
        id: `flag-${flaggedRecord.id}`,
        icon: Flag,
        tone: 'warning',
        title: 'Attendance flagged',
        description: flaggedRecord.flag?.reason || 'Verification needed',
        to: `/history/${flaggedRecord.id}`,
      })
    }

    return items
  }, [records, settings.reminders, student.duty.callTime, todayRecord])

  const activityLogs = useMemo(() => buildAttendanceLogs(records), [records])

  return (
    <div className="screen dashboard">
      <header className="dashboard-head">
        <div className="dashboard-head__copy">
          <p className="eyebrow">{greeting()}</p>
          <h1>LOIS LAIN</h1>
          <p className="dashboard-head__sub">
            {student.section}
          </p>
        </div>
        <Link className="avatar-link" to="/profile" aria-label="Open student profile">
          {student.initials}
        </Link>
      </header>

      <DutyCard compact />

      {notifications.length > 0 && (
        <section className="section" aria-labelledby="notifications-title">
          <div className="section__head">
            <h2 className="section__title" id="notifications-title">
              Notifications
              <span className="section__count">{notifications.length}</span>
            </h2>
          </div>

          <div className="dashboard-list">
            {notifications.map((notification) => {
              const Icon = notification.icon
              const content = (
                <>
                  <span
                    className={`notification-item__icon notification-item__icon--${notification.tone}`}
                    aria-hidden="true"
                  >
                    <Icon size={17} />
                  </span>
                  <span className="notification-item__body">
                    <span className="notification-item__title">{notification.title}</span>
                    <span className="notification-item__description">
                      {notification.description}
                    </span>
                  </span>
                  {notification.unread && (
                    <span className="notification-item__unread" aria-hidden="true" />
                  )}
                  {notification.to && (
                    <ChevronRight
                      className="notification-item__chevron"
                      size={16}
                      aria-hidden="true"
                    />
                  )}
                </>
              )

              return notification.to ? (
                <Link
                  className="notification-item"
                  key={notification.id}
                  to={notification.to}
                >
                  {content}
                </Link>
              ) : (
                <div className="notification-item" key={notification.id}>
                  {content}
                </div>
              )
            })}
          </div>
        </section>
      )}

      <section className="section" aria-labelledby="recent-activity-title">
        <div className="section__head">
          <h2 className="section__title" id="recent-activity-title">
            Recent activity
          </h2>
          {activityLogs.length > 0 && (
            <Link className="section__link" to="/history">
              View all
              <ChevronRight size={14} aria-hidden="true" />
            </Link>
          )}
        </div>

        {activityLogs.length > 0 ? (
          <div className="activity-list">
            {activityLogs.map((log) => {
              const Icon = log.type === 'in' ? LogIn : LogOut
              return (
                <Link
                  className="activity-card"
                  key={log.id}
                  to={`/history/${log.recordId}`}
                >
                  <span className="activity-card__icon" aria-hidden="true">
                    <Icon size={19} />
                  </span>
                  <span className="activity-card__body">
                    <span className="activity-card__title">{log.title}</span>
                    <span className="activity-card__sub">{log.date}</span>
                  </span>
                  <span className="activity-card__end">
                    <Badge tone={log.status.tone}>{log.status.label}</Badge>
                    <ChevronRight size={17} aria-hidden="true" />
                  </span>
                </Link>
              )
            })}
          </div>
        ) : (
          <EmptyState
            compact
            icon={Activity}
            title="No recent activity"
            description="Your latest attendance submission will appear here after you time in."
          />
        )}
      </section>
    </div>
  )
}
