import type {
  WebAppBackendBlueprint,
  WebAppCompileDiagnostic,
  WebAppFile,
  WebAppFileLanguage,
  WebAppGenerationRequest,
  WebAppRoute,
  WebAppSpec,
} from '../src/types/webApp.ts';
import {
  buildFriendlyAIError,
  createGeminiClient,
  executeAIWithModelFallback,
  parseSafeJsonResponse,
  type AIProviderConfig,
} from './aiProvider.ts';
import { compileWebAppToPreview } from './webapp/webappCompiler.ts';

const WEBAPP_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    slug: { type: 'string' },
    description: { type: 'string' },
    architectureSummary: { type: 'string' },
    routes: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          path: { type: 'string' },
          title: { type: 'string' },
          componentName: { type: 'string' },
          filePath: { type: 'string' },
          requiresAuth: { type: 'boolean' },
          description: { type: 'string' },
        },
        required: ['id', 'path', 'title', 'componentName', 'filePath'],
      },
    },
    files: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          path: { type: 'string' },
          language: { type: 'string', enum: ['tsx', 'ts', 'css', 'json', 'html', 'sql', 'md'] },
          content: { type: 'string' },
        },
        required: ['path', 'language', 'content'],
      },
    },
    backendBlueprint: {
      type: 'object',
      properties: {
        databaseNeeded: { type: 'boolean' },
        authRequired: { type: 'boolean' },
        tables: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              description: { type: 'string' },
              accessPolicy: {
                type: 'string',
                enum: ['public_read', 'authenticated', 'owner_only', 'admin_only'],
              },
              columns: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    name: { type: 'string' },
                    type: {
                      type: 'string',
                      enum: ['text', 'number', 'boolean', 'email', 'timestamp', 'json', 'relation'],
                    },
                    required: { type: 'boolean' },
                  },
                  required: ['name', 'type'],
                },
              },
              seedRows: {
                type: 'array',
                items: { type: 'object' },
              },
            },
            required: ['name', 'accessPolicy', 'columns'],
          },
        },
        endpoints: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              method: { type: 'string', enum: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] },
              path: { type: 'string' },
              description: { type: 'string' },
              handlerType: {
                type: 'string',
                enum: ['table_list', 'table_create', 'table_update', 'table_delete', 'custom_json'],
              },
              tableName: { type: 'string' },
              requireAuth: { type: 'boolean' },
            },
            required: ['method', 'path', 'description', 'handlerType'],
          },
        },
      },
      required: ['databaseNeeded', 'authRequired', 'tables', 'endpoints'],
    },
  },
  required: ['title', 'slug', 'description', 'architectureSummary', 'routes', 'files', 'backendBlueprint'],
};

const REBUILD_CLIENT_HELPER = `// Auto-generated Rebuild Backend Client helper
export function getBackendHeaders(): Record<string, string> {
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
    throw new Error(data.error || 'Request failed');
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
  if (!res.ok || data.success === false) throw new Error(data.error || 'Signup failed');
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

const BASE_APP_CSS = `/* Rebuild Generated Web Application Styles */
:root {
  --app-bg: #f8fafc;
  --app-surface: #ffffff;
  --app-border: #e2e8f0;
  --app-text: #0f172a;
  --app-muted: #64748b;
  --app-accent: #7047ff;
  --app-accent-soft: rgba(112, 71, 255, 0.1);
}
body {
  background: var(--app-bg);
  color: var(--app-text);
  font-family: Inter, system-ui, -apple-system, sans-serif;
}
.app-shell {
  min-height: 100vh;
  display: grid;
  grid-template-columns: 240px 1fr;
}
@media (max-width: 768px) {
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
  gap: 8px;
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
  transition: background-color 140ms, color 140ms;
}
.app-nav-btn:hover {
  background: #f1f5f9;
  color: var(--app-text);
}
.app-nav-btn.active {
  background: var(--app-accent-soft);
  color: var(--app-accent);
  font-weight: 600;
}
.app-main {
  padding: 28px;
  max-width: 1180px;
  width: 100%;
}
.app-card {
  background: var(--app-surface);
  border: 1px solid var(--app-border);
  border-radius: 12px;
  padding: 20px;
}
.app-btn-primary {
  background: var(--app-accent);
  color: #ffffff;
  border: none;
  border-radius: 8px;
  padding: 9px 16px;
  font-size: 13px;
  font-weight: 600;
}
.app-btn-secondary {
  background: #ffffff;
  color: var(--app-text);
  border: 1px solid var(--app-border);
  border-radius: 8px;
  padding: 8px 14px;
  font-size: 13px;
  font-weight: 500;
}
.app-input {
  width: 100%;
  border: 1px solid var(--app-border);
  border-radius: 8px;
  padding: 8px 12px;
  font-size: 13px;
  background: #ffffff;
  color: var(--app-text);
}
.app-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}
.app-table th, .app-table td {
  padding: 10px 12px;
  text-align: left;
  border-bottom: 1px solid var(--app-border);
}
.app-table th {
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--app-muted);
}
`;

export async function generateFullStackWebApp(
  req: WebAppGenerationRequest,
  config: AIProviderConfig
): Promise<WebAppSpec> {
  const ai = createGeminiClient(config.apiKey, config.timeoutMs);

  const systemInstruction = `You are Rebuild AI, a principal React + TypeScript full-stack software architect.
You generate complete, clean, working React 19 + TypeScript web applications that execute directly inside Rebuild's browser compiler (which resolves ONLY "react", "react-dom/client", "lucide-react", and relative imports inside "./src/...").
STRICT COMPILER RULES:
1. NEVER import external packages other than "react", "lucide-react", or relative paths inside "./src/...". Always import Lucide icons from public entry "lucide-react" (never internal "lucide-react/dist/..."), using documented names like LayoutDashboard, Plus, Search, Trash2, CheckCircle2, CircleAlert, ShieldCheck, Layers, Users, Settings, RefreshCw, Pencil.
2. ALWAYS include "src/App.tsx" (default export React component), "src/lib/rebuildClient.ts", "src/styles/app.css", and one page file per route under "src/pages/*.tsx".
3. NEVER use Tailwind classes unless backed by rules in "src/styles/app.css"; write clean inline styles and/or semantic classes defined in "src/styles/app.css" (.app-shell, .app-sidebar, .app-nav-btn, .app-main, .app-card, .app-btn-primary, .app-btn-secondary, .app-input, .app-table, plus any extra classes you add to src/styles/app.css).
4. Every page MUST have real interactivity: React.useState, filtering/search, form creation/editing/deleting, live stats, and calls to callAppApi('GET', ...) / callAppApi('POST', ...) from "../lib/rebuildClient" synced with local stateful fallback so UI never hangs if backend isn't seeded yet!
5. Populate backendBlueprint with realistic relational tables, seedRows (3-5 sample rows per table), and REST endpoints matching every callAppApi() call in the pages.
6. Ensure every TypeScript type annotation is valid TS (never leave undeclared variables or broken imports).`;

  const userPrompt = `Build a complete, editable full-stack React + TypeScript web application.
Prompt: "${req.prompt}"
${req.projectName ? `Project Name: "${req.projectName}"` : ''}
${req.designStyle ? `Design Direction: "${req.designStyle}"` : ''}
${req.requestedPages?.length ? `Required Screens / Routes: ${req.requestedPages.join(', ')}` : 'Choose 3-5 core application routes appropriate for this app.'}
${req.requestedFeatures?.length ? `Key Features: ${req.requestedFeatures.join(', ')}` : ''}
Database Required: ${req.databaseNeeded !== false ? 'Yes — design realistic tables and seedRows in backendBlueprint' : 'Minimal'}
Authentication Required: ${req.authNeeded ? 'Yes — include a functional Sign In / Sign Up view using loginAppUser/registerAppUser from ../lib/rebuildClient plus protected views' : 'Optional user switcher/profile'}

Output strict JSON matching the schema. Make the UI crisp, spacious, well-typed, and genuinely interactive.`;

  const { result: raw } = await executeAIWithModelFallback(
    config,
    '/api/generate-webapp',
    async (model) => {
      const response = await ai.models.generateContent({
        model,
        contents: userPrompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: WEBAPP_SCHEMA,
          temperature: 0.3,
        },
      });
      return parseSafeJsonResponse<WebAppSpec>(response.text || '');
    }
  );

  const safeTitle = (raw.title || req.projectName || 'Rebuild App').trim();
  const safeSlug =
    (raw.slug || safeTitle)
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'rebuild-app';

  const normalizedFiles: WebAppFile[] = Array.isArray(raw.files)
    ? raw.files
        .filter((f) => f?.path && typeof f.content === 'string')
        .map((f) => ({
          path: f.path.replace(/^\.\//, ''),
          language: (f.language as WebAppFileLanguage) || 'tsx',
          content: f.content,
        }))
    : [];

  // Ensure helper client & base stylesheet exist if omitted or supplement missing CSS rules cleanly
  if (!normalizedFiles.some((f) => f.path === 'src/lib/rebuildClient.ts')) {
    normalizedFiles.push({
      path: 'src/lib/rebuildClient.ts',
      language: 'ts',
      content: REBUILD_CLIENT_HELPER,
    });
  }

  const existingCss = normalizedFiles.find((f) => f.path === 'src/styles/app.css');
  if (!existingCss) {
    normalizedFiles.push({
      path: 'src/styles/app.css',
      language: 'css',
      content: BASE_APP_CSS,
    });
  } else if (!existingCss.content.includes('.app-shell')) {
    existingCss.content = `${BASE_APP_CSS}\n${existingCss.content}`;
  }

  if (!normalizedFiles.some((f) => f.path === 'src/App.tsx')) {
    throw new Error('Generated web app was missing required entry file src/App.tsx.');
  }

  const safeRoutes: WebAppRoute[] = Array.isArray(raw.routes) && raw.routes.length > 0
    ? raw.routes
    : [{ id: 'home', path: '/', title: 'Overview', componentName: 'App', filePath: 'src/App.tsx' }];

  const safeBlueprint: WebAppBackendBlueprint = raw.backendBlueprint || {
    databaseNeeded: Boolean(req.databaseNeeded),
    authRequired: Boolean(req.authNeeded),
    tables: [],
    endpoints: [],
  };

  return {
    title: safeTitle,
    slug: safeSlug,
    description: raw.description || req.prompt.slice(0, 140),
    architectureSummary: raw.architectureSummary || 'Multi-route React + TypeScript application',
    designSystem: req.activeDesignSystem,
    routes: safeRoutes,
    files: normalizedFiles,
    backendBlueprint: safeBlueprint,
  };
}

export interface UnifiedAIAssistRequest {
  capability:
    | 'webapp_edit'
    | 'webapp_debug'
    | 'backend_schema'
    | 'website_content'
    | 'website_seo';
  instruction: string;
  projectId?: string;
  projectName?: string;
  files?: WebAppFile[];
  activeFilePath?: string;
  activeRoutePath?: string;
  routesSummary?: string;
  selectedComponentSummary?: string;
  diagnosticsText?: string;
  existingSchemaSummary?: string;
}

export interface UnifiedAIAssistResponse {
  success: boolean;
  summary: string;
  modelUsed?: string;
  updatedFiles?: WebAppFile[];
  updatedRoutes?: WebAppRoute[];
  validationPassed?: boolean;
  remainingDiagnostics?: WebAppCompileDiagnostic[];
  diagnosticAnalysis?: {
    affectedFile: string;
    likelyCause: string;
    suggestedFix: string;
  };
  backendBlueprint?: WebAppBackendBlueprint;
  generatedHtml?: string;
  seoMeta?: {
    title: string;
    description: string;
    keywords: string[];
    ogTitle: string;
  };
}

const ASSIST_SCHEMA = {
  type: 'object',
  properties: {
    summary: { type: 'string' },
    diagnosticAnalysis: {
      type: 'object',
      properties: {
        affectedFile: { type: 'string' },
        likelyCause: { type: 'string' },
        suggestedFix: { type: 'string' },
      },
      required: ['affectedFile', 'likelyCause', 'suggestedFix'],
    },
    updatedRoutes: WEBAPP_SCHEMA.properties.routes,
    updatedFiles: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          path: { type: 'string' },
          language: { type: 'string', enum: ['tsx', 'ts', 'css', 'json', 'html', 'sql', 'md'] },
          content: { type: 'string' },
        },
        required: ['path', 'language', 'content'],
      },
    },
    generatedHtml: { type: 'string' },
    seoMeta: {
      type: 'object',
      properties: {
        title: { type: 'string' },
        description: { type: 'string' },
        keywords: { type: 'array', items: { type: 'string' } },
        ogTitle: { type: 'string' },
      },
    },
    backendBlueprint: WEBAPP_SCHEMA.properties.backendBlueprint,
  },
  required: ['summary'],
};

function mergeWebAppFiles(baseFiles: WebAppFile[], patchFiles: WebAppFile[]): WebAppFile[] {
  const map = new Map<string, WebAppFile>();
  for (const f of baseFiles) {
    map.set(f.path.replace(/^\.\//, ''), f);
  }
  for (const pf of patchFiles) {
    if (!pf?.path || typeof pf.content !== 'string' || !pf.content.trim()) continue;
    const norm = pf.path.replace(/^\.\//, '');
    map.set(norm, { ...pf, path: norm });
  }
  return Array.from(map.values());
}

export async function runUnifiedAIAssist(
  req: UnifiedAIAssistRequest,
  config: AIProviderConfig
): Promise<UnifiedAIAssistResponse> {
  const ai = createGeminiClient(config.apiKey, config.timeoutMs);

  const filesSummary = (req.files || [])
    .slice(0, 10)
    .map((f) => `--- FILE: ${f.path} ---\n${f.content.slice(0, 6000)}`)
    .join('\n\n');

  const prompt = `Capability: ${req.capability}
Project: ${req.projectName || 'Rebuild Project'}
Instruction: "${req.instruction}"
${req.activeFilePath ? `Focused File: ${req.activeFilePath}` : ''}
${req.activeRoutePath ? `Focused Route: ${req.activeRoutePath}` : ''}
${req.routesSummary ? `Existing Routes:\n${req.routesSummary}` : ''}
${req.selectedComponentSummary ? `Selected Component Context:\n${req.selectedComponentSummary}` : ''}
${req.diagnosticsText ? `Actual Compiler/Runtime Errors Detected:\n${req.diagnosticsText}` : ''}
${req.existingSchemaSummary ? `Existing Backend Schema:\n${req.existingSchemaSummary}` : ''}
${filesSummary ? `Current Codebase:\n${filesSummary}` : ''}

STRICT RULES:
- For webapp_edit or webapp_debug:
  1. Return complete updated file contents in updatedFiles[] ONLY for the file(s) that actually need edits (prefer minimal targeted edits over rewriting untouched files).
  2. Use ONLY imports from "react", "lucide-react" (public entry point, never "lucide-react/dist/..."), or relative paths inside "./src/...".
  3. If creating a new page or route, also populate updatedRoutes[] with the complete updated routes array (keeping existing routes intact).
  4. When capability is webapp_debug, populate diagnosticAnalysis { affectedFile, likelyCause, suggestedFix } explaining the root error clearly.
- For backend_schema: populate backendBlueprint.tables[] and backendBlueprint.endpoints[] cleanly.
- For website_content: return clean, self-contained semantic HTML (with inline styling referencing CSS tokens) in generatedHtml (NO <script> tags).
- For website_seo: populate seoMeta with compelling SEO metadata.`;

  const { result: parsed, modelUsed } = await executeAIWithModelFallback(
    config,
    `/api/ai-assist:${req.capability}`,
    async (model) => {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          systemInstruction:
            'You are Rebuild Unified AI Assistant. Return valid JSON matching the schema without markdown code fences. Never claim changes succeeded unless valid code is included in updatedFiles.',
          responseMimeType: 'application/json',
          responseSchema: ASSIST_SCHEMA,
          temperature: 0.25,
        },
      });
      return parseSafeJsonResponse<Omit<UnifiedAIAssistResponse, 'success'>>(response.text || '');
    }
  );

  const dedupMap = new Map<string, WebAppFile>();
  if (Array.isArray(parsed.updatedFiles)) {
    for (const f of parsed.updatedFiles) {
      if (f?.path && typeof f.content === 'string' && f.content.trim().length > 0) {
        const norm = f.path.replace(/^\.\//, '');
        dedupMap.set(norm, { ...f, path: norm });
      }
    }
  }
  const updatedFiles = dedupMap.size > 0 ? Array.from(dedupMap.values()) : undefined;

  let validationPassed: boolean | undefined;
  let remainingDiagnostics: WebAppCompileDiagnostic[] | undefined;

  if ((req.capability === 'webapp_edit' || req.capability === 'webapp_debug') && updatedFiles && updatedFiles.length > 0) {
    const mergedCandidate = mergeWebAppFiles(req.files || [], updatedFiles);
    const compileCheck = await compileWebAppToPreview({
      title: req.projectName || 'Rebuild App',
      projectId: req.projectId || 'default',
      files: mergedCandidate,
    });
    validationPassed = compileCheck.success;
    remainingDiagnostics = compileCheck.diagnostics;
  }

  return {
    success: true,
    summary: parsed.summary || 'AI proposal generated.',
    modelUsed,
    updatedFiles,
    updatedRoutes: Array.isArray(parsed.updatedRoutes) ? parsed.updatedRoutes : undefined,
    validationPassed,
    remainingDiagnostics,
    diagnosticAnalysis: parsed.diagnosticAnalysis,
    backendBlueprint: parsed.backendBlueprint,
    generatedHtml: parsed.generatedHtml,
    seoMeta: parsed.seoMeta,
  };
}

export { buildFriendlyAIError };
