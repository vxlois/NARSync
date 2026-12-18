import { useNavigation } from '@react-navigation/native'
import {
  CalendarDays,
  Check,
  ChevronRight,
  Clock3,
  LogIn,
  LogOut,
  ScanFace,
} from 'lucide-react-native'
import { useEffect, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { useApp } from '../contexts/AppContext'
import { useTheme } from '../contexts/ThemeContext'
import { getTimeInAccess, getTimeOutAccess } from '../utils/attendance'
import { formatShortDate, formatTime, philippinesDateKey } from '../utils/format'
import AppText from './ui/AppText'
import Badge from './ui/Badge'
import Button from './ui/Button'

const STATUS_META = {
  upcoming: { label: 'Upcoming', tone: 'warning' },
  onDuty: { label: 'On duty', tone: 'success' },
  completed: { label: 'Completed', tone: 'violet' },
}

function formatDutyDate(dateKey) {
  const label = formatShortDate(dateKey)
  return dateKey === philippinesDateKey() ? `Today, ${label}` : label
}

function formatDutyDuration(timeIn, timeOut) {
  const elapsed = Math.max(0, new Date(timeOut).getTime() - new Date(timeIn).getTime())
  const hours = Math.floor(elapsed / (60 * 60 * 1000))
  const minutes = Math.floor((elapsed % (60 * 60 * 1000)) / (60 * 1000))
  return `${hours} h ${minutes} min on duty`
}

export default function DutyCard() {
  const navigation = useNavigation()
  const { tokens } = useTheme()
  const { student, todayRecord, faceCompleted, settings } = useApp()
  const { duty, group } = student
  const scheduleGroup =
    student.groups.find((item) => item.id === group.id) ??
    { session: { date: duty.date, shift: duty.shift } }
  const [now, setNow] = useState(() => Date.now())
  const bypassSchedule = Boolean(settings.localTestMode)
  const timeInAccess = getTimeInAccess(scheduleGroup, now, { bypassSchedule })
  const timeOutAccess = getTimeOutAccess(scheduleGroup, now, { bypassSchedule })

  const status = todayRecord?.timeOut
    ? 'completed'
    : todayRecord?.timeIn
      ? 'onDuty'
      : 'upcoming'
  const statusMeta = STATUS_META[status]
  const needsFaceRegistration = !faceCompleted
  const waitingForTimeIn =
    status === 'upcoming' && timeInAccess.hasSchedule && !timeInAccess.isOpen
  const waitingForTimeOut =
    status === 'onDuty' && timeOutAccess.hasSchedule && !timeOutAccess.isOpen

  useEffect(() => {
    if (!waitingForTimeIn && !waitingForTimeOut) return undefined
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [waitingForTimeIn, waitingForTimeOut])

  const actionHint = (() => {
    if (needsFaceRegistration) {
      return 'Complete facial registration to unlock Time In and Time Out.'
    }
    if (status === 'onDuty') {
      return timeOutAccess.isOpen
        ? 'Available now'
        : timeOutAccess.hasSchedule
          ? `Available from ${timeOutAccess.label}`
          : 'Waiting for your duty end time'
    }
    if (!timeInAccess.hasSchedule) return 'Schedule not published yet'
    return timeInAccess.isOpen ? 'Available now' : `Opens at ${timeInAccess.label}`
  })()

  const actionLabel = needsFaceRegistration
    ? 'Register Face'
    : status === 'onDuty'
      ? 'Time out'
      : 'Time in'

  const actionIcon = needsFaceRegistration ? ScanFace : status === 'onDuty' ? LogOut : LogIn

  const subtitle = (() => {
    if (status === 'completed') {
      return formatDutyDuration(todayRecord.timeIn.at, todayRecord.timeOut.at)
    }
    if (status === 'onDuty') return `Timed in ${formatTime(todayRecord.timeIn.at)}`
    return ''
  })()

  const handleAttendanceAction = () => {
    if (needsFaceRegistration) {
      navigation.navigate('FaceRegistration')
      return
    }

    const type = status === 'onDuty' ? 'time-out' : 'time-in'
    navigation.navigate('Capture', { type, groupId: group.id })
  }

  return (
    <View
      accessibilityLabel="Today's assigned duty"
      style={[styles.card, { backgroundColor: tokens.violet900 }]}
    >
      <View pointerEvents="none" style={styles.decor} />

      <View style={styles.top}>
        <View style={styles.topCopy}>
          <Badge tone={statusMeta.tone} dot>
            {statusMeta.label}
          </Badge>
        </View>
        <Badge tone="light">{group.name}</Badge>
      </View>

      <View>
        <AppText style={styles.facility}>{duty.facility}</AppText>
      </View>

      <View style={styles.meta}>
        <View style={styles.metaItem}>
          <CalendarDays size={15} color="rgba(255,255,255,0.62)" />
          <AppText style={styles.metaText}>{formatDutyDate(duty.date)}</AppText>
        </View>
        <View style={styles.metaItem}>
          <Clock3 size={15} color="rgba(255,255,255,0.62)" />
          <AppText style={styles.metaText}>{duty.shift}</AppText>
        </View>
      </View>

      {subtitle ? <AppText style={styles.subtitle}>{subtitle}</AppText> : null}

      {status === 'completed' ? (
        <View style={styles.recorded}>
          <Check size={17} color={tokens.white} />
          <AppText style={styles.recordedText}>
            Attendance recorded. See you next duty.
          </AppText>
        </View>
      ) : (
        <View style={styles.action}>
          <Button
            block
            icon={actionIcon}
            onPress={handleAttendanceAction}
            textColor={tokens.violet900}
            iconColor={tokens.violet900}
            style={styles.actionButton}
          >
            {actionLabel}
          </Button>
          <AppText style={styles.hint}>{actionHint}</AppText>
        </View>
      )}

      <Pressable
        accessibilityRole="button"
        onPress={() => navigation.navigate('DutyDetails')}
        style={({ pressed }) => [
          styles.link,
          pressed && { opacity: 0.8 },
        ]}
      >
        <AppText style={styles.linkText}>View duty details</AppText>
        <ChevronRight size={16} color={tokens.white} />
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  card: {
    gap: 10,
    overflow: 'hidden',
    padding: 15,
    borderRadius: 22,
    shadowColor: '#30205C',
    shadowOpacity: 0.45,
    shadowRadius: 40,
    shadowOffset: { width: 0, height: 22 },
    elevation: 6,
  },
  decor: {
    position: 'absolute',
    top: -70,
    right: -60,
    width: 170,
    height: 170,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: 85,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  topCopy: {
    flex: 1,
  },
  facility: {
    color: '#FFFFFF',
    fontSize: 15.6,
    fontWeight: '700',
    letterSpacing: -0.5,
    lineHeight: 22,
  },
  meta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    columnGap: 14,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.12)',
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    color: 'rgba(255,255,255,0.84)',
    fontSize: 10.8,
    fontWeight: '600',
  },
  subtitle: {
    marginTop: -5,
    color: 'rgba(255,255,255,0.84)',
    fontSize: 10.8,
    fontWeight: '600',
  },
  action: {
    gap: 7,
  },
  actionButton: {
    minHeight: 52,
    borderRadius: 15,
    backgroundColor: '#FFFFFF',
    borderColor: 'transparent',
    shadowColor: '#000000',
    shadowOpacity: 0.3,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 4,
  },
  hint: {
    color: 'rgba(255,255,255,0.84)',
    fontSize: 10.5,
    fontWeight: '600',
    lineHeight: 14.7,
    textAlign: 'center',
  },
  recorded: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    paddingVertical: 13,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  recordedText: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 17.4,
  },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: -4,
    marginTop: -1,
    marginBottom: -4,
    paddingTop: 10,
    paddingBottom: 5,
    paddingHorizontal: 4,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.14)',
  },
  linkText: {
    color: '#FFFFFF',
    fontSize: 10.1,
    fontWeight: '700',
  },
})
