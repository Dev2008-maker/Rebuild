import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { WebAppCompileDiagnostic, WebAppCompileResult, WebAppFile } from '../../src/types/webApp.ts';

let cachedVendorBundleJs: string | null = null;
let cachedLucideExports: Set<string> | null = null;

export const LUCIDE_ICON_REPLACEMENTS: Record<string, string> = {
  HomeIcon: 'Home',
  UserIcon: 'User',
  UsersIcon: 'Users',
  CheckCircle: 'CheckCircle2',
  AlertCircle: 'CircleAlert',
  XCircle: 'CircleX',
  HelpCircle: 'CircleHelp',
  PlusCircle: 'CirclePlus',
  MinusCircle: 'CircleMinus',
  InfoIcon: 'Info',
  SearchIcon: 'Search',
  SettingsIcon: 'Settings',
  Edit: 'Pencil',
  Edit2: 'Pencil',
  Edit3: 'SquarePen',
  Trash: 'Trash2',
  BarChart: 'BarChart3',
  BarChart2: 'BarChart3',
  LineChart: 'TrendingUp',
  PieChart: 'PieChart',
  MailIcon: 'Mail',
  LockIcon: 'Lock',
  CalendarIcon: 'Calendar',
  Dashboard: 'LayoutDashboard',
  Close: 'X',
  MenuIcon: 'Menu',
  Spinner: 'Loader2',
  Loader: 'Loader2',
};

export async function getSupportedLucideExports(): Promise<Set<string>> {
  if (cachedLucideExports) return cachedLucideExports;
  const mod = (await import('lucide-react')) as Record<string, unknown>;
  const names = new Set<string>();
  for (const [key, val] of Object.entries(mod)) {
    if (!key.startsWith('__') && key !== 'default' && (typeof val === 'function' || typeof val === 'object')) {
      names.add(key);
    }
  }
  cachedLucideExports = names;
  return names;
}

async function ensureVendorRuntimeBundle(): Promise<string> {
  if (cachedVendorBundleJs) return cachedVendorBundleJs;

  const entryPath = path.join(
    os.tmpdir(),
    `rebuild_webapp_vendor_entry_${process.pid}.mjs`
  );
  const entrySource = `
import * as React from 'react';
import * as ReactDOMClient from 'react-dom/client';
import * as LucideReact from 'lucide-react';
window.__REBUILD_VENDOR__ = {
  react: React,
  'react/jsx-runtime': {
    Fragment: React.Fragment,
    jsx: React.createElement,
    jsxs: React.createElement,
  },
  'react-dom/client': ReactDOMClient,
  'lucide-react': LucideReact,
};
`;

  fs.writeFileSync(entryPath, entrySource, 'utf-8');
  try {
    const { rolldown } = await import('rolldown');
    const bundle = await rolldown({
      input: entryPath,
      platform: 'browser',
      cwd: process.cwd(),
      resolve: {
        modules: [path.resolve(process.cwd(), 'node_modules'), 'node_modules'],
        mainFields: ['module', 'browser', 'main'],
        conditionNames: ['import', 'browser', 'default'],
      },
      onLog(level, log, defaultHandler) {
        if (log.code === 'MODULE_LEVEL_DIRECTIVE') return;
        defaultHandler(level, log);
      },
    });
    try {
      const { output } = await bundle.generate({
        format: 'iife',
        codeSplitting: false,
        minify: true,
      });
      cachedVendorBundleJs = output[0]?.code || '';
      return cachedVendorBundleJs;
    } finally {
      await bundle.close();
    }
  } finally {
    fs.rmSync(entryPath, { force: true });
  }
}

function normalizePath(p: string): string {
  return p.replace(/\\/g, '/').replace(/^\.\//, '');
}

const SUPPORTED_VENDOR_PACKAGES = new Set([
  'react',
  'react/jsx-runtime',
  'react-dom/client',
  'lucide-react',
]);

function resolveRelativeFileInProject(
  fromPath: string,
  specifier: string,
  knownFiles: Set<string>
): string | null {
  const baseParts = fromPath.split('/');
  baseParts.pop();
  for (const part of specifier.split('/')) {
    if (part === '.' || part === '') continue;
    if (part === '..') baseParts.pop();
    else baseParts.push(part);
  }
  const joined = baseParts.join('/');
  const candidates = [
    joined,
    `${joined}.tsx`,
    `${joined}.ts`,
    `${joined}.jsx`,
    `${joined}.js`,
    `${joined}/index.tsx`,
    `${joined}/index.ts`,
    `${joined}/index.jsx`,
    `${joined}/index.js`,
  ];
  for (const c of candidates) {
    if (knownFiles.has(c)) return c;
  }
  return null;
}

function validateFileImports(
  ts: typeof import('typescript'),
  filePath: string,
  sourceText: string,
  knownFiles: Set<string>,
  lucideExports: Set<string>
): WebAppCompileDiagnostic[] {
  const issues: WebAppCompileDiagnostic[] = [];
  const sourceFile = ts.createSourceFile(filePath, sourceText, ts.ScriptTarget.ES2020, true);

  ts.forEachChild(sourceFile, (node) => {
    if (!ts.isImportDeclaration(node) || !ts.isStringLiteral(node.moduleSpecifier)) return;
    const spec = node.moduleSpecifier.text;
    const pos = sourceFile.getLineAndCharacterOfPosition(node.moduleSpecifier.getStart(sourceFile));
    const line = pos.line + 1;
    const column = pos.character + 1;

    if (spec.endsWith('.css')) {
      if (spec.startsWith('.')) {
        const resolvedCss = resolveRelativeFileInProject(filePath, spec, knownFiles);
        if (!resolvedCss) {
          issues.push({
            file: filePath,
            line,
            column,
            message: `Stylesheet "${spec}" was not found in project files.`,
          });
        }
      }
      return;
    }

    if (spec.startsWith('.')) {
      const resolved = resolveRelativeFileInProject(filePath, spec, knownFiles);
      if (!resolved) {
        issues.push({
          file: filePath,
          line,
          column,
          message: `Cannot resolve relative import "${spec}" from "${filePath}". Check filename and case sensitivity.`,
        });
      }
      return;
    }

    if (spec.startsWith('lucide-react/')) {
      issues.push({
        file: filePath,
        line,
        column,
        message: `Do not import internal path "${spec}". Use public entry point "lucide-react" with documented named icon imports.`,
      });
      return;
    }

    if (!SUPPORTED_VENDOR_PACKAGES.has(spec)) {
      issues.push({
        file: filePath,
        line,
        column,
        message: `Unsupported external module "${spec}". Browser preview runtime supports "react", "react-dom/client", "lucide-react", and local "./src/*" files.`,
      });
      return;
    }

    if (spec === 'lucide-react' && node.importClause?.namedBindings && ts.isNamedImports(node.importClause.namedBindings)) {
      for (const el of node.importClause.namedBindings.elements) {
        if (el.isTypeOnly) continue;
        const origName = (el.propertyName || el.name).text;
        if (!lucideExports.has(origName)) {
          const suggested = LUCIDE_ICON_REPLACEMENTS[origName];
          const elPos = sourceFile.getLineAndCharacterOfPosition(el.getStart(sourceFile));
          issues.push({
            file: filePath,
            line: elPos.line + 1,
            column: elPos.character + 1,
            message: suggested
              ? `Icon "${origName}" is not exported by "lucide-react". Replace with "${suggested}".`
              : `Icon "${origName}" does not exist in "lucide-react". Replace it with a valid documented Lucide icon.`,
          });
        }
      }
    }
  });

  return issues;
}

export async function compileWebAppToPreview(options: {
  title: string;
  files: WebAppFile[];
  projectId: string;
  sessionHeader?: string;
}): Promise<WebAppCompileResult> {
  const diagnostics: WebAppCompileDiagnostic[] = [];
  const compiledModules: Record<string, string> = {};
  let cssBundle = '';

  let ts: typeof import('typescript');
  try {
    const tsMod = await import('typescript');
    ts = (tsMod as { default?: typeof import('typescript') }).default || tsMod;
  } catch {
    return {
      success: false,
      diagnostics: [
        {
          file: 'compiler',
          line: 1,
          column: 1,
          message: 'TypeScript compiler package is unavailable in this runtime.',
        },
      ],
    };
  }

  const safeFiles = Array.isArray(options.files) ? options.files : [];
  const knownFiles = new Set(safeFiles.map((f) => normalizePath(f.path)));
  const lucideExports = await getSupportedLucideExports();

  for (const file of safeFiles) {
    const norm = normalizePath(file.path);
    if (norm.endsWith('.css')) {
      cssBundle += `\n/* ${norm} */\n${file.content}\n`;
      continue;
    }

    if (norm.endsWith('.ts') || norm.endsWith('.tsx') || norm.endsWith('.js') || norm.endsWith('.jsx')) {
      const importDiagnostics = validateFileImports(
        ts,
        norm,
        file.content,
        knownFiles,
        lucideExports
      );
      if (importDiagnostics.length > 0) {
        diagnostics.push(...importDiagnostics);
      }

      const res = ts.transpileModule(file.content, {
        fileName: norm,
        reportDiagnostics: true,
        compilerOptions: {
          target: ts.ScriptTarget.ES2020,
          module: ts.ModuleKind.CommonJS,
          jsx: ts.JsxEmit.React,
          esModuleInterop: true,
          allowJs: true,
        },
      });

      if (res.diagnostics && res.diagnostics.length > 0) {
        for (const diag of res.diagnostics) {
          const pos =
            diag.file && diag.start !== undefined
              ? diag.file.getLineAndCharacterOfPosition(diag.start)
              : { line: 0, character: 0 };
          diagnostics.push({
            file: norm,
            line: pos.line + 1,
            column: pos.character + 1,
            message: ts.flattenDiagnosticMessageText(diag.messageText, ' '),
          });
        }
      }

      compiledModules[norm] = res.outputText;
    }
  }

  if (diagnostics.length > 0) {
    return {
      success: false,
      diagnostics,
    };
  }

  const vendorJs = await ensureVendorRuntimeBundle();
  const safeModulesJson = JSON.stringify(compiledModules).replace(/<\//g, '<\\/');
  const safeSession = JSON.stringify(options.sessionHeader || '');
  const safeProjectId = JSON.stringify(options.projectId || 'default');

  const previewHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${options.title.replace(/[<>&]/g, '')}</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; font-family: Inter, system-ui, -apple-system, sans-serif; background: #ffffff; color: #18181b; min-height: 100vh; }
    button { cursor: pointer; font-family: inherit; }
    input, select, textarea { font-family: inherit; }
    ${cssBundle}
  </style>
</head>
<body>
  <div id="root"></div>
  <div id="__rebuild_runtime_err__" style="display:none;margin:16px;padding:16px;border-radius:10px;border:1px solid #fecdd3;background:#fff1f2;color:#9f1239;font-family:monospace;font-size:12px;white-space:pre-wrap;"></div>
  <script>${vendorJs}</script>
  <script>
    (function () {
      window.__REBUILD_PROJECT_ID__ = ${safeProjectId};
      window.__REBUILD_SESSION_ID__ = ${safeSession};
      var modules = ${safeModulesJson};
      var cache = {};

      function showErr(msg) {
        var box = document.getElementById('__rebuild_runtime_err__');
        if (box) {
          box.style.display = 'block';
          box.textContent = 'Runtime Error: ' + msg;
        }
        try { window.parent.postMessage({ type: 'rebuild-webapp-error', message: String(msg) }, '*'); } catch (e) {}
      }

      window.addEventListener('error', function (e) {
        showErr(e.message || 'Uncaught script error');
      });

      function resolvePath(basePath, req) {
        if (!req.startsWith('.')) return req;
        var baseParts = basePath.split('/');
        baseParts.pop();
        var relParts = req.split('/');
        for (var i = 0; i < relParts.length; i++) {
          if (relParts[i] === '.') continue;
          if (relParts[i] === '..') baseParts.pop();
          else baseParts.push(relParts[i]);
        }
        var joined = baseParts.join('/');
        var candidates = [joined, joined + '.tsx', joined + '.ts', joined + '.jsx', joined + '.js', joined + '/index.tsx', joined + '/index.ts'];
        for (var j = 0; j < candidates.length; j++) {
          if (Object.prototype.hasOwnProperty.call(modules, candidates[j])) return candidates[j];
        }
        return joined;
      }

      function reqFn(fromPath) {
        return function (id) {
          if (id.endsWith('.css')) return {};
          if (window.__REBUILD_VENDOR__ && window.__REBUILD_VENDOR__[id]) {
            return window.__REBUILD_VENDOR__[id];
          }
          var resolved = resolvePath(fromPath, id);
          if (cache[resolved]) return cache[resolved].exports;
          var code = modules[resolved];
          if (!code) {
            throw new Error('Cannot resolve module "' + id + '" from "' + fromPath + '"');
          }
          var mod = { exports: {} };
          cache[resolved] = mod;
          var fn = new Function('require', 'module', 'exports', 'React', code);
          fn(reqFn(resolved), mod, mod.exports, window.__REBUILD_VENDOR__.react);
          return mod.exports;
        };
      }

      try {
        var React = window.__REBUILD_VENDOR__.react;
        var ReactDOM = window.__REBUILD_VENDOR__['react-dom/client'];
        var entry = Object.prototype.hasOwnProperty.call(modules, 'src/App.tsx')
          ? 'src/App.tsx'
          : Object.prototype.hasOwnProperty.call(modules, 'src/App.jsx')
          ? 'src/App.jsx'
          : Object.keys(modules)[0];
        if (!entry) throw new Error('No runnable entry module found (expected src/App.tsx).');
        var appMod = reqFn('root')(entry.startsWith('src/') ? './' + entry : entry);
        var AppComp = appMod.default || appMod.App;
        if (!AppComp) throw new Error('src/App.tsx must export a default React component.');
        ReactDOM.createRoot(document.getElementById('root')).render(React.createElement(AppComp));
        try { window.parent.postMessage({ type: 'rebuild-webapp-ready' }, '*'); } catch (e) {}
      } catch (err) {
        showErr(err && err.stack ? err.stack : String(err));
      }
    })();
  </script>
</body>
</html>`;

  return {
    success: true,
    previewHtml,
    diagnostics: [],
  };
}
