import { localAttendanceRepository } from './localAttendanceRepository'
import { localFaceRepository } from './localFaceRepository'
import { localSettingsRepository } from './localSettingsRepository'

/**
 * Data-access boundary for the student app.
 *
 * Every screen/context must go through these repositories instead of touching
 * AsyncStorage or expo-file-system directly. When the backend is introduced,
 * replace these exports with API-backed implementations that keep the same
 * method names (load/save/seed/clear) and the UI will not need to change.
 */
export const attendanceRepository = localAttendanceRepository
export const faceRepository = localFaceRepository
export const settingsRepository = localSettingsRepository
