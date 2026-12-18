import { useNavigation } from '@react-navigation/native'
import { Activity, Bell, ChevronRight, Flag, LogIn, LogOut } from 'lucide-react-native'
import { useMemo } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import DutyCard from '../components/DutyCard'
import AppText from '../components/ui/AppText'
import Badge from '../components/ui/Badge'
import EmptyState from '../components/ui/EmptyState'
import Screen from '../components/ui/Screen'
import { useApp } from '../contexts/AppContext'
import { useTheme } from '../contexts/ThemeContext'
import { statusMeta } from '../utils/attendance'
import {
  firstName,
  formatMonthDay,
  formatShortDate,
  formatTime,
  greeting,
  philippinesDateKey,
} from '../utils/format'

function isFlagged(record) {
  return record?.flag?.status === 'Open'
}

function getLogStatus(record) {
  if (isFlagged(record)) {
    return { label: 'Flagged for review', tone: 'warning' }
  }
  return statusMeta(record)
}

function formatActivityDate(dateKey) {
  if (dateKey === philippinesDateKey()) {
    return `Today, ${formatMonthDay(dateKey)}`
  }
  return formatShortDate(dateKey)
}

function buildAttendanceLogs(records) {
  const logs = []

  records.forEach((record) => {
    const status = getLogStatus(record)
    if (record.timeIn?.at) {
      logs.push({
        id: `${record.id}-in`,
        recordId: record.id,
        type: 'in',
        at: record.timeIn.at,
        title: `Timed in ${formatTime(record.timeIn.at)}`,
        date: formatActivityDate(record.date),
        status,
      })
    }
    if (record.timeOut?.at) {
      logs.push({
        id: `${record.id}-out`,
        recordId: record.id,
        type: 'out',
        at: record.timeOut.at,
        title: `Timed out ${formatTime(record.timeOut.at)}`,
        date: formatActivityDate(record.date),
        status,
      })
    }
  })

  return logs.sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, 2)
}

export default function DashboardPage() {
  const navigation = useNavigation()
  const { tokens } = useTheme()
  const { student, todayRecord, records, settings } = useApp()

  const notifications = useMemo(() => {
    const items = []

    if (!todayRecord?.timeIn && settings.reminders) {
      items.push({
        id: 'call-time',
        icon: Bell,
        tone: 'violet',
        title: `Call time ${student.duty.callTime}`,
        description: 'Be at the ward before time in.',
        unread: true,
      })
    }

    const flaggedRecord = records.find((record) => isFlagged(record))
    if (flaggedRecord) {
      items.push({
        id: `flag-${flaggedRecord.id}`,
        icon: Flag,
        tone: 'warning',
        title: 'Attendance flagged',
        description: flaggedRecord.flag?.reason || 'Verification needed',
        recordId: flaggedRecord.id,
      })
    }

    return items
  }, [records, settings.reminders, student.duty.callTime, todayRecord])

  const activityLogs = useMemo(() => buildAttendanceLogs(records), [records])

  const notificationTones = {
    violet: { backgroundColor: tokens.violet050, color: tokens.violet700 },
    success: { backgroundColor: tokens.successBg, color: tokens.success },
    warning: { backgroundColor: tokens.warningBg, color: tokens.warning },
    neutral: { backgroundColor: tokens.surfaceMuted, color: tokens.muted },
  }

  return (
    <Screen>
      <View style={styles.head}>
        <View style={styles.headCopy}>
          <AppText style={[styles.eyebrow, { color: tokens.violet700 }]}>
            {greeting().toUpperCase()}
          </AppText>
          <AppText style={[styles.headTitle, { color: tokens.ink }]}>
            {firstName(student.name).toUpperCase()}
          </AppText>
          <AppText style={[styles.headSub, { color: tokens.muted }]}>
            {student.section}
          </AppText>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open student profile"
          onPress={() => navigation.navigate('Profile')}
          style={({ pressed }) => [
            styles.avatar,
            {
              borderColor: pressed ? tokens.violet200 : tokens.border,
              backgroundColor: tokens.violet050,
            },
          ]}
        >
          <AppText style={[styles.avatarText, { color: tokens.violetInk }]}>
            {student.initials}
          </AppText>
        </Pressable>
      </View>

      <DutyCard />

      {notifications.length > 0 ? (
        <View style={styles.section}>
          <View style={styles.sectionHead}>
            <View style={styles.sectionTitleRow}>
              <AppText style={[styles.sectionTitle, { color: tokens.ink }]}>
                Notifications
              </AppText>
              <View style={[styles.count, { backgroundColor: tokens.violet600 }]}>
                <AppText style={styles.countText}>{notifications.length}</AppText>
              </View>
            </View>
          </View>

          <View style={[styles.list, { borderColor: tokens.border, backgroundColor: tokens.surface }]}>
            {notifications.map((notification, index) => {
              const Icon = notification.icon
              const tone = notificationTones[notification.tone] || notificationTones.neutral
              const content = (
                <>
                  <View style={[styles.notificationIcon, { backgroundColor: tone.backgroundColor }]}>
                    <Icon size={17} color={tone.color} />
                  </View>
                  <View style={styles.notificationBody}>
                    <AppText style={[styles.notificationTitle, { color: tokens.ink }]}>
                      {notification.title}
                    </AppText>
                    <AppText style={[styles.notificationDescription, { color: tokens.muted }]}>
                      {notification.description}
                    </AppText>
                  </View>
                  {notification.unread ? (
                    <View style={[styles.unread, { backgroundColor: tokens.violet600 }]} />
                  ) : null}
                  {notification.recordId ? (
                    <ChevronRight
                      size={16}
                      color={tokens.mutedSoft}
                      style={styles.notificationChevron}
                    />
                  ) : null}
                </>
              )

              return notification.recordId ? (
                <Pressable
                  key={notification.id}
                  accessibilityRole="button"
                  onPress={() =>
                    navigation.navigate('RecordDetails', { recordId: notification.recordId })
                  }
                  style={({ pressed }) => [
                    styles.notification,
                    index > 0 && { borderTopWidth: 1, borderTopColor: tokens.border },
                    pressed && { backgroundColor: tokens.surfaceMuted },
                  ]}
                >
                  {content}
                </Pressable>
              ) : (
                <View
                  key={notification.id}
                  style={[
                    styles.notification,
                    index > 0 && { borderTopWidth: 1, borderTopColor: tokens.border },
                  ]}
                >
                  {content}
                </View>
              )
            })}
          </View>
        </View>
      ) : null}

      <View style={styles.section}>
        <View style={styles.sectionHead}>
          <AppText style={[styles.sectionTitle, { color: tokens.ink }]}>
            Recent activity
          </AppText>
          {activityLogs.length > 0 ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => navigation.navigate('History')}
              style={styles.sectionLink}
            >
              <AppText style={[styles.sectionLinkText, { color: tokens.violet700 }]}>
                View all
              </AppText>
              <ChevronRight size={14} color={tokens.violet700} />
            </Pressable>
          ) : null}
        </View>

        {activityLogs.length > 0 ? (
          <View style={[styles.list, { borderColor: tokens.border, backgroundColor: tokens.surface }]}>
            {activityLogs.map((log, index) => {
              const Icon = log.type === 'in' ? LogIn : LogOut
              return (
                <Pressable
                  key={log.id}
                  accessibilityRole="button"
                  onPress={() =>
                    navigation.navigate('RecordDetails', { recordId: log.recordId })
                  }
                  style={({ pressed }) => [
                    styles.activity,
                    index > 0 && { borderTopWidth: 1, borderTopColor: tokens.border },
                    pressed && { backgroundColor: tokens.surfaceMuted },
                  ]}
                >
                  <View style={[styles.activityIcon, { backgroundColor: tokens.violet050 }]}>
                    <Icon size={19} color={tokens.violet700} />
                  </View>
                  <View style={styles.activityBody}>
                    <AppText style={[styles.activityTitle, { color: tokens.ink }]}>
                      {log.title}
                    </AppText>
                    <AppText style={[styles.activitySub, { color: tokens.muted }]}>
                      {log.date}
                    </AppText>
                  </View>
                  <View style={styles.activityEnd}>
                    <Badge tone={log.status.tone}>{log.status.label}</Badge>
                    <ChevronRight size={17} color={tokens.mutedSoft} />
                  </View>
                </Pressable>
              )
            })}
          </View>
        ) : (
          <EmptyState
            compact
            icon={Activity}
            title="No recent activity"
            description="Your latest attendance submission will appear here after you time in."
          />
        )}
      </View>
    </Screen>
  )
}

const styles = StyleSheet.create({
  head: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    paddingTop: 4,
  },
  headCopy: {
    flex: 1,
    minWidth: 0,
  },
  eyebrow: {
    fontSize: 10.2,
    fontWeight: '700',
    letterSpacing: 0.9,
  },
  headTitle: {
    marginTop: 2,
    fontSize: 18.6,
    fontWeight: '700',
    letterSpacing: -0.65,
    lineHeight: 22.3,
  },
  headSub: {
    marginTop: 3,
    fontSize: 10.7,
  },
  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 43,
    height: 43,
    borderWidth: 1,
    borderRadius: 22,
  },
  avatarText: {
    fontSize: 11.3,
    fontWeight: '800',
    letterSpacing: 0.1,
  },
  section: {
    gap: 11,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  sectionTitle: {
    fontSize: 14.7,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  count: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 20,
    height: 20,
    paddingHorizontal: 6,
    borderRadius: 999,
  },
  countText: {
    color: '#FFFFFF',
    fontSize: 9.6,
    fontWeight: '700',
  },
  list: {
    overflow: 'hidden',
    borderWidth: 1,
    borderRadius: 18,
  },
  notification: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
    paddingVertical: 13,
    paddingHorizontal: 14,
  },
  notificationIcon: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 36,
    height: 36,
    borderRadius: 12,
  },
  notificationBody: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  notificationTitle: {
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 16.8,
  },
  notificationDescription: {
    fontSize: 10.5,
    lineHeight: 15.8,
  },
  notificationChevron: {
    marginTop: 9,
  },
  unread: {
    width: 8,
    height: 8,
    marginTop: 14,
    borderRadius: 4,
  },
  sectionLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  sectionLinkText: {
    fontSize: 11.7,
    fontWeight: '700',
  },
  activity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 13,
  },
  activityIcon: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 42,
    height: 42,
    borderRadius: 14,
  },
  activityBody: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  activityTitle: {
    fontSize: 12.6,
    fontWeight: '700',
  },
  activitySub: {
    fontSize: 10.2,
  },
  activityEnd: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
})
