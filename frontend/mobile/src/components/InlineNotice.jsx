import { Info } from 'lucide-react-native'
import { StyleSheet, View } from 'react-native'
import { useTheme } from '../contexts/ThemeContext'
import AppText from './ui/AppText'

export default function InlineNotice({
  children,
  tone = 'default',
  icon: Icon = Info,
  style,
}) {
  const { tokens, isDark } = useTheme()
  const palettes = {
    default: {
      backgroundColor: tokens.violet050,
      borderColor: isDark ? 'rgba(160,140,255,0.24)' : 'rgba(109,74,255,0.14)',
      color: isDark ? '#D9D0FF' : '#443377',
      iconColor: tokens.violet700,
    },
    warning: {
      backgroundColor: tokens.warningBg,
      borderColor: isDark ? tokens.warningBorder : '#F3E0C3',
      color: isDark ? '#F5C579' : '#724500',
      iconColor: tokens.warning,
    },
    success: {
      backgroundColor: tokens.successBg,
      borderColor: isDark ? tokens.successBorder : '#CCEBDD',
      color: isDark ? '#9BE7C0' : '#155F3C',
      iconColor: tokens.success,
    },
    danger: {
      backgroundColor: tokens.dangerBg,
      borderColor: isDark ? '#5A2A2A' : '#F6D5D2',
      color: isDark ? '#FFAAA3' : '#8F1D14',
      iconColor: tokens.danger,
    },
  }
  const palette = palettes[tone] || palettes.default

  return (
    <View
      style={[
        styles.notice,
        {
          backgroundColor: palette.backgroundColor,
          borderColor: palette.borderColor,
        },
        style,
      ]}
    >
      <Icon size={16} color={palette.iconColor} style={styles.icon} />
      <AppText style={[styles.text, { color: palette.color }]}>{children}</AppText>
    </View>
  )
}

const styles = StyleSheet.create({
  notice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    paddingVertical: 12,
    paddingHorizontal: 13,
    borderWidth: 1,
    borderRadius: 14,
  },
  icon: {
    marginTop: 1,
  },
  text: {
    flex: 1,
    fontSize: 12.2,
    lineHeight: 18.9,
  },
})
