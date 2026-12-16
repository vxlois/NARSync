import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/plus-jakarta-sans'
import {
  DefaultTheme,
  NavigationContainer,
  useNavigationState,
} from '@react-navigation/native'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { StatusBar } from 'expo-status-bar'
import { ActivityIndicator, View } from 'react-native'
import { SafeAreaProvider, initialWindowMetrics } from 'react-native-safe-area-context'
import BottomNav from './components/BottomNav'
import ToastViewport from './components/ToastViewport'
import { BottomNavContext } from './contexts/BottomNavContext'
import AppProvider from './contexts/AppProvider'
import { useApp } from './contexts/AppContext'
import ThemeProvider from './contexts/ThemeProvider'
import { useTheme } from './contexts/ThemeContext'
import ToastProvider from './contexts/ToastProvider'
import AttendanceHubPage from './pages/AttendanceHubPage'
import CapturePage from './pages/CapturePage'
import DashboardPage from './pages/DashboardPage'
import DutyDetailsPage from './pages/DutyDetailsPage'
import FaceRegistrationPage from './pages/FaceRegistrationPage'
import HistoryPage from './pages/HistoryPage'
import LoginPage from './pages/LoginPage'
import NotFoundPage from './pages/NotFoundPage'
import ProfilePage from './pages/ProfilePage'
import RecordDetailsPage from './pages/RecordDetailsPage'
import ReviewPage from './pages/ReviewPage'
import SettingsPage from './pages/SettingsPage'
import SuccessPage from './pages/SuccessPage'

const Stack = createNativeStackNavigator()

const NAV_ROUTES = [
  'Dashboard',
  'DutyDetails',
  'AttendanceHub',
  'History',
  'RecordDetails',
  'Profile',
  'Settings',
]

function NavigatorLayout({ children }) {
  const { isAuthenticated } = useApp()
  const routeName = useNavigationState(
    (state) => state?.routes[state.index]?.name,
  )
  const showNav = isAuthenticated && NAV_ROUTES.includes(routeName)

  return (
    <BottomNavContext.Provider value={showNav}>
      <View style={{ flex: 1 }}>
        <View style={{ flex: 1 }}>{children}</View>
        {showNav ? <BottomNav /> : null}
      </View>
    </BottomNavContext.Provider>
  )
}

function RootNavigator() {
  const { isAuthenticated } = useApp()
  const { tokens } = useTheme()

  return (
    <Stack.Navigator
      layout={({ children }) => <NavigatorLayout>{children}</NavigatorLayout>}
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: tokens.bg },
        animation: 'slide_from_right',
      }}
    >
      {isAuthenticated ? (
        <>
          <Stack.Screen name="Dashboard" component={DashboardPage} />
          <Stack.Screen name="DutyDetails" component={DutyDetailsPage} />
          <Stack.Screen name="FaceRegistration" component={FaceRegistrationPage} />
          <Stack.Screen name="AttendanceHub" component={AttendanceHubPage} />
          <Stack.Screen name="Capture" component={CapturePage} />
          <Stack.Screen name="Review" component={ReviewPage} />
          <Stack.Screen name="Success" component={SuccessPage} />
          <Stack.Screen name="History" component={HistoryPage} />
          <Stack.Screen name="RecordDetails" component={RecordDetailsPage} />
          <Stack.Screen name="Profile" component={ProfilePage} />
          <Stack.Screen name="Settings" component={SettingsPage} />
          <Stack.Screen name="NotFound" component={NotFoundPage} />
        </>
      ) : (
        <Stack.Screen
          name="Login"
          component={LoginPage}
          options={{ animation: 'fade' }}
        />
      )}
    </Stack.Navigator>
  )
}

function AppContent({ isDark, tokens }) {
  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <View style={{ flex: 1, backgroundColor: tokens.bg }}>
        <View style={{ flex: 1 }}>
          <RootNavigator />
        </View>
        <ToastViewport />
      </View>
    </>
  )
}

function AppFrame() {
  const { tokens, isDark } = useTheme()

  const navigationTheme = {
    ...DefaultTheme,
    dark: isDark,
    colors: {
      ...DefaultTheme.colors,
      primary: tokens.violet600,
      background: tokens.bg,
      card: tokens.surface,
      text: tokens.ink,
      border: tokens.border,
      notification: tokens.violet600,
    },
  }

  return (
    <NavigationContainer theme={navigationTheme}>
      <AppContent isDark={isDark} tokens={tokens} />
    </NavigationContainer>
  )
}

function FontGate() {
  const { tokens } = useTheme()
  const [fontsLoaded] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  })

  if (!fontsLoaded) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: tokens.bg,
        }}
      >
        <ActivityIndicator size="large" color={tokens.violet600} />
      </View>
    )
  }

  return <AppFrame />
}

export default function App() {
  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <ThemeProvider>
        <ToastProvider>
          <AppProvider>
            <FontGate />
          </AppProvider>
        </ToastProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  )
}
