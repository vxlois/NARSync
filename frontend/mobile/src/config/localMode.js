/**
 * NARSync currently runs entirely against local data. This module centralises
 * the storage contract so the app can later swap the local repositories for a
 * REST/PostgreSQL backend without changing the screens.
 */
export const LOCAL_MODE = true

export const STORAGE_MODE = LOCAL_MODE ? 'local' : 'remote'

export const STORAGE_VERSION = 'v1'

export const STORAGE_KEYS = {
  attendanceRecords: `narsync.attendance.${STORAGE_VERSION}`,
  faceRegistration: `narsync.face-registration.${STORAGE_VERSION}`,
  settings: `narsync.settings.${STORAGE_VERSION}`,
}

/**
 * Folders inside the app's document directory. Files here survive app
 * restarts, unlike expo-camera's cache files. They are deleted by the in-app
 * "Reset Data" action.
 */
export const LOCAL_DIRECTORIES = {
  faces: 'narsync/faces',
  attendance: 'narsync/attendance',
  embeddings: 'narsync/embeddings',
}

export const LOCAL_STORAGE_LABEL = 'On-device storage'
