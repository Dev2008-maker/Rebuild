import JSZip from 'jszip';
import type { ProjectBackendState } from '../types/backend';
import type { VFWebAppProjectData } from '../types/project';

export interface WebAppExportBundleFile {
  path: string;
  content: string;
}

export function buildSqlFromBackendState(state: ProjectBackendState | null): string {
  if (!state || state.tables.length === 0) {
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
        return `  ${c.name} ${sqlType}${req}`;
      });
      return `CREATE TABLE IF NOT EXISTS ${tbl.name} (\n  id TEXT PRIMARY KEY,\n${cols.join(',\n')},\n  created_at TIMESTAMPTZ DEFAULT NOW()\n);`;
    })
    .join('\n\n');
}

export function generateWebAppExportFiles(
  projectName: string,
  appData: VFWebAppProjectData,
  backendState: ProjectBackendState | null
): { slug: string; zipFilename: string; files: WebAppExportBundleFile[] } {
  const safeSlug =
    (projectName || 'rebuild-webapp')
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'rebuild-webapp';

  const files: WebAppExportBundleFile[] = [];

  files.push({
    path: 'package.json',
    content: JSON.stringify(
      {
        name: safeSlug,
        private: true,
        version: '1.0.0',
        type: 'module',
        scripts: {
          dev: 'vite',
          build: 'tsc && vite build',
          preview: 'vite preview',
        },
        dependencies: {
          react: '^19.0.0',
          'react-dom': '^19.0.0',
          'lucide-react': '^1.0.0',
        },
        devDependencies: {
          '@types/react': '^19.0.0',
          '@types/react-dom': '^19.0.0',
          '@vitejs/plugin-react': '^5.0.0',
          typescript: '^5.7.0',
          vite: '^6.0.0',
        },
      },
      null,
      2
    ),
  });

  files.push({
    path: 'vite.config.ts',
    content: `import { defineConfig } from 'vite';\nimport react from '@vitejs/plugin-react';\n\nexport default defineConfig({\n  plugins: [react()],\n});\n`,
  });

  files.push({
    path: 'tsconfig.json',
    content: JSON.stringify(
      {
        compilerOptions: {
          target: 'ES2022',
          lib: ['DOM', 'DOM.Iterable', 'ES2022'],
          jsx: 'react-jsx',
          module: 'ESNext',
          moduleResolution: 'bundler',
          strict: true,
          noEmit: true,
        },
        include: ['src'],
      },
      null,
      2
    ),
  });

  files.push({
    path: 'index.html',
    content: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${projectName || 'Rebuild Web App'}</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
`,
  });

  files.push({
    path: 'src/main.tsx',
    content: `import { StrictMode } from 'react';\nimport { createRoot } from 'react-dom/client';\nimport App from './App';\n\ncreateRoot(document.getElementById('root')!).render(\n  <StrictMode>\n    <App />\n  </StrictMode>\n);\n`,
  });

  for (const f of appData.files) {
    files.push({
      path: f.path,
      content: f.content,
    });
  }

  files.push({
    path: 'backend/schema.sql',
    content: buildSqlFromBackendState(backendState),
  });

  files.push({
    path: 'backend/endpoints.json',
    content: JSON.stringify(backendState?.endpoints || appData.backendBlueprint?.endpoints || [], null, 2),
  });

  files.push({
    path: '.env.example',
    content: `# Rebuild Web Application Environment Template\nVITE_API_BASE_URL=http://localhost:5173\n# Configure external database / auth provider keys when deploying standalone\nDATABASE_URL=\nAUTH_SECRET=\n`,
  });

  files.push({
    path: 'README.md',
    content: `# ${projectName || 'Rebuild Web Application'}

Exported cleanly via **Rebuild Web App Studio**.

## Included Routes (${appData.routes.length})
${appData.routes.map((r) => `- \`${r.path}\` (${r.title}) → \`${r.filePath}\``).join('\n')}

## Backend Artifacts
- \`backend/schema.sql\` — SQL schema exported from Rebuild Backend Studio
- \`backend/endpoints.json\` — Registered REST API routes
- \`.env.example\` — Required environment variables template (credentials are never exported)

## Running Locally
\`\`\`bash
npm install
npm run dev
\`\`\`
`,
  });

  return {
    slug: safeSlug,
    zipFilename: `${safeSlug}-webapp.zip`,
    files,
  };
}

export async function downloadWebAppExportZip(
  projectName: string,
  appData: VFWebAppProjectData,
  backendState: ProjectBackendState | null
): Promise<string> {
  const bundle = generateWebAppExportFiles(projectName, appData, backendState);
  const zip = new JSZip();
  for (const f of bundle.files) {
    zip.file(f.path, f.content);
  }
  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = bundle.zipFilename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return bundle.zipFilename;
}
