import { Stack } from 'expo-router';

export default function KitchenLayout() {
  return (
    <Stack screenOptions={{ headerStyle: { backgroundColor: '#1f2937' }, headerTintColor: '#fff', headerTitleStyle: { fontWeight: 'bold' } }}>
      <Stack.Screen name="index" options={{ title: 'Mutfak Ekranı' }} />
    </Stack>
  );
}
