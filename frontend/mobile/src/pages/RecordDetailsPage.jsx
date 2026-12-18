import { useNavigation, useRoute } from '@react-navigation/native'
import {
  CalendarX2,
  Check,
  ClipboardList,
  Clock3,
  Image as ImageIcon,
  MapPin,
  Stethoscope,
  Users,
} from 'lucide-react-native'
import { useEffect, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import InlineNotice from '../components/InlineNotice'
import PageHeader from '../components/PageHeader'
import StatusPill from '../components/StatusPill'
import AppText from '../components/ui/AppText'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import DetailRow from '../components/ui/DetailRow'
import EmptyState from '../components/ui/EmptyState'
import Screen from '../components/ui/Screen'
import { useApp } from '../contexts/AppContext'
import { useTheme } from '../contexts/ThemeContext'
import { getTimeOutAccess } from '../utils/attendance'
import {
  formatCoords,
  formatDateLong,
  formatDayParts,
  formatTime,
  philippinesDateKey,
} from '../utils/format'

function TimelineEntry({ label, evidence, emptyText }) {
  const { tokens } = useTheme()
  return (
    <View style={styles.timelineItem}>
      <View
        style={[
          styles.timelineDot,
          {
            backgroundColor: evidence ? tokens.violet900 : tokens.surfaceMuted,
            borderColor: evidence ? tokens.violet900 : tokens.border,
          },
        ]}
      >
        {evidence ? <Check size={9} strokeWidth={3} color="#FFFFFF" /> : null}
      </View>
      <View style={styles.timelineBody}>
        <View style={styles.timelineTitleRow}>
          <AppText style={[styles.timelineTitle, { color: tokens.ink }]}>{label}</AppText>
          <AppText style={[styles.timelineTime, { color: tokens.muted }]}>
            {evidence ? formatTime(evidence.at) : 'Not recorded'}
          </AppText>
        </View>
        {evidence ? (
          <>
            <AppText style={[styles.timelineMeta, { color: tokens.muted }]}>
              {evidence.locationName}
            </AppText>
            <View style={styles.timelineFoot}>
              <View style={styles.timelineMetaItem}>
                <MapPin size={11} color={tokens.mutedSoft} />
                <AppText style={[styles.timelineMetaText, { color: tokens.mutedSoft }]}>
                  {formatCoords(evidence.coords)}
                </AppText>
              </View>
              <View style={styles.timelineMetaItem}>
                <ImageIcon size={11} color={tokens.mutedSoft} />
                <AppText style={[styles.timelineMetaText, { color: tokens.mutedSoft }]}>
                  {evidence.photoLabel || 'Individual photo'}
                </AppText>
              </View>
            </View>
          </>
        ) : (
          <AppText style={[styles.timelineMeta, { color: tokens.muted }]}>
            {emptyText}
          </AppText>
        )}
      </View>
    </View>
  )
}

export default function RecordDetailsPage() {
  const navigation = useNavigation()
  const route = useRoute()
  const { tokens } = useTheme()
  const { recordId } = route.params || {}
  const { records, todayRecord, student, settings } = useApp()
  const [now, setNow] = useState(() => Date.now())
  const record = records.find((item) => item.id === recordId)
  const group = record
    ? student.groups.find(
        (item) => item.id === (record.groupId || student.group.id),
      ) ?? student.groups[0]
    : null
  const isToday = record?.date === philippinesDateKey()
  const isOpenSession = Boolean(isToday && record?.timeIn && !record?.timeOut)
  const timeOutAccess = getTimeOutAccess(group, now, {
    bypassSchedule: Boolean(settings.localTestMode),
  })
  const isWaitingForTimeOut =
    isOpenSession && (!timeOutAccess.hasSchedule || !timeOutAccess.isOpen)

  useEffect(() => {
    if (!isWaitingForTimeOut) return undefined
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [isWaitingForTimeOut])

  if (!record) {
    return (
      <Screen>
        <PageHeader
          title="Attendance record"
          eyebrow="History"
          backTo="History"
          backLabel="Back to history"
        />
        <EmptyState
          icon={CalendarX2}
          title="Record not found"
          description="This record is not available in the current session."
          action={
            <Button variant="secondary" onPress={() => navigation.navigate('History')}>
              Back to history
            </Button>
          }
        />
      </Screen>
    )
  }

  const day = formatDayParts(record.date)

  return (
    <Screen>
      <PageHeader
        title="Attendance record"
        eyebrow="Attendance history"
        backTo="History"
        backLabel="Back to history"
      />

      <View style={[styles.hero, { backgroundColor: tokens.surface, borderColor: tokens.border }]}>
        <View style={styles.heroTop}>
          <View style={styles.heroDateRow}>
            <View style={[styles.heroDay, { backgroundColor: tokens.violet050 }]}>
              <AppText style={[styles.heroDayText, { color: tokens.violetInk }]}>
                {day.day}
              </AppText>
            </View>
            <View style={styles.heroCopy}>
              <AppText style={[styles.heroTitle, { color: tokens.ink }]}>
                {formatDateLong(record.date)}
              </AppText>
              <AppText style={[styles.heroSub, { color: tokens.muted }]}>
                {record.duty?.group} · {record.duty?.clinicalArea}
              </AppText>
            </View>
          </View>
          <StatusPill record={record} />
        </View>

        <View style={[styles.summary, { borderTopColor: tokens.border }]}>
          <View style={styles.summaryItem}>
            <AppText style={[styles.summaryLabel, { color: tokens.mutedSoft }]}>
              Time in
            </AppText>
            <AppText style={[styles.summaryValue, { color: tokens.ink }]}>
              {record.timeIn ? formatTime(record.timeIn.at) : '—'}
            </AppText>
          </View>
          <View style={styles.summaryItem}>
            <AppText style={[styles.summaryLabel, { color: tokens.mutedSoft }]}>
              Time out
            </AppText>
            <AppText style={[styles.summaryValue, { color: tokens.ink }]}>
              {record.timeOut ? formatTime(record.timeOut.at) : '—'}
            </AppText>
          </View>
          <View style={styles.summaryItem}>
            <AppText style={[styles.summaryLabel, { color: tokens.mutedSoft }]}>
              Duty hours
            </AppText>
            <AppText style={[styles.summaryValue, { color: tokens.ink }]}>
              {record.duty?.shift || '—'}
            </AppText>
          </View>
        </View>
      </View>

      <Card>
        <AppText style={[styles.cardTitle, { color: tokens.ink }]}>
          Attendance timeline
        </AppText>
        {!record.timeIn ? (
          <EmptyState
            compact
            icon={CalendarX2}
            title="No attendance submitted"
            description="There is no time in or time out evidence for this duty day."
          />
        ) : (
          <View style={styles.timeline}>
            <TimelineEntry
              label="Time in"
              evidence={record.timeIn}
              emptyText="No time in evidence."
            />
            <TimelineEntry
              label="Time out"
              evidence={record.timeOut}
              emptyText="No time out evidence was submitted for this duty day."
            />
          </View>
        )}
      </Card>

      <Card>
        <AppText style={[styles.cardTitle, { color: tokens.ink, marginBottom: 5 }]}>
          Duty details
        </AppText>
        <View>
          <DetailRow icon={Users} label="RLE group" value={record.duty?.group || 'RLE group'} />
          <DetailRow
            icon={Stethoscope}
            label="Clinical area"
            value={record.duty?.clinicalArea || '—'}
          />
          <DetailRow
            icon={MapPin}
            label="Assigned facility"
            value={record.duty?.facility || '—'}
          />
          <DetailRow icon={Clock3} label="Duty hours" value={record.duty?.shift || '—'} />
        </View>
      </Card>

      {record.note ? <InlineNotice tone="warning">{record.note}</InlineNotice> : null}

      {isOpenSession && todayRecord?.timeIn ? (
        <>
          <Button
            block
            icon={ClipboardList}
            disabled={isWaitingForTimeOut}
            onPress={() => navigation.navigate('Capture', { type: 'time-out' })}
          >
            {isWaitingForTimeOut
              ? timeOutAccess.hasSchedule
                ? `Time out opens at ${timeOutAccess.label} PHT`
                : 'Waiting for time out schedule'
              : 'Continue to time out'}
          </Button>
          <AppText style={[styles.submitHint, { color: tokens.muted }]}>
            {isWaitingForTimeOut
              ? 'Time Out is locked until your scheduled duty end time in Philippine Standard Time.'
              : 'Your scheduled Time Out is now available.'}
          </AppText>
        </>
      ) : null}
    </Screen>
  )
}

const styles = StyleSheet.create({
  hero: {
    padding: 16,
    borderWidth: 1,
    borderRadius: 22,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  heroDateRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  heroDay: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 46,
    height: 46,
    borderRadius: 13,
  },
  heroDayText: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.6,
  },
  heroCopy: {
    flex: 1,
    gap: 2,
  },
  heroTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    letterSpacing: -0.25,
    lineHeight: 18,
  },
  heroSub: {
    fontSize: 10.5,
    lineHeight: 15.2,
  },
  summary: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  summaryItem: {
    flex: 1,
    gap: 1,
  },
  summaryLabel: {
    fontSize: 8.7,
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  summaryValue: {
    fontSize: 11.7,
    fontWeight: '700',
  },
  cardTitle: {
    marginBottom: 12,
    fontSize: 14.7,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  timeline: {
    gap: 0,
  },
  timelineItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
    paddingVertical: 9,
  },
  timelineDot: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 19,
    height: 19,
    marginTop: 1,
    borderWidth: 1,
    borderRadius: 10,
  },
  timelineBody: {
    flex: 1,
    gap: 1,
  },
  timelineTitleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 8,
  },
  timelineTitle: {
    fontSize: 12.2,
    fontWeight: '700',
  },
  timelineTime: {
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
  },
  timelineMeta: {
    fontSize: 10.5,
    lineHeight: 15.2,
  },
  timelineFoot: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 3,
  },
  timelineMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  timelineMetaText: {
    fontSize: 9.3,
  },
  submitHint: {
    fontSize: 10.2,
    lineHeight: 15.5,
    textAlign: 'center',
  },
})
