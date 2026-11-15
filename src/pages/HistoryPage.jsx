import { useEffect, useMemo, useState } from 'react'
import { CalendarDays, CalendarX2, ChevronDown, Search, X } from 'lucide-react'
import RecordCard from '../components/RecordCard'
import Button from '../components/ui/Button'
import EmptyState from '../components/ui/EmptyState'
import Skeleton from '../components/ui/Skeleton'
import { useApp } from '../context/AppContext'
import { getRecordStatus, matchesStatusFilter, statusMeta } from '../utils/attendance'
import {
  dateKey,
  formatDateLong,
  parseDateKey,
  philippinesDateKey,
} from '../utils/format'

const STATUS_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'present', label: 'Present' },
  { id: 'late', label: 'Late' },
  { id: 'incomplete', label: 'Incomplete' },
  { id: 'absent', label: 'Absent' },
]

function SkeletonRecord() {
  return (
    <div className="skeleton-record">
      <Skeleton className="skeleton" />
      <div className="skeleton-record__body">
        <Skeleton style={{ height: 9, width: '38%', borderRadius: 6 }} />
        <Skeleton style={{ height: 13, width: '72%', borderRadius: 6 }} />
        <Skeleton style={{ height: 9, width: '55%', borderRadius: 6 }} />
      </div>
    </div>
  )
}

function formatMonthLabel(monthKey) {
  const [year, month] = monthKey.split('-').map(Number)
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    year: 'numeric',
  }).format(new Date(year, month - 1, 1))
}

function startOfWeek(date) {
  const start = new Date(date)
  const offset = (start.getDay() + 6) % 7
  start.setDate(start.getDate() - offset)
  start.setHours(0, 0, 0, 0)
  return start
}

function formatMonthDay(date) {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(date)
}

function formatWeekLabel(weekStartKey, currentWeekStart) {
  const weekStart = parseDateKey(weekStartKey)
  const weekEnd = new Date(weekStart)
  weekEnd.setDate(weekEnd.getDate() + 6)
  const difference = Math.round(
    (currentWeekStart.getTime() - weekStart.getTime()) / (24 * 60 * 60 * 1000),
  )

  if (difference === 0) return 'This week'
  if (difference === 7) return 'Last week'
  return `${formatMonthDay(weekStart)} – ${formatMonthDay(weekEnd)}`
}

function groupRecordsByWeek(records) {
  const currentWeekStart = startOfWeek(parseDateKey(philippinesDateKey()))
  const groups = new Map()
  const sorted = [...records].sort((a, b) => b.date.localeCompare(a.date))

  sorted.forEach((record) => {
    const weekStartKey = dateKey(startOfWeek(parseDateKey(record.date)))
    if (!groups.has(weekStartKey)) {
      groups.set(weekStartKey, {
        key: weekStartKey,
        label: formatWeekLabel(weekStartKey, currentWeekStart),
        records: [],
      })
    }
    groups.get(weekStartKey).records.push(record)
  })

  return [...groups.values()]
}

export default function HistoryPage() {
  const { records } = useApp()
  const currentMonth = philippinesDateKey().slice(0, 7)
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [monthFilter, setMonthFilter] = useState(currentMonth)

  useEffect(() => {
    const timer = window.setTimeout(() => setLoading(false), 650)
    return () => window.clearTimeout(timer)
  }, [])

  const monthOptions = useMemo(() => {
    const months = new Set(
      records.map((record) => record.date?.slice(0, 7)).filter(Boolean),
    )
    months.add(currentMonth)
    return [...months].sort((a, b) => b.localeCompare(a))
  }, [records, currentMonth])

  const monthRecords = useMemo(
    () => records.filter((record) => record.date?.slice(0, 7) === monthFilter),
    [monthFilter, records],
  )

  const counts = useMemo(() => {
    const initial = {
      all: monthRecords.length,
      present: 0,
      late: 0,
      incomplete: 0,
      absent: 0,
    }
    return monthRecords.reduce((totals, record) => {
      const status = getRecordStatus(record)
      const key = status === 'in_progress' ? 'incomplete' : status
      if (totals[key] !== undefined) totals[key] += 1
      return totals
    }, initial)
  }, [monthRecords])

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return monthRecords.filter((record) => {
      if (!matchesStatusFilter(record, statusFilter)) return false
      if (!needle) return true
      const searchable = [
        record.duty?.facility,
        record.duty?.clinicalArea,
        record.duty?.group,
        formatDateLong(record.date),
        statusMeta(record).label,
        record.note,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      return searchable.includes(needle)
    })
  }, [monthRecords, query, statusFilter])

  const weekGroups = useMemo(() => groupRecordsByWeek(filtered), [filtered])

  const hasFilters = Boolean(
    query || statusFilter !== 'all' || monthFilter !== currentMonth,
  )

  const resetFilters = () => {
    setQuery('')
    setStatusFilter('all')
    setMonthFilter(currentMonth)
  }

  return (
    <div className="screen">
      <header className="tab-header">
        <div>
          <h1>Attendance history</h1>
        </div>
      </header>

      <div className="history-tools">
        <div className="history-tools__row">
          <div className="input-wrap history-search">
            <Search size={17} aria-hidden="true" />
            <input
              className="input"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search hospital"
              aria-label="Search hospital"
            />
            {query && (
              <button
                type="button"
                className="input-action"
                onClick={() => setQuery('')}
                aria-label="Clear search"
              >
                <X size={15} aria-hidden="true" />
              </button>
            )}
          </div>

          <label className="month-picker">
            <CalendarDays size={18} aria-hidden="true" />
            <span className="month-picker__value">{formatMonthLabel(monthFilter)}</span>
            <ChevronDown size={16} aria-hidden="true" />
            <select
              className="month-picker__select"
              value={monthFilter}
              onChange={(event) => setMonthFilter(event.target.value)}
              aria-label="Filter by month"
            >
              {monthOptions.map((month) => (
                <option key={month} value={month}>
                  {formatMonthLabel(month)}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div
          className="filter-chips"
          role="group"
          aria-label="Filter attendance by status"
        >
          {STATUS_FILTERS.map((filter) => (
            <button
              key={filter.id}
              type="button"
              className={`chip ${statusFilter === filter.id ? 'is-active' : ''}`.trim()}
              onClick={() => setStatusFilter(filter.id)}
              aria-pressed={statusFilter === filter.id}
            >
              {filter.label}
              <span className="chip__count">{counts[filter.id]}</span>
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="record-list" aria-label="Loading attendance records" role="status">
          <SkeletonRecord />
          <SkeletonRecord />
          <SkeletonRecord />
          <span className="sr-only">Loading attendance history…</span>
        </div>
      ) : weekGroups.length > 0 ? (
        <div className="history-groups">
          {weekGroups.map((group) => (
            <section
              className="history-group"
              key={group.key}
              aria-labelledby={`history-week-${group.key}`}
            >
              <h2 className="history-group__title" id={`history-week-${group.key}`}>
                {group.label}
              </h2>
              <div className="record-list record-list--grouped">
                {group.records.map((record) => (
                  <RecordCard key={record.id} record={record} variant="history" />
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={CalendarX2}
          title="No attendance records found"
          description={
            records.length === 0
              ? 'Your submitted attendance will appear here.'
              : 'No records match the selected month, status, or search. Try clearing your filters.'
          }
          action={
            hasFilters ? (
              <Button variant="secondary" size="sm" onClick={resetFilters}>
                Reset filters
              </Button>
            ) : null
          }
        />
      )}
    </div>
  )
}
