import { Stack } from 'expo-router';

export default function WaiterLayout() {
  return (
    <Stack screenOptions={{ headerStyle: { backgroundColor: '#ea580c' }, headerTintColor: '#fff', headerTitleStyle: { fontWeight: 'bold' } }}>
      <Stack.Screen name="index" options={{ title: 'Masalar' }} />
      <Stack.Screen name="order" options={{ title: 'Sipariş' }} />
      <Stack.Screen name="orders" options={{ title: 'Aktif Siparişler' }} />
    </Stack>
  );
}
