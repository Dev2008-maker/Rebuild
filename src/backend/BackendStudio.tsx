import { useMemo, useRef, useState } from 'react';
import {
  Database,
  Users,
  HardDrive,
  Webhook,
  Mail,
  PlugZap,
  Plus,
  Trash2,
  Play,
  Upload,
  AlertCircle,
  Lock,
  Unlock,
  KeyRound,
  Sparkles,
  Copy,
  Check,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import type {
  BackendColumnType,
  BackendHandlerType,
  BackendHttpMethod,
  ProjectBackendState,
  TableAccessPolicy,
} from '../types/backend';
import type { WebAppBackendBlueprint } from '../types/webApp';
import {
  createBackendTable,
  deleteBackendEndpoint,
  deleteBackendRecord,
  deleteBackendTable,
  insertBackendRecord,
  loginBackendUser,
  manageBackendStorageFile,
  manageBackendUser,
  provisionBackendBlueprint,
  registerBackendUser,
  sendBackendEmailLog,
  testBackendEndpoint,
  updateBackendAuthConfig,
  updateBackendRecord,
  updateBackendTable,
  uploadBackendStorageFile,
  upsertBackendEndpoint,
  upsertBackendEnvVar,
} from '../utils/backendClient';
import { buildSqlFromBackendState } from '../webapp/webAppExport';
import {
  FieldLabel,
  PanelHeader,
  StatusBadge,
  StudioButton,
  StudioInput,
  StudioSelect,
  StudioTextarea,
} from '../components/ui';

interface BackendStudioProps {
  projectId: string;
  projectName: string;
  state: ProjectBackendState | null;
  onStateChange: (next: ProjectBackendState) => void;
  onRefreshState: () => Promise<void>;
}

type BackendTab = 'database' | 'auth' | 'storage' | 'api' | 'emails' | 'integrations';

export default function BackendStudio({
  projectId,
  projectName,
  state,
  onStateChange,
  onRefreshState,
}: BackendStudioProps) {
  const [tab, setTab] = useState<BackendTab>('database');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busyMsg, setBusyMsg] = useState<string | null>(null);

  // Database UI state
  const [selectedTableId, setSelectedTableId] = useState<string>('');
  const [newTableName, setNewTableName] = useState('');
  const [newColName, setNewColName] = useState('');
  const [newColType, setNewColType] = useState<BackendColumnType>('text');
  const [newColReq, setNewColReq] = useState(false);
  const [recordDraft, setRecordDraft] = useState<Record<string, string>>({});
  const [editingRecordId, setEditingRecordId] = useState<string | null>(null);
  const [editingRecordData, setEditingRecordData] = useState<Record<string, string>>({});
  const [showSqlModal, setShowSqlModal] = useState(false);
  const [sqlCopied, setSqlCopied] = useState(false);

  // AI Schema Assistant state
  const [aiSchemaPrompt, setAiSchemaPrompt] = useState('');
  const [isAiSchemaBusy, setIsAiSchemaBusy] = useState(false);

  // Auth UI state
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regName, setRegName] = useState('');
  const [regRole, setRegRole] = useState<'user' | 'editor' | 'admin'>('user');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [issuedToken, setIssuedToken] = useState('');

  // Storage UI state
  const storageInputRef = useRef<HTMLInputElement>(null);

  // API Endpoints UI state
  const [epMethod, setEpMethod] = useState<BackendHttpMethod>('GET');
  const [epPath, setEpPath] = useState('/records');
  const [epDesc, setEpDesc] = useState('');
  const [epHandler, setEpHandler] = useState<BackendHandlerType>('table_list');
  const [epTableId, setEpTableId] = useState('');
  const [epRequireAuth, setEpRequireAuth] = useState(false);
  const [epCustomJson, setEpCustomJson] = useState('{"status":"ok","items":[]}');

  const [testMethod, setTestMethod] = useState<BackendHttpMethod>('GET');
  const [testPath, setTestPath] = useState('/');
  const [testBodyJson, setTestBodyJson] = useState('{}');
  const [testResponse, setTestResponse] = useState<{ status: number; durationMs: number; data: unknown } | null>(
    null
  );

  // Emails & Env Vars state
  const [emailTo, setEmailTo] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [envKey, setEnvKey] = useState('');
  const [envValue, setEnvValue] = useState('');
  const [envScope, setEnvScope] = useState<'server' | 'client_public'>('server');

  const tables = state?.tables || [];
  const activeTable =
    tables.find((t) => t.id === selectedTableId) || tables[0] || null;
  const activeRecords = activeTable ? state?.recordsByTable[activeTable.id] || [] : [];
  const sqlSchema = useMemo(() => buildSqlFromBackendState(state), [state]);

  const runAction = async (label: string, fn: () => Promise<ProjectBackendState>) => {
    setErrorMsg(null);
    setBusyMsg(label);
    try {
      const next = await fn();
      onStateChange(next);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Backend operation failed.');
    } finally {
      setBusyMsg(null);
    }
  };

  const handleCreateTable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTableName.trim()) return;
    await runAction('Creating table...', () =>
      createBackendTable(projectId, {
        name: newTableName.trim(),
        accessPolicy: 'authenticated',
        columns: [
          { name: 'title', type: 'text', required: true },
          { name: 'status', type: 'text', required: false },
        ],
      })
    );
    setNewTableName('');
  };

  const handleGenerateSchemaWithAI = async () => {
    if (!aiSchemaPrompt.trim() || isAiSchemaBusy) return;
    setIsAiSchemaBusy(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/ai-assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          capability: 'backend_schema',
          instruction: aiSchemaPrompt.trim(),
          projectName,
          existingSchemaSummary: tables
            .map((t) => `${t.name}(${t.columns.map((c) => c.name).join(',')})`)
            .join('; '),
        }),
      });
      const data = (await res.json()) as {
        success?: boolean;
        backendBlueprint?: WebAppBackendBlueprint;
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.success || !data.backendBlueprint) {
        throw new Error(data.message || data.error || 'AI Schema generation failed.');
      }
      const nextState = await provisionBackendBlueprint(projectId, data.backendBlueprint);
      onStateChange(nextState);
      setAiSchemaPrompt('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'AI Schema generation error.');
    } finally {
      setIsAiSchemaBusy(false);
    }
  };

  const handleInsertRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTable) return;
    await runAction('Inserting record...', () =>
      insertBackendRecord(projectId, activeTable.id, recordDraft)
    );
    setRecordDraft({});
  };

  const handleSaveRecordEdit = async (recordId: string) => {
    if (!activeTable) return;
    await runAction('Updating record...', () =>
      updateBackendRecord(projectId, activeTable.id, recordId, editingRecordData)
    );
    setEditingRecordId(null);
    setEditingRecordData({});
  };

  const handleRegisterUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setBusyMsg('Registering user...');
    try {
      const res = await registerBackendUser(projectId, {
        email: regEmail,
        password: regPassword,
        fullName: regName,
        role: regRole,
      });
      onStateChange(res.state);
      setIssuedToken(res.token);
      setRegEmail('');
      setRegPassword('');
      setRegName('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'User registration failed.');
    } finally {
      setBusyMsg(null);
    }
  };

  const handleLoginTest = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setBusyMsg('Verifying credentials...');
    try {
      const res = await loginBackendUser(projectId, {
        email: loginEmail,
        password: loginPassword,
      });
      onStateChange(res.state);
      setIssuedToken(res.token);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Sign-in test failed.');
    } finally {
      setBusyMsg(null);
    }
  };

  const handleStorageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const result = String(reader.result || '');
      await runAction(`Uploading ${file.name}...`, () =>
        uploadBackendStorageFile(projectId, {
          filename: file.name,
          mimeType: file.type || 'application/octet-stream',
          base64Content: result,
          isPublic: true,
        })
      );
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleRunEndpointTest = async () => {
    setErrorMsg(null);
    try {
      const parsedBody =
        testMethod === 'GET' || testMethod === 'DELETE'
          ? undefined
          : (JSON.parse(testBodyJson || '{}') as Record<string, unknown>);
      const res = await testBackendEndpoint(
        projectId,
        testMethod,
        testPath,
        parsedBody,
        issuedToken || undefined
      );
      setTestResponse(res);
      await onRefreshState();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Invalid JSON body or network error.');
    }
  };

  const sidebarItems: Array<{ id: BackendTab; label: string; Icon: typeof Database; count?: number }> = [
    { id: 'database', label: 'Database', Icon: Database, count: state?.tables.length || 0 },
    { id: 'auth', label: 'Auth & Users', Icon: Users, count: state?.users.length || 0 },
    { id: 'storage', label: 'Storage', Icon: HardDrive, count: state?.storageFiles.length || 0 },
    { id: 'api', label: 'API & Functions', Icon: Webhook, count: state?.endpoints.length || 0 },
    { id: 'emails', label: 'Email Logs', Icon: Mail, count: state?.emailLogs.length || 0 },
    { id: 'integrations', label: 'Env & Integrations', Icon: PlugZap },
  ];

  return (
    <div className="flex flex-1 flex-col md:flex-row min-h-0 overflow-hidden bg-[var(--workspace-bg)]">
      {/* Left Backend Navigation (top strip on mobile, left rail on md+) */}
      <aside className="w-full md:w-60 shrink-0 border-b md:border-b-0 md:border-r border-[var(--border)] bg-[var(--surface)] flex flex-col">
        <div className="hidden md:block">
          <PanelHeader
            title="Backend Studio"
            subtitle={projectName}
            tone="cyan"
            action={
              <StudioButton size="xs" variant="secondary" onClick={() => void onRefreshState()}>
                <RefreshCw size={11} />
              </StudioButton>
            }
          />
        </div>

        <nav className="p-2 md:p-2.5 flex md:flex-col gap-1 md:space-y-1 flex-1 overflow-x-auto md:overflow-y-auto sidebar-scroll">
          {sidebarItems.map(({ id, label, Icon, count }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`shrink-0 md:w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2 md:py-2.5 text-xs font-semibold transition-colors cursor-pointer border whitespace-nowrap ${
                  active
                    ? 'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent)]/35'
                    : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Icon size={14} />
                  <span>{label}</span>
                </span>
                {count !== undefined && (
                  <span className="rounded-full bg-[var(--surface-raised)] border border-[var(--border)] px-2 py-0.5 text-[10px] font-mono">
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="hidden md:block p-3 border-t border-[var(--border)] bg-[var(--surface-raised)] text-[11px] text-[var(--text-secondary)]">
          <div className="font-semibold text-[var(--text-primary)] mb-0.5">Server Persistence Active</div>
          Data saves to local Rebuild server JSON store scoped to your workspace session.
        </div>
      </aside>

      {/* Main Backend Workspace */}
      <main className="flex-1 min-w-0 overflow-y-auto p-3.5 sm:p-5 space-y-5">
        {errorMsg && (
          <div
            role="alert"
            className="rounded-xl border border-[var(--danger)]/40 bg-[var(--accent-coral-soft)] px-4 py-3 text-xs text-[var(--danger)] flex items-center justify-between gap-2"
          >
            <span className="flex items-center gap-2">
              <AlertCircle size={15} />
              <span>{errorMsg}</span>
            </span>
            <button
              type="button"
              onClick={() => setErrorMsg(null)}
              className="text-xs font-semibold underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {busyMsg && (
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-xs text-[var(--text-secondary)] flex items-center gap-2">
            <Loader2 size={14} className="animate-spin text-[var(--accent)]" />
            <span>{busyMsg}</span>
          </div>
        )}

        {/* ── TAB 1: DATABASE TABLES & RECORDS ── */}
        {tab === 'database' && (
          <div className="space-y-5">
            {/* AI Schema Assistant + Create Table */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <form
                onSubmit={handleCreateTable}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-2.5"
              >
                <div className="text-xs font-bold text-[var(--text-primary)]">Create Database Table</div>
                <div className="flex gap-2">
                  <StudioInput
                    type="text"
                    value={newTableName}
                    onChange={(e) => setNewTableName(e.target.value)}
                    placeholder="Table name (e.g. products, orders, bookings)"
                    className="flex-1"
                  />
                  <StudioButton type="submit" size="sm" variant="primary">
                    <Plus size={13} />
                    <span>Add Table</span>
                  </StudioButton>
                </div>
              </form>

              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                    <Sparkles size={13} className="text-[var(--accent)]" />
                    <span>AI Schema &amp; Endpoint Assistant</span>
                  </span>
                  <StudioButton
                    size="xs"
                    variant="secondary"
                    onClick={() => setShowSqlModal((v) => !v)}
                  >
                    <span>{showSqlModal ? 'Hide SQL' : 'Inspect SQL'}</span>
                  </StudioButton>
                </div>
                <div className="flex gap-2">
                  <StudioInput
                    type="text"
                    value={aiSchemaPrompt}
                    onChange={(e) => setAiSchemaPrompt(e.target.value)}
                    placeholder="e.g. Create customers & invoices tables with REST endpoints"
                    className="flex-1"
                  />
                  <StudioButton
                    size="sm"
                    variant="cyan"
                    disabled={isAiSchemaBusy || !aiSchemaPrompt.trim()}
                    onClick={() => void handleGenerateSchemaWithAI()}
                  >
                    {isAiSchemaBusy ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />}
                    <span>Generate</span>
                  </StudioButton>
                </div>
              </div>
            </div>

            {showSqlModal && (
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[var(--text-primary)]">
                    Generated SQL Schema Migration
                  </span>
                  <StudioButton
                    size="xs"
                    variant="secondary"
                    onClick={async () => {
                      await navigator.clipboard.writeText(sqlSchema);
                      setSqlCopied(true);
                      setTimeout(() => setSqlCopied(false), 1600);
                    }}
                  >
                    {sqlCopied ? <Check size={12} /> : <Copy size={12} />}
                    <span>{sqlCopied ? 'Copied SQL' : 'Copy SQL'}</span>
                  </StudioButton>
                </div>
                <pre className="rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-3 text-xs font-mono text-[var(--text-primary)] overflow-x-auto">
                  {sqlSchema}
                </pre>
              </div>
            )}

            {/* Table Selector Pills */}
            {tables.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)] p-8 text-center space-y-2">
                <Database size={24} className="mx-auto text-[var(--text-muted)]" />
                <div className="text-sm font-semibold text-[var(--text-primary)]">No database tables yet</div>
                <p className="text-xs text-[var(--text-secondary)]">
                  Create your first table above or use AI Schema Assistant to generate tables &amp; REST APIs.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  {tables.map((t) => {
                    const active = activeTable?.id === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setSelectedTableId(t.id)}
                        className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold cursor-pointer transition-colors ${
                          active
                            ? 'border-[var(--accent)] bg-[var(--surface)] text-[var(--accent)] shadow-2xs'
                            : 'border-[var(--border)] bg-[var(--surface-raised)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <span>{t.name}</span>
                        <span className="text-[10px] font-mono text-[var(--text-muted)]">
                          ({(state?.recordsByTable[t.id] || []).length})
                        </span>
                      </button>
                    );
                  })}
                </div>

                {activeTable && (
                  <div className="grid grid-cols-1 2xl:grid-cols-12 gap-4">
                    {/* Schema Columns & Policy Editor */}
                    <div className="2xl:col-span-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-sm font-bold text-[var(--text-primary)]">{activeTable.name}</div>
                          <div className="text-[11px] text-[var(--text-muted)]">
                            {activeTable.columns.length} columns
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <StudioButton
                            size="xs"
                            variant="secondary"
                            onClick={() => {
                              const nextName = window.prompt('Rename table:', activeTable.name);
                              if (nextName?.trim()) {
                                void runAction('Renaming table...', () =>
                                  updateBackendTable(projectId, {
                                    tableId: activeTable.id,
                                    name: nextName.trim(),
                                  })
                                );
                              }
                            }}
                          >
                            Rename
                          </StudioButton>
                          <StudioButton
                            size="xs"
                            variant="danger"
                            onClick={() =>
                              void runAction('Deleting table...', () =>
                                deleteBackendTable(projectId, activeTable.id)
                              )
                            }
                          >
                            <Trash2 size={12} />
                          </StudioButton>
                        </div>
                      </div>

                      <div>
                        <FieldLabel>Table Access Policy</FieldLabel>
                        <StudioSelect
                          value={activeTable.accessPolicy}
                          onChange={(e) =>
                            void runAction('Updating policy...', () =>
                              updateBackendTable(projectId, {
                                tableId: activeTable.id,
                                accessPolicy: e.target.value as TableAccessPolicy,
                              })
                            )
                          }
                        >
                          <option value="public_read">Public Read / Auth Write</option>
                          <option value="authenticated">Authenticated Users Only</option>
                          <option value="owner_only">Record Owner Only</option>
                          <option value="admin_only">Admins Only</option>
                        </StudioSelect>
                      </div>

                      <div className="space-y-1.5">
                        <FieldLabel>Columns</FieldLabel>
                        {activeTable.columns.map((col) => (
                          <div
                            key={col.id}
                            className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] px-2.5 py-1.5 text-xs"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="font-mono font-semibold text-[var(--text-primary)] truncate">
                                {col.name}
                              </span>
                              <span className="rounded bg-[var(--surface)] px-1.5 py-0.5 text-[10px] font-mono text-[var(--text-muted)] border border-[var(--border)]">
                                {col.type}
                              </span>
                              {col.required && (
                                <span className="text-[10px] text-[var(--accent)] font-semibold">req</span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                void runAction('Removing column...', () =>
                                  updateBackendTable(projectId, {
                                    tableId: activeTable.id,
                                    deleteColumnId: col.id,
                                  })
                                )
                              }
                              className="text-[var(--text-muted)] hover:text-[var(--danger)] cursor-pointer"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        ))}
                      </div>

                      <div className="pt-2 border-t border-[var(--border)] space-y-2">
                        <FieldLabel>Add Column</FieldLabel>
                        <div className="flex flex-wrap gap-1.5">
                          <StudioInput
                            type="text"
                            value={newColName}
                            onChange={(e) => setNewColName(e.target.value)}
                            placeholder="column_name"
                            className="flex-1 min-w-[120px]"
                          />
                          <StudioSelect
                            value={newColType}
                            onChange={(e) => setNewColType(e.target.value as BackendColumnType)}
                            className="w-28 shrink-0"
                          >
                            <option value="text">text</option>
                            <option value="number">number</option>
                            <option value="boolean">boolean</option>
                            <option value="email">email</option>
                            <option value="timestamp">timestamp</option>
                            <option value="json">json</option>
                          </StudioSelect>
                        </div>
                        <div className="flex items-center justify-between">
                          <label className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                            <input
                              type="checkbox"
                              checked={newColReq}
                              onChange={(e) => setNewColReq(e.target.checked)}
                              className="accent-[var(--accent)]"
                            />
                            Required
                          </label>
                          <StudioButton
                            size="xs"
                            variant="soft"
                            onClick={() => {
                              if (!newColName.trim()) return;
                              void runAction('Adding column...', () =>
                                updateBackendTable(projectId, {
                                  tableId: activeTable.id,
                                  addColumn: {
                                    name: newColName.trim(),
                                    type: newColType,
                                    required: newColReq,
                                  },
                                })
                              );
                              setNewColName('');
                              setNewColReq(false);
                            }}
                          >
                            <Plus size={12} />
                            <span>Add Column</span>
                          </StudioButton>
                        </div>
                      </div>
                    </div>

                    {/* Records CRUD Grid */}
                    <div className="2xl:col-span-8 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-4 overflow-hidden">
                      <form onSubmit={handleInsertRecord} className="space-y-2.5 border-b border-[var(--border)] pb-4">
                        <div className="text-xs font-bold text-[var(--text-primary)]">
                          Insert Record into {activeTable.name}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          {activeTable.columns.map((col) => (
                            <StudioInput
                              key={col.id}
                              type="text"
                              value={recordDraft[col.name] || ''}
                              onChange={(e) =>
                                setRecordDraft((prev) => ({ ...prev, [col.name]: e.target.value }))
                              }
                              placeholder={`${col.name}${col.required ? ' *' : ''} (${col.type})`}
                            />
                          ))}
                        </div>
                        <StudioButton type="submit" size="xs" variant="primary">
                          <Plus size={12} />
                          <span>Insert Record</span>
                        </StudioButton>
                      </form>

                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="border-b border-[var(--border)] text-[10.5px] uppercase text-[var(--text-muted)]">
                              <th className="py-2 pr-3 font-semibold">ID</th>
                              {activeTable.columns.map((c) => (
                                <th key={c.id} className="py-2 px-2 font-semibold">
                                  {c.name}
                                </th>
                              ))}
                              <th className="py-2 pl-2 text-right font-semibold">Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {activeRecords.length === 0 ? (
                              <tr>
                                <td
                                  colSpan={activeTable.columns.length + 2}
                                  className="py-6 text-center text-[var(--text-muted)]"
                                >
                                  No rows yet — insert a record above.
                                </td>
                              </tr>
                            ) : (
                              activeRecords.map((row) => {
                                const isEditing = editingRecordId === row.id;
                                return (
                                  <tr key={row.id} className="border-b border-[var(--border)]">
                                    <td className="py-2 pr-3 font-mono text-[10px] text-[var(--text-muted)]">
                                      {row.id.slice(0, 10)}
                                    </td>
                                    {activeTable.columns.map((col) => (
                                      <td key={col.id} className="py-2 px-2">
                                        {isEditing ? (
                                          <StudioInput
                                            type="text"
                                            value={editingRecordData[col.name] ?? String(row.data[col.name] ?? '')}
                                            onChange={(e) =>
                                              setEditingRecordData((prev) => ({
                                                ...prev,
                                                [col.name]: e.target.value,
                                              }))
                                            }
                                            className="h-7 text-xs"
                                          />
                                        ) : (
                                          <span className="text-[var(--text-primary)]">
                                            {String(row.data[col.name] ?? '—')}
                                          </span>
                                        )}
                                      </td>
                                    ))}
                                    <td className="py-2 pl-2 text-right space-x-1 whitespace-nowrap">
                                      {isEditing ? (
                                        <>
                                          <StudioButton
                                            size="xs"
                                            variant="primary"
                                            onClick={() => void handleSaveRecordEdit(row.id)}
                                          >
                                            Save
                                          </StudioButton>
                                          <StudioButton
                                            size="xs"
                                            variant="secondary"
                                            onClick={() => setEditingRecordId(null)}
                                          >
                                            Cancel
                                          </StudioButton>
                                        </>
                                      ) : (
                                        <>
                                          <StudioButton
                                            size="xs"
                                            variant="secondary"
                                            onClick={() => {
                                              const init: Record<string, string> = {};
                                              for (const c of activeTable.columns) {
                                                init[c.name] = String(row.data[c.name] ?? '');
                                              }
                                              setEditingRecordId(row.id);
                                              setEditingRecordData(init);
                                            }}
                                          >
                                            Edit
                                          </StudioButton>
                                          <StudioButton
                                            size="xs"
                                            variant="danger"
                                            onClick={() =>
                                              void runAction('Deleting record...', () =>
                                                deleteBackendRecord(projectId, activeTable.id, row.id)
                                              )
                                            }
                                          >
                                            <Trash2 size={11} />
                                          </StudioButton>
                                        </>
                                      )}
                                    </td>
                                  </tr>
                                );
                              })
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ── TAB 2: AUTHENTICATION & USERS ── */}
        {tab === 'auth' && state && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Settings */}
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3">
                <div className="text-xs font-bold text-[var(--text-primary)]">Auth Policy</div>
                <label className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                  <span>Allow Public User Signups</span>
                  <input
                    type="checkbox"
                    checked={state.authConfig.allowPublicSignup}
                    onChange={(e) =>
                      void runAction('Updating auth policy...', () =>
                        updateBackendAuthConfig(projectId, { allowPublicSignup: e.target.checked })
                      )
                    }
                    className="accent-[var(--accent)]"
                  />
                </label>
                <label className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                  <span>Require Email Verification</span>
                  <input
                    type="checkbox"
                    checked={state.authConfig.requireEmailVerification}
                    onChange={(e) =>
                      void runAction('Updating verification rule...', () =>
                        updateBackendAuthConfig(projectId, {
                          requireEmailVerification: e.target.checked,
                        })
                      )
                    }
                    className="accent-[var(--accent)]"
                  />
                </label>
              </div>

              {/* Register User */}
              <form
                onSubmit={handleRegisterUser}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-2.5"
              >
                <div className="text-xs font-bold text-[var(--text-primary)]">Register User</div>
                <StudioInput
                  type="text"
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="Full name"
                />
                <StudioInput
                  type="email"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="user@domain.com"
                  required
                />
                <div className="flex gap-2">
                  <StudioInput
                    type="password"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Password (6+ chars)"
                    required
                  />
                  <StudioSelect
                    value={regRole}
                    onChange={(e) => setRegRole(e.target.value as 'user' | 'editor' | 'admin')}
                    className="w-24"
                  >
                    <option value="user">user</option>
                    <option value="editor">editor</option>
                    <option value="admin">admin</option>
                  </StudioSelect>
                </div>
                <StudioButton type="submit" size="xs" variant="primary" className="w-full">
                  Create User (scrypt Hash)
                </StudioButton>
              </form>

              {/* Live Sign-In Tester */}
              <form
                onSubmit={handleLoginTest}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-2.5"
              >
                <div className="text-xs font-bold text-[var(--text-primary)]">Test Login &amp; Issue Token</div>
                <StudioInput
                  type="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="Email"
                  required
                />
                <StudioInput
                  type="password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Password"
                  required
                />
                <StudioButton type="submit" size="xs" variant="cyan" className="w-full">
                  <KeyRound size={12} />
                  <span>Authenticate &amp; Issue Bearer Token</span>
                </StudioButton>
                {issuedToken && (
                  <div className="rounded-lg border border-[var(--success)]/35 bg-[var(--success-soft)] p-2 text-[10.5px] font-mono text-[var(--text-primary)] truncate">
                    Token ready for API tests: {issuedToken.slice(0, 28)}…
                  </div>
                )}
              </form>
            </div>

            {/* Users Table */}
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 overflow-x-auto">
              <div className="text-xs font-bold text-[var(--text-primary)] mb-3">
                Registered Users ({state.users.length})
              </div>
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[var(--border)] text-[10.5px] uppercase text-[var(--text-muted)]">
                    <th className="py-2">User</th>
                    <th className="py-2">Role</th>
                    <th className="py-2">Email Verified</th>
                    <th className="py-2">Status</th>
                    <th className="py-2 text-right">Manage</th>
                  </tr>
                </thead>
                <tbody>
                  {state.users.map((u) => (
                    <tr key={u.id} className="border-b border-[var(--border)]">
                      <td className="py-2.5">
                        <div className="font-semibold text-[var(--text-primary)]">{u.fullName}</div>
                        <div className="text-[11px] text-[var(--text-muted)]">{u.email}</div>
                      </td>
                      <td className="py-2.5">
                        <StudioSelect
                          value={u.role}
                          onChange={(e) =>
                            void runAction('Updating role...', () =>
                              manageBackendUser(projectId, {
                                userId: u.id,
                                action: 'set_role',
                                role: e.target.value as 'admin' | 'editor' | 'user',
                              })
                            )
                          }
                          className="w-24 h-7 text-xs"
                        >
                          <option value="user">user</option>
                          <option value="editor">editor</option>
                          <option value="admin">admin</option>
                        </StudioSelect>
                      </td>
                      <td className="py-2.5">
                        {u.emailVerified ? (
                          <StatusBadge tone="lime">Verified</StatusBadge>
                        ) : (
                          <StudioButton
                            size="xs"
                            variant="secondary"
                            onClick={() =>
                              void runAction('Verifying email...', () =>
                                manageBackendUser(projectId, { userId: u.id, action: 'verify_email' })
                              )
                            }
                          >
                            Verify Now
                          </StudioButton>
                        )}
                      </td>
                      <td className="py-2.5">
                        <StatusBadge tone={u.status === 'active' ? 'lime' : 'amber'}>
                          {u.status}
                        </StatusBadge>
                      </td>
                      <td className="py-2.5 text-right space-x-1">
                        <StudioButton
                          size="xs"
                          variant="secondary"
                          onClick={() => {
                            const np = window.prompt('New password (min 6 chars):');
                            if (np) {
                              void runAction('Resetting password...', () =>
                                manageBackendUser(projectId, {
                                  userId: u.id,
                                  action: 'reset_password',
                                  newPassword: np,
                                })
                              );
                            }
                          }}
                        >
                          Reset PW
                        </StudioButton>
                        <StudioButton
                          size="xs"
                          variant="danger"
                          onClick={() =>
                            void runAction('Deleting user...', () =>
                              manageBackendUser(projectId, { userId: u.id, action: 'delete' })
                            )
                          }
                        >
                          <Trash2 size={11} />
                        </StudioButton>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── TAB 3: STORAGE BUCKETS & FILES ── */}
        {tab === 'storage' && state && (
          <div className="space-y-4">
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-[var(--text-primary)]">Project File Storage</div>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  Upload images, PDFs, SVGs, CSVs, and JSON assets (max 5 MB, executable scripts blocked).
                </p>
              </div>
              <div>
                <input
                  ref={storageInputRef}
                  type="file"
                  className="hidden"
                  onChange={handleStorageUpload}
                />
                <StudioButton
                  size="sm"
                  variant="primary"
                  onClick={() => storageInputRef.current?.click()}
                >
                  <Upload size={13} />
                  <span>Upload File</span>
                </StudioButton>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {state.storageFiles.map((file) => {
                const serveUrl = `/api/backend/storage/file?projectId=${encodeURIComponent(projectId)}&fileId=${encodeURIComponent(file.id)}`;
                return (
                  <div
                    key={file.id}
                    className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[var(--text-primary)] truncate">
                          {file.filename}
                        </div>
                        <div className="text-[11px] font-mono text-[var(--text-muted)]">
                          {(file.sizeBytes / 1024).toFixed(1)} KB · {file.bucket}
                        </div>
                      </div>
                      <StatusBadge tone={file.isPublic ? 'lime' : 'amber'}>
                        {file.isPublic ? 'Public' : 'Private'}
                      </StatusBadge>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <StudioButton
                        size="xs"
                        variant="secondary"
                        onClick={() =>
                          void runAction('Toggling access...', () =>
                            manageBackendStorageFile(projectId, file.id, 'toggle_public')
                          )
                        }
                      >
                        {file.isPublic ? <Lock size={11} /> : <Unlock size={11} />}
                        <span>{file.isPublic ? 'Make Private' : 'Make Public'}</span>
                      </StudioButton>
                      <a
                        href={serveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] px-2.5 py-1 text-[11px] font-medium text-[var(--accent)] hover:border-[var(--accent)]"
                      >
                        Open
                      </a>
                      <StudioButton
                        size="xs"
                        variant="danger"
                        onClick={() =>
                          void runAction('Deleting file...', () =>
                            manageBackendStorageFile(projectId, file.id, 'delete')
                          )
                        }
                      >
                        <Trash2 size={11} />
                      </StudioButton>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── TAB 4: API ENDPOINTS & RUNNER ── */}
        {tab === 'api' && state && (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            <div className="xl:col-span-6 space-y-4">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3">
                <div className="text-xs font-bold text-[var(--text-primary)]">Register REST API Endpoint</div>
                <div className="flex gap-2">
                  <StudioSelect
                    value={epMethod}
                    onChange={(e) => setEpMethod(e.target.value as BackendHttpMethod)}
                    className="w-28"
                  >
                    <option value="GET">GET</option>
                    <option value="POST">POST</option>
                    <option value="PUT">PUT</option>
                    <option value="PATCH">PATCH</option>
                    <option value="DELETE">DELETE</option>
                  </StudioSelect>
                  <StudioInput
                    mono
                    type="text"
                    value={epPath}
                    onChange={(e) => setEpPath(e.target.value)}
                    placeholder="/orders"
                    className="flex-1"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <StudioSelect
                    value={epHandler}
                    onChange={(e) => setEpHandler(e.target.value as BackendHandlerType)}
                  >
                    <option value="table_list">List Table Rows</option>
                    <option value="table_create">Insert Table Row</option>
                    <option value="table_update">Update Table Row</option>
                    <option value="table_delete">Delete Table Row</option>
                    <option value="custom_json">Custom JSON Function</option>
                  </StudioSelect>
                  {epHandler !== 'custom_json' && (
                    <StudioSelect
                      value={epTableId || activeTable?.id || ''}
                      onChange={(e) => setEpTableId(e.target.value)}
                    >
                      <option value="">Select Table...</option>
                      {tables.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </StudioSelect>
                  )}
                </div>
                {epHandler === 'custom_json' && (
                  <StudioTextarea
                    rows={2}
                    value={epCustomJson}
                    onChange={(e) => setEpCustomJson(e.target.value)}
                    placeholder='{"ok": true}'
                  />
                )}
                <StudioInput
                  type="text"
                  value={epDesc}
                  onChange={(e) => setEpDesc(e.target.value)}
                  placeholder="Endpoint description"
                />
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                    <input
                      type="checkbox"
                      checked={epRequireAuth}
                      onChange={(e) => setEpRequireAuth(e.target.checked)}
                      className="accent-[var(--accent)]"
                    />
                    Require Bearer Token Auth
                  </label>
                  <StudioButton
                    size="xs"
                    variant="primary"
                    onClick={() =>
                      void runAction('Saving endpoint...', () =>
                        upsertBackendEndpoint(projectId, {
                          method: epMethod,
                          path: epPath,
                          description: epDesc || `${epMethod} ${epPath}`,
                          handlerType: epHandler,
                          tableId: epTableId || activeTable?.id,
                          requireAuth: epRequireAuth,
                          responseTemplateJson: epHandler === 'custom_json' ? epCustomJson : undefined,
                        })
                      )
                    }
                  >
                    <Plus size={12} />
                    <span>Save Endpoint</span>
                  </StudioButton>
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-2">
                <div className="text-xs font-bold text-[var(--text-primary)]">
                  Active Endpoints ({state.endpoints.length})
                </div>
                {state.endpoints.map((ep) => (
                  <div
                    key={ep.id}
                    onClick={() => {
                      setTestMethod(ep.method);
                      setTestPath(ep.path);
                    }}
                    className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 text-xs cursor-pointer hover:border-[var(--accent)]"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <StatusBadge tone="violet">{ep.method}</StatusBadge>
                      <span className="font-mono font-semibold text-[var(--text-primary)] truncate">
                        {ep.path}
                      </span>
                      {ep.requireAuth && <Lock size={11} className="text-[var(--text-muted)]" />}
                    </div>
                    <StudioButton
                      size="xs"
                      variant="danger"
                      onClick={(e) => {
                        e.stopPropagation();
                        void runAction('Deleting endpoint...', () =>
                          deleteBackendEndpoint(projectId, ep.id)
                        );
                      }}
                    >
                      <Trash2 size={11} />
                    </StudioButton>
                  </div>
                ))}
              </div>
            </div>

            {/* Interactive Endpoint Tester */}
            <div className="xl:col-span-6 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3">
              <div className="text-xs font-bold text-[var(--text-primary)]">
                Live Endpoint Tester (/api/backend/invoke/{projectId})
              </div>
              <div className="flex gap-2">
                <StudioSelect
                  value={testMethod}
                  onChange={(e) => setTestMethod(e.target.value as BackendHttpMethod)}
                  className="w-28"
                >
                  <option value="GET">GET</option>
                  <option value="POST">POST</option>
                  <option value="PUT">PUT</option>
                  <option value="PATCH">PATCH</option>
                  <option value="DELETE">DELETE</option>
                </StudioSelect>
                <StudioInput
                  mono
                  type="text"
                  value={testPath}
                  onChange={(e) => setTestPath(e.target.value)}
                  className="flex-1"
                />
                <StudioButton size="sm" variant="cyan" onClick={() => void handleRunEndpointTest()}>
                  <Play size={12} />
                  <span>Send</span>
                </StudioButton>
              </div>
              {(testMethod === 'POST' || testMethod === 'PUT' || testMethod === 'PATCH') && (
                <StudioTextarea
                  rows={4}
                  value={testBodyJson}
                  onChange={(e) => setTestBodyJson(e.target.value)}
                  placeholder='{"title": "Sample item"}'
                />
              )}
              {testResponse && (
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-xs">
                    <StatusBadge tone={testResponse.status < 400 ? 'lime' : 'coral'}>
                      HTTP {testResponse.status}
                    </StatusBadge>
                    <span className="font-mono text-[var(--text-muted)]">
                      {testResponse.durationMs} ms
                    </span>
                  </div>
                  <pre className="rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-3 text-xs font-mono text-[var(--text-primary)] overflow-x-auto max-h-64">
                    {JSON.stringify(testResponse.data, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── TAB 5: EMAILS & NOTIFICATIONS ── */}
        {tab === 'emails' && state && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-5 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3">
              <div className="text-xs font-bold text-[var(--text-primary)]">
                Send Test Notification Email
              </div>
              <StudioInput
                type="email"
                value={emailTo}
                onChange={(e) => setEmailTo(e.target.value)}
                placeholder="recipient@example.com"
              />
              <StudioInput
                type="text"
                value={emailSubject}
                onChange={(e) => setEmailSubject(e.target.value)}
                placeholder="Welcome to Rebuild App"
              />
              <StudioTextarea
                rows={3}
                value={emailBody}
                onChange={(e) => setEmailBody(e.target.value)}
                placeholder="Transactional notification body preview..."
              />
              <StudioButton
                size="sm"
                variant="primary"
                onClick={() => {
                  if (!emailTo.trim()) return;
                  void runAction('Logging email...', () =>
                    sendBackendEmailLog(projectId, {
                      to: emailTo,
                      subject: emailSubject || 'Notification',
                      bodyPreview: emailBody || 'Transactional email triggered from Backend Studio.',
                    })
                  );
                  setEmailTo('');
                  setEmailSubject('');
                  setEmailBody('');
                }}
              >
                <Mail size={13} />
                <span>Dispatch / Log Email</span>
              </StudioButton>
            </div>

            <div className="lg:col-span-7 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-2.5">
              <div className="text-xs font-bold text-[var(--text-primary)]">
                Transactional Email Outbox ({state.emailLogs.length})
              </div>
              {state.emailLogs.map((log) => (
                <div
                  key={log.id}
                  className="rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[var(--text-primary)]">{log.subject}</span>
                    <StatusBadge tone="cyan">{log.templateType}</StatusBadge>
                  </div>
                  <div className="text-[11px] text-[var(--text-secondary)]">To: {log.to}</div>
                  <p className="text-[11px] text-[var(--text-muted)]">{log.bodyPreview}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── TAB 6: ENV VARS & EXTERNAL INTEGRATIONS ── */}
        {tab === 'integrations' && state && (
          <div className="space-y-5">
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3">
              <div className="text-xs font-bold text-[var(--text-primary)]">
                Server Environment Variables (Masked at Rest)
              </div>
              <div className="flex flex-wrap gap-2">
                <StudioInput
                  mono
                  type="text"
                  value={envKey}
                  onChange={(e) => setEnvKey(e.target.value)}
                  placeholder="KEY_NAME"
                  className="w-48"
                />
                <StudioInput
                  type="password"
                  value={envValue}
                  onChange={(e) => setEnvValue(e.target.value)}
                  placeholder="Secret value..."
                  className="flex-1 min-w-[180px]"
                />
                <StudioSelect
                  value={envScope}
                  onChange={(e) => setEnvScope(e.target.value as 'server' | 'client_public')}
                  className="w-36"
                >
                  <option value="server">Server Secret</option>
                  <option value="client_public">Client Public</option>
                </StudioSelect>
                <StudioButton
                  size="sm"
                  variant="primary"
                  onClick={() => {
                    if (!envKey.trim()) return;
                    void runAction('Saving env var...', () =>
                      upsertBackendEnvVar(projectId, {
                        key: envKey.trim(),
                        value: envValue,
                        scope: envScope,
                      })
                    );
                    setEnvKey('');
                    setEnvValue('');
                  }}
                >
                  Save Key
                </StudioButton>
              </div>
              {state.envVars.length > 0 && (
                <div className="space-y-1.5 pt-2">
                  {state.envVars.map((ev) => (
                    <div
                      key={ev.id}
                      className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 text-xs"
                    >
                      <div className="flex items-center gap-3">
                        <span className="font-mono font-semibold text-[var(--text-primary)]">{ev.key}</span>
                        <span className="font-mono text-[var(--text-muted)]">{ev.maskedValue}</span>
                        <StatusBadge tone={ev.scope === 'server' ? 'violet' : 'cyan'}>
                          {ev.scope}
                        </StatusBadge>
                      </div>
                      <StudioButton
                        size="xs"
                        variant="danger"
                        onClick={() =>
                          void runAction('Removing key...', () =>
                            upsertBackendEnvVar(projectId, { key: ev.key, deleteKey: true })
                          )
                        }
                      >
                        <Trash2 size={11} />
                      </StudioButton>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {state.integrations.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[var(--text-primary)]">{item.name}</span>
                    <StatusBadge
                      tone={
                        item.mode === 'built_in_active' || item.mode === 'configured'
                          ? 'lime'
                          : 'amber'
                      }
                      dot
                    >
                      {item.mode === 'built_in_active'
                        ? 'Active'
                        : item.mode === 'configured'
                        ? 'Configured'
                        : 'Setup Needed'}
                    </StatusBadge>
                  </div>
                  <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">{item.summary}</p>
                  {item.requiredEnvVars.length > 0 && (
                    <div className="text-[10.5px] font-mono text-[var(--text-muted)]">
                      Env keys: {item.requiredEnvVars.join(', ')}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
