import { useWindowDimensions } from 'react-native'

const BASE_WIDTH = 390
const MIN_SCALE = 1
const MAX_SCALE = 1.12
const MAX_CONTENT_WIDTH = 600

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max)
}

export function round(value) {
  return Math.round(value * 10) / 10
}

/**
 * Layout metrics shared by every screen. Phone layouts keep their original
 * proportions on narrow devices (only gutters/gaps tighten) and scale up
 * gently on large phones and tablets, where content is capped and centered.
 */
export function useResponsive() {
  const { width, height } = useWindowDimensions()
  const isCompact = width < 360
  const isWide = width >= 600
  const scale = clamp(width / BASE_WIDTH, MIN_SCALE, MAX_SCALE)
  const gutter = isCompact ? 16 : isWide ? 28 : 20
  const sectionGap = isCompact ? 14 : isWide ? 22 : 18
  const topPadding = isCompact ? 16 : 20
  const bottomPadding = isCompact ? 26 : 32

  return {
    width,
    height,
    isCompact,
    isWide,
    scale,
    gutter,
    sectionGap,
    topPadding,
    bottomPadding,
    contentMaxWidth: MAX_CONTENT_WIDTH,
  }
}
