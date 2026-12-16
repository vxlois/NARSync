import { LogOut } from 'lucide-react-native'
import { useApp } from '../contexts/AppContext'
import { useToast } from '../contexts/ToastContext'
import { ConfirmSheet } from './ui/Sheet'

export default function SignOutSheet({ open, onClose }) {
  const { logout } = useApp()
  const { toast } = useToast()

  const handleSignOut = () => {
    onClose()
    logout()
    toast('Signed out of your student account.', 'default')
  }

  return (
    <ConfirmSheet
      open={open}
      onClose={onClose}
      onConfirm={handleSignOut}
      title="Sign out of NARSync?"
      description="Your current session state will be cleared from the app. You can sign back in with the same account."
      confirmLabel="Sign out"
      tone="danger"
      icon={LogOut}
    />
  )
}
