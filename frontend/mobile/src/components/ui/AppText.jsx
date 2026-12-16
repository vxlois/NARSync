import { StyleSheet, Text as RNText } from 'react-native'
import { fontForWeight } from '../../theme/tokens'
import { round, useResponsive } from '../../theme/responsive'

/**
 * Text wrapper that maps the web stylesheet's numeric font weights onto the
 * bundled Plus Jakarta Sans families. React Native cannot synthesize all of the
 * intermediate weights reliably, so the nearest loaded family is used.
 *
 * Font sizes scale gently with screen width, while the system font-size
 * preference is still honored (capped so fixed-width controls stay readable).
 */
export default function Text({
  style,
  children,
  maxFontSizeMultiplier = 1.4,
  ...props
}) {
  const { scale } = useResponsive()
  const flat = StyleSheet.flatten(style) || {}
  const { fontWeight, fontSize, lineHeight, letterSpacing, ...rest } = flat
  const scaled = {}

  if (typeof fontSize === 'number') scaled.fontSize = round(fontSize * scale)
  if (typeof lineHeight === 'number') scaled.lineHeight = round(lineHeight * scale)
  if (typeof letterSpacing === 'number' && letterSpacing !== 0) {
    scaled.letterSpacing = round(letterSpacing * scale)
  }

  return (
    <RNText
      {...props}
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      style={[rest, scaled, { fontFamily: fontForWeight(fontWeight) }]}
    >
      {children}
    </RNText>
  )
}
