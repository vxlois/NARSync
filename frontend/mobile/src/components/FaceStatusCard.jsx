import { useNavigation } from '@react-navigation/native'
import { ChevronRight, ScanFace } from 'lucide-react-native'
import { Pressable, StyleSheet, View } from 'react-native'
import { useApp } from '../contexts/AppContext'
import { useTheme } from '../contexts/ThemeContext'
import { FACE_VIEWS } from '../services/sampleData'
import AppText from './ui/AppText'
import Badge from './ui/Badge'

export default function FaceStatusCard() {
  const navigation = useNavigation()
  const { tokens } = useTheme()
  const { faceCompleted, faceCapturedCount } = useApp()
  const total = FACE_VIEWS.length
  const status = faceCompleted ? 'Complete' : faceCapturedCount > 0 ? 'In progress' : 'Not started'
  const progress = total > 0 ? (faceCapturedCount / total) * 100 : 0

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Facial registration"
      onPress={() => navigation.navigate('FaceRegistration')}
      style={({ pressed }) => [
        styles.card,
        {
          borderColor: pressed ? tokens.violet200 : tokens.border,
          backgroundColor: pressed ? tokens.surfaceMuted : tokens.surface,
        },
      ]}
    >
      <View
        style={[
          styles.icon,
          {
            backgroundColor: faceCompleted ? tokens.successBg : tokens.violet050,
          },
        ]}
      >
        <ScanFace size={21} color={faceCompleted ? tokens.success : tokens.violet700} />
      </View>
      <View style={styles.text}>
        <AppText style={[styles.title, { color: tokens.ink }]}>
          Facial registration
        </AppText>
        <AppText style={[styles.sub, { color: tokens.muted }]}>
          {faceCompleted
            ? 'Frontal image on file'
            : faceCapturedCount === total
              ? 'Frontal image captured'
              : 'Frontal image not captured yet'}
        </AppText>
        <View style={[styles.track, { backgroundColor: tokens.border }]}>
          <View style={[styles.fill, { width: `${progress}%`, backgroundColor: tokens.violet600 }]} />
        </View>
      </View>
      <View style={styles.end}>
        <Badge
          tone={faceCompleted ? 'success' : faceCapturedCount > 0 ? 'violet' : 'neutral'}
        >
          {status}
        </Badge>
        <ChevronRight size={17} color={tokens.mutedSoft} />
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 13,
    borderWidth: 1,
    borderRadius: 17,
  },
  icon: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 42,
    height: 42,
    borderRadius: 14,
  },
  text: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  title: {
    fontSize: 12.6,
    fontWeight: '750',
    letterSpacing: -0.2,
  },
  sub: {
    fontSize: 10.2,
  },
  track: {
    width: '100%',
    maxWidth: 150,
    height: 3,
    marginTop: 5,
    overflow: 'hidden',
    borderRadius: 999,
  },
  fill: {
    height: '100%',
    borderRadius: 999,
  },
  end: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
})
