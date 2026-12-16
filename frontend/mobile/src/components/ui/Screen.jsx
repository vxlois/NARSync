import { useContext } from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { BottomNavContext } from '../../contexts/BottomNavContext'
import { useTheme } from '../../contexts/ThemeContext'
import { useResponsive } from '../../theme/responsive'

/**
 * Standard scrollable screen matching the web app's `.screen` layout:
 * 20px gutters, 32px bottom padding, and an 18px gap between sections.
 *
 * Safe-area insets are applied here so content always clears the status bar,
 * notch/camera cutout, and gesture navigation bar. On small phones the gutters
 * and gaps tighten slightly; on large phones and tablets the content column is
 * capped and centered.
 */
export default function Screen({
  children,
  style,
  contentContainerStyle,
  scroll = true,
  ...props
}) {
  const { tokens } = useTheme()
  const insets = useSafeAreaInsets()
  const hasBottomNav = useContext(BottomNavContext)
  const {
    gutter,
    sectionGap,
    topPadding,
    bottomPadding,
    contentMaxWidth,
  } = useResponsive()

  const safeAreaStyle = {
    paddingTop: insets.top + topPadding,
    paddingBottom: bottomPadding + (hasBottomNav ? 0 : insets.bottom),
    paddingLeft: Math.max(gutter, insets.left + 12),
    paddingRight: Math.max(gutter, insets.right + 12),
  }
  const layoutStyle = {
    gap: sectionGap,
    maxWidth: contentMaxWidth,
  }

  if (!scroll) {
    return (
      <View style={[styles.screen, { backgroundColor: tokens.bg }, style]}>
        <View style={[styles.inner, styles.innerFill, layoutStyle, contentContainerStyle, safeAreaStyle]}>
          {children}
        </View>
      </View>
    )
  }

  return (
    <ScrollView
      style={[styles.scroll, { backgroundColor: tokens.bg }, style]}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      {...props}
    >
      <View style={[styles.inner, layoutStyle, contentContainerStyle, safeAreaStyle]}>
        {children}
      </View>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
  },
  inner: {
    width: '100%',
    flexGrow: 1,
  },
  innerFill: {
    flex: 1,
    flexGrow: 1,
  },
  screen: {
    flex: 1,
    alignItems: 'center',
  },
})
