import { StyleSheet } from 'react-native'
import { useTheme } from '../contexts/ThemeContext'
import AppText from './ui/AppText'

export default function AttendanceProgress({ current = 1, total = 2 }) {
  const { tokens } = useTheme()
  return (
    <AppText
      accessibilityLabel={`Attendance progress. Step ${current} of ${total}.`}
      style={[styles.text, { color: tokens.muted }]}
    >
      Step {current} of {total}
    </AppText>
  )
}

const styles = StyleSheet.create({
  text: {
    fontSize: 10.9,
    fontWeight: '700',
    letterSpacing: 0.1,
  },
})
