import {
  BellRing,
  ChevronRight,
  Info,
  LogOut,
  Moon,
  Navigation,
  RotateCcw,
  Smartphone,
  Sun,
} from 'lucide-react-native'
import { useState } from 'react'
import { Pressable, StyleSheet, Switch, View } from 'react-native'
import { NarsyncIconDark, NarsyncIconLight } from '../assets/NarsyncLogos'
import PageHeader from '../components/PageHeader'
import SignOutSheet from '../components/SignOutSheet'
import AppText from '../components/ui/AppText'
import Screen from '../components/ui/Screen'
import { ConfirmSheet } from '../components/ui/Sheet'
import { useApp } from '../contexts/AppContext'
import { useTheme } from '../contexts/ThemeContext'
import { useToast } from '../contexts/ToastContext'

function ToggleRow({ icon: Icon, title, description, checked, onValueChange }) {
  const { tokens } = useTheme()
  return (
    <View style={[styles.row, { borderTopColor: tokens.border }]}>
      <View style={[styles.rowIcon, { backgroundColor: tokens.surfaceMuted }]}>
        <Icon size={17} color={tokens.violet700} />
      </View>
      <View style={styles.rowText}>
        <AppText style={[styles.rowTitle, { color: tokens.ink }]}>{title}</AppText>
        <AppText style={[styles.rowSub, { color: tokens.muted }]}>{description}</AppText>
      </View>
      <Switch
        accessibilityRole="switch"
        accessibilityLabel={title}
        value={checked}
        onValueChange={onValueChange}
        trackColor={{ false: tokens.switchOff, true: tokens.violet900 }}
        thumbColor="#FFFFFF"
        ios_backgroundColor={tokens.switchOff}
      />
    </View>
  )
}

function ActionRow({ icon: Icon, title, description, onPress, danger = false }) {
  const { tokens } = useTheme()
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        { borderTopColor: tokens.border },
        pressed && { backgroundColor: tokens.surfaceMuted },
      ]}
    >
      <View style={[styles.rowIcon, { backgroundColor: danger ? tokens.dangerBg : tokens.surfaceMuted }]}>
        <Icon size={17} color={danger ? tokens.danger : tokens.violet700} />
      </View>
      <View style={styles.rowText}>
        <AppText style={[styles.rowTitle, { color: danger ? tokens.danger : tokens.ink }]}>
          {title}
        </AppText>
        <AppText style={[styles.rowSub, { color: tokens.muted }]}>{description}</AppText>
      </View>
      <ChevronRight size={17} color={tokens.mutedSoft} />
    </Pressable>
  )
}

export default function SettingsPage() {
  const { tokens, isDark, toggleTheme } = useTheme()
  const { toast } = useToast()
  const { settings, updateSetting, resetSampleData } = useApp()
  const [resetOpen, setResetOpen] = useState(false)
  const [signOutOpen, setSignOutOpen] = useState(false)

  const handleReset = async () => {
    setResetOpen(false)
    try {
      await resetSampleData()
      toast('Local data reset to the starting state.', 'success')
    } catch {
      toast('Some local data could not be cleared. Please try again.', 'warning')
    }
  }

  return (
    <Screen>
      <PageHeader
        title="Settings"
        eyebrow="Preferences"
        backTo="Profile"
        backLabel="Back to profile"
      />

      <View style={styles.group}>
        <AppText style={[styles.groupTitle, { color: tokens.mutedSoft }]}>APPEARANCE</AppText>
        <View style={[styles.card, { backgroundColor: tokens.surface, borderColor: tokens.border }]}>
          <ToggleRow
            icon={isDark ? Moon : Sun}
            title="Dark mode"
            description="Use a darker color palette across the app."
            checked={isDark}
            onValueChange={() => toggleTheme()}
          />
        </View>
      </View>

      <View style={styles.group}>
        <AppText style={[styles.groupTitle, { color: tokens.mutedSoft }]}>ATTENDANCE</AppText>
        <View style={[styles.card, { backgroundColor: tokens.surface, borderColor: tokens.border }]}>
          <ToggleRow
            icon={BellRing}
            title="Attendance reminders"
            description="Show reminder prompts around your duty schedule."
            checked={settings.reminders}
            onValueChange={(value) => updateSetting('reminders', value)}
          />
          <ToggleRow
            icon={Navigation}
            title="Location review reminder"
            description="Prompt me to check the location before submitting."
            checked={settings.locationReminder}
            onValueChange={(value) => updateSetting('locationReminder', value)}
          />
          <ToggleRow
            icon={Smartphone}
            title="Haptic feedback"
            description="Use subtle vibration cues where supported."
            checked={settings.haptics}
            onValueChange={(value) => updateSetting('haptics', value)}
          />
        </View>
      </View>

      <View style={styles.group}>
        <AppText style={[styles.groupTitle, { color: tokens.mutedSoft }]}>DATA</AppText>
        <View style={[styles.card, { backgroundColor: tokens.surface, borderColor: tokens.border }]}>
          <ActionRow
            icon={RotateCcw}
            title="Reset Data"
            description="Clear attendance records, local photos, preferences, and facial registration from this device. You will need to register your face again."
            onPress={() => setResetOpen(true)}
            danger
          />
          <ActionRow
            icon={LogOut}
            title="Sign out"
            description="Return to the sign-in screen."
            onPress={() => setSignOutOpen(true)}
          />
        </View>
      </View>

      <View style={styles.group}>
        <AppText style={[styles.groupTitle, { color: tokens.mutedSoft }]}>ABOUT</AppText>
        <View style={[styles.about, { backgroundColor: tokens.surface, borderColor: tokens.border }]}>
          <View style={styles.aboutTop}>
            {isDark ? (
              <NarsyncIconDark width={42} height={42} />
            ) : (
              <NarsyncIconLight width={42} height={42} />
            )}
            <View style={styles.aboutCopy}>
              <AppText style={[styles.aboutTitle, { color: tokens.ink }]}>
                NARSync student app
              </AppText>
              <AppText style={[styles.aboutSub, { color: tokens.muted }]}>
                RLE attendance monitoring
              </AppText>
            </View>
            <Info size={17} color={tokens.mutedSoft} />
          </View>
          <View style={[styles.version, { borderTopColor: tokens.border }]}>
            <AppText style={[styles.versionText, { color: tokens.mutedSoft }]}>
              Version 0.1.0
            </AppText>
          </View>
        </View>
      </View>

      <ConfirmSheet
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={handleReset}
        title="Reset all data?"
        description="This clears attendance records, local attendance photos, preferences, and your facial registration from this device. Time In and Time Out will stay locked until you register your face again. Your sign-in remains active."
        confirmLabel="Reset Data"
        tone="danger"
        icon={RotateCcw}
      />

      <SignOutSheet
        open={signOutOpen}
        onClose={() => setSignOutOpen(false)}
      />
    </Screen>
  )
}

const styles = StyleSheet.create({
  group: {
    gap: 8,
  },
  groupTitle: {
    fontSize: 9.9,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  card: {
    overflow: 'hidden',
    borderWidth: 1,
    borderRadius: 18,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 12,
    paddingHorizontal: 13,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  rowIcon: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 34,
    height: 34,
    borderRadius: 10,
  },
  rowText: {
    flex: 1,
    gap: 1,
  },
  rowTitle: {
    fontSize: 12.3,
    fontWeight: '700',
  },
  rowSub: {
    fontSize: 10.2,
    lineHeight: 14.8,
  },
  about: {
    padding: 15,
    borderWidth: 1,
    borderRadius: 20,
  },
  aboutTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  aboutCopy: {
    flex: 1,
    gap: 2,
  },
  aboutTitle: {
    fontSize: 13.2,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  aboutSub: {
    fontSize: 10.2,
  },
  version: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  versionText: {
    fontSize: 9.9,
    fontWeight: '600',
  },
})
