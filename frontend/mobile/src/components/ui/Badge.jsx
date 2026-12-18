import { StyleSheet, View } from 'react-native'
import { useTheme } from '../../contexts/ThemeContext'
import AppText from './AppText'

export default function Badge({ children, tone = 'neutral', dot = false, style }) {
  const { tokens } = useTheme()
  const tones = {
    neutral: {
      backgroundColor: tokens.badgeNeutralBg,
      color: tokens.muted,
    },
    violet: { backgroundColor: tokens.violet050, color: tokens.violet700 },
    success: { backgroundColor: tokens.successBg, color: tokens.success },
    warning: { backgroundColor: tokens.warningBg, color: tokens.warning },
    danger: { backgroundColor: tokens.dangerBg, color: tokens.danger },
    light: { backgroundColor: 'rgba(255,255,255,0.22)', color: tokens.white },
  }
  const palette = tones[tone] || tones.neutral

  return (
    <View style={[styles.badge, palette, style]}>
      {dot ? <View style={[styles.dot, { backgroundColor: palette.color }]} /> : null}
      <AppText style={[styles.text, { color: palette.color }]}>{children}</AppText>
    </View>
  )
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 999,
    alignSelf: 'flex-start',
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 3,
  },
  text: {
    fontSize: 10.1,
    fontWeight: '700',
    letterSpacing: 0.45,
    lineHeight: 14,
    textTransform: 'uppercase',
  },
})
