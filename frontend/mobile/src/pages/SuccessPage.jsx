import { useNavigation, useRoute } from '@react-navigation/native'
import { CheckCircle2, Share2 } from 'lucide-react-native'
import { useEffect, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import PageHeader from '../components/PageHeader'
import AppText from '../components/ui/AppText'
import Button from '../components/ui/Button'
import EmptyState from '../components/ui/EmptyState'
import Screen from '../components/ui/Screen'
import Sheet from '../components/ui/Sheet'
import { useApp } from '../contexts/AppContext'
import { useTheme } from '../contexts/ThemeContext'
import { useToast } from '../contexts/ToastContext'
import { getLocationShortName } from '../services/sampleData'
import { getTimeOutAccess } from '../utils/attendance'
import { exportRecordCsv, exportRecordPdf } from '../utils/exportRecord'
import { formatDateMediumWeekday, formatTime, formatTimer } from '../utils/format'

export default function SuccessPage() {
  const navigation = useNavigation()
  const route = useRoute()
  const { tokens } = useTheme()
  const { toast } = useToast()
  const { recordId, type } = route.params || {}
  const { records, student, settings } = useApp()
  const [now, setNow] = useState(() => Date.now())
  const [exportOpen, setExportOpen] = useState(false)
  const [exporting, setExporting] = useState(false)

  const record = records.find((item) => item.id === recordId)
  const isTimeOut = type === 'time-out'
  const evidence = isTimeOut ? record?.timeOut : record?.timeIn
  const group = record
    ? student.groups.find(
        (item) => item.id === (record.groupId || student.group.id),
      ) ?? student.groups[0]
    : null
  const isOpenSession = Boolean(record?.timeIn && !record?.timeOut)
  const timeOutAccess = getTimeOutAccess(group, now, {
    bypassSchedule: Boolean(settings.localTestMode),
  })
  const onDutyMs = record?.timeIn
    ? Math.max(
        0,
        (record.timeOut ? new Date(record.timeOut.at).getTime() : now) -
          new Date(record.timeIn.at).getTime(),
      )
    : 0
  const locationShortName = evidence?.available
    ? getLocationShortName(evidence.locationName)
    : 'Location unavailable'
  const timeOutLabel = timeOutAccess.hasSchedule
    ? `Time out opens at ${timeOutAccess.label}`
    : 'Time out opens when your duty ends'

  useEffect(() => {
    if (!isOpenSession) return undefined
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [isOpenSession])

  if (!record || !evidence) {
    return (
      <Screen>
        <PageHeader
          title="Submission status"
          eyebrow="Attendance"
          backTo="AttendanceHub"
          backLabel="Back to attendance"
        />
        <EmptyState
          icon={CheckCircle2}
          title="Submission not found"
          description="This record is not available in the current session. It may have been reset."
          action={
            <Button variant="secondary" onPress={() => navigation.navigate('AttendanceHub')}>
              Back to attendance
            </Button>
          }
        />
      </Screen>
    )
  }

  const handleExport = async (format) => {
    setExportOpen(false)
    setExporting(true)
    try {
      if (format === 'csv') {
        const result = await exportRecordCsv(record, student)
        toast(
          result.shared
            ? 'CSV export opened in the share sheet.'
            : 'Sharing is not available on this device.',
          result.shared ? 'success' : 'warning',
        )
        return
      }
      const opened = await exportRecordPdf(record, student)
      toast(
        opened
          ? 'Choose Save as PDF in the print dialog.'
          : 'PDF export is not available on this device.',
        opened ? 'success' : 'warning',
      )
    } catch (exportError) {
      toast(exportError.message || 'The export could not be completed.', 'danger')
    } finally {
      setExporting(false)
    }
  }

  return (
    <Screen contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        <View style={[styles.mark, { backgroundColor: tokens.successBg }]}>
          <CheckCircle2 size={38} strokeWidth={1.8} color={tokens.success} />
        </View>
        <AppText style={[styles.title, { color: tokens.ink }]}>
          {isTimeOut ? 'Successfully Timed Out!' : 'Successfully Timed In!'}
        </AppText>
        <AppText style={[styles.time, { color: tokens.muted }]}>
          {formatTime(evidence.at)} · {formatDateMediumWeekday(evidence.at)}
        </AppText>
      </View>

      {isOpenSession ? (
        <View
          accessible
          accessibilityLabel={`You've been on duty for ${formatTimer(onDutyMs)}`}
          style={[styles.timer, { backgroundColor: tokens.violet050, borderColor: tokens.violet200 }]}
        >
          <AppText style={[styles.timerLabel, { color: tokens.muted }]}>
            You&apos;ve been on duty for
          </AppText>
          <AppText style={[styles.timerValue, { color: tokens.violetInk }]}>
            {formatTimer(onDutyMs)}
          </AppText>
        </View>
      ) : null}

      <View style={[styles.card, { backgroundColor: tokens.surface, borderColor: tokens.border }]}>
        <View style={[styles.detailRow, { borderBottomColor: tokens.border }]}>
          <AppText style={[styles.detailLabel, { color: tokens.muted }]}>Location</AppText>
          <AppText style={[styles.detailValue, { color: tokens.ink }]}>
            {locationShortName}
          </AppText>
        </View>
        <View style={styles.detailRow}>
          <AppText style={[styles.detailLabel, { color: tokens.muted }]}>Photo</AppText>
          <AppText style={[styles.detailValue, { color: tokens.success, fontWeight: '700' }]}>
            Submitted
          </AppText>
        </View>
      </View>

      <View style={styles.actions}>
        <Button block onPress={() => navigation.navigate('Dashboard')}>
          Back to dashboard
        </Button>
        {isOpenSession ? (
          <Button variant="outline" block disabled>
            {timeOutLabel}
          </Button>
        ) : null}
        <View style={styles.links}>
          <Pressable
            accessibilityRole="button"
            onPress={() => navigation.navigate('RecordDetails', { recordId: record.id })}
            style={styles.linkButton}
          >
            <AppText style={[styles.linkText, { color: tokens.violetInk }]}>
              View attendance record
            </AppText>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            disabled={exporting}
            onPress={() => setExportOpen(true)}
            style={styles.linkButton}
          >
            <AppText style={[styles.linkText, { color: tokens.violetInk }]}>
              {exporting ? 'Exporting…' : 'Export'}
            </AppText>
          </Pressable>
        </View>
      </View>

      <Sheet
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        title="Export attendance record"
        description="Choose a format for this attendance record."
        icon={Share2}
        tone="violet"
      >
        <View style={styles.exportActions}>
          <Button variant="outline" block onPress={() => handleExport('pdf')}>
            PDF
          </Button>
          <Button variant="outline" block onPress={() => handleExport('csv')}>
            CSV
          </Button>
        </View>
      </Sheet>
    </Screen>
  )
}

const styles = StyleSheet.create({
  content: {
    gap: 20,
  },
  hero: {
    alignItems: 'center',
    paddingTop: 16,
  },
  mark: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 82,
    height: 82,
    borderRadius: 41,
    borderWidth: 1,
    borderColor: 'rgba(21,115,71,0.13)',
  },
  title: {
    marginTop: 20,
    fontSize: 22.5,
    fontWeight: '700',
    letterSpacing: -0.9,
    textAlign: 'center',
  },
  time: {
    marginTop: 11,
    fontSize: 11.7,
    fontWeight: '600',
    textAlign: 'center',
  },
  timer: {
    alignItems: 'center',
    gap: 4,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderRadius: 18,
  },
  timerLabel: {
    fontSize: 11.7,
    fontWeight: '600',
  },
  timerValue: {
    fontSize: 30,
    fontWeight: '700',
    letterSpacing: -0.9,
    lineHeight: 33,
  },
  card: {
    paddingVertical: 5,
    paddingHorizontal: 15,
    borderWidth: 1,
    borderRadius: 20,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  detailLabel: {
    fontSize: 11.4,
  },
  detailValue: {
    flexShrink: 1,
    fontSize: 12.6,
    fontWeight: '600',
    textAlign: 'right',
  },
  actions: {
    gap: 9,
    marginTop: 'auto',
  },
  links: {
    gap: 0,
    marginTop: 4,
  },
  linkButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 42,
  },
  linkText: {
    fontSize: 12.9,
    fontWeight: '700',
  },
  exportActions: {
    gap: 9,
  },
})
