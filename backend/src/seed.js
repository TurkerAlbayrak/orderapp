import bcrypt from 'bcryptjs';
import { readDB, writeDB } from './db.js';

const password = await bcrypt.hash('password123', 10);
const db = readDB();

db.users = db.users.map((u) => ({ ...u, password }));
writeDB(db);
console.log('Seed complete. All users password: password123');
