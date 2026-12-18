import { useNavigation, useRoute } from '@react-navigation/native'
import {
  AlertTriangle,
  CheckCircle2,
  RotateCcw,
  ScanFace,
} from 'lucide-react-native'
import { useEffect, useRef, useState } from 'react'
import { Image, StyleSheet, View } from 'react-native'
import AttendanceProgress from '../components/AttendanceProgress'
import InlineNotice from '../components/InlineNotice'
import PageHeader from '../components/PageHeader'
import AppText from '../components/ui/AppText'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import EmptyState from '../components/ui/EmptyState'
import Screen from '../components/ui/Screen'
import { useApp } from '../contexts/AppContext'
import { useTheme } from '../contexts/ThemeContext'
import { useToast } from '../contexts/ToastContext'
import { getLocationShortName } from '../services/sampleData'
import { ATTENDANCE_TYPES, getDutyTimingStatus } from '../utils/attendance'
import { formatDistance } from '../utils/geo'
import { formatDateLong, formatTime } from '../utils/format'

function WarningNote({ children }) {
  const { tokens } = useTheme()
  return (
    <View
      style={[
        styles.note,
        { backgroundColor: tokens.warningBg, borderColor: tokens.warningBorder },
      ]}
    >
      <AlertTriangle size={18} color={tokens.warning} />
      <AppText style={[styles.noteText, { color: tokens.warning }]}>{children}</AppText>
    </View>
  )
}

export default function ReviewPage() {
  const navigation = useNavigation()
  const route = useRoute()
  const { tokens } = useTheme()
  const { toast } = useToast()
  const { type, groupId: groupParam } = route.params || {}
  const { student, draft, clearDraft, submitAttendance, settings } = useApp()

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const submitTimer = useRef(null)
  const submittingRef = useRef(false)

  useEffect(() => {
    return () => {
      if (submitTimer.current) clearTimeout(submitTimer.current)
    }
  }, [])

  const isValidType = ATTENDANCE_TYPES.includes(type)
  const isTimeOut = type === 'time-out'
  const typeLabel = isTimeOut ? 'Time out' : 'Time in'
  const groupId = groupParam || draft?.groupId || student.group.id
  const group = student.groups.find((item) => item.id === groupId) ?? null
  const draftMatches =
    draft && draft.type === type && (!draft.groupId || draft.groupId === group?.id)
  const dutyTiming = draftMatches
    ? getDutyTimingStatus(group, draft.capturedAt, type, {
        bypassSchedule: Boolean(settings.localTestMode),
      })
    : null
  const locationShortName = draftMatches
    ? draft.locationShortName || getLocationShortName(draft.locationName)
    : ''
  const dutyNote =
    dutyTiming?.key === 'outside'
      ? "You're outside your scheduled duty hours. You can still submit."
      : dutyTiming?.warning || ''
  const locationDistance = draftMatches ? formatDistance(draft.distanceToFacility) : null
  const faceVerified = draftMatches && draft.faceVerified === true
  const usingSampleLocation = draftMatches && draft.locationSource === 'sample'
  const locationOk = Boolean(
    draftMatches &&
      draft.locationAvailable &&
      draft.withinGeofence !== false &&
      !usingSampleLocation,
  )
  const locationNote = !draftMatches
    ? ''
    : !draft.locationAvailable
      ? draft.locationError ||
        'Your current location could not be retrieved. Move to an open area and try again.'
      : draft.withinGeofence === false
        ? `Your photo was taken ${locationDistance ?? 'outside the allowed radius'} from ${locationShortName}. Move closer to your duty facility before submitting.`
        : draft.locationVerified === false
          ? 'This duty facility does not have a GPS pin and check-in radius yet.'
          : ''

  const openCapture = () =>
    navigation.navigate('Capture', {
      type: isValidType ? type : 'time-in',
      groupId,
    })

  if (!isValidType || !group || !draftMatches) {
    return (
      <Screen>
        <PageHeader
          title="Check and submit"
          eyebrow="Attendance review"
          backTo="Capture"
          backLabel="Back to capture"
        />
        <EmptyState
          icon={ScanFace}
          title="No evidence captured"
          description="Capture or select your own photo before reviewing attendance evidence."
          action={
            <Button variant="secondary" onPress={openCapture}>
              Open camera capture
            </Button>
          }
        />
      </Screen>
    )
  }

  const handleSubmit = () => {
    if (submittingRef.current) return
    submittingRef.current = true
    setError('')
    setSubmitting(true)
    submitTimer.current = setTimeout(async () => {
      try {
        const record = await submitAttendance({
          type,
          groupId: group.id,
          evidence: {
            at: draft.capturedAt,
            locationName: draft.locationName,
            address: draft.address,
            coords: draft.coords,
            accuracy: draft.accuracy,
            available: draft.locationAvailable,
            withinGeofence: draft.withinGeofence,
            distanceToFacility: draft.distanceToFacility,
            locationSource: draft.locationSource,
            photoLabel: 'Individual photo',
            studentId: draft.studentId,
            faceVerified,
            imageUri: draft.image,
          },
        })
        clearDraft()
        toast(`${typeLabel} recorded.`, 'success')
        navigation.replace('Success', { recordId: record.id, type })
      } catch (submissionError) {
        submittingRef.current = false
        setError(submissionError.message)
        setSubmitting(false)
      }
    }, 900)
  }

  return (
    <Screen contentContainerStyle={styles.content}>
      <PageHeader
        title="Check and submit"
        eyebrow={group.name}
        backTo="Capture"
        backLabel="Back to photo"
        right={<AttendanceProgress current={2} />}
      />

      <View
        style={[
          styles.photoCircle,
          { borderColor: faceVerified ? '#3FBF8A' : tokens.warning },
        ]}
      >
        {draft.image ? (
          <Image
            source={{ uri: draft.image }}
            style={styles.photo}
            resizeMode="cover"
            accessibilityLabel="Your attendance photo"
          />
        ) : null}
      </View>

      <Card style={styles.timeCard}>
        <AppText style={[styles.timeLabel, { color: tokens.muted }]}>
          {typeLabel.toUpperCase()}
        </AppText>
        <AppText style={[styles.clock, { color: tokens.ink }]}>
          {formatTime(draft.capturedAt)}
        </AppText>
        <AppText style={[styles.date, { color: tokens.muted }]}>
          {formatDateLong(draft.capturedAt)}
        </AppText>
      </Card>

      <Card style={styles.checks}>
        <View style={styles.check}>
          {faceVerified ? (
            <CheckCircle2 size={16} color={tokens.success} />
          ) : (
            <AlertTriangle size={16} color={tokens.warning} />
          )}
          <AppText style={[styles.checkText, { color: tokens.ink }]}>
            {faceVerified ? 'Face matched' : 'Face not verified'}
          </AppText>
        </View>
        <View style={styles.check}>
          {locationOk ? (
            <CheckCircle2 size={16} color={tokens.success} />
          ) : (
            <AlertTriangle size={16} color={tokens.warning} />
          )}
          <AppText style={[styles.checkText, { color: tokens.ink }]}>
            Location: {locationShortName}
          </AppText>
        </View>
      </Card>

      {!faceVerified ? (
        <WarningNote>This photo was not face-verified.</WarningNote>
      ) : null}
      {locationNote ? <WarningNote>{locationNote}</WarningNote> : null}
      {dutyNote ? <WarningNote>{dutyNote}</WarningNote> : null}

      {error ? <InlineNotice tone="danger">{error}</InlineNotice> : null}

      <View style={styles.footer}>
        <Button block onPress={handleSubmit} disabled={submitting} loading={submitting}>
          Submit {typeLabel.toLowerCase()}
        </Button>
        <Button
          variant="outline"
          block
          icon={RotateCcw}
          onPress={openCapture}
          disabled={submitting}
        >
          Retake photo
        </Button>
        <AppText style={[styles.hint, { color: tokens.mutedSoft }]}>
          Your photo and location are saved when you submit.
        </AppText>
      </View>
    </Screen>
  )
}

const styles = StyleSheet.create({
  content: {
    gap: 15,
  },
  photoCircle: {
    alignSelf: 'center',
    width: '58%',
    maxWidth: 220,
    aspectRatio: 1,
    overflow: 'hidden',
    borderWidth: 3,
    borderColor: '#3FBF8A',
    borderRadius: 999,
    backgroundColor: '#1B1527',
  },
  photo: {
    width: '100%',
    height: '100%',
  },
  timeCard: {
    alignItems: 'center',
    paddingVertical: 14,
  },
  timeLabel: {
    fontSize: 9.9,
    fontWeight: '700',
    letterSpacing: 0.9,
  },
  clock: {
    fontSize: 26,
    fontWeight: '700',
    letterSpacing: -1,
  },
  date: {
    fontSize: 11.1,
  },
  checks: {
    gap: 9,
    paddingVertical: 14,
  },
  check: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  checkText: {
    flex: 1,
    fontSize: 12.3,
    fontWeight: '600',
  },
  note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    paddingVertical: 12,
    paddingHorizontal: 13,
    borderWidth: 1,
    borderRadius: 14,
  },
  noteText: {
    flex: 1,
    fontSize: 11.4,
    lineHeight: 17.7,
  },
  footer: {
    gap: 9,
    marginTop: 'auto',
  },
  hint: {
    marginTop: 2,
    fontSize: 10.2,
    lineHeight: 15.5,
    textAlign: 'center',
  },
})
