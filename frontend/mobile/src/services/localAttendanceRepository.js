import { STORAGE_KEYS } from '../config/localMode'
import { deleteLocalFolder, saveImageToLocalFile } from './localFileStorage'
import { readJson, removeKey, writeJson } from './localStorage'
import { buildInitialRecords } from './sampleData'

/**
 * Local attendance repository.
 *
 * The rest of the app only talks to this module (through
 * `services/repositories.js`) so it can later be replaced by an HTTP client
 * that persists to PostgreSQL. Records are stored as a single JSON array in
 * AsyncStorage, which is sufficient for the sample student.
 */
export async function loadAttendanceRecords() {
  const stored = await readJson(STORAGE_KEYS.attendanceRecords, null)
  if (!Array.isArray(stored)) return null

  // Defensive: drop entries that are not recognisable attendance records.
  return stored.filter(
    (record) =>
      record &&
      typeof record === 'object' &&
      typeof record.id === 'string' &&
      typeof record.date === 'string',
  )
}

export async function saveAttendanceRecords(records) {
  await writeJson(STORAGE_KEYS.attendanceRecords, records)
}

export function createSampleAttendanceRecords() {
  return buildInitialRecords()
}

/** Copy a Time In / Time Out camera photo into permanent local storage. */
export async function saveAttendancePhoto(imageUri, { studentId, date, type, recordId }) {
  if (!imageUri) return null
  return saveImageToLocalFile(imageUri, {
    folder: 'attendance',
    prefix: type || 'attendance',
    id: `${studentId || 'student'}-${date || 'day'}-${recordId || Date.now()}`,
  })
}

export async function clearAttendanceRecords() {
  await Promise.allSettled([
    removeKey(STORAGE_KEYS.attendanceRecords),
    deleteLocalFolder('attendance'),
  ])
}

export const localAttendanceRepository = {
  load: loadAttendanceRecords,
  save: saveAttendanceRecords,
  seed: createSampleAttendanceRecords,
  savePhoto: saveAttendancePhoto,
  clear: clearAttendanceRecords,
}
