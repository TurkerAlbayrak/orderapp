import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { readDB, writeDB } from '../db.js';
import { authMiddleware, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(authMiddleware);

const TABLE_STATUSES = ['empty', 'occupied', 'reserved', 'cleaning'];

router.get('/', (req, res) => {
  const db = readDB();
  const tables = db.tables.filter((t) => t.branchId === req.user.branchId);
  res.json(tables);
});

router.post('/', requireRole('admin', 'manager'), (req, res) => {
  const { number, capacity } = req.body;
  const db = readDB();
  const id = uuidv4();
  const table = {
    id,
    number,
    capacity,
    status: 'empty',
    branchId: req.user.branchId,
    mergedWith: null,
    qrCode: `table-${id}`,
  };
  db.tables.push(table);
  writeDB(db);
  req.app.get('io')?.emit('tables:updated', db.tables.filter((t) => t.branchId === req.user.branchId));
  res.status(201).json(table);
});

router.put('/:id', requireRole('admin', 'manager', 'waiter'), (req, res) => {
  const db = readDB();
  const idx = db.tables.findIndex((t) => t.id === req.params.id && t.branchId === req.user.branchId);
  if (idx === -1) return res.status(404).json({ error: 'Table not found' });

  const { number, capacity, status } = req.body;
  if (status && !TABLE_STATUSES.includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }

  db.tables[idx] = {
    ...db.tables[idx],
    ...(number !== undefined && { number }),
    ...(capacity !== undefined && { capacity }),
    ...(status !== undefined && { status }),
  };
  writeDB(db);
  req.app.get('io')?.emit('tables:updated', db.tables.filter((t) => t.branchId === req.user.branchId));
  res.json(db.tables[idx]);
});

router.delete('/:id', requireRole('admin', 'manager'), (req, res) => {
  const db = readDB();
  const idx = db.tables.findIndex((t) => t.id === req.params.id && t.branchId === req.user.branchId);
  if (idx === -1) return res.status(404).json({ error: 'Table not found' });
  db.tables.splice(idx, 1);
  writeDB(db);
  req.app.get('io')?.emit('tables:updated', db.tables.filter((t) => t.branchId === req.user.branchId));
  res.json({ success: true });
});

router.post('/merge', requireRole('admin', 'manager', 'waiter'), (req, res) => {
  const { tableIds } = req.body;
  if (!tableIds || tableIds.length < 2) {
    return res.status(400).json({ error: 'At least 2 tables required' });
  }
  const db = readDB();
  const tables = tableIds.map((id) => db.tables.find((t) => t.id === id && t.branchId === req.user.branchId));
  if (tables.some((t) => !t)) return res.status(404).json({ error: 'Table not found' });

  const primaryId = tableIds[0];
  tableIds.slice(1).forEach((id) => {
    const idx = db.tables.findIndex((t) => t.id === id);
    if (idx !== -1) {
      db.tables[idx].mergedWith = primaryId;
      db.tables[idx].status = 'occupied';
    }
  });
  const primaryIdx = db.tables.findIndex((t) => t.id === primaryId);
  if (primaryIdx !== -1) db.tables[primaryIdx].status = 'occupied';

  writeDB(db);
  req.app.get('io')?.emit('tables:updated', db.tables.filter((t) => t.branchId === req.user.branchId));
  res.json(db.tables.filter((t) => tableIds.includes(t.id)));
});

export default router;
