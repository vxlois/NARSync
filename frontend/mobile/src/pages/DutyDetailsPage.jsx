import { useNavigation } from '@react-navigation/native'
import {
  CalendarDays,
  Clock3,
  MapPin,
  Stethoscope,
  UserCheck,
  Users,
} from 'lucide-react-native'
import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import PageHeader from '../components/PageHeader'
import AppText from '../components/ui/AppText'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import DetailRow from '../components/ui/DetailRow'
import Screen from '../components/ui/Screen'
import Sheet from '../components/ui/Sheet'
import { useApp } from '../contexts/AppContext'
import { useTheme } from '../contexts/ThemeContext'
import { formatDateLong } from '../utils/format'

function initials(name) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
}

export default function DutyDetailsPage() {
  const navigation = useNavigation()
  const { tokens } = useTheme()
  const { student } = useApp()
  const { duty, group } = student
  const [groupOpen, setGroupOpen] = useState(false)
  const groupMembers = group.memberNames ?? []

  return (
    <Screen>
      <PageHeader
        title="Duty assignment"
        eyebrow="RLE placement"
        backTo="Dashboard"
        backLabel="Back to dashboard"
      />

      <View style={[styles.hero, { backgroundColor: tokens.surface, borderColor: tokens.border }]}>
        <View style={styles.heroTop}>
          <View style={[styles.heroIcon, { backgroundColor: tokens.violet050 }]}>
            <Stethoscope size={22} color={tokens.violet700} />
          </View>
          <Badge tone="violet">{group.name}</Badge>
        </View>
        <AppText style={[styles.eyebrow, { color: tokens.violet700, marginTop: 12 }]}>
          {duty.clinicalArea.toUpperCase()}
        </AppText>
        <AppText style={[styles.heroTitle, { color: tokens.ink }]}>{duty.facility}</AppText>
        <View style={styles.heroAddress}>
          <MapPin size={14} color={tokens.muted} style={styles.pin} />
          <AppText style={[styles.heroAddressText, { color: tokens.muted }]}>
            {duty.address}
          </AppText>
        </View>
      </View>

      <Card>
        <AppText style={[styles.cardTitle, { color: tokens.ink }]}>Assignment details</AppText>
        <View>
          <DetailRow
            icon={Users}
            label="RLE group"
            value={group.name}
            sub="Tap to view members"
            onPress={() => setGroupOpen(true)}
          />
          <DetailRow icon={CalendarDays} label="Duty date" value={formatDateLong(duty.date)} />
          <DetailRow
            icon={Clock3}
            label="Duty schedule"
            value={duty.shift}
            sub={`Call time is ${duty.callTime}`}
          />
          <DetailRow icon={UserCheck} label="RLE coordinator" value={duty.coordinator} />
          <DetailRow icon={UserCheck} label="Clinical Instructor" value={duty.preceptor} />
        </View>
      </Card>

      <Card>
        <AppText style={[styles.cardTitle, { color: tokens.ink, marginBottom: 10 }]}>
          Duty reminders
        </AppText>
        <View style={styles.guidelines}>
          {[
            `Arrive at ${duty.facility} by ${duty.callTime} for endorsement.`,
            'Time in and time out using your own photo, verified against your registered facial data.',
            'Review the timestamp and location before confirming each submission.',
          ].map((item, index) => (
            <View key={item} style={styles.guideline}>
              <View style={[styles.guidelineNum, { backgroundColor: tokens.violet050 }]}>
                <AppText style={[styles.guidelineNumText, { color: tokens.violet700 }]}>
                  {index + 1}
                </AppText>
              </View>
              <AppText style={[styles.guidelineText, { color: tokens.muted }]}>
                {item}
              </AppText>
            </View>
          ))}
        </View>
      </Card>

      <Button
        variant="secondary"
        block
        icon={Clock3}
        onPress={() => navigation.navigate('AttendanceHub')}
      >
        Open Today&apos;s Attendance
      </Button>

      <Sheet
        open={groupOpen}
        onClose={() => setGroupOpen(false)}
        title="Group members"
        icon={Users}
        tone="violet"
      >
        <View style={styles.members}>
          {groupMembers.map((member) => (
            <View
              key={member}
              style={[styles.member, { borderTopColor: tokens.border }]}
            >
              <View style={[styles.memberAvatar, { backgroundColor: tokens.violet050 }]}>
                <AppText style={[styles.memberInitials, { color: tokens.violet700 }]}>
                  {initials(member)}
                </AppText>
              </View>
              <AppText style={[styles.memberName, { color: tokens.ink }]}>
                {member}
                {member === student.name ? ' (You)' : ''}
              </AppText>
            </View>
          ))}
        </View>
      </Sheet>
    </Screen>
  )
}

const styles = StyleSheet.create({
  hero: {
    padding: 18,
    borderWidth: 1,
    borderRadius: 26,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  heroIcon: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 44,
    height: 44,
    borderRadius: 14,
  },
  eyebrow: {
    fontSize: 10.2,
    fontWeight: '700',
    letterSpacing: 0.9,
  },
  heroTitle: {
    marginTop: 13,
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.5,
    lineHeight: 22,
  },
  heroAddress: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 5,
    marginTop: 4,
  },
  pin: {
    marginTop: 1,
  },
  heroAddressText: {
    flex: 1,
    fontSize: 11.4,
    lineHeight: 17.1,
  },
  cardTitle: {
    marginBottom: 6,
    fontSize: 14.7,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  guidelines: {
    gap: 10,
  },
  guideline: {
    flexDirection: 'row',
    gap: 9,
  },
  guidelineNum: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 19,
    height: 19,
    marginTop: 1,
    borderRadius: 10,
  },
  guidelineNumText: {
    fontSize: 9,
    fontWeight: '800',
  },
  guidelineText: {
    flex: 1,
    fontSize: 11.4,
    lineHeight: 17.1,
  },
  members: {
    gap: 0,
  },
  member: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 9,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  memberAvatar: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 36,
    height: 36,
    borderRadius: 12,
  },
  memberInitials: {
    fontSize: 11,
    fontWeight: '800',
  },
  memberName: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '600',
  },
})
