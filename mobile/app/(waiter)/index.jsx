import { useEffect, useState } from 'react';
import { View, Text, FlatList, Pressable, StyleSheet, RefreshControl, Modal, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { api, ApiError } from '../../lib/api';
import { getSocket } from '../../lib/socket';
import { useAuth } from '../../context/AuthContext';
import { useLogout } from '../../hooks/useLogout';
import { syncOfflineOrders } from '../../lib/offline';

const STATUS_LIST = [
  { key: 'empty', label: 'Boş', color: '#22c55e', bg: '#dcfce7' },
  { key: 'occupied', label: 'Dolu', color: '#ef4444', bg: '#fee2e2' },
  { key: 'reserved', label: 'Rezerve', color: '#3b82f6', bg: '#dbeafe' },
  { key: 'cleaning', label: 'Temizleniyor', color: '#eab308', bg: '#fef9c3' },
];

const STATUS = Object.fromEntries(STATUS_LIST.map((s) => [s.key, s]));

export default function TablesScreen() {
  const [tables, setTables] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [statusModal, setStatusModal] = useState(null);
  const router = useRouter();
  const { user } = useAuth();
  const logout = useLogout();

  const load = async () => {
    try {
      await syncOfflineOrders(api);
      const data = await api('/tables');
      setTables(data);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) return;
      console.error(e);
    }
  };

  useEffect(() => {
    if (!user) return;
    load();
    const socket = getSocket();
    socket.on('tables:updated', setTables);
    return () => socket.off('tables:updated');
  }, [user]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const changeStatus = async (tableId, status) => {
    try {
      await api(`/tables/${tableId}`, { method: 'PUT', body: { status } });
      setStatusModal(null);
    } catch (e) {
      console.error(e);
    }
  };

  const renderTable = ({ item }) => {
    const st = STATUS[item.status] || STATUS.empty;
    return (
      <View style={[styles.tableCard, { backgroundColor: st.bg }]}>
        <Pressable
          style={styles.tableMain}
          onPress={() => router.push({ pathname: '/(waiter)/order', params: { tableId: item.id, tableNumber: item.number } })}
        >
          <Text style={styles.tableNumber}>{item.number}</Text>
          <Text style={[styles.tableStatus, { color: st.color }]}>{st.label}</Text>
          <Text style={styles.tableCapacity}>{item.capacity} kişi</Text>
        </Pressable>
        <TouchableOpacity
          style={[styles.statusBtn, { borderColor: st.color }]}
          onPress={() => setStatusModal(item)}
        >
          <Text style={[styles.statusBtnText, { color: st.color }]}>Durum Değiştir</Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.greeting}>Merhaba, {user?.name}</Text>
        <View style={styles.headerBtns}>
          <TouchableOpacity style={styles.headerBtn} onPress={() => router.push('/(waiter)/orders')}>
            <Text style={styles.headerBtnText}>Siparişler</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.headerBtn} onPress={logout}>
            <Text style={styles.headerBtnText}>Çıkış</Text>
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        data={tables}
        renderItem={renderTable}
        keyExtractor={(item) => item.id}
        numColumns={2}
        contentContainerStyle={styles.grid}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#ea580c']} />}
        ListEmptyComponent={<Text style={styles.empty}>Masa bulunamadı</Text>}
      />

      <Modal visible={!!statusModal} transparent animationType="slide" onRequestClose={() => setStatusModal(null)}>
        <Pressable style={styles.modalOverlay} onPress={() => setStatusModal(null)}>
          <Pressable style={styles.modalContent} onPress={(e) => e.stopPropagation()}>
            <Text style={styles.modalTitle}>Masa {statusModal?.number} — Durum</Text>
            <Text style={styles.modalSub}>Masa durumunu seçin</Text>
            {STATUS_LIST.map((s) => (
              <TouchableOpacity
                key={s.key}
                style={[
                  styles.statusOption,
                  { backgroundColor: s.bg, borderColor: s.color },
                  statusModal?.status === s.key && styles.statusOptionActive,
                ]}
                onPress={() => changeStatus(statusModal.id, s.key)}
              >
                <View style={[styles.statusDot, { backgroundColor: s.color }]} />
                <Text style={[styles.statusOptionText, { color: s.color }]}>{s.label}</Text>
                {statusModal?.status === s.key && <Text style={styles.checkMark}>✓</Text>}
              </TouchableOpacity>
            ))}
            <TouchableOpacity style={styles.modalCancel} onPress={() => setStatusModal(null)}>
              <Text style={styles.modalCancelText}>İptal</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#eee' },
  greeting: { fontSize: 16, fontWeight: '600' },
  headerBtns: { flexDirection: 'row', gap: 8 },
  headerBtn: { backgroundColor: '#ea580c', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  headerBtnText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  grid: { padding: 12, gap: 12 },
  tableCard: { flex: 1, margin: 6, borderRadius: 16, overflow: 'hidden', minHeight: 140 },
  tableMain: { flex: 1, padding: 16, alignItems: 'center', justifyContent: 'center' },
  tableNumber: { fontSize: 36, fontWeight: 'bold', color: '#1f2937' },
  tableStatus: { fontSize: 14, fontWeight: '600', marginTop: 4 },
  tableCapacity: { fontSize: 12, color: '#666', marginTop: 2 },
  statusBtn: { borderTopWidth: 1, paddingVertical: 8, alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.5)' },
  statusBtnText: { fontSize: 12, fontWeight: '700' },
  empty: { textAlign: 'center', color: '#999', marginTop: 40 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 24, paddingBottom: 36 },
  modalTitle: { fontSize: 20, fontWeight: 'bold', color: '#1f2937' },
  modalSub: { fontSize: 14, color: '#6b7280', marginTop: 4, marginBottom: 16 },
  statusOption: { flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 12, marginBottom: 8, borderWidth: 2, borderColor: 'transparent' },
  statusOptionActive: { borderWidth: 2 },
  statusDot: { width: 12, height: 12, borderRadius: 6, marginRight: 12 },
  statusOptionText: { fontSize: 16, fontWeight: '600', flex: 1 },
  checkMark: { fontSize: 18, fontWeight: 'bold', color: '#374151' },
  modalCancel: { marginTop: 8, padding: 14, alignItems: 'center' },
  modalCancelText: { fontSize: 16, color: '#6b7280' },
});
