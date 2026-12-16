import { AlertCircle } from 'lucide-react-native'
import { useState } from 'react'
import { StyleSheet, TextInput, View } from 'react-native'
import { useTheme } from '../../contexts/ThemeContext'
import { fontForWeight } from '../../theme/tokens'
import { round, useResponsive } from '../../theme/responsive'
import AppText from './AppText'

export default function TextField({
  label,
  icon: Icon,
  error,
  right,
  style,
  inputStyle,
  onFocus,
  onBlur,
  ...inputProps
}) {
  const { tokens } = useTheme()
  const { scale } = useResponsive()
  const [focused, setFocused] = useState(false)

  return (
    <View style={[styles.field, style]}>
      {label ? (
        <AppText style={[styles.label, { color: tokens.inkSoft }]}>{label}</AppText>
      ) : null}
      <View
        style={[
          styles.inputWrap,
          {
            borderColor: error ? tokens.danger : focused ? tokens.violet600 : tokens.border,
            backgroundColor: tokens.surface,
          },
          focused && !error && styles.focused,
          focused && error && styles.focusedError,
        ]}
      >
        {Icon ? <Icon size={18} color={tokens.mutedSoft} /> : null}
        <TextInput
          style={[
            styles.input,
            {
              color: tokens.ink,
              fontFamily: fontForWeight(400),
              fontSize: round(14.7 * scale),
            },
            inputStyle,
          ]}
          maxFontSizeMultiplier={1.4}
          placeholderTextColor={tokens.placeholder}
          onFocus={(event) => {
            setFocused(true)
            onFocus?.(event)
          }}
          onBlur={(event) => {
            setFocused(false)
            onBlur?.(event)
          }}
          {...inputProps}
        />
        {right}
      </View>
      {error ? (
        <View style={styles.message}>
          <AlertCircle size={14} color={tokens.danger} />
          <AppText style={[styles.messageText, { color: tokens.danger }]}>
            {error}
          </AppText>
        </View>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  field: {
    gap: 7,
  },
  label: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    minHeight: 50,
    paddingHorizontal: 13,
    borderWidth: 1,
    borderRadius: 14,
  },
  focused: {
    shadowColor: '#6D4AFF',
    shadowOpacity: 0.11,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 0 },
    elevation: 0,
  },
  focusedError: {
    shadowColor: '#B42318',
    shadowOpacity: 0.1,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 0 },
  },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 48,
    paddingVertical: 0,
  },
  message: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 5,
  },
  messageText: {
    flex: 1,
    fontSize: 11.4,
    lineHeight: 16.5,
  },
})
