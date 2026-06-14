import { useEffect, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, TextInput, Alert, ScrollView } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { api } from '../../lib/api';
import { saveOfflineOrder } from '../../lib/offline';

export default function OrderScreen() {
  const { tableId, tableNumber } = useLocalSearchParams();
  const router = useRouter();
  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [cart, setCart] = useState([]);
  const [notes, setNotes] = useState('');
  const [activeCat, setActiveCat] = useState(null);
  const [splitGroup, setSplitGroup] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    Promise.all([api('/menu/categories'), api('/menu/items')]).then(([cats, its]) => {
      setCategories(cats);
      setItems(its.filter((i) => i.inStock));
      setActiveCat(cats[0]?.id);
    });
  }, []);

  const addToCart = (item) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.menuItemId === item.id);
      if (existing) {
        return prev.map((c) => c.menuItemId === item.id ? { ...c, quantity: c.quantity + 1 } : c);
      }
      return [...prev, { menuItemId: item.id, name: item.name, price: item.price, quantity: 1, discount: item.discount }];
    });
  };

  const updateQty = (menuItemId, delta) => {
    setCart((prev) =>
      prev
        .map((c) => c.menuItemId === menuItemId ? { ...c, quantity: c.quantity + delta } : c)
        .filter((c) => c.quantity > 0)
    );
  };

  const total = cart.reduce((s, c) => s + c.price * c.quantity * (1 - (c.discount || 0) / 100), 0);

  const submitOrder = async () => {
    if (cart.length === 0) return Alert.alert('Uyarı', 'Sepet boş');
    setLoading(true);
    const orderData = { tableId, items: cart, notes, splitGroup, priority: 'normal' };
    try {
      await api('/orders', { method: 'POST', body: orderData });
      Alert.alert('Başarılı', 'Sipariş gönderildi!', [{ text: 'Tamam', onPress: () => router.back() }]);
    } catch {
      await saveOfflineOrder({ ...orderData, tableNumber: +tableNumber, createdAt: new Date().toISOString() });
      Alert.alert('Offline', 'İnternet yok. Sipariş kaydedildi, bağlantı gelince senkronize edilecek.', [{ text: 'Tamam', onPress: () => router.back() }]);
    } finally {
      setLoading(false);
    }
  };

  const filteredItems = items.filter((i) => i.categoryId === activeCat);
  const getName = (obj) => obj?.name?.tr || obj?.name || '';

  return (
    <View style={styles.container}>
      <View style={styles.tableHeader}>
        <Text style={styles.tableTitle}>Masa {tableNumber}</Text>
        <TextInput
          style={styles.splitInput}
          placeholder="Hesap No (split)"
          value={splitGroup || ''}
          onChangeText={setSplitGroup}
          keyboardType="number-pad"
        />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.catBar}>
        {categories.map((cat) => (
          <TouchableOpacity
            key={cat.id}
            style={[styles.catBtn, activeCat === cat.id && styles.catBtnActive]}
            onPress={() => setActiveCat(cat.id)}
          >
            <Text style={[styles.catBtnText, activeCat === cat.id && styles.catBtnTextActive]}>{getName(cat)}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <FlatList
        data={filteredItems}
        keyExtractor={(item) => item.id}
        style={styles.menuList}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.menuItem} onPress={() => addToCart(item)}>
            <View style={styles.menuInfo}>
              <Text style={styles.menuName}>{getName(item)}</Text>
              <Text style={styles.menuPrice}>₺{item.price}{item.discount > 0 ? ` (-%${item.discount})` : ''}</Text>
            </View>
            <View style={styles.addBtn}><Text style={styles.addBtnText}>+</Text></View>
          </TouchableOpacity>
        )}
      />

      {cart.length > 0 && (
        <View style={styles.cartPanel}>
          <Text style={styles.cartTitle}>Sepet ({cart.length})</Text>
          {cart.map((c) => (
            <View key={c.menuItemId} style={styles.cartItem}>
              <Text style={styles.cartItemName}>{getName(c)} x{c.quantity}</Text>
              <View style={styles.qtyControls}>
                <TouchableOpacity onPress={() => updateQty(c.menuItemId, -1)} style={styles.qtyBtn}><Text>-</Text></TouchableOpacity>
                <TouchableOpacity onPress={() => updateQty(c.menuItemId, 1)} style={styles.qtyBtn}><Text>+</Text></TouchableOpacity>
              </View>
            </View>
          ))}
          <TextInput style={styles.notesInput} placeholder="Not (az pişmiş, sos ayrı...)" value={notes} onChangeText={setNotes} />
          <View style={styles.cartFooter}>
            <Text style={styles.total}>₺{total.toFixed(0)}</Text>
            <TouchableOpacity style={[styles.submitBtn, loading && styles.btnDisabled]} onPress={submitOrder} disabled={loading}>
              <Text style={styles.submitText}>{loading ? 'Gönderiliyor...' : 'Sipariş Gönder'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  tableHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 12, backgroundColor: '#fff' },
  tableTitle: { fontSize: 20, fontWeight: 'bold' },
  splitInput: { borderWidth: 1, borderColor: '#ddd', borderRadius: 8, padding: 8, width: 120, textAlign: 'center' },
  catBar: { backgroundColor: '#fff', paddingVertical: 8, paddingHorizontal: 4, maxHeight: 48 },
  catBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, marginHorizontal: 4, backgroundColor: '#f3f4f6' },
  catBtnActive: { backgroundColor: '#ea580c' },
  catBtnText: { fontSize: 14, color: '#666' },
  catBtnTextActive: { color: '#fff', fontWeight: '600' },
  menuList: { flex: 1 },
  menuItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', marginHorizontal: 12, marginVertical: 4, padding: 16, borderRadius: 12 },
  menuInfo: { flex: 1 },
  menuName: { fontSize: 16, fontWeight: '600' },
  menuPrice: { fontSize: 14, color: '#ea580c', marginTop: 2 },
  addBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#ea580c', justifyContent: 'center', alignItems: 'center' },
  addBtnText: { color: '#fff', fontSize: 24, fontWeight: 'bold' },
  cartPanel: { backgroundColor: '#fff', borderTopWidth: 2, borderTopColor: '#ea580c', padding: 16 },
  cartTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: 8 },
  cartItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 4 },
  cartItemName: { fontSize: 14 },
  qtyControls: { flexDirection: 'row', gap: 8 },
  qtyBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#f3f4f6', justifyContent: 'center', alignItems: 'center' },
  notesInput: { borderWidth: 1, borderColor: '#ddd', borderRadius: 8, padding: 10, marginTop: 8, fontSize: 14 },
  cartFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 },
  total: { fontSize: 22, fontWeight: 'bold', color: '#ea580c' },
  submitBtn: { backgroundColor: '#ea580c', paddingHorizontal: 24, paddingVertical: 14, borderRadius: 12 },
  submitText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  btnDisabled: { opacity: 0.6 },
});
