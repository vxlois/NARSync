import { useEffect, useState } from 'react'
import { Animated, StyleSheet } from 'react-native'
import { useTheme } from '../../contexts/ThemeContext'

export default function Skeleton({ style }) {
  const { tokens } = useTheme()
  const [opacity] = useState(() => new Animated.Value(1))

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.45,
          duration: 700,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 650,
          useNativeDriver: true,
        }),
      ]),
    )
    animation.start()
    return () => animation.stop()
  }, [opacity])

  return (
    <Animated.View
      style={[
        styles.skeleton,
        { backgroundColor: tokens.skeleton, opacity },
        style,
      ]}
    />
  )
}

const styles = StyleSheet.create({
  skeleton: {
    borderRadius: 8,
  },
})
