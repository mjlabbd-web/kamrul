import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';

dotenv.config();

interface StoredUser {
  id: string;
  username: string;
  normalizedUsername: string;
  passwordHash: string;
  banned: boolean;
  createdAt: string;
  lastActiveAt: string;
  totalSyncs: number;
}

interface StoredActivity {
  id: string;
  userId: string;
  username: string;
  action: string;
  detail: string;
  timestamp: string;
}

interface StoreData {
  users: StoredUser[];
  activities: StoredActivity[];
  adminPasswordHash: string | null;
}

interface TokenPayload {
  sub: string;
  role: 'user' | 'admin';
  exp: number;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');
const PORT = 3000;

// Session signing secret from env or ephemeral in-memory random bytes
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length > 0
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

function ensureStore(): StoreData {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    const initial: StoreData = {
      users: [],
      activities: [],
      adminPasswordHash: null,
    };
    fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreData>;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      activities: Array.isArray(parsed.activities) ? parsed.activities : [],
      adminPasswordHash: typeof parsed.adminPasswordHash === 'string' ? parsed.adminPasswordHash : null,
    };
  } catch {
    return { users: [], activities: [], adminPasswordHash: null };
  }
}

function saveStore(store: StoreData): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, hexHash] = parts;
  if (!salt || !hexHash) return false;
  const expectedBuf = Buffer.from(hexHash, 'hex');
  const actualBuf = crypto.scryptSync(password, salt, 64);
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

function timingSafeCompareStrings(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function signToken(payload: Omit<TokenPayload, 'exp'>, ttlSeconds = 60 * 60 * 24 * 7): string {
  const fullPayload: TokenPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const decoded = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as TokenPayload;
    if (!decoded || typeof decoded.exp !== 'number' || decoded.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice(7).trim();
}

function sanitizeUser(u: StoredUser) {
  return {
    id: u.id,
    username: u.username,
    banned: u.banned,
    createdAt: u.createdAt,
    lastActiveAt: u.lastActiveAt,
    totalSyncs: u.totalSyncs,
  };
}

function appendActivity(
  store: StoreData,
  userId: string,
  username: string,
  action: string,
  detail: string
): void {
  const entry: StoredActivity = {
    id: `act-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
    userId,
    username,
    action: action.slice(0, 48),
    detail: detail.slice(0, 120),
    timestamp: new Date().toISOString(),
  };
  store.activities = [entry, ...store.activities].slice(0, 250);
}

interface AuthedRequest extends Request {
  authPayload?: TokenPayload;
}

function requireAuth(role: 'user' | 'admin') {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    const token = extractBearerToken(req);
    if (!token) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const payload = verifyToken(token);
    if (!payload || payload.role !== role) {
      res.status(401).json({ error: 'Invalid or expired session.' });
      return;
    }
    req.authPayload = payload;
    next();
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  // Ensure initial data directory exists
  ensureStore();

  // --- User Auth API ---
  app.post('/api/auth/register', (req: Request, res: Response) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const confirmPassword =
      typeof req.body?.confirmPassword === 'string' ? req.body.confirmPassword : '';

    if (name.length < 2 || name.length > 32) {
      res.status(400).json({ error: 'Name must be between 2 and 32 characters.' });
      return;
    }
    if (password.length < 4 || password.length > 64) {
      res.status(400).json({ error: 'Password must be between 4 and 64 characters.' });
      return;
    }
    if (password !== confirmPassword) {
      res.status(400).json({ error: 'Password and Confirm Password do not match.' });
      return;
    }

    const store = ensureStore();
    const normalized = name.toLowerCase();
    const existing = store.users.find((u) => u.normalizedUsername === normalized);
    if (existing) {
      res.status(409).json({ error: 'This name is already registered. Please log in.' });
      return;
    }

    const now = new Date().toISOString();
    const newUser: StoredUser = {
      id: `USR-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
      username: name,
      normalizedUsername: normalized,
      passwordHash: hashPassword(password),
      banned: false,
      createdAt: now,
      lastActiveAt: now,
      totalSyncs: 0,
    };

    store.users.unshift(newUser);
    appendActivity(store, newUser.id, newUser.username, 'Registered', 'Created new l7Prediction account');
    saveStore(store);

    const token = signToken({ sub: newUser.id, role: 'user' });
    res.status(201).json({ token, user: sanitizeUser(newUser) });
  });

  app.post('/api/auth/login', (req: Request, res: Response) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!name || !password) {
      res.status(400).json({ error: 'Name and password are required.' });
      return;
    }

    const store = ensureStore();
    const normalized = name.toLowerCase();
    const user = store.users.find((u) => u.normalizedUsername === normalized);

    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid name or password.' });
      return;
    }

    if (user.banned) {
      res.status(403).json({
        error: 'Your account has been banned by the administrator.',
        banned: true,
      });
      return;
    }

    user.lastActiveAt = new Date().toISOString();
    appendActivity(store, user.id, user.username, 'Login', 'Signed into l7Prediction');
    saveStore(store);

    const token = signToken({ sub: user.id, role: 'user' });
    res.json({ token, user: sanitizeUser(user) });
  });

  app.get('/api/auth/me', requireAuth('user'), (req: AuthedRequest, res: Response) => {
    const store = ensureStore();
    const user = store.users.find((u) => u.id === req.authPayload?.sub);
    if (!user) {
      res.status(401).json({ error: 'Account not found.' });
      return;
    }
    if (user.banned) {
      res.status(403).json({
        error: 'Your account has been banned by the administrator.',
        banned: true,
      });
      return;
    }
    res.json({ user: sanitizeUser(user) });
  });

  app.post('/api/activity', requireAuth('user'), (req: AuthedRequest, res: Response) => {
    const store = ensureStore();
    const user = store.users.find((u) => u.id === req.authPayload?.sub);
    if (!user) {
      res.status(401).json({ error: 'Account not found.' });
      return;
    }
    if (user.banned) {
      res.status(403).json({
        error: 'Your account has been banned by the administrator.',
        banned: true,
      });
      return;
    }

    const action =
      typeof req.body?.action === 'string' && req.body.action.trim()
        ? req.body.action.trim()
        : 'Prediction Sync';
    const detail =
      typeof req.body?.detail === 'string' ? req.body.detail.trim() : 'Synced Wingo prediction';
    const incrementSync = req.body?.incrementSync !== false;

    user.lastActiveAt = new Date().toISOString();
    if (incrementSync) {
      user.totalSyncs += 1;
    }
    appendActivity(store, user.id, user.username, action, detail);
    saveStore(store);

    res.json({ ok: true, user: sanitizeUser(user) });
  });

  // --- Admin Panel API (/admin) ---
  app.get('/api/admin/status', (_req: Request, res: Response) => {
    const envPass = process.env.ADMIN_PASSCODE?.trim();
    if (envPass) {
      res.json({ configured: true, mode: 'env' });
      return;
    }
    const store = ensureStore();
    if (store.adminPasswordHash) {
      res.json({ configured: true, mode: 'claimed' });
      return;
    }
    res.json({ configured: false, mode: 'unclaimed' });
  });

  app.post('/api/admin/claim', (req: Request, res: Response) => {
    const envPass = process.env.ADMIN_PASSCODE?.trim();
    if (envPass) {
      res.status(403).json({ error: 'Admin passcode is managed via environment configuration.' });
      return;
    }
    const store = ensureStore();
    if (store.adminPasswordHash) {
      res.status(409).json({ error: 'Admin password has already been configured.' });
      return;
    }

    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const confirmPassword =
      typeof req.body?.confirmPassword === 'string' ? req.body.confirmPassword : '';
    if (password.length < 4 || password.length > 64) {
      res.status(400).json({ error: 'Admin password must be between 4 and 64 characters.' });
      return;
    }
    if (password !== confirmPassword) {
      res.status(400).json({ error: 'Passwords do not match.' });
      return;
    }

    store.adminPasswordHash = hashPassword(password);
    saveStore(store);

    const token = signToken({ sub: 'admin', role: 'admin' }, 60 * 60 * 12);
    res.status(201).json({ token });
  });

  app.post('/api/admin/login', (req: Request, res: Response) => {
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!password) {
      res.status(400).json({ error: 'Admin password is required.' });
      return;
    }

    const envPass = process.env.ADMIN_PASSCODE?.trim();
    if (envPass) {
      if (!timingSafeCompareStrings(password, envPass)) {
        res.status(401).json({ error: 'Incorrect admin password.' });
        return;
      }
      const token = signToken({ sub: 'admin', role: 'admin' }, 60 * 60 * 12);
      res.json({ token });
      return;
    }

    const store = ensureStore();
    if (!store.adminPasswordHash) {
      res.status(400).json({ error: 'Admin password is not configured yet.' });
      return;
    }
    if (!verifyPassword(password, store.adminPasswordHash)) {
      res.status(401).json({ error: 'Incorrect admin password.' });
      return;
    }

    const token = signToken({ sub: 'admin', role: 'admin' }, 60 * 60 * 12);
    res.json({ token });
  });

  app.get('/api/admin/overview', requireAuth('admin'), (_req: AuthedRequest, res: Response) => {
    const store = ensureStore();
    const users = store.users.map(sanitizeUser);
    const totalUsers = users.length;
    const bannedUsers = users.filter((u) => u.banned).length;
    const activeUsers = totalUsers - bannedUsers;

    res.json({
      totalUsers,
      activeUsers,
      bannedUsers,
      users,
      activities: store.activities,
    });
  });

  app.post(
    '/api/admin/users/:id/ban',
    requireAuth('admin'),
    (req: AuthedRequest, res: Response) => {
      const userId = req.params.id;
      const banned = Boolean(req.body?.banned);
      const store = ensureStore();
      const user = store.users.find((u) => u.id === userId);
      if (!user) {
        res.status(404).json({ error: 'User not found.' });
        return;
      }

      user.banned = banned;
      appendActivity(
        store,
        user.id,
        user.username,
        banned ? 'Banned' : 'Unbanned',
        banned ? 'Account banned by Admin' : 'Account unbanned by Admin'
      );
      saveStore(store);

      res.json({ user: sanitizeUser(user) });
    }
  );

  // Vite middleware in development, static dist in production
  if (process.env.NODE_ENV !== 'production') {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`l7Prediction server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
