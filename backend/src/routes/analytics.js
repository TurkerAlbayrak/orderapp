import { Router } from 'express';
import { readDB } from '../db.js';
import { authMiddleware, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(authMiddleware);
router.use(requireRole('admin', 'manager'));

router.get('/dashboard', (req, res) => {
  const db = readDB();
  const branchId = req.user.branchId;
  const orders = db.orders.filter((o) => o.branchId === branchId);
  const delivered = orders.filter((o) => o.status === 'delivered');
  const today = new Date().toISOString().split('T')[0];

  const todayOrders = delivered.filter((o) => o.createdAt.startsWith(today));
  const todayRevenue = todayOrders.reduce((s, o) => s + o.total, 0);

  const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString();
  const weekOrders = delivered.filter((o) => o.createdAt >= weekAgo);
  const weekRevenue = weekOrders.reduce((s, o) => s + o.total, 0);

  const itemCounts = {};
  delivered.forEach((o) => {
    o.items.forEach((i) => {
      itemCounts[i.menuItemId] = (itemCounts[i.menuItemId] || 0) + i.quantity;
    });
  });
  const topItems = Object.entries(itemCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([id, count]) => {
      const item = db.menuItems.find((m) => m.id === id);
      return { id, name: item?.name, count, revenue: count * (item?.price || 0) };
    });

  const waiterStats = {};
  delivered.forEach((o) => {
    if (!waiterStats[o.waiterId]) {
      waiterStats[o.waiterId] = { name: o.waiterName, orders: 0, revenue: 0 };
    }
    waiterStats[o.waiterId].orders++;
    waiterStats[o.waiterId].revenue += o.total;
  });

  const tables = db.tables.filter((t) => t.branchId === branchId);
  const occupied = tables.filter((t) => t.status === 'occupied').length;
  const occupancyRate = tables.length ? Math.round((occupied / tables.length) * 100) : 0;

  const hourlyData = Array.from({ length: 24 }, (_, h) => ({ hour: h, orders: 0, revenue: 0 }));
  todayOrders.forEach((o) => {
    const h = new Date(o.createdAt).getHours();
    hourlyData[h].orders++;
    hourlyData[h].revenue += o.total;
  });

  const dailyRevenue = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(Date.now() - (6 - i) * 86400000);
    const dateStr = d.toISOString().split('T')[0];
    const dayOrders = delivered.filter((o) => o.createdAt.startsWith(dateStr));
    return {
      date: dateStr,
      revenue: dayOrders.reduce((s, o) => s + o.total, 0),
      orders: dayOrders.length,
    };
  });

  res.json({
    todayRevenue,
    todayOrders: todayOrders.length,
    weekRevenue,
    weekOrders: weekOrders.length,
    activeOrders: orders.filter((o) => o.status !== 'delivered').length,
    topItems,
    waiterStats: Object.values(waiterStats),
    occupancyRate,
    totalTables: tables.length,
    hourlyData,
    dailyRevenue,
  });
});

export default router;
