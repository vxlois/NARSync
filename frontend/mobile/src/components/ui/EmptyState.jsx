import { Inbox } from 'lucide-react-native'
import { StyleSheet, View } from 'react-native'
import { useTheme } from '../../contexts/ThemeContext'
import AppText from './AppText'

export default function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  action,
  compact = false,
  style,
}) {
  const { tokens } = useTheme()
  return (
    <View
      style={[
        styles.wrap,
        {
          borderColor: tokens.borderStrong,
          backgroundColor: tokens.surfaceMuted,
        },
        compact && styles.compact,
        style,
      ]}
    >
      <View style={[styles.icon, { backgroundColor: tokens.violet050 }]}>
        <Icon size={24} color={tokens.violet700} />
      </View>
      <AppText style={[styles.title, { color: tokens.ink }]}>{title}</AppText>
      {description ? (
        <AppText style={[styles.description, { color: tokens.muted }]}>
          {description}
        </AppText>
      ) : null}
      {action ? <View style={styles.action}>{action}</View> : null}
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 32,
    paddingHorizontal: 22,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 20,
  },
  compact: {
    paddingVertical: 22,
    paddingHorizontal: 18,
  },
  icon: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 48,
    height: 48,
    borderRadius: 16,
    marginBottom: 2,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.2,
    textAlign: 'center',
  },
  description: {
    maxWidth: 270,
    fontSize: 12.5,
    lineHeight: 19.4,
    textAlign: 'center',
  },
  action: {
    marginTop: 6,
  },
})
