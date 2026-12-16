import { StyleSheet, View } from 'react-native'
import { useTheme } from '../../contexts/ThemeContext'

export default function Card({ children, style }) {
  const { tokens } = useTheme()
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: tokens.surface, borderColor: tokens.border },
        style,
      ]}
    >
      {children}
    </View>
  )
}

const styles = StyleSheet.create({
  card: {
    padding: 17,
    borderWidth: 1,
    borderRadius: 20,
  },
})
