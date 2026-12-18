import { useNavigation, useRoute } from '@react-navigation/native'
import { AlertTriangle, CheckCircle2, Clock3, MapPin, Share2 } from 'lucide-react-native'
import { useEffect, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import PageHeader from '../components/PageHeader'
import AppText from '../components/ui/AppText'
import Button from '../components/ui/Button'
import EmptyState from '../components/ui/EmptyState'
import Screen from '../components/ui/Screen'
import Sheet from '../components/ui/Sheet'
import { useApp } from '../contexts/AppContext'
import { useTheme } from '../contexts/ThemeContext'
import { useToast } from '../contexts/ToastContext'
import { getGroupLocation, getLocationShortName } from '../services/sampleData'
import { getTimeOutAccess } from '../utils/attendance'
import { exportRecordCsv, exportRecordPdf } from '../utils/exportRecord'
import { evaluateGeofence, formatDistance } from '../utils/geo'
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
  const showDutyCard = isTimeOut
    ? Boolean(record?.timeIn && record?.timeOut)
    : isOpenSession
  const dutyLabel = isTimeOut ? 'Total duty hours' : "You've been on duty for"
  const hasLocation = Boolean(evidence?.available)
  const locationShortName = hasLocation
    ? getLocationShortName(evidence.locationName) || 'Detected location'
    : 'Location unavailable'
  const locationDetail = hasLocation
    ? evidence.address || ''
    : 'No GPS location was captured for this attendance.'
  const locationClassification = (() => {
    if (!hasLocation) {
      return {
        tone: 'neutral',
        label: 'Location Unavailable',
        detail: '',
      }
    }
    let withinGeofence = evidence.withinGeofence
    if (typeof withinGeofence !== 'boolean') {
      const geofence = group
        ? evaluateGeofence(evidence, getGroupLocation(group))
        : { verified: false, inside: false }
      if (!geofence.verified) {
        return {
          tone: 'neutral',
          label: 'Location Unavailable',
          detail: '',
        }
      }
      withinGeofence = geofence.inside
    }
    if (withinGeofence) {
      return {
        tone: 'success',
        label: 'Within Assigned Duty Location',
        detail: '',
      }
    }
    const distance = formatDistance(evidence.distanceToFacility)
    return {
      tone: 'warning',
      label: 'Outside Assigned Duty Location',
      detail: distance ? `About ${distance} away.` : '',
    }
  })()
  const classificationTone = {
    success: {
      icon: CheckCircle2,
      backgroundColor: tokens.successBg,
      borderColor: tokens.successBorder,
      color: tokens.success,
    },
    warning: {
      icon: AlertTriangle,
      backgroundColor: tokens.warningBg,
      borderColor: tokens.warningBorder,
      color: tokens.warning,
    },
    neutral: {
      icon: MapPin,
      backgroundColor: tokens.badgeNeutralBg,
      borderColor: tokens.border,
      color: tokens.muted,
    },
  }[locationClassification.tone]
  const ClassificationIcon = classificationTone.icon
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
          {isTimeOut ? 'Timed Out' : 'Timed In'}
        </AppText>
        <AppText style={[styles.time, { color: tokens.muted }]}>
          {formatTime(evidence.at)} · {formatDateMediumWeekday(evidence.at)}
        </AppText>
      </View>

      {showDutyCard ? (
        <View
          accessible
          accessibilityLabel={`${dutyLabel} ${formatTimer(onDutyMs)}`}
          style={[styles.timer, { backgroundColor: tokens.violet050, borderColor: tokens.violet200 }]}
        >
          <AppText style={[styles.timerLabel, { color: tokens.muted }]}>
            {dutyLabel}
          </AppText>
          <AppText style={[styles.timerValue, { color: tokens.violetInk }]}>
            {formatTimer(onDutyMs)}
          </AppText>
        </View>
      ) : null}

      <View style={[styles.card, { backgroundColor: tokens.surface, borderColor: tokens.border }]}>
        <View style={styles.locationHeader}>
          <View style={styles.locationTitle}>
            <MapPin size={18} color={tokens.muted} />
            <AppText style={[styles.locationLabel, { color: tokens.muted }]}>
              Location
            </AppText>
          </View>
          <AppText
            numberOfLines={1}
            style={[styles.locationName, { color: tokens.ink }]}
          >
            {locationShortName}
          </AppText>
        </View>
        {locationDetail ? (
          <AppText style={[styles.locationDetail, { color: tokens.muted }]}>
            {locationDetail}
          </AppText>
        ) : null}
        <View
          accessible
          accessibilityLabel={`${locationClassification.label}${
            locationClassification.detail ? `. ${locationClassification.detail}` : ''
          }`}
          style={[
            styles.classification,
            {
              backgroundColor: classificationTone.backgroundColor,
              borderColor: classificationTone.borderColor,
            },
          ]}
        >
          <ClassificationIcon size={18} color={classificationTone.color} />
          <View style={styles.classificationText}>
            <AppText style={[styles.classificationLabel, { color: classificationTone.color }]}>
              {locationClassification.label}
            </AppText>
            {locationClassification.detail ? (
              <AppText style={[styles.classificationDetail, { color: classificationTone.color }]}>
                {locationClassification.detail}
              </AppText>
            ) : null}
          </View>
        </View>
      </View>

      {isOpenSession ? (
        <View
          accessible
          accessibilityLabel={timeOutLabel}
          style={styles.availability}
        >
          <Clock3 size={16} color={tokens.muted} />
          <AppText style={[styles.availabilityText, { color: tokens.muted }]}>
            {timeOutLabel}
          </AppText>
        </View>
      ) : null}

      <View style={styles.actions}>
        <Button block onPress={() => navigation.navigate('Dashboard')}>
          Back to dashboard
        </Button>
        <View style={styles.secondaryActions}>
          <Button
            variant="outline"
            style={styles.secondaryButton}
            onPress={() => navigation.navigate('RecordDetails', { recordId: record.id })}
          >
            View record
          </Button>
          <Button
            variant="outline"
            style={styles.secondaryButton}
            disabled={exporting}
            onPress={() => setExportOpen(true)}
          >
            {exporting ? 'Exporting…' : 'Export'}
          </Button>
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
    marginTop: 10,
    fontSize: 13.2,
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
    gap: 11,
    padding: 16,
    borderWidth: 1,
    borderRadius: 20,
  },
  locationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  locationTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  locationLabel: {
    fontSize: 14.2,
    fontWeight: '600',
  },
  locationName: {
    flexShrink: 1,
    fontSize: 15.6,
    fontWeight: '700',
    letterSpacing: -0.3,
    textAlign: 'right',
  },
  locationDetail: {
    fontSize: 11.8,
    lineHeight: 17,
  },
  classification: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderRadius: 14,
  },
  classificationText: {
    flex: 1,
    gap: 2,
  },
  classificationLabel: {
    fontSize: 12.3,
    fontWeight: '700',
  },
  classificationDetail: {
    fontSize: 11.1,
    lineHeight: 16,
  },
  availability: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 2,
  },
  availabilityText: {
    fontSize: 12.9,
    fontWeight: '600',
    textAlign: 'center',
  },
  actions: {
    gap: 9,
    marginTop: 'auto',
  },
  secondaryActions: {
    flexDirection: 'row',
    gap: 9,
  },
  secondaryButton: {
    flex: 1,
  },
  exportActions: {
    gap: 9,
  },
})
