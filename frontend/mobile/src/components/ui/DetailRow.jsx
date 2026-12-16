import { ChevronRight } from 'lucide-react-native'
import { Pressable, StyleSheet, View } from 'react-native'
import { useTheme } from '../../contexts/ThemeContext'
import AppText from './AppText'

export default function DetailRow({ icon: Icon, label, value, sub, onPress }) {
  const { tokens } = useTheme()
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        { borderTopColor: tokens.border },
        pressed && onPress ? { backgroundColor: tokens.surfaceMuted } : null,
      ]}
    >
      <View style={[styles.icon, { backgroundColor: tokens.surfaceMuted }]}>
        <Icon size={17} color={tokens.violet700} />
      </View>
      <View style={styles.text}>
        <AppText style={[styles.label, { color: tokens.mutedSoft }]}>
          {label.toUpperCase()}
        </AppText>
        <AppText style={[styles.value, { color: tokens.ink }]}>{value}</AppText>
        {sub ? (
          <AppText style={[styles.sub, { color: tokens.muted }]}>{sub}</AppText>
        ) : null}
      </View>
      {onPress ? (
        <ChevronRight size={18} color={tokens.violet700} style={styles.chevron} />
      ) : null}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
    paddingVertical: 11,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  icon: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 34,
    height: 34,
    borderRadius: 10,
  },
  text: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  label: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.54,
  },
  value: {
    fontSize: 12.2,
    fontWeight: '650',
    lineHeight: 17.7,
  },
  sub: {
    fontSize: 10.5,
    lineHeight: 15.2,
  },
  chevron: {
    marginTop: 8,
  },
})
