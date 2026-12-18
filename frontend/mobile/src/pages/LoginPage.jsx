import { ArrowRight, Eye, EyeOff, LockKeyhole, UserRound } from 'lucide-react-native'
import { useEffect, useRef, useState } from 'react'
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Path } from 'react-native-svg'
import NursingStudentsIllustration from '../components/NursingStudentsIllustration'
import { NarsyncLogoDark } from '../assets/NarsyncLogos'
import AppText from '../components/ui/AppText'
import Button from '../components/ui/Button'
import TextField from '../components/ui/TextField'
import { useApp } from '../contexts/AppContext'
import { useTheme } from '../contexts/ThemeContext'
import { useToast } from '../contexts/ToastContext'
import { useResponsive } from '../theme/responsive'
import { SAMPLE_CREDENTIALS } from '../services/sampleData'

function GoogleIcon({ size = 18 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.4 5.4 0 0 1-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82Z"
      />
      <Path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09A11.99 11.99 0 0 0 12 24Z"
      />
      <Path
        fill="#FBBC05"
        d="M5.27 14.29A7.2 7.2 0 0 1 4.89 12c0-.8.14-1.57.38-2.29V6.62H1.29A11.99 11.99 0 0 0 0 12c0 1.93.46 3.76 1.29 5.38l3.98-3.09Z"
      />
      <Path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.25 2.69 1.29 6.62l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75Z"
      />
    </Svg>
  )
}

export default function LoginPage() {
  const { tokens, isDark } = useTheme()
  const { login } = useApp()
  const { toast } = useToast()
  const insets = useSafeAreaInsets()
  const { width, height } = useWindowDimensions()
  const { gutter, isCompact } = useResponsive()
  const [studentId, setStudentId] = useState(SAMPLE_CREDENTIALS.studentId)
  const [password, setPassword] = useState(SAMPLE_CREDENTIALS.password)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const timerRef = useRef(null)

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  const finishSignIn = (credentials, message) => {
    try {
      login(credentials)
      toast(message, 'success')
    } catch (loginError) {
      setError(loginError.message)
      setLoading(false)
      setGoogleLoading(false)
    }
  }

  const handleSubmit = () => {
    setError('')

    if (!studentId.trim() || !password) {
      setError('Enter both your student ID and password to continue.')
      return
    }

    setLoading(true)
    timerRef.current = setTimeout(() => {
      finishSignIn({ studentId, password }, 'Signed in to your student account.')
    }, 850)
  }

  const handleGoogleSignIn = () => {
    setError('')
    setGoogleLoading(true)
    timerRef.current = setTimeout(() => {
      finishSignIn(
        {
          studentId: SAMPLE_CREDENTIALS.studentId,
          password: SAMPLE_CREDENTIALS.password,
        },
        'Signed in with Google.',
      )
    }, 850)
  }

  const heroBg = isDark ? tokens.loginDarkBg : tokens.violet900
  const sheetBg = isDark ? tokens.loginDarkSheet : tokens.surface
  const shortScreen = height < 700 || isCompact
  const sidePad = Math.max(20, (width - 480) / 2)

  return (
    <KeyboardAvoidingView
      style={[styles.root, { backgroundColor: isDark ? tokens.loginDarkBg : tokens.bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View
          style={[
            styles.hero,
            {
              backgroundColor: heroBg,
              paddingTop: insets.top + (shortScreen ? 14 : 22),
              paddingBottom: shortScreen ? 28 : 38,
              paddingLeft: gutter + insets.left,
              paddingRight: gutter + insets.right,
            },
          ]}
        >
          <View pointerEvents="none" style={styles.heroCircle} />
          <View style={styles.heroInner}>
            <View style={styles.brand}>
              <NarsyncLogoDark width={104} height={37.4} />
            </View>
            <View
              style={[
                styles.illustration,
                {
                  maxWidth: Math.min(240, width * 0.62),
                  maxHeight: Math.min(240, height * (shortScreen ? 0.24 : 0.3)),
                },
              ]}
            >
              <NursingStudentsIllustration />
            </View>
          </View>
        </View>

        <View
          style={[
            styles.sheet,
            {
              backgroundColor: sheetBg,
              paddingTop: shortScreen ? 16 : 20,
              paddingBottom: 24 + insets.bottom,
              paddingLeft: sidePad + insets.left,
              paddingRight: sidePad + insets.right,
            },
          ]}
        >
          <View>
            <AppText style={[styles.title, { color: isDark ? tokens.loginDarkText : tokens.ink }]}>
              Welcome
            </AppText>
            <AppText
              style={[styles.subtitle, { color: isDark ? tokens.loginDarkMuted : tokens.muted }]}
            >
              Use your Bicol University account to Log In.
            </AppText>
          </View>

          <View style={styles.form}>
            <TextField
              label="Student ID"
              icon={UserRound}
              value={studentId}
              onChangeText={setStudentId}
              placeholder="Enter student ID"
              autoCapitalize="none"
              autoCorrect={false}
              textContentType="username"
            />

            <TextField
              label="Password"
              icon={LockKeyhole}
              secureTextEntry={!showPassword}
              value={password}
              onChangeText={setPassword}
              placeholder="Enter password"
              autoCapitalize="none"
              autoCorrect={false}
              textContentType="password"
              error={error}
              right={
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                  onPress={() => setShowPassword((current) => !current)}
                  style={({ pressed }) => [
                    styles.inputAction,
                    pressed && { backgroundColor: isDark ? '#2A2A31' : tokens.surfaceMuted },
                  ]}
                >
                  {showPassword ? (
                    <EyeOff size={17} color={tokens.mutedSoft} />
                  ) : (
                    <Eye size={17} color={tokens.mutedSoft} />
                  )}
                </Pressable>
              }
            />

            <Button
              block
              loading={loading}
              disabled={googleLoading}
              iconRight={ArrowRight}
              onPress={handleSubmit}
              style={isDark ? { backgroundColor: tokens.loginDarkPrimary } : null}
            >
              {loading ? 'Logging in…' : 'Log In'}
            </Button>

            <Button
              variant="outline"
              block
              icon={GoogleIcon}
              loading={googleLoading}
              disabled={loading}
              onPress={handleGoogleSignIn}
              style={
                isDark
                  ? {
                      backgroundColor: tokens.loginDarkInput,
                      borderColor: tokens.loginDarkInputBorder,
                    }
                  : null
              }
              textColor={isDark ? tokens.loginDarkText : undefined}
              iconColor="#4285F4"
            >
              {googleLoading ? 'Connecting…' : 'Continue with Google'}
            </Button>
          </View>

          <AppText
            style={[styles.footer, { color: isDark ? '#9A9AA4' : tokens.mutedSoft }]}
          >
            Bicol University Polangui
          </AppText>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
  },
  hero: {
    overflow: 'hidden',
    flexShrink: 0,
  },
  heroInner: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 480,
  },
  heroCircle: {
    position: 'absolute',
    top: -90,
    right: -70,
    width: 230,
    height: 230,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.09)',
    borderRadius: 115,
  },
  brand: {
    alignItems: 'flex-start',
  },
  illustration: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
    aspectRatio: 560 / 500,
    maxHeight: 240,
    alignSelf: 'center',
    width: '100%',
    maxWidth: 240,
  },
  sheet: {
    flex: 1,
    gap: 15,
    marginTop: -24,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
  },
  title: {
    fontSize: 17.7,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  subtitle: {
    marginTop: 3,
    fontSize: 11.3,
  },
  form: {
    gap: 12,
  },
  inputAction: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 32,
    height: 32,
    marginRight: -6,
    borderRadius: 9,
  },
  footer: {
    marginTop: 'auto',
    paddingTop: 4,
    fontSize: 9.6,
    fontWeight: '600',
    letterSpacing: 0.03,
    lineHeight: 14.9,
    textAlign: 'center',
  },
})
