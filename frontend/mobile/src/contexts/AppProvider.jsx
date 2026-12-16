import AsyncStorage from '@react-native-async-storage/async-storage'
import { useCallback, useEffect, useMemo, useState } from 'react'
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

const FACE_REGISTRATION_STORAGE_KEY = 'narsync.face-registration.v1'

export default function AppProvider({ children }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [records, setRecords] = useState(buildInitialRecords)
  const [faceViews, setFaceViews] = useState(emptyFaceViews)
  const [faceCompletedAt, setFaceCompletedAt] = useState(null)
  const [settings, setSettings] = useState(defaultSettings)
  const [draft, setDraft] = useState(null)

  useEffect(() => {
    let cancelled = false
    AsyncStorage.getItem(FACE_REGISTRATION_STORAGE_KEY)
      .then((stored) => {
        if (cancelled || !stored) return
        try {
          const parsed = JSON.parse(stored)
          if (typeof parsed?.completedAt === 'string') {
            setFaceCompletedAt(parsed.completedAt)
          }
        } catch {
          // Ignore malformed storage and keep the fresh state.
        }
      })
      .catch(() => {
        // Storage can be unavailable; keep the in-memory state.
      })
    return () => {
      cancelled = true
    }
  }, [])

  const today = philippinesDateKey()
  const getTodayRecord = useCallback(
    (groupId = sampleStudent.group.id) =>
      records.find(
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
    (viewId) => {
      // Facial registration is a one-time onboarding step. Once completed, the
      // captured views are locked and cannot be replaced.
      if (faceCompleted || !FACE_VIEW_KEYS.includes(viewId)) return
      setFaceViews((current) => ({ ...current, [viewId]: true }))
    },
    [faceCompleted],
  )

  const completeFaceRegistration = useCallback(() => {
    if (faceCompletedAt) {
      throw new Error('Your facial registration is already complete and cannot be repeated.')
    }
    const allCaptured = FACE_VIEW_KEYS.every((key) => faceViews[key])
    if (!allCaptured) {
      throw new Error('Capture the frontal facial image before completing registration.')
    }
    const completedAt = new Date().toISOString()
    AsyncStorage.setItem(
      FACE_REGISTRATION_STORAGE_KEY,
      JSON.stringify({ completedAt }),
    ).catch(() => {})
    setFaceCompletedAt(completedAt)
    return completedAt
  }, [faceCompletedAt, faceViews])

  const submitAttendance = useCallback(
    ({ type, evidence, groupId = sampleStudent.group.id }) => {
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

      const groupRecord = getTodayRecord(group.id)

      if (type === 'time-in') {
        if (groupRecord?.timeIn) {
          throw new Error('You have already timed in for this duty day.')
        }

        // Time In opens 15 minutes before the published duty start in
        // Philippine Standard Time (UTC+8). The window is calculated from an
        // absolute timestamp, so the device time zone cannot shift access.
        const timeInAccess = getTimeInAccess(group)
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

        const record = {
          id: `att-${today}-${group.id}-${Date.now()}`,
          date: today,
          groupId: group.id,
          duty: {
            group: group.name,
            clinicalArea: group.clinicalArea,
            facility: group.session.facility,
            shift: group.session.shift,
          },
          timeIn: evidence,
          timeOut: null,
          note: '',
        }

        setRecords((current) => [
          record,
          ...current.filter(
            (item) =>
              !(item.date === today && (item.groupId || sampleStudent.group.id) === group.id),
          ),
        ])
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

      const updated = { ...groupRecord, timeOut: evidence }
      setRecords((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      )
      return updated
    },
    [faceCompleted, getTodayRecord, today],
  )

  const clearDraft = useCallback(() => {
    setDraft(null)
  }, [])

  const updateSetting = useCallback((key, value) => {
    setSettings((current) => ({ ...current, [key]: value }))
  }, [])

  const resetSampleData = useCallback(() => {
    setRecords(buildInitialRecords())
    // Facial registration is kept: it is completed only once during the
    // student's initial registration.
    setSettings(defaultSettings)
    setDraft(null)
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
    ],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}
