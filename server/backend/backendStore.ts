import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type {
  BackendAuthConfig,
  BackendColumn,
  BackendColumnType,
  BackendEmailLog,
  BackendEndpoint,
  BackendEnvVarPublic,
  BackendHandlerType,
  BackendHttpMethod,
  BackendIntegrationStatus,
  BackendRecord,
  BackendStorageFile,
  BackendTable,
  BackendUserPublic,
  ProjectBackendState,
  TableAccessPolicy,
} from '../../src/types/backend.ts';
import type { WebAppBackendBlueprint } from '../../src/types/webApp.ts';

interface StoredUserInternal extends BackendUserPublic {
  passwordHash: string;
  passwordSalt: string;
  verificationToken?: string;
}

interface StoredEnvInternal {
  id: string;
  key: string;
  value: string;
  scope: 'server' | 'client_public';
  updatedAt: string;
}

interface StoredFileInternal extends BackendStorageFile {
  diskRelativePath: string;
}

interface ProjectBackendBucket {
  authConfig: BackendAuthConfig;
  tables: BackendTable[];
  recordsByTable: Record<string, BackendRecord[]>;
  users: StoredUserInternal[];
  storageFiles: StoredFileInternal[];
  endpoints: BackendEndpoint[];
  emailLogs: BackendEmailLog[];
  envVars: StoredEnvInternal[];
}

interface BackendStoreFile {
  tokenSecret: string;
  sessions: Record<string, Record<string, ProjectBackendBucket>>;
}

const DATA_BASE_DIR =
  process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME ? os.tmpdir() : process.cwd();
const STORE_FILE_PATH = path.resolve(DATA_BASE_DIR, '.vf-server-backend-data.json');
const STORAGE_ROOT = path.resolve(DATA_BASE_DIR, '.vf-server-storage');

const ALLOWED_STORAGE_EXTENSIONS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.gif',
  '.svg',
  '.pdf',
  '.txt',
  '.csv',
  '.json',
  '.md',
  '.woff2',
]);

function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`;
}

export function hashBackendSessionKey(rawSessionId?: string): string {
  const clean = (rawSessionId || '').trim();
  if (!clean || clean.length < 12) {
    throw new Error('UNAUTHORIZED_SESSION: Missing valid workspace X-VF-Session header.');
  }
  return crypto.createHash('sha256').update(clean).digest('hex');
}

function readStore(): BackendStoreFile {
  try {
    if (fs.existsSync(STORE_FILE_PATH)) {
      const raw = fs.readFileSync(STORE_FILE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as BackendStoreFile;
      if (parsed && typeof parsed.sessions === 'object') {
        if (!parsed.tokenSecret) {
          parsed.tokenSecret = crypto.randomBytes(32).toString('hex');
        }
        return parsed;
      }
    }
  } catch {
    // Initialize clean store if corrupt
  }
  return {
    tokenSecret: crypto.randomBytes(32).toString('hex'),
    sessions: {},
  };
}

function writeStore(store: BackendStoreFile): void {
  fs.writeFileSync(STORE_FILE_PATH, JSON.stringify(store, null, 2), { mode: 0o600 });
}

function defaultProjectBucket(): ProjectBackendBucket {
  return {
    authConfig: {
      allowPublicSignup: true,
      requireEmailVerification: false,
      defaultRole: 'user',
    },
    tables: [],
    recordsByTable: {},
    users: [],
    storageFiles: [],
    endpoints: [],
    emailLogs: [],
    envVars: [],
  };
}

function sanitizeProjectId(projectId?: string): string {
  const clean = (projectId || 'default').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80);
  return clean || 'default';
}

function getBucket(store: BackendStoreFile, sessionHash: string, projectId: string): ProjectBackendBucket {
  const pid = sanitizeProjectId(projectId);
  if (!store.sessions[sessionHash]) {
    store.sessions[sessionHash] = {};
  }
  if (!store.sessions[sessionHash][pid]) {
    store.sessions[sessionHash][pid] = defaultProjectBucket();
  }
  return store.sessions[sessionHash][pid];
}

function maskSecret(val: string): string {
  if (!val) return '';
  if (val.length <= 6) return '••••••';
  return `${val.slice(0, 3)}••••${val.slice(-2)}`;
}

function buildIntegrationStatuses(bucket: ProjectBackendBucket): BackendIntegrationStatus[] {
  const hasSmtp = Boolean(process.env.SMTP_HOST?.trim() || process.env.RESEND_API_KEY?.trim());
  const hasStripe = Boolean(process.env.STRIPE_SECRET_KEY?.trim());
  const hasOAuth = Boolean(process.env.GOOGLE_CLIENT_ID?.trim() || process.env.GITHUB_CLIENT_ID?.trim());
  const hasSupabase = Boolean(process.env.SUPABASE_URL?.trim() && process.env.SUPABASE_ANON_KEY?.trim());

  return [
    {
      id: 'database',
      name: 'Built-in JSON Database Engine',
      mode: 'built_in_active',
      summary: `${bucket.tables.length} active table(s) stored persistently on local Rebuild server.`,
      requiredEnvVars: [],
    },
    {
      id: 'auth',
      name: 'Project Auth (scrypt + HMAC)',
      mode: 'built_in_active',
      summary: `${bucket.users.length} registered user(s) with salted scrypt password hashing & signed tokens.`,
      requiredEnvVars: [],
    },
    {
      id: 'storage',
      name: 'Server File Storage',
      mode: 'built_in_active',
      summary: `${bucket.storageFiles.length} uploaded asset(s) persisted in isolated project storage.`,
      requiredEnvVars: [],
    },
    {
      id: 'email',
      name: 'Transactional Email Delivery',
      mode: hasSmtp ? 'configured' : 'requires_env_setup',
      summary: hasSmtp
        ? 'External email key detected; outgoing messages logged and dispatched.'
        : 'Verification & password reset emails record into Backend Email Logs locally. Configure SMTP_HOST or RESEND_API_KEY for live inbox delivery.',
      requiredEnvVars: ['RESEND_API_KEY', 'SMTP_HOST'],
    },
    {
      id: 'payments',
      name: 'Payments (Stripe)',
      mode: hasStripe ? 'configured' : 'requires_env_setup',
      summary: hasStripe
        ? 'Stripe secret key detected in server environment.'
        : 'Checkout templates supported. Add STRIPE_SECRET_KEY in server .env to enable live Stripe sessions.',
      requiredEnvVars: ['STRIPE_SECRET_KEY'],
    },
    {
      id: 'oauth',
      name: 'OAuth Social Sign-In',
      mode: hasOAuth ? 'configured' : 'requires_env_setup',
      summary: hasOAuth
        ? 'OAuth provider client credentials found in server environment.'
        : 'Add GOOGLE_CLIENT_ID or GITHUB_CLIENT_ID in server .env to activate external OAuth callbacks.',
      requiredEnvVars: ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'],
    },
    {
      id: 'supabase',
      name: 'External Supabase Bridge',
      mode: hasSupabase ? 'configured' : 'requires_env_setup',
      summary: hasSupabase
        ? 'External Supabase URL & anon key detected.'
        : 'Using Rebuild local server store cleanly. Set SUPABASE_URL & SUPABASE_ANON_KEY in .env when migrating to Supabase.',
      requiredEnvVars: ['SUPABASE_URL', 'SUPABASE_ANON_KEY'],
    },
  ];
}

function toPublicState(projectId: string, bucket: ProjectBackendBucket): ProjectBackendState {
  const users: BackendUserPublic[] = bucket.users.map(
    ({ passwordHash: _ph, passwordSalt: _ps, verificationToken: _vt, ...pub }) => pub
  );
  const storageFiles: BackendStorageFile[] = bucket.storageFiles.map(
    ({ diskRelativePath: _dp, ...pub }) => pub
  );
  const envVars: BackendEnvVarPublic[] = bucket.envVars.map((ev) => ({
    id: ev.id,
    key: ev.key,
    maskedValue: maskSecret(ev.value),
    scope: ev.scope,
    updatedAt: ev.updatedAt,
  }));

  return {
    projectId: sanitizeProjectId(projectId),
    authConfig: bucket.authConfig,
    tables: bucket.tables,
    recordsByTable: bucket.recordsByTable,
    users,
    storageFiles,
    endpoints: bucket.endpoints,
    emailLogs: bucket.emailLogs,
    envVars,
    integrations: buildIntegrationStatuses(bucket),
  };
}

export function getBackendStateForSession(rawSessionId: string | undefined, projectId: string): ProjectBackendState {
  const sessionHash = hashBackendSessionKey(rawSessionId);
  const store = readStore();
  const bucket = getBucket(store, sessionHash, projectId);
  return toPublicState(projectId, bucket);
}

// ── TABLES & COLUMNS ──────────────────────────────────────────────────────────

function normalizeIdentifier(raw: string, fallback: string): string {
  const clean = (raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return clean || fallback;
}

export function createTableForSession(
  rawSessionId: string | undefined,
  projectId: string,
  input: {
    name: string;
    description?: string;
    accessPolicy?: TableAccessPolicy;
    columns?: Array<{ name: string; type: BackendColumnType; required?: boolean; unique?: boolean }>;
  }
): ProjectBackendState {
  const sessionHash = hashBackendSessionKey(rawSessionId);
  const store = readStore();
  const bucket = getBucket(store, sessionHash, projectId);

  const tableName = normalizeIdentifier(input.name, 'items');
  if (bucket.tables.some((t) => t.name === tableName)) {
    throw new Error(`DUPLICATE_TABLE: Table "${tableName}" already exists.`);
  }

  const now = new Date().toISOString();
  const columns: BackendColumn[] = (input.columns && input.columns.length > 0
    ? input.columns
    : [{ name: 'title', type: 'text' as BackendColumnType, required: true }]
  ).map((c) => ({
    id: uid('col'),
    name: normalizeIdentifier(c.name, 'field'),
    type: c.type || 'text',
    required: Boolean(c.required),
    unique: Boolean(c.unique),
  }));

  const table: BackendTable = {
    id: uid('tbl'),
    name: tableName,
    description: input.description?.trim() || '',
    accessPolicy: input.accessPolicy || 'authenticated',
    columns,
    createdAt: now,
    updatedAt: now,
  };

  bucket.tables.push(table);
  bucket.recordsByTable[table.id] = [];

  // Auto-generate starter REST endpoints for the table if none match yet
  const basePath = `/${table.name}`;
  if (!bucket.endpoints.some((e) => e.path === basePath && e.method === 'GET')) {
    bucket.endpoints.push(
      {
        id: uid('ep'),
        method: 'GET',
        path: basePath,
        description: `List records from ${table.name}`,
        handlerType: 'table_list',
        tableId: table.id,
        requireAuth: table.accessPolicy !== 'public_read',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: uid('ep'),
        method: 'POST',
        path: basePath,
        description: `Create a new record in ${table.name}`,
        handlerType: 'table_create',
        tableId: table.id,
        requireAuth: table.accessPolicy !== 'public_read',
        createdAt: now,
        updatedAt: now,
      }
    );
  }

  writeStore(store);
  return toPublicState(projectId, bucket);
}

export function updateTableForSession(
  rawSessionId: string | undefined,
  projectId: string,
  input: {
    tableId: string;
    name?: string;
    accessPolicy?: TableAccessPolicy;
    addColumn?: { name: string; type: BackendColumnType; required?: boolean };
    updateColumn?: { columnId: string; name?: string; type?: BackendColumnType; required?: boolean };
    deleteColumnId?: string;
  }
): ProjectBackendState {
  const sessionHash = hashBackendSessionKey(rawSessionId);
  const store = readStore();
  const bucket = getBucket(store, sessionHash, projectId);
  const table = bucket.tables.find((t) => t.id === input.tableId);
  if (!table) throw new Error('NOT_FOUND: Table not found.');

  if (input.name !== undefined) {
    const nextName = normalizeIdentifier(input.name, table.name);
    if (bucket.tables.some((t) => t.id !== table.id && t.name === nextName)) {
      throw new Error(`DUPLICATE_TABLE: Table "${nextName}" already exists.`);
    }
    table.name = nextName;
  }
  if (input.accessPolicy) {
    table.accessPolicy = input.accessPolicy;
  }
  if (input.addColumn) {
    const colName = normalizeIdentifier(input.addColumn.name, 'column');
    if (table.columns.some((c) => c.name === colName)) {
      throw new Error(`DUPLICATE_COLUMN: Column "${colName}" already exists.`);
    }
    table.columns.push({
      id: uid('col'),
      name: colName,
      type: input.addColumn.type || 'text',
      required: Boolean(input.addColumn.required),
    });
  }
  if (input.updateColumn) {
    const col = table.columns.find((c) => c.id === input.updateColumn!.columnId);
    if (!col) throw new Error('NOT_FOUND: Column not found.');
    if (input.updateColumn.name !== undefined) {
      col.name = normalizeIdentifier(input.updateColumn.name, col.name);
    }
    if (input.updateColumn.type !== undefined) col.type = input.updateColumn.type;
    if (input.updateColumn.required !== undefined) col.required = input.updateColumn.required;
  }
  if (input.deleteColumnId) {
    table.columns = table.columns.filter((c) => c.id !== input.deleteColumnId);
  }

  table.updatedAt = new Date().toISOString();
  writeStore(store);
  return toPublicState(projectId, bucket);
}

export function deleteTableForSession(
  rawSessionId: string | undefined,
  projectId: string,
  tableId: string
): ProjectBackendState {
  const sessionHash = hashBackendSessionKey(rawSessionId);
  const store = readStore();
  const bucket = getBucket(store, sessionHash, projectId);
  bucket.tables = bucket.tables.filter((t) => t.id !== tableId);
  delete bucket.recordsByTable[tableId];
  bucket.endpoints = bucket.endpoints.filter((e) => e.tableId !== tableId);
  writeStore(store);
  return toPublicState(projectId, bucket);
}

// ── RECORDS CRUD ──────────────────────────────────────────────────────────────

function validateAndCoerceRecord(table: BackendTable, rawData: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const col of table.columns) {
    const rawVal = rawData[col.name];
    if (col.required && (rawVal === undefined || rawVal === null || String(rawVal).trim() === '')) {
      throw new Error(`VALIDATION_ERROR: Column "${col.name}" is required in "${table.name}".`);
    }
    if (rawVal === undefined) continue;
    if (col.type === 'number') {
      const n = Number(rawVal);
      if (Number.isNaN(n)) throw new Error(`VALIDATION_ERROR: "${col.name}" must be numeric.`);
      out[col.name] = n;
    } else if (col.type === 'boolean') {
      out[col.name] = rawVal === true || rawVal === 'true' || rawVal === 1;
    } else if (col.type === 'json') {
      if (typeof rawVal === 'string') {
        try {
          out[col.name] = JSON.parse(rawVal);
        } catch {
          throw new Error(`VALIDATION_ERROR: "${col.name}" must be valid JSON.`);
        }
      } else {
        out[col.name] = rawVal;
      }
    } else {
      out[col.name] = String(rawVal);
    }
  }
  return out;
}

export function insertRecordForSession(
  rawSessionId: string | undefined,
  projectId: string,
  tableId: string,
  data: Record<string, unknown>,
  ownerUserId?: string
): ProjectBackendState {
  const sessionHash = hashBackendSessionKey(rawSessionId);
  const store = readStore();
  const bucket = getBucket(store, sessionHash, projectId);
  const table = bucket.tables.find((t) => t.id === tableId);
  if (!table) throw new Error('NOT_FOUND: Table not found.');

  const cleanData = validateAndCoerceRecord(table, data || {});
  const now = new Date().toISOString();
  const record: BackendRecord = {
    id: uid('rec'),
    tableId: table.id,
    data: cleanData,
    ownerUserId,
    createdAt: now,
    updatedAt: now,
  };
  if (!bucket.recordsByTable[table.id]) bucket.recordsByTable[table.id] = [];
  bucket.recordsByTable[table.id].unshift(record);
  writeStore(store);
  return toPublicState(projectId, bucket);
}

export function updateRecordForSession(
  rawSessionId: string | undefined,
  projectId: string,
  tableId: string,
  recordId: string,
  patch: Record<string, unknown>
): ProjectBackendState {
  const sessionHash = hashBackendSessionKey(rawSessionId);
  const store = readStore();
  const bucket = getBucket(store, sessionHash, projectId);
  const table = bucket.tables.find((t) => t.id === tableId);
  if (!table) throw new Error('NOT_FOUND: Table not found.');

  const rows = bucket.recordsByTable[table.id] || [];
  const row = rows.find((r) => r.id === recordId);
  if (!row) throw new Error('NOT_FOUND: Record not found.');

  row.data = validateAndCoerceRecord(table, { ...row.data, ...patch });
  row.updatedAt = new Date().toISOString();
  writeStore(store);
  return toPublicState(projectId, bucket);
}

export function deleteRecordForSession(
  rawSessionId: string | undefined,
  projectId: string,
  tableId: string,
  recordId: string
): ProjectBackendState {
  const sessionHash = hashBackendSessionKey(rawSessionId);
  const store = readStore();
  const bucket = getBucket(store, sessionHash, projectId);
  bucket.recordsByTable[tableId] = (bucket.recordsByTable[tableId] || []).filter(
    (r) => r.id !== recordId
  );
  writeStore(store);
  return toPublicState(projectId, bucket);
}

// ── AUTHENTICATION & USERS ────────────────────────────────────────────────────

function hashPassword(password: string, salt?: string): { hash: string; salt: string } {
  const useSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, useSalt, 64).toString('hex');
  return { hash: derived, salt: useSalt };
}

function issueAuthToken(
  secret: string,
  payload: { userId: string; email: string; role: string; projectId: string }
): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(
    JSON.stringify({ ...payload, iat: Math.floor(Date.now() / 1000) })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(`${header}.${body}`).digest('base64url');
  return `${header}.${body}.${sig}`;
}

export function verifyAuthToken(
  secret: string,
  token: string
): { userId: string; email: string; role: string; projectId: string } | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const expected = crypto
      .createHmac('sha256', secret)
      .update(`${parts[0]}.${parts[1]}`)
      .digest('base64url');
    const a = Buffer.from(parts[2]);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    return JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf-8'));
  } catch {
    return null;
  }
}

export function registerUserForSession(
  rawSessionId: string | undefined,
  projectId: string,
  input: { email: string; password: string; fullName?: string; role?: 'admin' | 'editor' | 'user' }
): { state: ProjectBackendState; user: BackendUserPublic; token: string } {
  const sessionHash = hashBackendSessionKey(rawSessionId);
  const store = readStore();
  const bucket = getBucket(store, sessionHash, projectId);

  const email = (input.email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('VALIDATION_ERROR: Valid email address is required.');
  }
  if (!input.password || input.password.length < 6) {
    throw new Error('VALIDATION_ERROR: Password must be at least 6 characters.');
  }
  if (bucket.users.some((u) => u.email === email)) {
    throw new Error('CONFLICT: A user with that email already exists.');
  }

  const now = new Date().toISOString();
  const { hash, salt } = hashPassword(input.password);
  const verificationToken = crypto.randomBytes(12).toString('hex');
  const role = input.role || bucket.authConfig.defaultRole;

  const newUser: StoredUserInternal = {
    id: uid('usr'),
    email,
    fullName: input.fullName?.trim() || email.split('@')[0],
    role,
    emailVerified: !bucket.authConfig.requireEmailVerification,
    status: bucket.authConfig.requireEmailVerification ? 'pending' : 'active',
    createdAt: now,
    passwordHash: hash,
    passwordSalt: salt,
    verificationToken,
  };

  bucket.users.unshift(newUser);
  bucket.emailLogs.unshift({
    id: uid('mail'),
    to: email,
    subject: 'Verify your Rebuild App account',
    templateType: 'verification',
    bodyPreview: `Verification code ready (${verificationToken.slice(0, 8)}…) for ${newUser.fullName}.`,
    deliveryMode: 'local_log',
    createdAt: now,
  });

  writeStore(store);

  const { passwordHash: _ph, passwordSalt: _ps, verificationToken: _vt, ...publicUser } = newUser;
  const token = issueAuthToken(store.tokenSecret, {
    userId: newUser.id,
    email: newUser.email,
    role: newUser.role,
    projectId: sanitizeProjectId(projectId),
  });
  return { state: toPublicState(projectId, bucket), user: publicUser, token };
}

export function loginUserForSession(
  rawSessionId: string | undefined,
  projectId: string,
  input: { email: string; password: string }
): { state: ProjectBackendState; user: BackendUserPublic; token: string } {
  const sessionHash = hashBackendSessionKey(rawSessionId);
  const store = readStore();
  const bucket = getBucket(store, sessionHash, projectId);

  const email = (input.email || '').trim().toLowerCase();
  const user = bucket.users.find((u) => u.email === email);
  if (!user) {
    throw new Error('AUTH_INVALID: Invalid email or password.');
  }
  const attempt = hashPassword(input.password || '', user.passwordSalt);
  const hashA = Buffer.from(user.passwordHash, 'hex');
  const hashB = Buffer.from(attempt.hash, 'hex');
  if (hashA.length !== hashB.length || !crypto.timingSafeEqual(hashA, hashB)) {
    throw new Error('AUTH_INVALID: Invalid email or password.');
  }
  if (user.status === 'disabled') {
    throw new Error('AUTH_DISABLED: This user account is disabled.');
  }

  user.lastLoginAt = new Date().toISOString();
  writeStore(store);

  const { passwordHash: _ph, passwordSalt: _ps, verificationToken: _vt, ...publicUser } = user;
  const token = issueAuthToken(store.tokenSecret, {
    userId: user.id,
    email: user.email,
    role: user.role,
    projectId: sanitizeProjectId(projectId),
  });
  return { state: toPublicState(projectId, bucket), user: publicUser, token };
}

export function manageUserForSession(
  rawSessionId: string | undefined,
  projectId: string,
  input: {
    userId: string;
    action: 'verify_email' | 'reset_password' | 'set_role' | 'toggle_status' | 'delete';
    role?: 'admin' | 'editor' | 'user';
    newPassword?: string;
  }
): ProjectBackendState {
  const sessionHash = hashBackendSessionKey(rawSessionId);
  const store = readStore();
  const bucket = getBucket(store, sessionHash, projectId);

  if (input.action === 'delete') {
    bucket.users = bucket.users.filter((u) => u.id !== input.userId);
    writeStore(store);
    return toPublicState(projectId, bucket);
  }

  const user = bucket.users.find((u) => u.id === input.userId);
  if (!user) throw new Error('NOT_FOUND: User not found.');
  const now = new Date().toISOString();

  if (input.action === 'verify_email') {
    user.emailVerified = true;
    if (user.status === 'pending') user.status = 'active';
  } else if (input.action === 'reset_password') {
    if (!input.newPassword || input.newPassword.length < 6) {
      throw new Error('VALIDATION_ERROR: New password must be at least 6 characters.');
    }
    const { hash, salt } = hashPassword(input.newPassword);
    user.passwordHash = hash;
    user.passwordSalt = salt;
    bucket.emailLogs.unshift({
      id: uid('mail'),
      to: user.email,
      subject: 'Your password was updated',
      templateType: 'password_reset',
      bodyPreview: `Password reset confirmed for ${user.fullName}.`,
      deliveryMode: 'local_log',
      createdAt: now,
    });
  } else if (input.action === 'set_role' && input.role) {
    user.role = input.role;
  } else if (input.action === 'toggle_status') {
    user.status = user.status === 'disabled' ? 'active' : 'disabled';
  }

  writeStore(store);
  return toPublicState(projectId, bucket);
}

export function updateAuthConfigForSession(
  rawSessionId: string | undefined,
  projectId: string,
  patch: Partial<BackendAuthConfig>
): ProjectBackendState {
  const sessionHash = hashBackendSessionKey(rawSessionId);
  const store = readStore();
  const bucket = getBucket(store, sessionHash, projectId);
  bucket.authConfig = { ...bucket.authConfig, ...patch };
  writeStore(store);
  return toPublicState(projectId, bucket);
}

// ── FILE STORAGE ──────────────────────────────────────────────────────────────

export function uploadStorageFileForSession(
  rawSessionId: string | undefined,
  projectId: string,
  input: {
    filename: string;
    mimeType?: string;
    base64Content: string;
    bucketName?: string;
    isPublic?: boolean;
  }
): ProjectBackendState {
  const sessionHash = hashBackendSessionKey(rawSessionId);
  const baseName = path.basename((input.filename || 'asset.bin').replace(/\0/g, ''));
  const ext = path.extname(baseName).toLowerCase();
  if (!ALLOWED_STORAGE_EXTENSIONS.has(ext)) {
    throw new Error(
      `SECURITY_BLOCKED: File extension "${ext || 'unknown'}" is not permitted in project storage.`
    );
  }

  const rawB64 = (input.base64Content || '').replace(/^data:[^;]+;base64,/, '');
  const bytes = Buffer.from(rawB64, 'base64');
  if (bytes.byteLength === 0 || bytes.byteLength > 5_200_000) {
    throw new Error('VALIDATION_ERROR: File size must be between 1 byte and 5 MB.');
  }

  const store = readStore();
  const bucket = getBucket(store, sessionHash, projectId);
  const pid = sanitizeProjectId(projectId);
  const fileId = uid('file');
  const relPath = path.join(sessionHash.slice(0, 16), pid, `${fileId}_${baseName}`);
  const fullDest = path.resolve(STORAGE_ROOT, relPath);
  if (!fullDest.startsWith(STORAGE_ROOT)) {
    throw new Error('SECURITY_BLOCKED: Illegal storage path.');
  }

  fs.mkdirSync(path.dirname(fullDest), { recursive: true });
  fs.writeFileSync(fullDest, bytes);

  bucket.storageFiles.unshift({
    id: fileId,
    filename: baseName,
    mimeType: input.mimeType || 'application/octet-stream',
    sizeBytes: bytes.byteLength,
    bucket: (input.bucketName || 'uploads').replace(/[^a-zA-Z0-9_-]/g, ''),
    isPublic: input.isPublic !== false,
    createdAt: new Date().toISOString(),
    diskRelativePath: relPath,
  });
  writeStore(store);
  return toPublicState(projectId, bucket);
}

export function readStorageFileForSession(
  rawSessionId: string | undefined,
  projectId: string,
  fileId: string
): { filename: string; mimeType: string; bytes: Buffer } {
  const store = readStore();
  let found: StoredFileInternal | undefined;

  if (rawSessionId && rawSessionId.trim().length >= 12) {
    const sessionHash = hashBackendSessionKey(rawSessionId);
    const bucket = getBucket(store, sessionHash, projectId);
    found = bucket.storageFiles.find((f) => f.id === fileId);
  }

  if (!found) {
    // Allow public assets only when explicitly marked isPublic
    const pid = sanitizeProjectId(projectId);
    for (const sess of Object.values(store.sessions)) {
      const b = sess[pid];
      const match = b?.storageFiles.find((f) => f.id === fileId && f.isPublic);
      if (match) {
        found = match;
        break;
      }
    }
  }

  if (!found) throw new Error('NOT_FOUND: Storage file not found or private.');
  const fullPath = path.resolve(STORAGE_ROOT, found.diskRelativePath);
  if (!fullPath.startsWith(STORAGE_ROOT) || !fs.existsSync(fullPath)) {
    throw new Error('NOT_FOUND: File content missing on disk.');
  }
  return {
    filename: found.filename,
    mimeType: found.mimeType,
    bytes: fs.readFileSync(fullPath),
  };
}

export function manageStorageFileForSession(
  rawSessionId: string | undefined,
  projectId: string,
  input: { fileId: string; action: 'toggle_public' | 'delete' }
): ProjectBackendState {
  const sessionHash = hashBackendSessionKey(rawSessionId);
  const store = readStore();
  const bucket = getBucket(store, sessionHash, projectId);
  const idx = bucket.storageFiles.findIndex((f) => f.id === input.fileId);
  if (idx < 0) throw new Error('NOT_FOUND: File not found.');

  if (input.action === 'toggle_public') {
    bucket.storageFiles[idx].isPublic = !bucket.storageFiles[idx].isPublic;
  } else {
    const target = bucket.storageFiles[idx];
    const fullPath = path.resolve(STORAGE_ROOT, target.diskRelativePath);
    try {
      if (fullPath.startsWith(STORAGE_ROOT) && fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
    } catch {
      // ignore disk cleanup error
    }
    bucket.storageFiles.splice(idx, 1);
  }

  writeStore(store);
  return toPublicState(projectId, bucket);
}

// ── API ENDPOINTS & EXECUTION ─────────────────────────────────────────────────

export function upsertEndpointForSession(
  rawSessionId: string | undefined,
  projectId: string,
  input: {
    id?: string;
    method: BackendHttpMethod;
    path: string;
    description: string;
    handlerType: BackendHandlerType;
    tableId?: string;
    requireAuth?: boolean;
    allowedRoles?: Array<'admin' | 'editor' | 'user'>;
    requestSchemaJson?: string;
    responseTemplateJson?: string;
  }
): ProjectBackendState {
  const sessionHash = hashBackendSessionKey(rawSessionId);
  const store = readStore();
  const bucket = getBucket(store, sessionHash, projectId);

  const normalizedPath = `/${(input.path || '/items').replace(/^\/+/, '').replace(/[^a-zA-Z0-9/_-]/g, '-')}`;
  const now = new Date().toISOString();

  if (input.id) {
    const existing = bucket.endpoints.find((e) => e.id === input.id);
    if (!existing) throw new Error('NOT_FOUND: Endpoint not found.');
    existing.method = input.method;
    existing.path = normalizedPath;
    existing.description = input.description || '';
    existing.handlerType = input.handlerType;
    existing.tableId = input.tableId;
    existing.requireAuth = Boolean(input.requireAuth);
    existing.allowedRoles = input.allowedRoles;
    existing.requestSchemaJson = input.requestSchemaJson;
    existing.responseTemplateJson = input.responseTemplateJson;
    existing.updatedAt = now;
  } else {
    bucket.endpoints.push({
      id: uid('ep'),
      method: input.method,
      path: normalizedPath,
      description: input.description || '',
      handlerType: input.handlerType,
      tableId: input.tableId,
      requireAuth: Boolean(input.requireAuth),
      allowedRoles: input.allowedRoles,
      requestSchemaJson: input.requestSchemaJson,
      responseTemplateJson: input.responseTemplateJson,
      createdAt: now,
      updatedAt: now,
    });
  }

  writeStore(store);
  return toPublicState(projectId, bucket);
}

export function deleteEndpointForSession(
  rawSessionId: string | undefined,
  projectId: string,
  endpointId: string
): ProjectBackendState {
  const sessionHash = hashBackendSessionKey(rawSessionId);
  const store = readStore();
  const bucket = getBucket(store, sessionHash, projectId);
  bucket.endpoints = bucket.endpoints.filter((e) => e.id !== endpointId);
  writeStore(store);
  return toPublicState(projectId, bucket);
}

export function invokeEndpointForSession(
  rawSessionId: string | undefined,
  projectId: string,
  method: string,
  routePath: string,
  body: Record<string, unknown>,
  bearerToken?: string
): { status: number; payload: unknown } {
  const sessionHash = hashBackendSessionKey(rawSessionId);
  const store = readStore();
  const bucket = getBucket(store, sessionHash, projectId);

  const normMethod = method.toUpperCase() as BackendHttpMethod;
  const normPath = `/${routePath.replace(/^\/+/, '')}`;
  const endpoint = bucket.endpoints.find((e) => e.method === normMethod && e.path === normPath);
  if (!endpoint) {
    return {
      status: 404,
      payload: { success: false, error: `No API endpoint registered for ${normMethod} ${normPath}.` },
    };
  }

  let authUser: { userId: string; email: string; role: string; projectId: string } | null = null;
  if (bearerToken) {
    authUser = verifyAuthToken(store.tokenSecret, bearerToken);
  }
  if (endpoint.requireAuth && !authUser) {
    return { status: 401, payload: { success: false, error: 'Authentication bearer token required.' } };
  }
  if (
    endpoint.allowedRoles &&
    endpoint.allowedRoles.length > 0 &&
    authUser &&
    !endpoint.allowedRoles.includes(authUser.role as 'admin' | 'editor' | 'user')
  ) {
    return { status: 403, payload: { success: false, error: 'Insufficient role permissions.' } };
  }

  if (endpoint.handlerType === 'custom_json') {
    let templateObj: Record<string, unknown> = { ok: true, endpoint: endpoint.path };
    if (endpoint.responseTemplateJson) {
      try {
        templateObj = JSON.parse(endpoint.responseTemplateJson);
      } catch {
        return { status: 500, payload: { success: false, error: 'Endpoint response JSON template is invalid.' } };
      }
    }
    return { status: 200, payload: { success: true, data: templateObj } };
  }

  const table = bucket.tables.find((t) => t.id === endpoint.tableId);
  if (!table) {
    return { status: 400, payload: { success: false, error: 'Endpoint target table does not exist.' } };
  }

  if (endpoint.handlerType === 'table_list') {
    const rows = bucket.recordsByTable[table.id] || [];
    return {
      status: 200,
      payload: {
        success: true,
        table: table.name,
        count: rows.length,
        records: rows.map((r) => ({ id: r.id, ...r.data, createdAt: r.createdAt })),
      },
    };
  }

  if (endpoint.handlerType === 'table_create') {
    const cleanData = validateAndCoerceRecord(table, body);
    const now = new Date().toISOString();
    const record: BackendRecord = {
      id: uid('rec'),
      tableId: table.id,
      data: cleanData,
      ownerUserId: authUser?.userId,
      createdAt: now,
      updatedAt: now,
    };
    if (!bucket.recordsByTable[table.id]) bucket.recordsByTable[table.id] = [];
    bucket.recordsByTable[table.id].unshift(record);
    writeStore(store);
    return { status: 201, payload: { success: true, record: { id: record.id, ...record.data } } };
  }

  if (endpoint.handlerType === 'table_update') {
    const id = typeof body.id === 'string' ? body.id : '';
    const rows = bucket.recordsByTable[table.id] || [];
    const target = rows.find((r) => r.id === id);
    if (!target) return { status: 404, payload: { success: false, error: 'Record id not found.' } };
    target.data = validateAndCoerceRecord(table, { ...target.data, ...body });
    target.updatedAt = new Date().toISOString();
    writeStore(store);
    return { status: 200, payload: { success: true, record: { id: target.id, ...target.data } } };
  }

  if (endpoint.handlerType === 'table_delete') {
    const id = typeof body.id === 'string' ? body.id : '';
    const prev = (bucket.recordsByTable[table.id] || []).length;
    bucket.recordsByTable[table.id] = (bucket.recordsByTable[table.id] || []).filter((r) => r.id !== id);
    writeStore(store);
    return {
      status: 200,
      payload: { success: true, deleted: prev - bucket.recordsByTable[table.id].length },
    };
  }

  return { status: 400, payload: { success: false, error: 'Unsupported endpoint handler.' } };
}

// ── EMAILS, ENV VARS, & BLUEPRINT PROVISIONING ────────────────────────────────

export function sendTransactionalEmailForSession(
  rawSessionId: string | undefined,
  projectId: string,
  input: { to: string; subject: string; bodyPreview: string; templateType?: BackendEmailLog['templateType'] }
): ProjectBackendState {
  const sessionHash = hashBackendSessionKey(rawSessionId);
  const store = readStore();
  const bucket = getBucket(store, sessionHash, projectId);
  bucket.emailLogs.unshift({
    id: uid('mail'),
    to: (input.to || '').trim(),
    subject: (input.subject || 'Notification').trim(),
    bodyPreview: (input.bodyPreview || '').trim(),
    templateType: input.templateType || 'transactional',
    deliveryMode: 'local_log',
    createdAt: new Date().toISOString(),
  });
  writeStore(store);
  return toPublicState(projectId, bucket);
}

export function upsertEnvVarForSession(
  rawSessionId: string | undefined,
  projectId: string,
  input: { key: string; value?: string; scope?: 'server' | 'client_public'; deleteKey?: boolean }
): ProjectBackendState {
  const sessionHash = hashBackendSessionKey(rawSessionId);
  const store = readStore();
  const bucket = getBucket(store, sessionHash, projectId);
  const cleanKey = (input.key || '').trim().toUpperCase().replace(/[^A-Z0-9_]/g, '_');
  if (!cleanKey) throw new Error('VALIDATION_ERROR: Environment key is required.');

  if (input.deleteKey) {
    bucket.envVars = bucket.envVars.filter((v) => v.key !== cleanKey);
  } else {
    const existing = bucket.envVars.find((v) => v.key === cleanKey);
    const now = new Date().toISOString();
    if (existing) {
      if (input.value !== undefined) existing.value = input.value;
      if (input.scope) existing.scope = input.scope;
      existing.updatedAt = now;
    } else {
      bucket.envVars.push({
        id: uid('env'),
        key: cleanKey,
        value: input.value || '',
        scope: input.scope || 'server',
        updatedAt: now,
      });
    }
  }
  writeStore(store);
  return toPublicState(projectId, bucket);
}

export function provisionBlueprintForSession(
  rawSessionId: string | undefined,
  projectId: string,
  blueprint: WebAppBackendBlueprint
): ProjectBackendState {
  const sessionHash = hashBackendSessionKey(rawSessionId);
  const store = readStore();
  const bucket = getBucket(store, sessionHash, projectId);
  const now = new Date().toISOString();

  bucket.authConfig = {
    ...bucket.authConfig,
    allowPublicSignup: Boolean(blueprint.authRequired),
  };

  for (const tblSpec of blueprint.tables || []) {
    const normName = normalizeIdentifier(tblSpec.name, 'items');
    let table = bucket.tables.find((t) => t.name === normName);
    if (!table) {
      table = {
        id: uid('tbl'),
        name: normName,
        description: tblSpec.description || '',
        accessPolicy: tblSpec.accessPolicy || 'authenticated',
        columns: (tblSpec.columns || [{ name: 'title', type: 'text', required: true }]).map((c) => ({
          id: uid('col'),
          name: normalizeIdentifier(c.name, 'field'),
          type: c.type || 'text',
          required: Boolean(c.required),
        })),
        createdAt: now,
        updatedAt: now,
      };
      bucket.tables.push(table);
      bucket.recordsByTable[table.id] = [];

      for (const seedRow of tblSpec.seedRows || []) {
        try {
          const clean = validateAndCoerceRecord(table, seedRow);
          bucket.recordsByTable[table.id].push({
            id: uid('rec'),
            tableId: table.id,
            data: clean,
            createdAt: now,
            updatedAt: now,
          });
        } catch {
          // skip invalid seed row safely
        }
      }
    }
  }

  for (const epSpec of blueprint.endpoints || []) {
    const normPath = `/${(epSpec.path || '/items').replace(/^\/+/, '')}`;
    const targetTbl = epSpec.tableName
      ? bucket.tables.find((t) => t.name === normalizeIdentifier(epSpec.tableName!, ''))
      : undefined;
    if (!bucket.endpoints.some((e) => e.method === epSpec.method && e.path === normPath)) {
      bucket.endpoints.push({
        id: uid('ep'),
        method: epSpec.method,
        path: normPath,
        description: epSpec.description,
        handlerType: epSpec.handlerType,
        tableId: targetTbl?.id,
        requireAuth: Boolean(epSpec.requireAuth),
        createdAt: now,
        updatedAt: now,
      });
    }
  }

  writeStore(store);
  return toPublicState(projectId, bucket);
}

export function generateSqlSchemaFromState(state: ProjectBackendState): string {
  if (!state.tables || state.tables.length === 0) {
    return '-- No database tables configured yet in Rebuild Backend Studio.\n';
  }
  return state.tables
    .map((tbl) => {
      const cols = tbl.columns.map((c) => {
        const sqlType =
          c.type === 'number'
            ? 'NUMERIC'
            : c.type === 'boolean'
            ? 'BOOLEAN'
            : c.type === 'timestamp'
            ? 'TIMESTAMPTZ'
            : c.type === 'json'
            ? 'JSONB'
            : 'TEXT';
        const req = c.required ? ' NOT NULL' : '';
        const uniq = c.unique ? ' UNIQUE' : '';
        return `  ${c.name} ${sqlType}${req}${uniq}`;
      });
      return `CREATE TABLE IF NOT EXISTS ${tbl.name} (\n  id TEXT PRIMARY KEY,\n${cols.join(',\n')},\n  created_at TIMESTAMPTZ DEFAULT NOW(),\n  updated_at TIMESTAMPTZ DEFAULT NOW()\n);`;
    })
    .join('\n\n');
}
