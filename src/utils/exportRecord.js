import { statusMeta } from './attendance'
import { formatDateLong, formatTime } from './format'

function csvCell(value) {
  return `"${String(value ?? '').replace(/"/g, '""')}"`
}

function downloadBlob(filename, content, type) {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function recordRows(record) {
  return [
    ['Date', formatDateLong(record.date)],
    ['Status', statusMeta(record).label],
    ['RLE group', record.duty?.group ?? '—'],
    ['Clinical area', record.duty?.clinicalArea ?? '—'],
    ['Facility', record.duty?.facility ?? '—'],
    ['Shift', record.duty?.shift ?? '—'],
    ['Time in', record.timeIn ? formatTime(record.timeIn.at) : '—'],
    ['Time out', record.timeOut ? formatTime(record.timeOut.at) : '—'],
    ['Time in location', record.timeIn?.locationName ?? '—'],
    ['Time out location', record.timeOut?.locationName ?? '—'],
  ]
}

export function exportRecordCsv(record, student) {
  const rows = [
    ['NARSync attendance record'],
    ['Student', student?.name ?? '—'],
    ['Student ID', student?.id ?? '—'],
    ...recordRows(record),
  ]
  const csv = rows.map((row) => row.map(csvCell).join(',')).join('\r\n')
  downloadBlob(
    `narsync-attendance-${record.date}.csv`,
    `\ufeff${csv}`,
    'text/csv;charset=utf-8',
  )
}

export function exportRecordPdf(record, student) {
  const printWindow = window.open('', '_blank', 'width=820,height=900')
  if (!printWindow) return false

  const rows = recordRows(record)
    .map(
      ([label, value]) =>
        `<tr><th>${escapeHtml(label)}</th><td>${escapeHtml(value)}</td></tr>`,
    )
    .join('')

  printWindow.document.write(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>NARSync attendance record — ${escapeHtml(record.date)}</title>
  <style>
    body { margin: 40px; color: #111111; font-family: 'Segoe UI', system-ui, sans-serif; }
    h1 { margin: 0 0 4px; font-size: 22px; }
    p { margin: 0 0 24px; color: #56506a; font-size: 13px; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th, td { padding: 10px 12px; border-bottom: 1px solid #e8e5ef; text-align: left; }
    th { width: 38%; color: #56506a; font-weight: 600; }
    footer { margin-top: 28px; color: #6f697e; font-size: 11px; }
  </style>
</head>
<body>
  <h1>NARSync attendance record</h1>
  <p>${escapeHtml(student?.name ?? 'Student')} · ${escapeHtml(student?.id ?? '')}</p>
  <table>${rows}</table>
  <footer>Generated from NARSync attendance history.</footer>
</body>
</html>`)
  printWindow.document.close()
  printWindow.focus()
  window.setTimeout(() => printWindow.print(), 250)
  return true
}
