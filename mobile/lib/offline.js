import AsyncStorage from '@react-native-async-storage/async-storage';

const OFFLINE_KEY = 'offline_orders';

export async function saveOfflineOrder(order) {
  const existing = await getOfflineOrders();
  existing.push({ ...order, offlineId: Date.now().toString() });
  await AsyncStorage.setItem(OFFLINE_KEY, JSON.stringify(existing));
}

export async function getOfflineOrders() {
  const raw = await AsyncStorage.getItem(OFFLINE_KEY);
  return raw ? JSON.parse(raw) : [];
}

export async function clearOfflineOrders() {
  await AsyncStorage.removeItem(OFFLINE_KEY);
}

export async function syncOfflineOrders(apiFn) {
  const orders = await getOfflineOrders();
  if (orders.length === 0) return [];
  try {
    const result = await apiFn('/orders/sync', { method: 'POST', body: { offlineOrders: orders } });
    await clearOfflineOrders();
    return result.synced;
  } catch {
    return [];
  }
}
