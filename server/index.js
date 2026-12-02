import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { readDb, writeDb } from './db.js';
import { createDemoState, createFreshUserState, normalizeState, scaleStateToCurrency } from './seed.js';
import { generateSpendXIntelligenceReply } from './aiEngine.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 4000;
const JWT_SECRET = process.env.JWT_SECRET || 'spendx-dev-secret-change-in-prod-2026';

app.use(cors());
app.use(express.json({ limit: '12mb' }));

function signToken(user) {
  return jwt.sign({ sub: user.id, email: user.email, name: user.name }, JWT_SECRET, {
    expiresIn: '7d',
  });
}

function authMiddleware(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = payload;
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired session token' });
  }
}

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'SpendX API', timestamp: new Date().toISOString() });
});

app.get('/api/demo', (_req, res) => {
  res.json(normalizeState(createDemoState()));
});

app.post('/api/ai/chat', async (req, res) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  const { question, context, isDemo } = req.body || {};

  if (!question || typeof question !== 'string') {
    return res.status(400).json({ error: 'Question text is required' });
  }
  if (!isDemo) {
    if (!token) return res.status(401).json({ error: 'Authentication required' });
    try {
      jwt.verify(token, JWT_SECRET);
    } catch {
      return res.status(401).json({ error: 'Invalid or expired session token' });
    }
  }

  const reply = await generateSpendXIntelligenceReply(question, context || {});
  return res.json(reply);
});

app.post('/api/auth/register', async (req, res) => {
  const { name, email, password, currency = 'USD', seedWithSample = false } = req.body || {};
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required' });
  }
  if (String(password).length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }
  const normalizedEmail = String(email).trim().toLowerCase();
  const db = readDb();
  if (db.users.some((u) => u.email === normalizedEmail)) {
    return res.status(409).json({ error: 'An account with this email already exists' });
  }

  const passwordHash = await bcrypt.hash(String(password), 10);
  const user = {
    id: crypto.randomUUID(),
    name: String(name).trim(),
    email: normalizedEmail,
    passwordHash,
    currency,
    createdAt: new Date().toISOString(),
  };

  let initialState;
  if (seedWithSample) {
    const demo = scaleStateToCurrency(createDemoState(), currency);
    initialState = {
      ...demo,
      isDemo: false,
      currency,
      profile: {
        ...demo.profile,
        name: user.name,
        email: user.email,
        role: 'Private Wealth Member',
      },
    };
  } else {
    initialState = createFreshUserState(user);
  }

  db.users.push(user);
  db.userStates[user.id] = initialState;
  writeDb(db);

  const token = signToken(user);
  return res.status(201).json({
    token,
    user: { id: user.id, name: user.name, email: user.email, currency: user.currency },
    state: initialState,
  });
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }
  const normalizedEmail = String(email).trim().toLowerCase();
  const db = readDb();
  const user = db.users.find((u) => u.email === normalizedEmail);
  if (!user) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }
  const valid = await bcrypt.compare(String(password), user.passwordHash);
  if (!valid) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  let state = db.userStates[user.id];
  if (!state) {
    state = createFreshUserState(user);
    db.userStates[user.id] = state;
    writeDb(db);
  }
  state = normalizeState(state);

  const token = signToken(user);
  return res.json({
    token,
    user: { id: user.id, name: user.name, email: user.email, currency: user.currency },
    state,
  });
});

app.get('/api/auth/me', authMiddleware, (req, res) => {
  const db = readDb();
  const user = db.users.find((u) => u.id === req.user.sub);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }
  return res.json({
    user: { id: user.id, name: user.name, email: user.email, currency: user.currency },
  });
});

app.post('/api/auth/logout', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/state', authMiddleware, (req, res) => {
  const db = readDb();
  const user = db.users.find((u) => u.id === req.user.sub);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }
  let state = db.userStates[user.id];
  if (!state) {
    state = createFreshUserState(user);
    db.userStates[user.id] = state;
    writeDb(db);
  }
  return res.json({ state: normalizeState({ ...state, isDemo: false }) });
});

app.put('/api/state', authMiddleware, (req, res) => {
  const { state } = req.body || {};
  if (!state || !Array.isArray(state.workspaces)) {
    return res.status(400).json({ error: 'Valid financial state payload is required' });
  }
  for (const ws of state.workspaces) {
    for (const tx of ws.transactions || []) {
      if (!Number.isFinite(Number(tx.amount)) || Number(tx.amount) < 0) {
        return res.status(400).json({ error: 'Invalid transaction amount detected' });
      }
    }
    for (const sub of ws.subscriptions || []) {
      if (!Number.isFinite(Number(sub.amount)) || Number(sub.amount) < 0) {
        return res.status(400).json({ error: 'Invalid subscription amount detected' });
      }
    }
  }
  const db = readDb();
  const user = db.users.find((u) => u.id === req.user.sub);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }
  db.userStates[user.id] = normalizeState({
    ...state,
    isDemo: false,
    updatedAt: new Date().toISOString(),
  });
  writeDb(db);
  return res.json({ ok: true, updatedAt: db.userStates[user.id].updatedAt });
});

app.post('/api/restore', authMiddleware, (req, res) => {
  const { backup } = req.body || {};
  if (!backup || !Array.isArray(backup.workspaces) || backup.workspaces.length === 0) {
    return res.status(400).json({ error: 'Invalid SpendX backup file' });
  }
  const db = readDb();
  db.userStates[req.user.sub] = normalizeState({
    ...backup,
    isDemo: false,
    updatedAt: new Date().toISOString(),
  });
  writeDb(db);
  return res.json({ ok: true, state: db.userStates[req.user.sub] });
});

// Serve built frontend in production if dist exists
const distDir = path.join(__dirname, '..', 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`SpendX API running at http://localhost:${PORT}`);
});
