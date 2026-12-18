import { useNavigation } from '@react-navigation/native'
import { Lock, LogIn, LogOut } from 'lucide-react-native'
import { useEffect, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { useApp } from '../contexts/AppContext'
import { getTimeInAccess, getTimeOutAccess } from '../utils/attendance'
import AppText from './ui/AppText'

export default function AttendanceActions({ record, group, canSubmit = true }) {
  const navigation = useNavigation()
  const { settings } = useApp()
  const [now, setNow] = useState(() => Date.now())

  const hasTimedIn = Boolean(record?.timeIn)
  const hasTimedOut = Boolean(record?.timeOut)
  const isLocked = !canSubmit
  const bypassSchedule = Boolean(settings.localTestMode)

  const timeInAccess = getTimeInAccess(group, now, { bypassSchedule })
  const timeOutAccess = getTimeOutAccess(group, now, { bypassSchedule })
  const isWaitingForTimeIn =
    !hasTimedIn && timeInAccess.hasSchedule && !timeInAccess.isOpen
  const timeInBlockedBySchedule =
    !hasTimedIn && (!timeInAccess.hasSchedule || isWaitingForTimeIn)
  const isWaitingForTimeOut =
    hasTimedIn && !hasTimedOut && timeOutAccess.hasSchedule && !timeOutAccess.isOpen
  const timeOutBlockedBySchedule =
    hasTimedIn &&
    !hasTimedOut &&
    (!timeOutAccess.hasSchedule || isWaitingForTimeOut)

  useEffect(() => {
    if (!isWaitingForTimeIn && !isWaitingForTimeOut) return undefined
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [isWaitingForTimeIn, isWaitingForTimeOut])

  const timeInDisabled = isLocked || hasTimedIn || timeInBlockedBySchedule
  const timeOutDisabled =
    isLocked || !hasTimedIn || hasTimedOut || timeOutBlockedBySchedule

  const openCapture = (type) => navigation.navigate('Capture', { type, groupId: group?.id })

  return (
    <View accessibilityLabel="Attendance actions" style={styles.dock}>
      <Pressable
        accessibilityRole="button"
        disabled={timeInDisabled}
        onPress={() => openCapture('time-in')}
        style={[styles.dockButton, timeInDisabled && styles.dockDisabled]}
      >
        <AppText
          style={[
            styles.dockLabel,
            timeInDisabled && styles.dockLabelDisabled,
          ]}
        >
          Time In
        </AppText>
        {timeInDisabled ? (
          <Lock size={16} color="#9690A2" />
        ) : (
          <LogIn size={16} color="#FFFFFF" />
        )}
      </Pressable>
      <Pressable
        accessibilityRole="button"
        disabled={timeOutDisabled}
        onPress={() => openCapture('time-out')}
        style={[styles.dockButton, timeOutDisabled && styles.dockDisabled]}
      >
        <AppText
          style={[
            styles.dockLabel,
            timeOutDisabled && styles.dockLabelDisabled,
          ]}
        >
          Time Out
        </AppText>
        {timeOutDisabled ? (
          <Lock size={16} color="#9690A2" />
        ) : (
          <LogOut size={16} color="#FFFFFF" />
        )}
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  dock: {
    flexDirection: 'row',
    gap: 8,
  },
  dockButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    minHeight: 52,
    borderRadius: 15,
    backgroundColor: '#30205C',
  },
  dockDisabled: {
    backgroundColor: '#E7E4EE',
  },
  dockLabel: {
    color: '#FFFFFF',
    fontSize: 13.2,
    fontWeight: '700',
  },
  dockLabelDisabled: {
    color: '#9690A2',
  },
})
