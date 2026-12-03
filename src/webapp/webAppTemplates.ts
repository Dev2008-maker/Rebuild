import type { VFWebAppProjectData } from '../types/project';

const STARTER_CLIENT_TS = `export function getBackendHeaders(): Record<string, string> {
  const sid = (window as any).__REBUILD_SESSION_ID__ || localStorage.getItem('vf_workspace_session_id') || '';
  const token = localStorage.getItem('rebuild_app_auth_token') || '';
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (sid) headers['X-VF-Session'] = sid;
  if (token) headers['Authorization'] = 'Bearer ' + token;
  return headers;
}

export function getProjectId(): string {
  return (window as any).__REBUILD_PROJECT_ID__ || 'default';
}

export async function callAppApi<T = any>(
  method: string,
  path: string,
  body?: unknown
): Promise<T> {
  const cleanPath = path.startsWith('/') ? path : '/' + path;
  const res = await fetch('/api/backend/invoke/' + encodeURIComponent(getProjectId()) + cleanPath, {
    method,
    headers: getBackendHeaders(),
    body: body !== undefined && method !== 'GET' ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  if (!res.ok || data.success === false) {
    throw new Error(data.error || 'Backend request failed');
  }
  return data as T;
}

export async function registerAppUser(email: string, password: string, fullName: string) {
  const res = await fetch('/api/backend/auth/register', {
    method: 'POST',
    headers: getBackendHeaders(),
    body: JSON.stringify({ projectId: getProjectId(), email, password, fullName }),
  });
  const data = await res.json();
  if (!res.ok || data.success === false) throw new Error(data.error || 'Registration failed');
  if (data.token) localStorage.setItem('rebuild_app_auth_token', data.token);
  return data;
}

export async function loginAppUser(email: string, password: string) {
  const res = await fetch('/api/backend/auth/login', {
    method: 'POST',
    headers: getBackendHeaders(),
    body: JSON.stringify({ projectId: getProjectId(), email, password }),
  });
  const data = await res.json();
  if (!res.ok || data.success === false) throw new Error(data.error || 'Login failed');
  if (data.token) localStorage.setItem('rebuild_app_auth_token', data.token);
  return data;
}
`;

const STARTER_CSS = `:root {
  --app-bg: #F1F2F8;
  --app-surface: #FFFFFF;
  --app-border: #DFE1EB;
  --app-text: #202236;
  --app-muted: #60657A;
  --app-accent: #7047FF;
  --app-accent-soft: rgba(112, 71, 255, 0.11);
}
body {
  background: var(--app-bg);
  color: var(--app-text);
  font-family: Inter, system-ui, -apple-system, sans-serif;
}
.app-shell {
  min-height: 100vh;
  display: grid;
  grid-template-columns: 232px 1fr;
}
@media (max-width: 760px) {
  .app-shell {
    grid-template-columns: 1fr;
  }
}
.app-sidebar {
  background: var(--app-surface);
  border-right: 1px solid var(--app-border);
  padding: 20px 14px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.app-nav-btn {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 9px 12px;
  border-radius: 8px;
  border: none;
  background: transparent;
  color: var(--app-muted);
  font-size: 13px;
  font-weight: 500;
  text-align: left;
}
.app-nav-btn:hover { background: #ECEDF7; color: var(--app-text); }
.app-nav-btn.active { background: var(--app-accent-soft); color: var(--app-accent); font-weight: 600; }
.app-main { padding: 24px; max-width: 1120px; width: 100%; }
.app-card { background: var(--app-surface); border: 1px solid var(--app-border); border-radius: 12px; padding: 18px; }
.app-btn-primary { background: var(--app-accent); color: #FFFFFF; border: none; border-radius: 8px; padding: 9px 16px; font-size: 13px; font-weight: 600; }
.app-btn-secondary { background: #FFFFFF; color: var(--app-text); border: 1px solid var(--app-border); border-radius: 8px; padding: 8px 14px; font-size: 13px; font-weight: 500; }
.app-input { width: 100%; border: 1px solid var(--app-border); border-radius: 8px; padding: 8px 12px; font-size: 13px; background: #FFFFFF; color: var(--app-text); }
.app-table { width: 100%; border-collapse: collapse; font-size: 13px; }
.app-table th, .app-table td { padding: 10px 12px; text-align: left; border-bottom: 1px solid var(--app-border); }
.app-table th { font-size: 11px; text-transform: uppercase; letter-spacing: 0.04em; color: var(--app-muted); }
`;

const STARTER_DASHBOARD_TSX = `import React, { useEffect, useState } from 'react';
import { Plus, Search, RefreshCw } from 'lucide-react';
import { callAppApi } from '../lib/rebuildClient';

export interface TaskRow {
  id: string;
  title: string;
  owner: string;
  status: string;
  priority: string;
}

const FALLBACK_TASKS: TaskRow[] = [
  { id: 't1', title: 'Audit customer onboarding flow', owner: 'Maya Lin', status: 'In Progress', priority: 'High' },
  { id: 't2', title: 'Connect PostgreSQL invoice export', owner: 'Raj Patel', status: 'Done', priority: 'Medium' },
  { id: 't3', title: 'Configure transactional email alerts', owner: 'Alex Chen', status: 'Pending', priority: 'High' },
];

export default function DashboardPage() {
  const [tasks, setTasks] = useState<TaskRow[]>(FALLBACK_TASKS);
  const [query, setQuery] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newOwner, setNewOwner] = useState('');
  const [statusMsg, setStatusMsg] = useState('Local seed ready (syncs live once Backend Studio table is provisioned)');

  const loadTasks = async () => {
    try {
      const res = await callAppApi<{ records: TaskRow[] }>('GET', '/tasks');
      if (Array.isArray(res.records) && res.records.length > 0) {
        setTasks(res.records);
        setStatusMsg('Synced live from Backend Studio');
      }
    } catch {
      // Fallback safely if endpoint not invoked yet
    }
  };

  useEffect(() => {
    loadTasks();
  }, []);

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const nextItem: TaskRow = {
      id: 't_' + Date.now(),
      title: newTitle.trim(),
      owner: newOwner.trim() || 'Team Member',
      status: 'In Progress',
      priority: 'Medium',
    };
    setTasks((prev) => [nextItem, ...prev]);
    setNewTitle('');
    setNewOwner('');
    try {
      await callAppApi('POST', '/tasks', {
        title: nextItem.title,
        owner: nextItem.owner,
        status: nextItem.status,
        priority: nextItem.priority,
      });
      setStatusMsg('Saved record directly to Backend Studio');
    } catch {
      setStatusMsg('Added to active workspace preview');
    }
  };

  const filtered = tasks.filter(
    (t) =>
      t.title.toLowerCase().includes(query.toLowerCase()) ||
      t.owner.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700 }}>Operations Dashboard</h1>
          <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--app-muted)' }}>{statusMsg}</p>
        </div>
        <button type="button" onClick={loadTasks} className="app-btn-secondary" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <RefreshCw size={13} /> Sync Backend
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14 }}>
        <div className="app-card">
          <div style={{ fontSize: 12, color: 'var(--app-muted)' }}>Total Tasks</div>
          <div style={{ fontSize: 24, fontWeight: 700, marginTop: 4 }}>{tasks.length}</div>
        </div>
        <div className="app-card">
          <div style={{ fontSize: 12, color: 'var(--app-muted)' }}>Completed</div>
          <div style={{ fontSize: 24, fontWeight: 700, marginTop: 4, color: '#16A34A' }}>
            {tasks.filter((t) => t.status === 'Done').length}
          </div>
        </div>
        <div className="app-card">
          <div style={{ fontSize: 12, color: 'var(--app-muted)' }}>High Priority</div>
          <div style={{ fontSize: 24, fontWeight: 700, marginTop: 4, color: '#7047FF' }}>
            {tasks.filter((t) => t.priority === 'High').length}
          </div>
        </div>
      </div>

      <form onSubmit={handleAddTask} className="app-card" style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <input
          className="app-input"
          style={{ flex: '2 1 220px' }}
          placeholder="New task title..."
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
        />
        <input
          className="app-input"
          style={{ flex: '1 1 160px' }}
          placeholder="Owner name"
          value={newOwner}
          onChange={(e) => setNewOwner(e.target.value)}
        />
        <button type="submit" className="app-btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <Plus size={14} /> Add Task
        </button>
      </form>

      <div className="app-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
          <Search size={14} color="#85899B" />
          <input
            className="app-input"
            placeholder="Filter tasks or owners..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <table className="app-table">
          <thead>
            <tr>
              <th>Task</th>
              <th>Owner</th>
              <th>Priority</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((row) => (
              <tr key={row.id}>
                <td style={{ fontWeight: 600 }}>{row.title}</td>
                <td>{row.owner}</td>
                <td>{row.priority}</td>
                <td>
                  <span style={{ padding: '3px 8px', borderRadius: 6, background: 'var(--app-accent-soft)', color: 'var(--app-accent)', fontSize: 11, fontWeight: 600 }}>
                    {row.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
`;

const STARTER_AUTH_TSX = `import React, { useState } from 'react';
import { Lock, CheckCircle2 } from 'lucide-react';
import { loginAppUser, registerAppUser } from '../lib/rebuildClient';

export default function AuthPage({ onAuthenticated }: { onAuthenticated: (email: string) => void }) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      if (mode === 'register') {
        await registerAppUser(email, password, fullName);
        setSuccess('Account created and session issued.');
      } else {
        await loginAppUser(email, password);
        setSuccess('Signed in cleanly.');
      }
      onAuthenticated(email);
    } catch (err: any) {
      setError(err?.message || 'Authentication error');
    }
  };

  return (
    <div className="app-card" style={{ maxWidth: 420, margin: '24px auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
        <Lock size={18} color="#7047FF" />
        <h2 style={{ margin: 0, fontSize: 18 }}>{mode === 'login' ? 'Member Sign In' : 'Create Account'}</h2>
      </div>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {mode === 'register' && (
          <input className="app-input" placeholder="Full name" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
        )}
        <input className="app-input" type="email" placeholder="Work email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <input className="app-input" type="password" placeholder="Password (6+ chars)" value={password} onChange={(e) => setPassword(e.target.value)} required />
        {error && <div style={{ fontSize: 12, color: '#E11D48' }}>{error}</div>}
        {success && <div style={{ fontSize: 12, color: '#16A34A', display: 'flex', gap: 6, alignItems: 'center' }}><CheckCircle2 size={14} /> {success}</div>}
        <button type="submit" className="app-btn-primary">{mode === 'login' ? 'Sign In' : 'Create Account'}</button>
      </form>
      <button
        type="button"
        onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
        style={{ marginTop: 12, background: 'none', border: 'none', color: '#7047FF', fontSize: 12, fontWeight: 600 }}
      >
        {mode === 'login' ? 'Need an account? Register here' : 'Already registered? Sign in'}
      </button>
    </div>
  );
}
`;

const STARTER_APP_TSX = `import React, { useState } from 'react';
import { LayoutDashboard, ShieldCheck, Layers } from 'lucide-react';
import './styles/app.css';
import DashboardPage from './pages/DashboardPage';
import AuthPage from './pages/AuthPage';

export default function App() {
  const [route, setRoute] = useState<'/' | '/auth'>('/');
  const [signedInUser, setSignedInUser] = useState<string | null>(null);

  return (
    <div className="app-shell">
      <aside className="app-sidebar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 8px 14px', borderBottom: '1px solid var(--app-border)', marginBottom: 8 }}>
          <Layers size={18} color="#7047FF" />
          <strong style={{ fontSize: 14 }}>Rebuild Ops App</strong>
        </div>
        <button type="button" className={route === '/' ? 'app-nav-btn active' : 'app-nav-btn'} onClick={() => setRoute('/')}>
          <LayoutDashboard size={15} /> Dashboard
        </button>
        <button type="button" className={route === '/auth' ? 'app-nav-btn active' : 'app-nav-btn'} onClick={() => setRoute('/auth')}>
          <ShieldCheck size={15} /> {signedInUser ? 'Account (' + signedInUser.split('@')[0] + ')' : 'Auth & Access'}
        </button>
      </aside>
      <main className="app-main">
        {route === '/' && <DashboardPage />}
        {route === '/auth' && <AuthPage onAuthenticated={(email) => { setSignedInUser(email); setRoute('/'); }} />}
      </main>
    </div>
  );
}
`;

export function createDefaultWebAppData(): VFWebAppProjectData {
  return {
    description: 'Interactive multi-route full-stack workspace with real Backend Studio table & auth bindings.',
    architectureSummary: 'React 19 + TypeScript + Backend Studio REST Client',
    routes: [
      { id: 'rt-home', path: '/', title: 'Dashboard', componentName: 'DashboardPage', filePath: 'src/pages/DashboardPage.tsx' },
      { id: 'rt-auth', path: '/auth', title: 'Auth & Access', componentName: 'AuthPage', filePath: 'src/pages/AuthPage.tsx' },
    ],
    files: [
      { path: 'src/App.tsx', language: 'tsx', content: STARTER_APP_TSX },
      { path: 'src/pages/DashboardPage.tsx', language: 'tsx', content: STARTER_DASHBOARD_TSX },
      { path: 'src/pages/AuthPage.tsx', language: 'tsx', content: STARTER_AUTH_TSX },
      { path: 'src/lib/rebuildClient.ts', language: 'ts', content: STARTER_CLIENT_TS },
      { path: 'src/styles/app.css', language: 'css', content: STARTER_CSS },
    ],
    activeRouteId: 'rt-home',
    activeFilePath: 'src/pages/DashboardPage.tsx',
    backendBlueprint: {
      databaseNeeded: true,
      authRequired: true,
      tables: [
        {
          name: 'tasks',
          description: 'Workspace tasks synced with DashboardPage',
          accessPolicy: 'authenticated',
          columns: [
            { name: 'title', type: 'text', required: true },
            { name: 'owner', type: 'text', required: true },
            { name: 'status', type: 'text', required: true },
            { name: 'priority', type: 'text', required: false },
          ],
          seedRows: [
            { title: 'Audit customer onboarding flow', owner: 'Maya Lin', status: 'In Progress', priority: 'High' },
            { title: 'Connect PostgreSQL invoice export', owner: 'Raj Patel', status: 'Done', priority: 'Medium' },
          ],
        },
      ],
      endpoints: [
        { method: 'GET', path: '/tasks', description: 'List workspace tasks', handlerType: 'table_list', tableName: 'tasks', requireAuth: false },
        { method: 'POST', path: '/tasks', description: 'Create a new task row', handlerType: 'table_create', tableName: 'tasks', requireAuth: false },
      ],
    },
  };
}

export const WEBAPP_COMPONENT_SNIPPETS: Array<{
  id: string;
  label: string;
  description: string;
  code: string;
}> = [
  {
    id: 'kpi-row',
    label: 'KPI Metrics Grid',
    description: 'Responsive 3-column summary metric cards',
    code: `<div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14 }}>
  <div className="app-card">
    <div style={{ fontSize: 12, color: 'var(--app-muted)' }}>Active Users</div>
    <div style={{ fontSize: 24, fontWeight: 700, marginTop: 4 }}>1,284</div>
  </div>
  <div className="app-card">
    <div style={{ fontSize: 12, color: 'var(--app-muted)' }}>Monthly Revenue</div>
    <div style={{ fontSize: 24, fontWeight: 700, marginTop: 4, color: '#7047FF' }}>$18,420</div>
  </div>
</div>`,
  },
  {
    id: 'data-table',
    label: 'CRUD Data Table',
    description: 'Clean structured table block',
    code: `<div className="app-card">
  <table className="app-table">
    <thead><tr><th>Name</th><th>Category</th><th>Status</th></tr></thead>
    <tbody>
      <tr><td>Starter Plan</td><td>Subscription</td><td>Active</td></tr>
    </tbody>
  </table>
</div>`,
  },
  {
    id: 'search-bar',
    label: 'Search Filter Form',
    description: 'Input field + primary submit button',
    code: `<div className="app-card" style={{ display: 'flex', gap: 10 }}>
  <input className="app-input" placeholder="Search records..." />
  <button type="button" className="app-btn-primary">Search</button>
</div>`,
  },
];
