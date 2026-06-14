import { useEffect, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, RefreshControl } from 'react-native';
import { api, ApiError } from '../../lib/api';
import { getSocket } from '../../lib/socket';
import { useAuth } from '../../context/AuthContext';

const STATUS_LABELS = { received: 'Alındı', preparing: 'Hazırlanıyor', ready: 'Hazır', delivered: 'Teslim Edildi' };
const STATUS_COLORS = { received: '#ef4444', preparing: '#eab308', ready: '#22c55e', delivered: '#9ca3af' };

export default function ActiveOrders() {
  const [orders, setOrders] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const { user } = useAuth();

  const load = () =>
    api('/orders?active=true')
      .then(setOrders)
      .catch((e) => {
        if (e instanceof ApiError && e.status === 401) return;
        console.error(e);
      });

  useEffect(() => {
    if (!user) return;
    load();
    const socket = getSocket();
    socket.on('orders:new', (o) => setOrders((prev) => [o, ...prev]));
    socket.on('orders:updated', (o) => {
      setOrders((prev) => o.status === 'delivered' ? prev.filter((x) => x.id !== o.id) : prev.map((x) => x.id === o.id ? o : x));
    });
    return () => { socket.off('orders:new'); socket.off('orders:updated'); };
  }, [user]);

  const markDelivered = async (id) => {
    await api(`/orders/${id}/status`, { method: 'PATCH', body: { status: 'delivered' } });
  };

  const getName = (obj) => obj?.name?.tr || obj?.name || '';

  return (
    <FlatList
      data={orders}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.list}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} colors={['#ea580c']} />}
      renderItem={({ item }) => (
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.tableNum}>Masa {item.tableNumber}</Text>
            <View style={[styles.badge, { backgroundColor: STATUS_COLORS[item.status] }]}>
              <Text style={styles.badgeText}>{STATUS_LABELS[item.status]}</Text>
            </View>
          </View>
          {item.items.map((i, idx) => (
            <Text key={idx} style={styles.itemLine}>{i.quantity}x {getName(i)}</Text>
          ))}
          {item.notes ? <Text style={styles.notes}>Not: {item.notes}</Text> : null}
          <Text style={styles.total}>₺{item.total.toFixed(0)}</Text>
          {item.status === 'ready' && (
            <TouchableOpacity style={styles.deliverBtn} onPress={() => markDelivered(item.id)}>
              <Text style={styles.deliverText}>Teslim Et</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
      ListEmptyComponent={<Text style={styles.empty}>Aktif sipariş yok</Text>}
    />
  );
}

const styles = StyleSheet.create({
  list: { padding: 12 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 12 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  tableNum: { fontSize: 18, fontWeight: 'bold' },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  badgeText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  itemLine: { fontSize: 14, color: '#444', paddingVertical: 2 },
  notes: { fontSize: 12, color: '#888', fontStyle: 'italic', marginTop: 4 },
  total: { fontSize: 16, fontWeight: 'bold', color: '#ea580c', marginTop: 8 },
  deliverBtn: { backgroundColor: '#22c55e', borderRadius: 10, padding: 12, alignItems: 'center', marginTop: 12 },
  deliverText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  empty: { textAlign: 'center', color: '#999', marginTop: 40, fontSize: 16 },
});
