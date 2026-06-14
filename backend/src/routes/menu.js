import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { readDB, writeDB } from '../db.js';
import { authMiddleware, requireRole } from '../middleware/auth.js';

const router = Router();

router.get('/public/:branchId', (req, res) => {
  const db = readDB();
  const categories = db.categories.filter((c) => c.branchId === req.params.branchId);
  const items = db.menuItems.filter((i) => i.branchId === req.params.branchId && i.inStock);
  res.json({ categories, items });
});

router.use(authMiddleware);

router.get('/categories', (req, res) => {
  const db = readDB();
  res.json(db.categories.filter((c) => c.branchId === req.user.branchId).sort((a, b) => a.sortOrder - b.sortOrder));
});

router.post('/categories', requireRole('admin', 'manager'), (req, res) => {
  const db = readDB();
  const category = { id: uuidv4(), ...req.body, branchId: req.user.branchId };
  db.categories.push(category);
  writeDB(db);
  res.status(201).json(category);
});

router.put('/categories/:id', requireRole('admin', 'manager'), (req, res) => {
  const db = readDB();
  const idx = db.categories.findIndex((c) => c.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  db.categories[idx] = { ...db.categories[idx], ...req.body };
  writeDB(db);
  res.json(db.categories[idx]);
});

router.delete('/categories/:id', requireRole('admin', 'manager'), (req, res) => {
  const db = readDB();
  db.categories = db.categories.filter((c) => c.id !== req.params.id);
  db.menuItems = db.menuItems.filter((i) => i.categoryId !== req.params.id);
  writeDB(db);
  res.json({ success: true });
});

router.get('/items', (req, res) => {
  const db = readDB();
  res.json(db.menuItems.filter((i) => i.branchId === req.user.branchId));
});

router.post('/items', requireRole('admin', 'manager'), (req, res) => {
  const db = readDB();
  const item = { id: uuidv4(), isBestSeller: false, inStock: true, discount: 0, ...req.body, branchId: req.user.branchId };
  db.menuItems.push(item);
  writeDB(db);
  res.status(201).json(item);
});

router.put('/items/:id', requireRole('admin', 'manager'), (req, res) => {
  const db = readDB();
  const idx = db.menuItems.findIndex((i) => i.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  db.menuItems[idx] = { ...db.menuItems[idx], ...req.body };
  writeDB(db);
  res.json(db.menuItems[idx]);
});

router.delete('/items/:id', requireRole('admin', 'manager'), (req, res) => {
  const db = readDB();
  db.menuItems = db.menuItems.filter((i) => i.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
});

export default router;
