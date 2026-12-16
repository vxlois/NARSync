import {
  AlertTriangle,
  CheckCircle2,
  Info,
  ShieldQuestion,
  X,
} from 'lucide-react-native'
import { Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTheme } from '../../contexts/ThemeContext'
import { useResponsive } from '../../theme/responsive'
import AppText from './AppText'
import Button from './Button'

const ICONS = {
  primary: ShieldQuestion,
  danger: AlertTriangle,
  success: CheckCircle2,
  violet: Info,
}

export default function Sheet({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  icon,
  tone = 'primary',
  dismissible = true,
}) {
  const { tokens } = useTheme()
  const insets = useSafeAreaInsets()
  const { height } = useWindowDimensions()
  const { gutter } = useResponsive()
  const Icon = icon || ICONS[tone] || Info
  const toneStyles = {
    primary: { backgroundColor: tokens.violet050, color: tokens.violet700 },
    violet: { backgroundColor: tokens.violet050, color: tokens.violet700 },
    success: { backgroundColor: tokens.successBg, color: tokens.success },
    danger: { backgroundColor: tokens.dangerBg, color: tokens.danger },
  }[tone]

  return (
    <Modal
      visible={open}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => dismissible && onClose?.()}
    >
      <View style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => dismissible && onClose?.()}
        />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: tokens.surface,
              maxHeight: Math.max(260, height - insets.top - 16),
              paddingBottom: 22 + insets.bottom,
              paddingLeft: Math.max(gutter, insets.left + 12),
              paddingRight: Math.max(gutter, insets.right + 12),
            },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: tokens.borderStrong }]} />
          {dismissible ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close dialog"
              onPress={onClose}
              style={[
                styles.close,
                {
                  backgroundColor: tokens.surfaceMuted,
                  borderColor: tokens.border,
                },
              ]}
            >
              <X size={18} color={tokens.muted} />
            </Pressable>
          ) : null}
          <ScrollView
            bounces={false}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scroll}
          >
            <View style={[styles.icon, toneStyles]}>
              <Icon size={22} color={toneStyles.color} />
            </View>
            <AppText style={[styles.title, { color: tokens.ink }]}>{title}</AppText>
            {description ? (
              <AppText style={[styles.description, { color: tokens.muted }]}>
                {description}
              </AppText>
            ) : null}
            {children ? <View style={styles.content}>{children}</View> : null}
            {footer ? <View style={styles.footer}>{footer}</View> : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
  )
}

export function ConfirmSheet({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  loading = false,
  tone = 'primary',
  icon,
  children,
}) {
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      tone={tone}
      icon={icon}
      dismissible={!loading}
      footer={
        <View style={styles.actions}>
          <Button variant="outline" onPress={onClose} disabled={loading} style={styles.flex}>
            {cancelLabel}
          </Button>
          <Button
            variant={tone === 'danger' ? 'danger' : 'primary'}
            onPress={onConfirm}
            loading={loading}
            style={styles.flexWide}
          >
            {confirmLabel}
          </Button>
        </View>
      }
    >
      {children}
    </Sheet>
  )
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(17,17,17,0.5)',
  },
  sheet: {
    width: '100%',
    maxWidth: 600,
    paddingTop: 10,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
  },
  scroll: {
    paddingBottom: 4,
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 999,
    alignSelf: 'center',
    marginBottom: 16,
  },
  close: {
    position: 'absolute',
    top: 12,
    right: 12,
    zIndex: 2,
    alignItems: 'center',
    justifyContent: 'center',
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
  },
  icon: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 46,
    height: 46,
    marginBottom: 13,
    borderRadius: 15,
  },
  title: {
    paddingRight: 42,
    fontSize: 18.6,
    fontWeight: '750',
    letterSpacing: -0.4,
    lineHeight: 23,
  },
  description: {
    marginTop: 6,
    fontSize: 13.3,
    lineHeight: 21.3,
  },
  content: {
    marginTop: 15,
  },
  footer: {
    marginTop: 20,
  },
  actions: {
    flexDirection: 'row',
    gap: 9,
  },
  flex: {
    flex: 1,
  },
  flexWide: {
    flex: 1.25,
  },
})
