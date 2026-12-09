interface StoreData {
  appPasswordHash: string | null;
}

interface TokenPayload {
  role: 'member';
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
  APP_PASSCODE?: string;
  SESSION_SECRET?: string;
}

const STORE_KEY = 'l7prediction_pass_v1';
const globalStoreRef = globalThis as unknown as {
  __l7PassStore?: StoreData;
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

async function signToken(secret: string, ttlSeconds = 60 * 60 * 24 * 7): Promise<string> {
  const payload: TokenPayload = {
    role: 'member',
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = toBase64Url(encoder.encode(JSON.stringify(payload)));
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
          appPasswordHash:
            typeof parsed.appPasswordHash === 'string' ? parsed.appPasswordHash : null,
        };
      }
    } catch {
      // Ignore KV read error
    }
  }
  if (!globalStoreRef.__l7PassStore) {
    globalStoreRef.__l7PassStore = { appPasswordHash: null };
  }
  return globalStoreRef.__l7PassStore;
}

async function writeStore(env: WorkerEnv, store: StoreData): Promise<void> {
  globalStoreRef.__l7PassStore = store;
  if (env.L7_STORE) {
    await env.L7_STORE.put(STORE_KEY, JSON.stringify(store));
  }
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

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    const pathname = url.pathname;

    if (!pathname.startsWith('/api/')) {
      return env.ASSETS.fetch(request);
    }

    const secret = getSessionSecret(env);

    if (pathname === '/api/auth/status' && request.method === 'GET') {
      const envPass = env.APP_PASSCODE?.trim();
      if (envPass) return json({ configured: true });
      const store = await readStore(env);
      return json({ configured: Boolean(store.appPasswordHash) });
    }

    if (pathname === '/api/auth/setup' && request.method === 'POST') {
      const envPass = env.APP_PASSCODE?.trim();
      if (envPass) {
        return json({ error: 'Login password is configured via environment.' }, 403);
      }
      const store = await readStore(env);
      if (store.appPasswordHash) {
        return json({ error: 'Login password is already configured.' }, 409);
      }
      const body = await parseJson(request);
      const password = typeof body.password === 'string' ? body.password : '';
      const confirmPassword =
        typeof body.confirmPassword === 'string' ? body.confirmPassword : '';
      if (password.length < 4 || password.length > 64) {
        return json({ error: 'Password must be between 4 and 64 characters.' }, 400);
      }
      if (password !== confirmPassword) {
        return json({ error: 'Password and Confirm Password do not match.' }, 400);
      }

      store.appPasswordHash = await hashPassword(password);
      await writeStore(env, store);
      return json({ token: await signToken(secret) }, 201);
    }

    if (pathname === '/api/auth/login' && request.method === 'POST') {
      const body = await parseJson(request);
      const password = typeof body.password === 'string' ? body.password : '';
      if (!password) return json({ error: 'Password is required.' }, 400);

      const envPass = env.APP_PASSCODE?.trim();
      if (envPass) {
        if (!(await timingSafeCompareStrings(password, envPass))) {
          return json({ error: 'Incorrect password.' }, 401);
        }
        return json({ token: await signToken(secret) });
      }

      const store = await readStore(env);
      if (!store.appPasswordHash) {
        return json({ error: 'Login password is not set yet.' }, 400);
      }
      if (!(await verifyPassword(password, store.appPasswordHash))) {
        return json({ error: 'Incorrect password.' }, 401);
      }
      return json({ token: await signToken(secret) });
    }

    if (pathname === '/api/auth/verify' && request.method === 'GET') {
      const header = request.headers.get('authorization');
      const token = header && header.startsWith('Bearer ') ? header.slice(7).trim() : null;
      const payload = token ? await verifyToken(token, secret) : null;
      if (!payload || payload.role !== 'member') {
        return json({ error: 'Authentication required.' }, 401);
      }
      return json({ ok: true });
    }

    return json({ error: 'Not found.' }, 404);
  },
};
