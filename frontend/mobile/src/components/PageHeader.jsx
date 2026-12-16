import { ArrowLeft } from 'lucide-react-native'
import { useNavigation } from '@react-navigation/native'
import { Pressable, StyleSheet, View } from 'react-native'
import { useTheme } from '../contexts/ThemeContext'
import AppText from './ui/AppText'

export default function PageHeader({
  title,
  subtitle,
  eyebrow,
  right,
  backLabel = 'Go back',
  backTo,
}) {
  const navigation = useNavigation()
  const { tokens } = useTheme()

  const handleBack = () => {
    if (backTo) {
      navigation.navigate(backTo)
      return
    }
    navigation.goBack()
  }

  return (
    <View style={styles.header}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={backLabel}
        onPress={handleBack}
        style={({ pressed }) => [
          styles.iconButton,
          {
            backgroundColor: pressed ? tokens.surfaceMuted : tokens.surface,
            borderColor: tokens.border,
          },
        ]}
      >
        <ArrowLeft size={20} color={tokens.ink} />
      </Pressable>
      <View style={styles.text}>
        {eyebrow ? (
          <AppText style={[styles.eyebrow, { color: tokens.muted }]}>
            {eyebrow}
          </AppText>
        ) : null}
        <AppText
          numberOfLines={2}
          style={[styles.title, { color: tokens.ink }]}
        >
          {title}
        </AppText>
        {subtitle ? (
          <AppText style={[styles.subtitle, { color: tokens.muted }]}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {right ? <View style={styles.right}>{right}</View> : null}
    </View>
  )
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    minHeight: 44,
  },
  iconButton: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 48,
    height: 48,
    flexShrink: 0,
    borderWidth: 1,
    borderRadius: 14,
  },
  text: {
    flex: 1,
    minWidth: 0,
    flexShrink: 1,
  },
  eyebrow: {
    marginBottom: 1,
    fontSize: 9.9,
    fontWeight: '700',
    letterSpacing: 0.75,
    textTransform: 'uppercase',
  },
  title: {
    fontSize: 18.6,
    fontWeight: '750',
    letterSpacing: -0.4,
    lineHeight: 23,
  },
  subtitle: {
    marginTop: 2,
    fontSize: 12.5,
    lineHeight: 17.5,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
})
