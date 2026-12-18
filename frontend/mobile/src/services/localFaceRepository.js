import { STORAGE_KEYS, STORAGE_VERSION } from '../config/localMode'
import {
  deleteLocalFile,
  deleteLocalFolder,
  localFileExists,
  readJsonFile,
  saveImageToLocalFile,
  writeJsonFile,
} from './localFileStorage'
import { readJson, removeKey, writeJson } from './localStorage'

function safeSegment(value, fallback = 'student') {
  const cleaned = String(value || '')
    .trim()
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return cleaned || fallback
}

/**
 * Load the saved facial registration. Older app versions stored only
 * `{ completedAt, faceSignature }`; those entries remain valid and are
 * normalised into the current shape.
 */
export async function loadFaceRegistration() {
  const stored = await readJson(STORAGE_KEYS.faceRegistration, null)
  if (!stored || typeof stored.completedAt !== 'string') return null

  let signature = stored.faceSignature ?? null
  if (!signature && stored.embeddingFile) {
    const embedding = await readJsonFile(stored.embeddingFile)
    if (embedding?.signature) signature = embedding.signature
  }

  return {
    ...stored,
    faceSignature: signature,
    imageAvailable: stored.imageUri
      ? await localFileExists(stored.imageUri)
      : false,
  }
}

/**
 * Copy the captured facial image and its ML Kit geometry embedding into the
 * app's document directory, then persist the registration status in
 * AsyncStorage. When ML Kit is unavailable (Expo Go) the image is still saved
 * and the embedding document records that no verification was performed.
 */
export async function saveFaceRegistration({
  studentId,
  viewId,
  completedAt,
  imageUri,
  signature = null,
  verified = false,
  faceCheckAvailable = false,
}) {
  const id = `${safeSegment(studentId)}-${safeSegment(viewId, 'front')}`
  const savedImageUri = await saveImageToLocalFile(imageUri, {
    folder: 'faces',
    prefix: 'face',
    id,
  })

  const embeddingFile = await writeJsonFile('embeddings', `${id}.json`, {
    version: STORAGE_VERSION,
    studentId: studentId ?? null,
    viewId,
    createdAt: completedAt,
    algorithm: 'ml-kit-face-geometry',
    verified: Boolean(verified),
    faceCheckAvailable: Boolean(faceCheckAvailable),
    // `null` means no native facial embedding was produced (for example in
    // Expo Go). It must never be treated as a successful face match.
    signature: signature ?? null,
  })

  // AsyncStorage keeps only registration status and file references. The
  // facial image and embedding data live in the document directory above.
  const registration = {
    version: STORAGE_VERSION,
    completedAt,
    studentId: studentId ?? null,
    viewId,
    imageUri: savedImageUri,
    embeddingFile,
    faceVerified: Boolean(verified),
    faceCheckAvailable: Boolean(faceCheckAvailable),
  }

  await writeJson(STORAGE_KEYS.faceRegistration, registration)
  return { ...registration, faceSignature: signature ?? null }
}

export async function clearFaceRegistration() {
  const stored = await readJson(STORAGE_KEYS.faceRegistration, null)
  await deleteLocalFile(stored?.imageUri)
  await deleteLocalFile(stored?.embeddingFile)
  await removeKey(STORAGE_KEYS.faceRegistration)
}

export async function clearFaceFiles() {
  await Promise.allSettled([
    deleteLocalFolder('faces'),
    deleteLocalFolder('embeddings'),
  ])
}

export const localFaceRepository = {
  load: loadFaceRegistration,
  save: saveFaceRegistration,
  clear: clearFaceRegistration,
  clearFiles: clearFaceFiles,
}
