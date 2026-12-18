import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native'
import { useTheme } from '../contexts/ThemeContext'
import AppText from './ui/AppText'

/**
 * Shared circular shutter used by Facial Registration, Time In, and Time Out so
 * all three camera screens look and behave the same.
 */
export default function FaceShutter({
  onPress,
  disabled = false,
  loading = false,
  label = 'Tap to take photo',
}) {
  const { tokens } = useTheme()
  const isDisabled = disabled || loading

  return (
    <View style={styles.wrap}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Take photo"
        accessibilityState={{ disabled: isDisabled, busy: loading }}
        disabled={isDisabled}
        onPress={onPress}
        style={({ pressed }) => [
          styles.button,
          { borderColor: tokens.white, backgroundColor: '#171221' },
          pressed && !isDisabled && styles.pressed,
          isDisabled && styles.disabled,
        ]}
      >
        <View style={[styles.inner, { backgroundColor: tokens.white }]}>
          {loading ? (
            <ActivityIndicator size="small" color="#171221" />
          ) : null}
        </View>
      </Pressable>
      <AppText style={[styles.label, { color: tokens.muted }]}>{label}</AppText>
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    gap: 8,
    paddingTop: 4,
  },
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 76,
    height: 76,
    borderWidth: 4,
    borderRadius: 38,
    shadowColor: '#171221',
    shadowOpacity: 0.35,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 5,
  },
  pressed: {
    transform: [{ scale: 0.96 }],
  },
  disabled: {
    opacity: 0.45,
  },
  inner: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 58,
    height: 58,
    borderRadius: 29,
  },
  label: {
    fontSize: 12.5,
    fontWeight: '600',
    lineHeight: 17,
    textAlign: 'center',
  },
})
