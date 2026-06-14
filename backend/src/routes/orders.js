import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { readDB, writeDB } from '../db.js';
import { authMiddleware, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(authMiddleware);

const ORDER_STATUSES = ['received', 'preparing', 'ready', 'delivered'];

function calcTotal(items) {
  return items.reduce((sum, item) => sum + item.price * item.quantity * (1 - (item.discount || 0) / 100), 0);
}

function updateBestSellers(db, orderItems) {
  const counts = {};
  db.orders.forEach((o) => {
    if (o.status === 'delivered') {
      o.items.forEach((i) => {
        counts[i.menuItemId] = (counts[i.menuItemId] || 0) + i.quantity;
      });
    }
  });
  orderItems.forEach((i) => {
    counts[i.menuItemId] = (counts[i.menuItemId] || 0) + i.quantity;
  });

  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id]) => id);
  db.menuItems.forEach((item) => {
    item.isBestSeller = sorted.includes(item.id);
  });
}

router.get('/', (req, res) => {
  const db = readDB();
  let orders = db.orders.filter((o) => o.branchId === req.user.branchId);
  if (req.query.status) orders = orders.filter((o) => o.status === req.query.status);
  if (req.query.active === 'true') orders = orders.filter((o) => o.status !== 'delivered');
  orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json(orders);
});

router.get('/:id', (req, res) => {
  const db = readDB();
  const order = db.orders.find((o) => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: 'Not found' });
  res.json(order);
});

router.post('/', requireRole('admin', 'manager', 'waiter'), (req, res) => {
  const { tableId, items, notes, splitGroup, priority } = req.body;
  const db = readDB();

  const table = db.tables.find((t) => t.id === tableId);
  if (!table) return res.status(404).json({ error: 'Table not found' });

  const enrichedItems = items.map((item) => {
    const menuItem = db.menuItems.find((m) => m.id === item.menuItemId);
    return {
      ...item,
      name: menuItem?.name || item.name,
      price: menuItem?.price || item.price,
      discount: menuItem?.discount || 0,
      prepTime: menuItem?.prepTime || 10,
    };
  });

  const order = {
    id: uuidv4(),
    tableId,
    tableNumber: table.number,
    items: enrichedItems,
    notes: notes || '',
    splitGroup: splitGroup || null,
    priority: priority || 'normal',
    status: 'received',
    total: calcTotal(enrichedItems),
    branchId: req.user.branchId,
    waiterId: req.user.id,
    waiterName: req.user.name,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  db.orders.push(order);

  const tableIdx = db.tables.findIndex((t) => t.id === tableId);
  if (tableIdx !== -1) db.tables[tableIdx].status = 'occupied';

  writeDB(db);
  const io = req.app.get('io');
  io?.emit('orders:new', order);
  io?.emit('tables:updated', db.tables.filter((t) => t.branchId === req.user.branchId));
  res.status(201).json(order);
});

router.patch('/:id/status', requireRole('admin', 'manager', 'waiter', 'kitchen'), (req, res) => {
  const { status } = req.body;
  if (!ORDER_STATUSES.includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }

  const db = readDB();
  const idx = db.orders.findIndex((o) => o.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });

  db.orders[idx].status = status;
  db.orders[idx].updatedAt = new Date().toISOString();

  if (status === 'delivered') {
    updateBestSellers(db, []);
    const tableId = db.orders[idx].tableId;
    const activeOrders = db.orders.filter(
      (o) => o.tableId === tableId && o.status !== 'delivered' && o.id !== db.orders[idx].id
    );
    if (activeOrders.length === 0) {
      const tableIdx = db.tables.findIndex((t) => t.id === tableId);
      if (tableIdx !== -1) db.tables[tableIdx].status = 'cleaning';
    }
  }

  writeDB(db);
  const io = req.app.get('io');
  io?.emit('orders:updated', db.orders[idx]);
  io?.emit('tables:updated', db.tables.filter((t) => t.branchId === req.user.branchId));
  res.json(db.orders[idx]);
});

router.post('/sync', requireRole('admin', 'manager', 'waiter'), (req, res) => {
  const { offlineOrders } = req.body;
  const db = readDB();
  const synced = [];

  for (const offline of offlineOrders || []) {
    const table = db.tables.find((t) => t.id === offline.tableId);
    if (!table) continue;

    const order = {
      id: offline.id || uuidv4(),
      ...offline,
      branchId: req.user.branchId,
      waiterId: req.user.id,
      waiterName: req.user.name,
      status: 'received',
      createdAt: offline.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    db.orders.push(order);
    synced.push(order);
    req.app.get('io')?.emit('orders:new', order);
  }

  writeDB(db);
  res.json({ synced });
});

export default router;
