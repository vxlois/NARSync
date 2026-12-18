import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  attendanceRepository,
  faceRepository,
  settingsRepository,
} from '../services/repositories'
import {
  buildInitialRecords,
  defaultSettings,
  SAMPLE_CREDENTIALS,
  FACE_VIEW_KEYS,
  sampleStudent,
} from '../services/sampleData'
import {
  ATTENDANCE_TYPES,
  getScheduledTimeOut,
  getTimeInAccess,
  TIME_IN_EARLY_MINUTES,
} from '../utils/attendance'
import { formatPhilippinesTime, philippinesDateKey } from '../utils/format'
import { AppContext } from './AppContext'

const emptyFaceViews = () =>
  FACE_VIEW_KEYS.reduce((views, key) => {
    views[key] = false
    return views
  }, {})

const completedFaceViews = () =>
  FACE_VIEW_KEYS.reduce((views, key) => {
    views[key] = true
    return views
  }, {})

export default function AppProvider({ children }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [records, setRecords] = useState(buildInitialRecords)
  const [faceViews, setFaceViews] = useState(emptyFaceViews)
  const [faceCompletedAt, setFaceCompletedAt] = useState(null)
  const [faceSignature, setFaceSignature] = useState(null)
  const [faceImageUri, setFaceImageUri] = useState(null)
  const [faceEmbeddingFile, setFaceEmbeddingFile] = useState(null)
  const [faceVerified, setFaceVerified] = useState(false)
  const [settings, setSettings] = useState(defaultSettings)
  const [draft, setDraft] = useState(null)
  const [hydrated, setHydrated] = useState(false)

  // Restore local-only state from AsyncStorage and the document directory.
  useEffect(() => {
    let cancelled = false

    async function hydrate() {
      const [storedFace, storedRecords, storedSettings] = await Promise.all([
        faceRepository.load().catch(() => null),
        attendanceRepository.load().catch(() => null),
        settingsRepository.load().catch(() => null),
      ])
      if (cancelled) return

      if (storedFace?.completedAt) {
        setFaceCompletedAt(storedFace.completedAt)
        setFaceSignature(storedFace.faceSignature ?? null)
        setFaceImageUri(storedFace.imageUri ?? null)
        setFaceEmbeddingFile(storedFace.embeddingFile ?? null)
        setFaceVerified(Boolean(storedFace.faceVerified))
        setFaceViews(completedFaceViews())
      }
      if (storedRecords) setRecords(storedRecords)
      if (storedSettings) setSettings({ ...defaultSettings, ...storedSettings })
      setHydrated(true)
    }

    hydrate()
    return () => {
      cancelled = true
    }
  }, [])

  // Persist attendance and preferences whenever they change after hydration.
  useEffect(() => {
    if (!hydrated) return
    attendanceRepository.save(records).catch(() => {
      // Keep the in-memory state usable if device storage is unavailable.
    })
  }, [hydrated, records])

  useEffect(() => {
    if (!hydrated) return
    settingsRepository.save(settings).catch(() => {})
  }, [hydrated, settings])

  const today = philippinesDateKey()
  const getTodayRecord = useCallback(
    (groupId = sampleStudent.group.id, source = records) =>
      source.find(
        (record) =>
          record.date === today &&
          (record.groupId || sampleStudent.group.id) === groupId,
      ) ?? null,
    [records, today],
  )
  const todayRecord = useMemo(
    () => getTodayRecord(sampleStudent.group.id),
    [getTodayRecord],
  )

  const faceCapturedCount = useMemo(
    () => FACE_VIEW_KEYS.filter((key) => faceViews[key]).length,
    [faceViews],
  )
  const faceCompleted = Boolean(faceCompletedAt)

  const login = useCallback(({ studentId, password }) => {
    const id = studentId.trim()
    if (id !== SAMPLE_CREDENTIALS.studentId || password !== SAMPLE_CREDENTIALS.password) {
      throw new Error('The student ID or password is incorrect.')
    }
    setIsAuthenticated(true)
  }, [])

  const logout = useCallback(() => {
    setIsAuthenticated(false)
    setDraft(null)
  }, [])

  const captureFaceView = useCallback(
    (viewId, signature = null) => {
      // Facial registration is a one-time onboarding step. Once completed, the
      // captured views are locked and cannot be replaced.
      if (faceCompleted || !FACE_VIEW_KEYS.includes(viewId)) return
      setFaceViews((current) => ({ ...current, [viewId]: true }))
      setFaceSignature(signature || null)
    },
    [faceCompleted],
  )

  const completeFaceRegistration = useCallback(
    async ({
      imageUri = null,
      signature = null,
      verified = false,
      faceCheckAvailable = false,
    } = {}) => {
      if (faceCompletedAt) {
        throw new Error('Your facial registration is already complete and cannot be repeated.')
      }
      const allCaptured = FACE_VIEW_KEYS.every((key) => faceViews[key])
      if (!imageUri && !allCaptured) {
        throw new Error('Capture the frontal facial image before completing registration.')
      }

      const completedAt = new Date().toISOString()
      const registration = await faceRepository.save({
        studentId: sampleStudent.id,
        viewId: FACE_VIEW_KEYS[0],
        completedAt,
        imageUri,
        signature: signature ?? faceSignature,
        verified,
        faceCheckAvailable,
      })

      setFaceCompletedAt(registration.completedAt)
      setFaceViews(completedFaceViews())
      setFaceSignature(registration.faceSignature ?? null)
      setFaceImageUri(registration.imageUri ?? null)
      setFaceEmbeddingFile(registration.embeddingFile ?? null)
      setFaceVerified(Boolean(registration.faceVerified))
      return registration.completedAt
    },
    [faceCompletedAt, faceSignature, faceViews],
  )

  const submitAttendance = useCallback(
    async ({ type, evidence, groupId = sampleStudent.group.id }) => {
      if (!ATTENDANCE_TYPES.includes(type)) {
        throw new Error('Unknown attendance type.')
      }

      const group = sampleStudent.groups.find((item) => item.id === groupId)
      if (!group) {
        throw new Error(
          'Attendance can only be submitted for your assigned RLE groups.',
        )
      }
      if (!group.session.valid) {
        throw new Error(
          'Your group does not have a published duty schedule for today yet.',
        )
      }
      if (!faceCompleted) {
        throw new Error(
          'Please finish your facial registration before taking attendance.',
        )
      }

      // Local testing mode can bypass the schedule clock so every workflow can
      // be exercised at any time of day. It never affects face verification.
      const bypassSchedule = Boolean(settings.localTestMode)
      const groupRecord = getTodayRecord(group.id, records)

      const saveEvidencePhoto = async (recordId) => {
        if (!evidence.imageUri) return null
        try {
          return await attendanceRepository.savePhoto(evidence.imageUri, {
            studentId: sampleStudent.id,
            date: today,
            type,
            recordId,
          })
        } catch {
          // The record can still be saved; keep the temporary photo URI as a
          // fallback so the review screen does not lose the image reference.
          return evidence.imageUri
        }
      }

      const buildStoredEvidence = (photoUri) => {
        const stored = { ...evidence }
        // The original camera URI is temporary; keep only the permanent copy.
        delete stored.imageUri
        return {
          ...stored,
          photoUri: photoUri ?? null,
          photoLabel: stored.photoLabel || 'Individual photo',
        }
      }

      if (type === 'time-in') {
        if (groupRecord?.timeIn) {
          throw new Error('You have already timed in for this duty day.')
        }

        // Time In opens 15 minutes before the published duty start in
        // Philippine Standard Time (UTC+8). The window is calculated from an
        // absolute timestamp, so the device time zone cannot shift access.
        const timeInAccess = getTimeInAccess(group, Date.now(), {
          bypassSchedule,
        })
        if (!timeInAccess.hasSchedule) {
          throw new Error(
            'Your duty start time is not available yet. Please check your schedule.',
          )
        }
        if (!timeInAccess.isOpen) {
          throw new Error(
            `Time In is not open yet. You can time in starting ${timeInAccess.label} Philippine Standard Time, ${TIME_IN_EARLY_MINUTES} minutes before your ${timeInAccess.startLabel} duty.`,
          )
        }

        const recordId = `att-${today}-${group.id}-${Date.now()}`
        const photoUri = await saveEvidencePhoto(recordId)
        const storedEvidence = buildStoredEvidence(photoUri)
        const record = {
          id: recordId,
          date: today,
          groupId: group.id,
          duty: {
            group: group.name,
            clinicalArea: group.clinicalArea,
            facility: group.session.facility,
            shift: group.session.shift,
          },
          timeIn: storedEvidence,
          timeOut: null,
          note: '',
        }

        const nextRecords = [
          record,
          ...records.filter(
            (item) =>
              !(item.date === today && (item.groupId || sampleStudent.group.id) === group.id),
          ),
        ]
        setRecords(nextRecords)
        await attendanceRepository.save(nextRecords).catch(() => {})
        return record
      }

      if (!groupRecord?.timeIn) {
        throw new Error('Please time in first before you time out.')
      }
      if (groupRecord.timeOut) {
        throw new Error('You have already timed out for this duty day.')
      }

      // Time Out follows the published shift end in Philippine Standard Time
      // (UTC+8), regardless of the device time zone.
      if (!bypassSchedule) {
        const scheduledTimeOut = getScheduledTimeOut(group)
        if (!scheduledTimeOut) {
          throw new Error(
            'Your duty end time is not available yet. Please check your schedule.',
          )
        }
        if (Date.now() < scheduledTimeOut.getTime()) {
          throw new Error(
            `Time Out is not open yet. You can time out starting ${formatPhilippinesTime(
              scheduledTimeOut,
            )} Philippine Standard Time, when your duty ends.`,
          )
        }
      }

      const photoUri = await saveEvidencePhoto(groupRecord.id)
      const storedEvidence = buildStoredEvidence(photoUri)
      const updated = { ...groupRecord, timeOut: storedEvidence }
      const nextRecords = records.map((item) =>
        item.id === updated.id ? updated : item,
      )
      setRecords(nextRecords)
      await attendanceRepository.save(nextRecords).catch(() => {})
      return updated
    },
    [faceCompleted, getTodayRecord, records, settings.localTestMode, today],
  )

  const clearDraft = useCallback(() => {
    setDraft(null)
  }, [])

  const updateSetting = useCallback((key, value) => {
    setSettings((current) => ({ ...current, [key]: value }))
  }, [])

  const resetSampleData = useCallback(async () => {
    await Promise.allSettled([
      attendanceRepository.clear(),
      faceRepository.clear(),
      faceRepository.clearFiles(),
      settingsRepository.clear(),
    ])

    const seededRecords = buildInitialRecords()
    setRecords(seededRecords)
    setFaceViews(emptyFaceViews())
    setFaceCompletedAt(null)
    setFaceSignature(null)
    setFaceImageUri(null)
    setFaceEmbeddingFile(null)
    setFaceVerified(false)
    setSettings(defaultSettings)
    setDraft(null)

    await Promise.allSettled([
      attendanceRepository.save(seededRecords),
      settingsRepository.save(defaultSettings),
    ])
  }, [])

  const value = useMemo(
    () => ({
      isAuthenticated,
      student: sampleStudent,
      records,
      todayRecord,
      getTodayRecord,
      hasTimedIn: Boolean(todayRecord?.timeIn),
      hasTimedOut: Boolean(todayRecord?.timeOut),
      faceViews,
      faceCapturedCount,
      faceCompleted,
      faceCompletedAt,
      faceSignature,
      faceImageUri,
      faceEmbeddingFile,
      faceVerified,
      settings,
      draft,
      setDraft,
      clearDraft,
      login,
      logout,
      captureFaceView,
      completeFaceRegistration,
      submitAttendance,
      updateSetting,
      resetSampleData,
      dataReady: hydrated,
    }),
    [
      isAuthenticated,
      records,
      todayRecord,
      getTodayRecord,
      faceViews,
      faceCapturedCount,
      faceCompleted,
      faceCompletedAt,
      faceSignature,
      faceImageUri,
      faceEmbeddingFile,
      faceVerified,
      settings,
      draft,
      clearDraft,
      login,
      logout,
      captureFaceView,
      completeFaceRegistration,
      submitAttendance,
      updateSetting,
      resetSampleData,
      hydrated,
    ],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}
