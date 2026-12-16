import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native'
import { useTheme } from '../../contexts/ThemeContext'
import AppText from './AppText'

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  block = false,
  loading = false,
  icon: Icon,
  iconRight: IconRight,
  style,
  textColor,
  iconColor,
  disabled = false,
  ...props
}) {
  const { tokens } = useTheme()
  const isDisabled = loading || disabled
  const basePalette = {
    primary: { backgroundColor: tokens.violet900, color: tokens.white },
    secondary: { backgroundColor: tokens.violet050, color: tokens.violetInk },
    outline: {
      backgroundColor: tokens.surface,
      color: tokens.ink,
      borderColor: tokens.border,
      borderWidth: 1,
    },
    danger: { backgroundColor: tokens.dangerBg, color: tokens.danger },
  }[variant] || { backgroundColor: tokens.violet900, color: tokens.white }
  const palette = {
    ...basePalette,
    color: textColor || basePalette.color,
  }
  const resolvedIconColor = iconColor || palette.color

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading || undefined }}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.base,
        size === 'sm' ? styles.sm : styles.md,
        block && styles.block,
        palette,
        variant === 'primary' && !isDisabled && styles.primaryShadow,
        isDisabled && styles.disabled,
        pressed && !isDisabled && styles.pressed,
        style,
      ]}
      {...props}
    >
      {loading ? (
        <ActivityIndicator size="small" color={palette.color} />
      ) : Icon ? (
        <View style={styles.icon}>
          <Icon size={18} color={resolvedIconColor} />
        </View>
      ) : null}
      <AppText
        style={[
          styles.label,
          size === 'sm' ? styles.labelSm : null,
          { color: palette.color },
        ]}
      >
        {children}
      </AppText>
      {IconRight && !loading ? (
        <View style={styles.icon}>
          <IconRight size={18} color={resolvedIconColor} />
        </View>
      ) : null}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  md: {
    minHeight: 50,
    paddingHorizontal: 18,
    borderRadius: 15,
  },
  sm: {
    minHeight: 48,
    paddingHorizontal: 14,
    borderRadius: 12,
  },
  block: {
    width: '100%',
  },
  label: {
    fontSize: 14.4,
    fontWeight: '750',
    letterSpacing: -0.2,
  },
  labelSm: {
    fontSize: 12.6,
  },
  icon: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryShadow: {
    shadowColor: '#30205C',
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  disabled: {
    opacity: 0.48,
    shadowOpacity: 0,
    elevation: 0,
  },
  pressed: {
    transform: [{ translateY: 1 }],
  },
})
