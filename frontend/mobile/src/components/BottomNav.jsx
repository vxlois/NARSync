import { useNavigation, useNavigationState } from '@react-navigation/native'
import { History, House, ScanLine, UserRound } from 'lucide-react-native'
import { Pressable, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTheme } from '../contexts/ThemeContext'
import AppText from './ui/AppText'

const ITEMS = [
  {
    route: 'Dashboard',
    label: 'Home',
    icon: House,
    match: ['Dashboard', 'DutyDetails'],
  },
  {
    route: 'AttendanceHub',
    label: 'Attendance',
    icon: ScanLine,
    match: ['AttendanceHub'],
  },
  {
    route: 'History',
    label: 'History',
    icon: History,
    match: ['History', 'RecordDetails'],
  },
  {
    route: 'Profile',
    label: 'Profile',
    icon: UserRound,
    match: ['Profile', 'Settings'],
  },
]

export default function BottomNav() {
  const navigation = useNavigation()
  const routeName = useNavigationState((state) => state.routes[state.index]?.name)
  const insets = useSafeAreaInsets()
  const { tokens } = useTheme()

  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel="Primary"
      style={[
        styles.nav,
        {
          backgroundColor: tokens.navBg,
          borderTopColor: tokens.border,
          paddingBottom: 8 + insets.bottom,
          paddingLeft: 12 + insets.left,
          paddingRight: 12 + insets.right,
        },
      ]}
    >
      <View style={styles.row}>
        {ITEMS.map((item) => {
          const active = item.match.includes(routeName)
          const Icon = item.icon
          return (
            <Pressable
              key={item.route}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => navigation.navigate(item.route)}
              style={styles.item}
            >
              <View
                style={[
                  styles.iconWrap,
                  active && { backgroundColor: tokens.violet050 },
                ]}
              >
                <Icon
                  size={20}
                  strokeWidth={active ? 2.3 : 1.9}
                  color={active ? tokens.violet700 : tokens.muted}
                />
              </View>
              <AppText
                style={[
                  styles.label,
                  {
                    color: active ? tokens.violetInk : tokens.muted,
                    fontWeight: active ? '750' : '650',
                  },
                ]}
              >
                {item.label}
              </AppText>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  nav: {
    paddingTop: 8,
    borderTopWidth: 1,
  },
  row: {
    flexDirection: 'row',
    alignSelf: 'center',
    width: '100%',
    maxWidth: 560,
    gap: 2,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    minHeight: 48,
    paddingTop: 3,
    paddingBottom: 2,
    borderRadius: 13,
  },
  iconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 40,
    height: 29,
    borderRadius: 10,
  },
  label: {
    fontSize: 10.1,
    letterSpacing: 0.05,
  },
})
