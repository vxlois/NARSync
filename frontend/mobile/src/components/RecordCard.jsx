import { useNavigation } from '@react-navigation/native'
import { Pressable, StyleSheet, View } from 'react-native'
import { useTheme } from '../contexts/ThemeContext'
import { getRecordStatus, STATUS_META } from '../utils/attendance'
import {
  formatDayParts,
  formatTime,
  philippinesDateKey,
} from '../utils/format'
import AppText from './ui/AppText'

function StatusBadge({ status }) {
  const { tokens } = useTheme()
  const tones = {
    neutral: { backgroundColor: tokens.badgeNeutralBg, color: tokens.muted },
    violet: { backgroundColor: tokens.violet050, color: tokens.violet700 },
    success: { backgroundColor: tokens.successBg, color: tokens.success },
    warning: { backgroundColor: tokens.warningBg, color: tokens.warning },
    danger: { backgroundColor: tokens.dangerBg, color: tokens.danger },
  }
  const palette = tones[status.tone] || tones.neutral
  return (
    <View style={[styles.statusBadge, { backgroundColor: palette.backgroundColor }]}>
      <AppText style={[styles.statusText, { color: palette.color }]}>
        {status.label}
      </AppText>
    </View>
  )
}

export default function RecordCard({ record }) {
  const navigation = useNavigation()
  const { tokens } = useTheme()
  const day = formatDayParts(record.date)
  const statusKey = getRecordStatus(record)
  const historyStatus = statusKey === 'in_progress' ? 'incomplete' : statusKey
  const status = STATUS_META[historyStatus] ?? STATUS_META.absent
  const isToday = record.date === philippinesDateKey()

  const range = (() => {
    if (historyStatus === 'absent') return 'No time in or out'
    if (historyStatus === 'incomplete') {
      return `${record.timeIn ? formatTime(record.timeIn.at) : 'No time in'} – No time out`
    }
    return `${record.timeIn ? formatTime(record.timeIn.at) : '—'} – ${
      record.timeOut ? formatTime(record.timeOut.at) : '—'
    }`
  })()

  const rangeColor =
    historyStatus === 'incomplete'
      ? tokens.warning
      : historyStatus === 'absent'
        ? tokens.danger
        : tokens.muted

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => navigation.navigate('RecordDetails', { recordId: record.id })}
      style={({ pressed }) => [
        styles.historyCard,
        {
          backgroundColor: pressed ? tokens.surfaceMuted : tokens.surface,
        },
      ]}
    >
      <View
        style={[
          styles.historyDate,
          { backgroundColor: isToday ? tokens.violet900 : tokens.violet050 },
        ]}
      >
        <AppText
          style={[styles.historyDay, { color: isToday ? tokens.white : tokens.violetInk }]}
        >
          {day.day}
        </AppText>
        <AppText
          style={[
            styles.historyWeekday,
            { color: isToday ? 'rgba(255,255,255,0.9)' : tokens.violet700 },
          ]}
        >
          {day.weekday.charAt(0) + day.weekday.slice(1).toLowerCase()}
        </AppText>
      </View>
      <View style={styles.historyBody}>
        <AppText style={[styles.hospital, { color: tokens.ink }]}>
          {record.duty?.facility || 'Clinical duty'}
        </AppText>
        <View style={styles.metaRow}>
          <StatusBadge status={status} />
          <AppText style={[styles.range, { color: rangeColor }]}>{range}</AppText>
        </View>
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  statusBadge: {
    flexShrink: 0,
    paddingVertical: 3,
    paddingHorizontal: 7,
    borderRadius: 999,
  },
  statusText: {
    fontSize: 8.6,
    fontWeight: '700',
    letterSpacing: 0.1,
    lineHeight: 12,
  },
  historyCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 12,
  },
  historyDate: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 56,
    minHeight: 72,
    flexShrink: 0,
    borderRadius: 14,
  },
  historyDay: {
    fontSize: 16.8,
    fontWeight: '800',
    letterSpacing: -0.7,
    lineHeight: 20,
  },
  historyWeekday: {
    marginTop: 4,
    fontSize: 8.7,
    fontWeight: '700',
    lineHeight: 10.5,
  },
  historyBody: {
    flex: 1,
    minWidth: 0,
    paddingTop: 2,
  },
  hospital: {
    fontSize: 11.7,
    fontWeight: '700',
    letterSpacing: -0.15,
    lineHeight: 16.4,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 9,
    marginTop: 7,
  },
  range: {
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
  },
})
