import { Redirect } from 'expo-router';
import { View, ActivityIndicator } from 'react-native';
import { useAuth } from '../context/AuthContext';

export default function Index() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#ea580c" />
      </View>
    );
  }

  if (!user) return <Redirect href="/login" />;
  if (user.role === 'kitchen') return <Redirect href="/(kitchen)" />;
  return <Redirect href="/(waiter)" />;
}
