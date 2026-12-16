import { useNavigation } from '@react-navigation/native'
import { ChevronRight, ClipboardList, History, LogOut, Settings } from 'lucide-react-native'
import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import FaceStatusCard from '../components/FaceStatusCard'
import SignOutSheet from '../components/SignOutSheet'
import AppText from '../components/ui/AppText'
import Button from '../components/ui/Button'
import Screen from '../components/ui/Screen'
import { useApp } from '../contexts/AppContext'
import { useTheme } from '../contexts/ThemeContext'

function ProfileLink({ icon: Icon, title, subtitle, onPress }) {
  const { tokens } = useTheme()
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.link,
        { borderTopColor: tokens.border },
        pressed && { backgroundColor: tokens.surfaceMuted },
      ]}
    >
      <View style={[styles.linkIcon, { backgroundColor: tokens.surfaceMuted }]}>
        <Icon size={17} color={tokens.violet700} />
      </View>
      <View style={styles.linkText}>
        <AppText style={[styles.linkTitle, { color: tokens.ink }]}>{title}</AppText>
        <AppText style={[styles.linkSub, { color: tokens.muted }]}>{subtitle}</AppText>
      </View>
      <ChevronRight size={17} color={tokens.mutedSoft} />
    </Pressable>
  )
}

export default function ProfilePage() {
  const navigation = useNavigation()
  const { tokens } = useTheme()
  const { student } = useApp()
  const [signOutOpen, setSignOutOpen] = useState(false)

  return (
    <Screen>
      <View style={styles.header}>
        <View style={styles.headerCopy}>
          <AppText style={[styles.headerTitle, { color: tokens.ink }]}>Profile</AppText>
          <AppText style={[styles.headerSub, { color: tokens.muted }]}>
            Your student and RLE assignment details.
          </AppText>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open settings"
          onPress={() => navigation.navigate('Settings')}
          style={({ pressed }) => [
            styles.iconButton,
            {
              borderColor: tokens.border,
              backgroundColor: pressed ? tokens.surfaceMuted : tokens.surface,
            },
          ]}
        >
          <Settings size={19} color={tokens.ink} />
        </Pressable>
      </View>

      <View style={[styles.profileCard, { backgroundColor: tokens.surface, borderColor: tokens.border }]}>
        <View style={[styles.avatar, { backgroundColor: tokens.violet050, borderColor: tokens.border }]}>
          <AppText style={[styles.avatarText, { color: tokens.violetInk }]}>
            {student.initials}
          </AppText>
        </View>
        <AppText style={[styles.name, { color: tokens.ink }]}>{student.name}</AppText>

        <View style={styles.details}>
          <AppText style={[styles.email, { color: tokens.violet700 }]}>
            {student.email}
          </AppText>
          <AppText style={[styles.detail, { color: tokens.muted }]}>{student.program}</AppText>
          <AppText style={[styles.detail, { color: tokens.muted }]}>
            {student.yearLevel} - {student.block}
          </AppText>
          <View style={[styles.groupChip, { backgroundColor: tokens.violet050 }]}>
            <AppText style={[styles.groupText, { color: tokens.violetInk }]}>
              {student.group.name}
            </AppText>
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <AppText style={[styles.sectionTitle, { color: tokens.mutedSoft }]}>
          IDENTITY &amp; ASSIGNMENT
        </AppText>
        <FaceStatusCard />
        <View style={[styles.links, { backgroundColor: tokens.surface, borderColor: tokens.border }]}>
          <ProfileLink
            icon={ClipboardList}
            title="RLE duty assignment"
            subtitle={`${student.group.name} · ${student.duty.facility}`}
            onPress={() => navigation.navigate('DutyDetails')}
          />
          <ProfileLink
            icon={History}
            title="Attendance history"
            subtitle="Review submitted records"
            onPress={() => navigation.navigate('History')}
          />
          <ProfileLink
            icon={Settings}
            title="Settings"
            subtitle="Attendance preferences"
            onPress={() => navigation.navigate('Settings')}
          />
        </View>
      </View>

      <View style={styles.signout}>
        <Button
          variant="outline"
          block
          icon={LogOut}
          onPress={() => setSignOutOpen(true)}
        >
          Sign out
        </Button>
      </View>

      <SignOutSheet
        open={signOutOpen}
        onClose={() => setSignOutOpen(false)}
      />
    </Screen>
  )
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    paddingTop: 4,
  },
  headerCopy: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 22.7,
    fontWeight: '750',
    letterSpacing: -0.9,
  },
  headerSub: {
    marginTop: 3,
    fontSize: 12.2,
  },
  iconButton: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 48,
    height: 48,
    borderWidth: 1,
    borderRadius: 14,
  },
  profileCard: {
    alignItems: 'center',
    paddingVertical: 20,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderRadius: 24,
  },
  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 76,
    height: 76,
    borderWidth: 1,
    borderRadius: 38,
  },
  avatarText: {
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  name: {
    marginTop: 10,
    fontSize: 17.4,
    fontWeight: '750',
    letterSpacing: -0.4,
    textAlign: 'center',
  },
  details: {
    alignItems: 'center',
    gap: 2,
    marginTop: 8,
  },
  email: {
    fontSize: 11.1,
    fontWeight: '700',
  },
  detail: {
    fontSize: 11.1,
  },
  groupChip: {
    marginTop: 6,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 999,
  },
  groupText: {
    fontSize: 10.2,
    fontWeight: '750',
  },
  section: {
    gap: 10,
  },
  sectionTitle: {
    fontSize: 9.9,
    fontWeight: '750',
    letterSpacing: 0.8,
  },
  links: {
    overflow: 'hidden',
    borderWidth: 1,
    borderRadius: 18,
  },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 11,
    paddingHorizontal: 13,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  linkIcon: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 34,
    height: 34,
    borderRadius: 10,
  },
  linkText: {
    flex: 1,
    gap: 1,
  },
  linkTitle: {
    fontSize: 12.3,
    fontWeight: '750',
  },
  linkSub: {
    fontSize: 10.2,
  },
  signout: {
    marginTop: 'auto',
  },
})
