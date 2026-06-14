import { useEffect, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, RefreshControl } from 'react-native';
import { api, ApiError } from '../../lib/api';
import { getSocket } from '../../lib/socket';
import { useAuth } from '../../context/AuthContext';
import { useLogout } from '../../hooks/useLogout';

const COLUMNS = [
  { key: 'received', label: 'YENİ', color: '#ef4444' },
  { key: 'preparing', label: 'HAZIRLANIYOR', color: '#eab308' },
  { key: 'ready', label: 'HAZIR', color: '#22c55e' },
];

function Timer({ createdAt }) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    const start = new Date(createdAt).getTime();
    const id = setInterval(() => setElapsed(Math.floor((Date.now() - start) / 1000)), 1000);
    return () => clearInterval(id);
  }, [createdAt]);
  const m = Math.floor(elapsed / 60);
  const s = elapsed % 60;
  return <Text style={[styles.timer, m >= 15 && styles.timerUrgent]}>{String(m).padStart(2, '0')}:{String(s).padStart(2, '0')}</Text>;
}

export default function KitchenScreen() {
  const [orders, setOrders] = useState([]);
  const [activeTab, setActiveTab] = useState('received');
  const { user } = useAuth();
  const logout = useLogout();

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

  const updateStatus = async (id, status) => {
    await api(`/orders/${id}/status`, { method: 'PATCH', body: { status } });
  };

  const filtered = orders.filter((o) => o.status === activeTab);
  const getName = (obj) => obj?.name?.tr || obj?.name || '';
  const col = COLUMNS.find((c) => c.key === activeTab);

  return (
    <View style={styles.container}>
      <View style={styles.tabs}>
        {COLUMNS.map((c) => {
          const count = orders.filter((o) => o.status === c.key).length;
          return (
            <TouchableOpacity
              key={c.key}
              style={[styles.tab, activeTab === c.key && { borderBottomColor: c.color, borderBottomWidth: 3 }]}
              onPress={() => setActiveTab(c.key)}
            >
              <Text style={[styles.tabText, activeTab === c.key && { color: c.color }]}>{c.label} ({count})</Text>
            </TouchableOpacity>
          );
        })}
        <TouchableOpacity onPress={logout} style={styles.logoutBtn}>
          <Text style={styles.logoutText}>Çıkış</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <View style={[styles.card, { borderLeftColor: col.color }]}>
            <View style={styles.cardTop}>
              <Text style={styles.tableNum}>MASA {item.tableNumber}</Text>
              <Timer createdAt={item.createdAt} />
            </View>
            <Text style={styles.waiter}>{item.waiterName}</Text>
            {item.items.map((i, idx) => (
              <Text key={idx} style={styles.itemLine}>{i.quantity}x {getName(i)}</Text>
            ))}
            {item.notes ? <Text style={styles.notes}>{item.notes}</Text> : null}
            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: col.color }]}
              onPress={() => {
                if (activeTab === 'received') updateStatus(item.id, 'preparing');
                else if (activeTab === 'preparing') updateStatus(item.id, 'ready');
                else updateStatus(item.id, 'delivered');
              }}
            >
              <Text style={styles.actionText}>
                {activeTab === 'received' ? 'Başla' : activeTab === 'preparing' ? 'Hazır' : 'Teslim'}
              </Text>
            </TouchableOpacity>
          </View>
        )}
        ListEmptyComponent={<Text style={styles.empty}>Sipariş yok</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#111827' },
  tabs: { flexDirection: 'row', backgroundColor: '#1f2937', paddingTop: 4 },
  tab: { flex: 1, paddingVertical: 14, alignItems: 'center' },
  tabText: { color: '#9ca3af', fontWeight: '700', fontSize: 13 },
  logoutBtn: { paddingHorizontal: 12, justifyContent: 'center' },
  logoutText: { color: '#ef4444', fontSize: 12 },
  list: { padding: 12 },
  card: { backgroundColor: '#1f2937', borderRadius: 12, padding: 16, marginBottom: 12, borderLeftWidth: 4 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  tableNum: { fontSize: 22, fontWeight: 'bold', color: '#fff' },
  timer: { fontSize: 16, color: '#9ca3af', fontFamily: 'monospace' },
  timerUrgent: { color: '#ef4444', fontWeight: 'bold' },
  waiter: { color: '#6b7280', fontSize: 12, marginBottom: 8 },
  itemLine: { color: '#e5e7eb', fontSize: 16, paddingVertical: 3 },
  notes: { color: '#fbbf24', fontSize: 13, fontStyle: 'italic', marginTop: 4 },
  actionBtn: { borderRadius: 10, padding: 14, alignItems: 'center', marginTop: 12 },
  actionText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  empty: { textAlign: 'center', color: '#6b7280', marginTop: 40, fontSize: 16 },
});
