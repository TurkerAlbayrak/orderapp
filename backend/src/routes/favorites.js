import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { readDB, writeDB } from '../db.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();
router.use(authMiddleware);

router.get('/', (req, res) => {
  const db = readDB();
  const favs = db.favorites.filter((f) => f.userId === req.user.id);
  res.json(favs);
});

router.post('/', (req, res) => {
  const { name, items } = req.body;
  const db = readDB();
  const fav = { id: uuidv4(), userId: req.user.id, name, items };
  db.favorites.push(fav);
  writeDB(db);
  res.status(201).json(fav);
});

router.delete('/:id', (req, res) => {
  const db = readDB();
  db.favorites = db.favorites.filter((f) => f.id !== req.params.id || f.userId !== req.user.id);
  writeDB(db);
  res.json({ success: true });
});

export default router;
