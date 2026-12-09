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

interface KVLike {
  get(key: string): Promise<string | null>;
  put(key: string, value: string): Promise<void>;
}

interface AssetsLike {
  fetch(request: Request): Promise<Response>;
}

export interface WorkerEnv {
  ASSETS: AssetsLike;
  L7_STORE?: KVLike;
  ADMIN_PASSCODE?: string;
  SESSION_SECRET?: string;
}

const STORE_KEY = 'l7prediction_store_v1';
const globalStoreRef = globalThis as unknown as {
  __l7Store?: StoreData;
  __l7SessionSecret?: string;
};

const encoder = new TextEncoder();

function getSessionSecret(env: WorkerEnv): string {
  if (env.SESSION_SECRET && env.SESSION_SECRET.trim().length > 0) {
    return env.SESSION_SECRET.trim();
  }
  if (!globalStoreRef.__l7SessionSecret) {
    const bytes = new Uint8Array(32);
    crypto.getRandomValues(bytes);
    globalStoreRef.__l7SessionSecret = toHex(bytes);
  }
  return globalStoreRef.__l7SessionSecret;
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function fromHex(hex: string): Uint8Array {
  const clean = hex.length % 2 === 0 ? hex : `0${hex}`;
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(str: string): Uint8Array {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

async function hashPassword(password: string): Promise<string> {
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, [
    'deriveBits',
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' },
    key,
    256
  );
  return `${toHex(salt)}:${toHex(new Uint8Array(bits))}`;
}

async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [saltHex, hashHex] = parts;
  if (!saltHex || !hashHex) return false;
  const salt = fromHex(saltHex);
  const expected = fromHex(hashHex);
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, [
    'deriveBits',
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: salt as BufferSource, iterations: 100000, hash: 'SHA-256' },
    key,
    expected.length * 8
  );
  return constantTimeEqual(new Uint8Array(bits), expected);
}

async function timingSafeCompareStrings(a: string, b: string): Promise<boolean> {
  const digestA = new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(a)));
  const digestB = new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(b)));
  return constantTimeEqual(digestA, digestB);
}

async function signToken(
  payload: Omit<TokenPayload, 'exp'>,
  secret: string,
  ttlSeconds = 60 * 60 * 24 * 7
): Promise<string> {
  const fullPayload: TokenPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = toBase64Url(encoder.encode(JSON.stringify(fullPayload)));
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuf = await crypto.subtle.sign('HMAC', key, encoder.encode(encoded));
  return `${encoded}.${toBase64Url(new Uint8Array(sigBuf))}`;
}

async function verifyToken(token: string, secret: string): Promise<TokenPayload | null> {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const expectedBuf = new Uint8Array(
    await crypto.subtle.sign('HMAC', key, encoder.encode(encoded))
  );
  const actualBuf = fromBase64Url(sig);
  if (!constantTimeEqual(actualBuf, expectedBuf)) return null;

  try {
    const decoded = JSON.parse(
      new TextDecoder().decode(fromBase64Url(encoded))
    ) as TokenPayload;
    if (!decoded || typeof decoded.exp !== 'number' || decoded.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

async function readStore(env: WorkerEnv): Promise<StoreData> {
  if (env.L7_STORE) {
    try {
      const raw = await env.L7_STORE.get(STORE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<StoreData>;
        return {
          users: Array.isArray(parsed.users) ? parsed.users : [],
          activities: Array.isArray(parsed.activities) ? parsed.activities : [],
          adminPasswordHash:
            typeof parsed.adminPasswordHash === 'string' ? parsed.adminPasswordHash : null,
        };
      }
    } catch {
      // Fall back to empty store
    }
  }
  if (!globalStoreRef.__l7Store) {
    globalStoreRef.__l7Store = { users: [], activities: [], adminPasswordHash: null };
  }
  return globalStoreRef.__l7Store;
}

async function writeStore(env: WorkerEnv, store: StoreData): Promise<void> {
  globalStoreRef.__l7Store = store;
  if (env.L7_STORE) {
    await env.L7_STORE.put(STORE_KEY, JSON.stringify(store));
  }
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
  const rand = new Uint8Array(3);
  crypto.getRandomValues(rand);
  const entry: StoredActivity = {
    id: `act-${Date.now()}-${toHex(rand)}`,
    userId,
    username,
    action: action.slice(0, 48),
    detail: detail.slice(0, 120),
    timestamp: new Date().toISOString(),
  };
  store.activities = [entry, ...store.activities].slice(0, 250);
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

async function parseJson(request: Request): Promise<Record<string, unknown>> {
  try {
    const parsed = await request.json();
    return typeof parsed === 'object' && parsed !== null
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

function extractBearer(request: Request): string | null {
  const header = request.headers.get('authorization');
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice(7).trim();
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    const pathname = url.pathname;

    if (!pathname.startsWith('/api/')) {
      return env.ASSETS.fetch(request);
    }

    const secret = getSessionSecret(env);

    // --- User Auth ---
    if (pathname === '/api/auth/register' && request.method === 'POST') {
      const body = await parseJson(request);
      const name = typeof body.name === 'string' ? body.name.trim() : '';
      const password = typeof body.password === 'string' ? body.password : '';
      const confirmPassword = typeof body.confirmPassword === 'string' ? body.confirmPassword : '';

      if (name.length < 2 || name.length > 32) {
        return json({ error: 'Name must be between 2 and 32 characters.' }, 400);
      }
      if (password.length < 4 || password.length > 64) {
        return json({ error: 'Password must be between 4 and 64 characters.' }, 400);
      }
      if (password !== confirmPassword) {
        return json({ error: 'Password and Confirm Password do not match.' }, 400);
      }

      const store = await readStore(env);
      const normalized = name.toLowerCase();
      if (store.users.some((u) => u.normalizedUsername === normalized)) {
        return json({ error: 'This name is already registered. Please log in.' }, 409);
      }

      const rand = new Uint8Array(4);
      crypto.getRandomValues(rand);
      const now = new Date().toISOString();
      const newUser: StoredUser = {
        id: `USR-${toHex(rand).toUpperCase()}`,
        username: name,
        normalizedUsername: normalized,
        passwordHash: await hashPassword(password),
        banned: false,
        createdAt: now,
        lastActiveAt: now,
        totalSyncs: 0,
      };

      store.users.unshift(newUser);
      appendActivity(store, newUser.id, newUser.username, 'Registered', 'Created new l7Prediction account');
      await writeStore(env, store);

      const token = await signToken({ sub: newUser.id, role: 'user' }, secret);
      return json({ token, user: sanitizeUser(newUser) }, 201);
    }

    if (pathname === '/api/auth/login' && request.method === 'POST') {
      const body = await parseJson(request);
      const name = typeof body.name === 'string' ? body.name.trim() : '';
      const password = typeof body.password === 'string' ? body.password : '';
      if (!name || !password) {
        return json({ error: 'Name and password are required.' }, 400);
      }

      const store = await readStore(env);
      const user = store.users.find((u) => u.normalizedUsername === name.toLowerCase());
      if (!user || !(await verifyPassword(password, user.passwordHash))) {
        return json({ error: 'Invalid name or password.' }, 401);
      }
      if (user.banned) {
        return json(
          { error: 'Your account has been banned by the administrator.', banned: true },
          403
        );
      }

      user.lastActiveAt = new Date().toISOString();
      appendActivity(store, user.id, user.username, 'Login', 'Signed into l7Prediction');
      await writeStore(env, store);

      const token = await signToken({ sub: user.id, role: 'user' }, secret);
      return json({ token, user: sanitizeUser(user) });
    }

    if (pathname === '/api/auth/me' && request.method === 'GET') {
      const token = extractBearer(request);
      const payload = token ? await verifyToken(token, secret) : null;
      if (!payload || payload.role !== 'user') {
        return json({ error: 'Authentication required.' }, 401);
      }
      const store = await readStore(env);
      const user = store.users.find((u) => u.id === payload.sub);
      if (!user) return json({ error: 'Account not found.' }, 401);
      if (user.banned) {
        return json(
          { error: 'Your account has been banned by the administrator.', banned: true },
          403
        );
      }
      return json({ user: sanitizeUser(user) });
    }

    if (pathname === '/api/activity' && request.method === 'POST') {
      const token = extractBearer(request);
      const payload = token ? await verifyToken(token, secret) : null;
      if (!payload || payload.role !== 'user') {
        return json({ error: 'Authentication required.' }, 401);
      }
      const store = await readStore(env);
      const user = store.users.find((u) => u.id === payload.sub);
      if (!user) return json({ error: 'Account not found.' }, 401);
      if (user.banned) {
        return json(
          { error: 'Your account has been banned by the administrator.', banned: true },
          403
        );
      }

      const body = await parseJson(request);
      const action =
        typeof body.action === 'string' && body.action.trim()
          ? body.action.trim()
          : 'Prediction Sync';
      const detail =
        typeof body.detail === 'string' ? body.detail.trim() : 'Synced Wingo prediction';
      const incrementSync = body.incrementSync !== false;

      user.lastActiveAt = new Date().toISOString();
      if (incrementSync) user.totalSyncs += 1;
      appendActivity(store, user.id, user.username, action, detail);
      await writeStore(env, store);

      return json({ ok: true, user: sanitizeUser(user) });
    }

    // --- Admin API ---
    if (pathname === '/api/admin/status' && request.method === 'GET') {
      const envPass = env.ADMIN_PASSCODE?.trim();
      if (envPass) return json({ configured: true, mode: 'env' });
      const store = await readStore(env);
      if (store.adminPasswordHash) return json({ configured: true, mode: 'claimed' });
      return json({ configured: false, mode: 'unclaimed' });
    }

    if (pathname === '/api/admin/claim' && request.method === 'POST') {
      const envPass = env.ADMIN_PASSCODE?.trim();
      if (envPass) {
        return json({ error: 'Admin passcode is managed via environment configuration.' }, 403);
      }
      const store = await readStore(env);
      if (store.adminPasswordHash) {
        return json({ error: 'Admin password has already been configured.' }, 409);
      }
      const body = await parseJson(request);
      const password = typeof body.password === 'string' ? body.password : '';
      const confirmPassword =
        typeof body.confirmPassword === 'string' ? body.confirmPassword : '';
      if (password.length < 4 || password.length > 64) {
        return json({ error: 'Admin password must be between 4 and 64 characters.' }, 400);
      }
      if (password !== confirmPassword) {
        return json({ error: 'Passwords do not match.' }, 400);
      }

      store.adminPasswordHash = await hashPassword(password);
      await writeStore(env, store);
      const token = await signToken({ sub: 'admin', role: 'admin' }, secret, 60 * 60 * 12);
      return json({ token }, 201);
    }

    if (pathname === '/api/admin/login' && request.method === 'POST') {
      const body = await parseJson(request);
      const password = typeof body.password === 'string' ? body.password : '';
      if (!password) return json({ error: 'Admin password is required.' }, 400);

      const envPass = env.ADMIN_PASSCODE?.trim();
      if (envPass) {
        if (!(await timingSafeCompareStrings(password, envPass))) {
          return json({ error: 'Incorrect admin password.' }, 401);
        }
        const token = await signToken({ sub: 'admin', role: 'admin' }, secret, 60 * 60 * 12);
        return json({ token });
      }

      const store = await readStore(env);
      if (!store.adminPasswordHash) {
        return json({ error: 'Admin password is not configured yet.' }, 400);
      }
      if (!(await verifyPassword(password, store.adminPasswordHash))) {
        return json({ error: 'Incorrect admin password.' }, 401);
      }
      const token = await signToken({ sub: 'admin', role: 'admin' }, secret, 60 * 60 * 12);
      return json({ token });
    }

    if (pathname === '/api/admin/overview' && request.method === 'GET') {
      const token = extractBearer(request);
      const payload = token ? await verifyToken(token, secret) : null;
      if (!payload || payload.role !== 'admin') {
        return json({ error: 'Admin authentication required.' }, 401);
      }

      const store = await readStore(env);
      const users = store.users.map(sanitizeUser);
      const totalUsers = users.length;
      const bannedUsers = users.filter((u) => u.banned).length;
      const activeUsers = totalUsers - bannedUsers;

      return json({
        totalUsers,
        activeUsers,
        bannedUsers,
        users,
        activities: store.activities,
      });
    }

    const banMatch = pathname.match(/^\/api\/admin\/users\/([^/]+)\/ban$/);
    if (banMatch && request.method === 'POST') {
      const token = extractBearer(request);
      const payload = token ? await verifyToken(token, secret) : null;
      if (!payload || payload.role !== 'admin') {
        return json({ error: 'Admin authentication required.' }, 401);
      }

      const userId = decodeURIComponent(banMatch[1]);
      const body = await parseJson(request);
      const banned = Boolean(body.banned);

      const store = await readStore(env);
      const user = store.users.find((u) => u.id === userId);
      if (!user) return json({ error: 'User not found.' }, 404);

      user.banned = banned;
      appendActivity(
        store,
        user.id,
        user.username,
        banned ? 'Banned' : 'Unbanned',
        banned ? 'Account banned by Admin' : 'Account unbanned by Admin'
      );
      await writeStore(env, store);

      return json({ user: sanitizeUser(user) });
    }

    return json({ error: 'Not found.' }, 404);
  },
};
