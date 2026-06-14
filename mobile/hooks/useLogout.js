import { useRouter } from 'expo-router';
import { useAuth } from '../context/AuthContext';

export function useLogout() {
  const { logout } = useAuth();
  const router = useRouter();

  return async () => {
    await logout();
    router.replace('/login');
  };
}
