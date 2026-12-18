import { useNavigation } from '@react-navigation/native'
import { Check, ChevronRight, ScanFace } from 'lucide-react-native'
import { Pressable, StyleSheet, View } from 'react-native'
import AttendanceActions from '../components/AttendanceActions'
import RecordCard from '../components/RecordCard'
import AppText from '../components/ui/AppText'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import Screen from '../components/ui/Screen'
import { useApp } from '../contexts/AppContext'
import { useTheme } from '../contexts/ThemeContext'
import {
  getAttendanceSnapshot,
  getTimeInAccess,
  TIME_IN_EARLY_MINUTES,
} from '../utils/attendance'

const STEPS = [
  { id: 1, title: 'Register face' },
  { id: 2, title: 'Time in' },
  { id: 3, title: 'Time out' },
]

function StepMarker({ step, state }) {
  const { tokens } = useTheme()
  const done = state === 'is-done'
  return (
    <View
      style={[
        styles.marker,
        {
          backgroundColor: done
            ? tokens.violet900
            : state === 'is-current'
              ? tokens.violet050
              : tokens.surfaceMuted,
          borderColor: done
            ? tokens.violet900
            : state === 'is-current'
              ? tokens.violet200
              : tokens.border,
        },
      ]}
    >
      {done ? (
        <Check size={11} strokeWidth={3} color="#FFFFFF" />
      ) : (
        <AppText
          style={[
            styles.markerText,
            {
              color:
                state === 'is-current' ? tokens.violet700 : tokens.mutedSoft,
            },
          ]}
        >
          {step}
        </AppText>
      )}
    </View>
  )
}

export default function AttendanceHubPage() {
  const navigation = useNavigation()
  const { tokens } = useTheme()
  const { student, records, faceCompleted, getTodayRecord, settings } = useApp()
  const assignedGroup =
    student.groups.find((group) => group.id === student.group.id) ?? student.groups[0]
  const sessionRecord = getTodayRecord(assignedGroup.id)
  const groupRecords = records.filter(
    (record) => (record.groupId || student.group.id) === assignedGroup.id,
  )

  const hasValidSchedule = Boolean(assignedGroup.session.valid)
  const canSubmit = hasValidSchedule && faceCompleted

  const timeInAccess = getTimeInAccess(assignedGroup, undefined, {
    bypassSchedule: Boolean(settings.localTestMode),
  })
  const hasTimedIn = Boolean(sessionRecord?.timeIn)
  const hasTimedOut = Boolean(sessionRecord?.timeOut)
  const status = hasValidSchedule
    ? getAttendanceSnapshot(sessionRecord)
    : { label: 'Schedule not ready', tone: 'neutral' }

  const stepState = {
    1: faceCompleted ? 'is-done' : 'is-current',
    2: hasTimedIn ? 'is-done' : faceCompleted ? 'is-current' : '',
    3: hasTimedOut ? 'is-done' : hasTimedIn ? 'is-current' : '',
  }

  const stepMeta = {
    1: 'Required once',
    2: hasValidSchedule
      ? timeInAccess.bypassed || timeInAccess.isOpen
        ? 'Available now'
        : `Opens ${timeInAccess.label}, ${TIME_IN_EARLY_MINUTES} minutes before duty`
      : 'Waiting for your duty schedule',
    3: hasTimedOut
      ? 'Time out recorded'
      : hasTimedIn
        ? 'Available now'
        : 'Available after you time in',
  }

  return (
    <Screen>
      <View style={styles.header}>
        <AppText style={[styles.headerTitle, { color: tokens.ink }]}>Attendance</AppText>
        <Badge tone={status.tone} dot>
          {status.label}
        </Badge>
      </View>

      {!faceCompleted ? (
        <View style={[styles.register, { backgroundColor: tokens.surface, borderColor: tokens.border }]}>
          <View style={[styles.registerIcon, { backgroundColor: tokens.violet050 }]}>
            <ScanFace size={22} strokeWidth={1.8} color={tokens.violet700} />
          </View>
          <View style={styles.registerCopy}>
            <AppText style={[styles.registerTitle, { color: tokens.ink }]}>
              Register your face to start
            </AppText>
            <AppText style={[styles.registerText, { color: tokens.muted }]}>
              Complete registration to unlock Time In and Time Out.
            </AppText>
          </View>
          <Button block onPress={() => navigation.navigate('FaceRegistration')}>
            Register face
          </Button>
        </View>
      ) : null}

      <View
        accessibilityLabel="Attendance steps"
        style={[styles.steps, { backgroundColor: tokens.surface, borderColor: tokens.border }]}
      >
        {STEPS.map((step, index) => {
          const state = stepState[step.id]
          const current = state === 'is-current'
          return (
            <View key={step.id} style={styles.step}>
              {index < STEPS.length - 1 ? (
                <View style={[styles.connector, { backgroundColor: tokens.border }]} />
              ) : null}
              <StepMarker step={index + 1} state={state} />
              <View style={styles.stepCopy}>
                <AppText style={[styles.stepTitle, { color: tokens.ink }]}>
                  {step.title}
                </AppText>
                <AppText
                  style={[
                    styles.stepText,
                    { color: current ? tokens.violet700 : tokens.muted },
                  ]}
                >
                  {stepMeta[step.id]}
                </AppText>
              </View>
            </View>
          )
        })}
      </View>

      <AttendanceActions
        record={sessionRecord}
        group={assignedGroup}
        canSubmit={canSubmit}
      />

      {groupRecords.length > 0 ? (
        <View style={styles.section}>
          <View style={styles.sectionHead}>
            <AppText style={[styles.sectionTitle, { color: tokens.ink }]}>
              Recent attendance
            </AppText>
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
          </View>
          <View style={styles.records}>
            {groupRecords.slice(0, 3).map((record) => (
              <RecordCard key={record.id} record={record} />
            ))}
          </View>
        </View>
      ) : null}
    </Screen>
  )
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerTitle: {
    fontSize: 21.3,
    fontWeight: '700',
    letterSpacing: -0.85,
  },
  register: {
    alignItems: 'flex-start',
    gap: 11,
    padding: 16,
    borderWidth: 1,
    borderRadius: 20,
  },
  registerIcon: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 44,
    height: 44,
    borderRadius: 14,
  },
  registerCopy: {
    gap: 3,
  },
  registerTitle: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: -0.25,
  },
  registerText: {
    fontSize: 11.4,
    lineHeight: 17.1,
  },
  steps: {
    paddingVertical: 6,
    paddingHorizontal: 15,
    borderWidth: 1,
    borderRadius: 20,
  },
  step: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
    paddingVertical: 12,
  },
  connector: {
    position: 'absolute',
    left: 11,
    top: 40,
    bottom: -8,
    width: 1,
  },
  marker: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 23,
    height: 23,
    borderWidth: 1,
    borderRadius: 12,
  },
  markerText: {
    fontSize: 9.6,
    fontWeight: '800',
  },
  stepCopy: {
    flex: 1,
    gap: 1,
    paddingTop: 1,
  },
  stepTitle: {
    fontSize: 12.6,
    fontWeight: '700',
    letterSpacing: -0.15,
  },
  stepText: {
    fontSize: 10.5,
    lineHeight: 15.2,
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
  sectionTitle: {
    fontSize: 14.7,
    fontWeight: '700',
    letterSpacing: -0.3,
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
  records: {
    gap: 9,
  },
})
