import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react-native'
import { Pressable, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTheme } from '../contexts/ThemeContext'
import { useToast } from '../contexts/ToastContext'
import AppText from './ui/AppText'

const ICONS = {
  default: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  danger: AlertTriangle,
  info: Info,
}

export default function ToastViewport() {
  const { toasts, dismiss } = useToast()
  const { tokens } = useTheme()
  const insets = useSafeAreaInsets()

  const backgrounds = {
    default: tokens.toastDefault,
    success: tokens.toastSuccess,
    warning: tokens.toastWarning,
    danger: tokens.toastDanger,
    info: tokens.toastDefault,
  }

  if (toasts.length === 0) return null

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.viewport,
        {
          top: 12 + insets.top,
          left: 12 + insets.left,
          right: 12 + insets.right,
        },
      ]}
    >
      {toasts.map((toast) => {
        const Icon = ICONS[toast.tone] || Info
        return (
          <View
            key={toast.id}
            accessibilityRole="alert"
            style={[
              styles.toast,
              { backgroundColor: backgrounds[toast.tone] || tokens.toastDefault },
            ]}
          >
            <Icon size={17} color={tokens.white} />
            <AppText style={styles.message}>{toast.message}</AppText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Dismiss notification"
              onPress={() => dismiss(toast.id)}
              style={styles.close}
            >
              <X size={15} color={tokens.white} />
            </Pressable>
          </View>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  viewport: {
    position: 'absolute',
    zIndex: 130,
    gap: 8,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: 14,
    shadowColor: '#111111',
    shadowOpacity: 0.35,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },
  message: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 12.5,
    lineHeight: 18.1,
  },
  close: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 24,
    height: 24,
    marginTop: -2,
    marginRight: -3,
    borderRadius: 7,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
})
