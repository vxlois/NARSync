const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

const WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
]

const PHILIPPINES_UTC_OFFSET_MINUTES = 8 * 60

function pad(value) {
  return String(value).padStart(2, '0')
}

/** Local calendar date key, e.g. 2026-10-29 */
export function dateKey(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function philippinesParts(date = new Date()) {
  const shifted = new Date(date.getTime() + PHILIPPINES_UTC_OFFSET_MINUTES * 60 * 1000)
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
    hours: shifted.getUTCHours(),
    minutes: shifted.getUTCMinutes(),
    seconds: shifted.getUTCSeconds(),
    weekday: shifted.getUTCDay(),
  }
}

/**
 * Calendar date key in Philippine Standard Time (UTC+8). Attendance windows
 * use this so the day always follows the schedule's time zone.
 */
export function philippinesDateKey(date = new Date()) {
  const parts = philippinesParts(date)
  return `${parts.year}-${pad(parts.month)}-${pad(parts.day)}`
}

/** Parse a local YYYY-MM-DD key without UTC drift. */
export function parseDateKey(key) {
  const [year, month, day] = String(key).split('-').map(Number)
  return new Date(year, month - 1, day)
}

function toDate(input) {
  if (typeof input === 'string' && input.length === 10) return parseDateKey(input)
  return input instanceof Date ? input : new Date(input)
}

export function formatDateLong(input) {
  const date = toDate(input)
  return `${WEEKDAYS[date.getDay()]}, ${MONTHS[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`
}

export function formatDateMedium(input) {
  const date = toDate(input)
  return `${MONTHS[date.getMonth()].slice(0, 3)} ${date.getDate()}, ${date.getFullYear()}`
}

export function formatDateMediumWeekday(input) {
  const date = toDate(input)
  return `${WEEKDAYS[date.getDay()].slice(0, 3)}, ${MONTHS[date.getMonth()].slice(0, 3)} ${date.getDate()}, ${date.getFullYear()}`
}

/** Short weekday date such as "Mon, Jan 1". */
export function formatShortDate(input) {
  const date = toDate(input)
  return `${WEEKDAYS[date.getDay()].slice(0, 3)}, ${MONTHS[date.getMonth()].slice(0, 3)} ${date.getDate()}`
}

/** Month and day such as "Jan 1". */
export function formatMonthDay(input) {
  const date = toDate(input)
  return `${MONTHS[date.getMonth()].slice(0, 3)} ${date.getDate()}`
}

export function formatDayParts(input) {
  const date = toDate(input)
  return {
    day: pad(date.getDate()),
    month: MONTHS[date.getMonth()].slice(0, 3).toUpperCase(),
    weekday: WEEKDAYS[date.getDay()].slice(0, 3).toUpperCase(),
  }
}

export function formatMonthLabel(monthKey) {
  const [year, month] = String(monthKey).split('-').map(Number)
  return `${MONTHS[month - 1].slice(0, 3)} ${year}`
}

export function formatTime(iso) {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  let hours = date.getHours()
  const minutes = pad(date.getMinutes())
  const suffix = hours >= 12 ? 'PM' : 'AM'
  hours = hours % 12 || 12
  return `${hours}:${minutes} ${suffix}`
}

/** Elapsed duration as HH:MM:SS for live timers. */
export function formatTimer(milliseconds) {
  const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000))
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  return [hours, minutes, seconds].map((value) => pad(value)).join(':')
}

/** Format any timestamp in Philippine Standard Time, independent of device zone. */
export function formatPhilippinesTime(input) {
  if (!input) return '—'
  const date = input instanceof Date ? input : new Date(input)
  if (Number.isNaN(date.getTime())) return '—'
  const parts = philippinesParts(date)
  const hours = parts.hours % 12 || 12
  const suffix = parts.hours >= 12 ? 'PM' : 'AM'
  return `${hours}:${pad(parts.minutes)} ${suffix}`
}

/** First word of a person's name, used in greetings. */
export function firstName(name = '') {
  const trimmed = String(name).trim()
  return trimmed ? trimmed.split(/\s+/)[0] : ''
}

export function greeting(date = new Date()) {
  const hour = date.getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

export function minutesSinceMidnight(iso) {
  const date = new Date(iso)
  return date.getHours() * 60 + date.getMinutes()
}

export function formatCoords(coords) {
  if (!coords) return 'Coordinates unavailable'
  return `${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}`
}
