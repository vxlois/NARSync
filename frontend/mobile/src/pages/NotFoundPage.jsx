import { useNavigation } from '@react-navigation/native'
import { Compass } from 'lucide-react-native'
import Button from '../components/ui/Button'
import EmptyState from '../components/ui/EmptyState'
import Screen from '../components/ui/Screen'

export default function NotFoundPage() {
  const navigation = useNavigation()
  return (
    <Screen scroll={false}>
      <EmptyState
        icon={Compass}
        title="Page not found"
        description="The screen you are looking for does not exist."
        action={
          <Button variant="secondary" onPress={() => navigation.navigate('Dashboard')}>
            Back to dashboard
          </Button>
        }
      />
    </Screen>
  )
}
