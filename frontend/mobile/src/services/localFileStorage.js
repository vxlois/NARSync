import {
  copyAsync,
  deleteAsync,
  documentDirectory,
  getInfoAsync,
  makeDirectoryAsync,
  readAsStringAsync,
  writeAsStringAsync,
} from 'expo-file-system/legacy'
import { LOCAL_DIRECTORIES } from '../config/localMode'

const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp']

function safeSegment(value, fallback = 'file') {
  const cleaned = String(value || '')
    .trim()
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return cleaned || fallback
}

function imageExtension(uri) {
  const match = String(uri || '').match(/\.([a-zA-Z0-9]+)(?:\?|#|$)/)
  const extension = match?.[1]?.toLowerCase()
  return IMAGE_EXTENSIONS.includes(extension) ? extension : 'jpg'
}

function folderUri(folder) {
  const relative = LOCAL_DIRECTORIES[folder]
  if (!documentDirectory || !relative) return null
  return `${documentDirectory}${relative}/`
}

async function ensureFolder(folder) {
  const uri = folderUri(folder)
  if (!uri) return null
  try {
    await makeDirectoryAsync(uri, { intermediates: true })
  } catch (error) {
    // Some platforms report an error when the directory already exists.
    const info = await getInfoAsync(uri).catch(() => null)
    if (!info?.exists) throw error
  }
  return uri
}

/**
 * Copy a camera cache photo into permanent app storage. The returned `file://`
 * URI can be stored in AsyncStorage and rendered after an app restart.
 */
export async function saveImageToLocalFile(
  sourceUri,
  { folder = 'faces', prefix = 'image', id = Date.now() } = {},
) {
  if (!sourceUri) return null
  const directory = await ensureFolder(folder)
  if (!directory) return sourceUri

  // Already stored permanently; no need to copy it again.
  if (String(sourceUri).startsWith(directory)) return sourceUri

  const destination = `${directory}${safeSegment(prefix, 'image')}-${safeSegment(
    id,
    'capture',
  )}-${Date.now()}.${imageExtension(sourceUri)}`
  await copyAsync({ from: sourceUri, to: destination })
  return destination
}

/** Write a JSON document (for example a facial embedding) to local storage. */
export async function writeJsonFile(folder, filename, value) {
  const directory = await ensureFolder(folder)
  if (!directory) return null
  const uri = `${directory}${safeSegment(filename, 'data.json')}`
  await writeAsStringAsync(uri, JSON.stringify(value, null, 2))
  return uri
}

export async function readJsonFile(uri) {
  if (!uri) return null
  try {
    const raw = await readAsStringAsync(uri)
    return JSON.parse(raw)
  } catch {
    return null
  }
}

export async function localFileExists(uri) {
  if (!uri) return false
  try {
    const info = await getInfoAsync(uri)
    return Boolean(info?.exists)
  } catch {
    return false
  }
}

export async function deleteLocalFile(uri) {
  if (!uri) return
  try {
    await deleteAsync(uri, { idempotent: true })
  } catch {
    // Cleanup is best-effort.
  }
}

export async function deleteLocalFolder(folder) {
  const uri = folderUri(folder)
  if (!uri) return
  try {
    await deleteAsync(uri, { idempotent: true })
  } catch {
    // Cleanup is best-effort.
  }
}
