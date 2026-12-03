import type { WebAppRoute, WebAppSpec, WebAppSuggestedTable } from '../types/webApp';
import type { ProjectAssetItem, ProjectDesignSystem } from '../types/designSystem';
import type { VFPageInfo } from '../editor/useGrapesEditor';
import { DEFAULT_DESIGN_SYSTEM } from '../data/themePresets';
import { compileDesignSystemCss } from './designSystemCss';
import { createReliableSectionVisual } from './aiAssetResolver';

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function slugFromRoutePath(routePath: string, idx: number): string {
  if (!routePath || routePath === '/') return 'index';
  const clean = routePath
    .replace(/^\/+/, '')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return clean || `page-${idx + 1}`;
}

function buildNavHtml(title: string, routes: WebAppRoute[]): string {
  const navLinks = routes
    .map((rt, idx) => {
      const slug = slugFromRoutePath(rt.path, idx);
      const href = slug === 'index' ? 'index.html' : `${slug}.html`;
      return `<a href="${href}" class="vf-nav-link" data-gjs-type="link">${escapeHtml(rt.title)}</a>`;
    })
    .join('\n          ');

  return `
  <header class="vf-navbar" data-gjs-type="default" data-vf-app-widget="navbar">
    <nav class="vf-nav-container">
      <div class="vf-nav-logo">${escapeHtml(title)}</div>
      <div class="vf-nav-links">
        ${navLinks}
      </div>
    </nav>
  </header>`;
}

function buildTableHtml(table: WebAppSuggestedTable): string {
  const cols = (table.columns || []).slice(0, 6);
  const rows = (table.seedRows || []).slice(0, 5);
  const headHtml = cols.map((c) => `<th>${escapeHtml(c.name)}</th>`).join('');
  const bodyHtml =
    rows.length > 0
      ? rows
          .map(
            (r) =>
              `<tr>${cols
                .map((c) => `<td>${escapeHtml((r as Record<string, unknown>)[c.name] ?? '—')}</td>`)
                .join('')}</tr>`
          )
          .join('\n          ')
      : `<tr>${cols.map((c) => `<td>Sample ${escapeHtml(c.name)}</td>`).join('')}</tr>`;

  const formInputs = cols
    .slice(0, 4)
    .map(
      (c) => `
      <div class="vf-app-field">
        <label>${escapeHtml(c.name)}</label>
        <input type="${c.type === 'number' ? 'number' : c.type === 'email' ? 'email' : 'text'}" placeholder="Enter ${escapeHtml(c.name)}..." />
      </div>`
    )
    .join('');

  return `
  <section class="vf-section" data-gjs-type="default" data-vf-app-widget="table" data-vf-table="${escapeHtml(table.name)}">
    <div class="vf-container">
      <div class="vf-app-split-head">
        <div>
          <h2 class="vf-section-title" style="text-align:left;margin-bottom:6px;">${escapeHtml(table.name.replace(/_/g, ' '))} Management</h2>
          <p class="vf-section-sub" style="text-align:left;margin:0 0 18px;">${escapeHtml(table.description || 'Editable database table synced with Backend Studio.')}</p>
        </div>
        <span class="vf-badge">Access: ${escapeHtml(table.accessPolicy)}</span>
      </div>
      <form class="vf-form-card" style="margin-bottom:20px;" data-vf-backend-table="${escapeHtml(table.name)}">
        <div class="vf-grid-2">${formInputs}</div>
        <button type="submit" class="vf-btn-primary">Add to ${escapeHtml(table.name)}</button>
      </form>
      <div class="vf-table-wrap">
        <table class="vf-data-table">
          <thead><tr>${headHtml}</tr></thead>
          <tbody>${bodyHtml}</tbody>
        </table>
      </div>
    </div>
  </section>`;
}

function buildAuthSectionHtml(appTitle: string): string {
  return `
  <section class="vf-section" data-gjs-type="default" data-vf-app-widget="auth">
    <div class="vf-container">
      <div class="vf-form-card" style="max-width:460px;margin:0 auto;">
        <span class="vf-badge">Authentication</span>
        <h2 class="vf-section-title" style="text-align:left;margin:10px 0 6px;">Sign in to ${escapeHtml(appTitle)}</h2>
        <p class="vf-section-sub" style="text-align:left;margin:0 0 18px;">Connected to Backend Studio member authentication and role access.</p>
        <form data-vf-auth-form="login">
          <div class="vf-app-field" style="margin-bottom:12px;">
            <label>Work Email</label>
            <input type="email" placeholder="you@company.com" required />
          </div>
          <div class="vf-app-field" style="margin-bottom:16px;">
            <label>Password</label>
            <input type="password" placeholder="••••••••" required />
          </div>
          <button type="submit" class="vf-btn-primary" style="width:100%;">Sign In</button>
        </form>
      </div>
    </div>
  </section>`;
}

export interface VisualAppBundle {
  html: string;
  css: string;
  pages: Array<{ id: string; name: string; slug: string; html: string }>;
  generatedAssets: ProjectAssetItem[];
  designSystem: ProjectDesignSystem;
}

/**
 * Converts a generated WebAppSpec (routes + TSX + Backend Blueprint) into genuine
 * multi-page GrapesJS editable visual components, preserving design tokens and editable assets.
 */
export function buildVisualFromWebAppSpec(spec: WebAppSpec): VisualAppBundle {
  const ds: ProjectDesignSystem = spec.designSystem || DEFAULT_DESIGN_SYSTEM;
  const routes: WebAppRoute[] =
    Array.isArray(spec.routes) && spec.routes.length > 0
      ? spec.routes
      : [{ id: 'rt-home', path: '/', title: 'Dashboard', componentName: 'App', filePath: 'src/App.tsx' }];
  const tables = spec.backendBlueprint?.tables || [];
  const generatedAssets: ProjectAssetItem[] = [];

  const heroAsset = createReliableSectionVisual(
    spec.title || 'Application Workspace',
    {
      primary: ds.colors.primary,
      accent: ds.colors.accent,
      background: ds.colors.background,
      surface: ds.colors.surface,
      border: ds.colors.border,
      text: ds.colors.text,
    },
    'hero'
  );
  generatedAssets.push(heroAsset);

  const navHtml = buildNavHtml(spec.title, routes);

  const pages = routes.map((rt, idx) => {
    const slug = slugFromRoutePath(rt.path, idx);
    const isAuthPage =
      /auth|login|signin|signup|register/i.test(rt.path) || /auth|login/i.test(rt.title);

    const kpiHtml = `
      <section class="vf-section" data-gjs-type="default" data-vf-app-widget="kpi" data-vf-route="${escapeHtml(rt.path)}">
        <div class="vf-container">
          <div class="vf-hero-grid" style="align-items:center;margin-bottom:28px;">
            <div>
              <span class="vf-badge">${escapeHtml(rt.path)}</span>
              <h1 class="vf-hero-title" style="font-size:34px;margin-top:10px;">${escapeHtml(rt.title)}</h1>
              <p class="vf-hero-desc" style="margin-bottom:16px;">${escapeHtml(rt.description || spec.description)}</p>
              <div class="vf-btn-group">
                <a href="${routes[1] ? `${slugFromRoutePath(routes[1].path, 1)}.html` : '#records'}" class="vf-btn-primary">Open Action</a>
              </div>
            </div>
            <div class="vf-hero-visual">
              <img src="${heroAsset.url}" alt="${escapeHtml(heroAsset.alt)}" class="vf-responsive-img" />
            </div>
          </div>
          <div class="vf-grid-3">
            <div class="vf-card"><div class="vf-card-tag">Active Records</div><h3 class="vf-card-title">${Math.max(12, tables.length * 14)}</h3><p class="vf-card-desc">Live items tracked across connected tables</p></div>
            <div class="vf-card"><div class="vf-card-tag">Routes</div><h3 class="vf-card-title">${routes.length}</h3><p class="vf-card-desc">Visual &amp; React pages synced cleanly</p></div>
            <div class="vf-card"><div class="vf-card-tag">Backend API</div><h3 class="vf-card-title">${spec.backendBlueprint?.endpoints?.length || tables.length * 2} Endpoints</h3><p class="vf-card-desc">Validated CRUD + auth endpoints</p></div>
          </div>
        </div>
      </section>`;

    const matchedTable =
      tables[idx % Math.max(1, tables.length)] ||
      tables[0];

    const bodySections = isAuthPage
      ? `${navHtml}\n${buildAuthSectionHtml(spec.title)}`
      : `${navHtml}\n${kpiHtml}\n${matchedTable ? buildTableHtml(matchedTable) : ''}`;

    const footerHtml = `
      <footer class="vf-footer" data-gjs-type="default">
        <div class="vf-container vf-footer-bottom">
          ${escapeHtml(spec.title)} — Built visually with Rebuild
        </div>
      </footer>`;

    return {
      id: rt.id || `page-${idx + 1}`,
      name: rt.title,
      slug,
      html: `${bodySections}\n${footerHtml}`,
    };
  });

  const baseCss = `${compileDesignSystemCss(ds)}
.vf-navbar{background:var(--vf-surface,#fff);border-bottom:1px solid var(--vf-border,#dfe1eb);padding:14px 24px;}
.vf-nav-container{max-width:1160px;margin:0 auto;display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;}
.vf-nav-logo{font-weight:700;font-size:16px;color:var(--vf-text,#202236);}
.vf-nav-links{display:flex;align-items:center;gap:16px;flex-wrap:wrap;}
.vf-nav-link{color:var(--vf-text-muted,#60657a);text-decoration:none;font-size:13px;font-weight:500;}
.vf-container{max-width:1160px;margin:0 auto;padding:0 24px;}
.vf-section{padding:36px 0;}
.vf-hero-grid{display:grid;grid-template-columns:1.15fr 0.85fr;gap:28px;}
@media(max-width:768px){.vf-hero-grid{grid-template-columns:1fr;}}
.vf-grid-3{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px;}
.vf-grid-2{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;margin-bottom:14px;}
.vf-card,.vf-form-card{background:var(--vf-surface,#fff);border:1px solid var(--vf-border,#dfe1eb);border-radius:14px;padding:20px;}
.vf-card-tag{font-size:11px;font-weight:700;text-transform:uppercase;color:var(--vf-primary,#7047ff);margin-bottom:6px;}
.vf-card-title{margin:0 0 6px;font-size:22px;color:var(--vf-text,#202236);}
.vf-card-desc{margin:0;font-size:13px;color:var(--vf-text-muted,#60657a);}
.vf-badge{display:inline-block;padding:4px 10px;border-radius:999px;background:rgba(112,71,255,0.1);color:var(--vf-primary,#7047ff);font-size:11px;font-weight:600;}
.vf-btn-primary{display:inline-flex;align-items:center;justify-content:center;padding:10px 18px;border-radius:10px;border:none;background:var(--vf-primary,#7047ff);color:#fff;font-size:13px;font-weight:600;text-decoration:none;cursor:pointer;}
.vf-responsive-img{width:100%;max-height:280px;object-fit:cover;border-radius:14px;border:1px solid var(--vf-border,#dfe1eb);}
.vf-app-split-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;}
.vf-app-field label{display:block;font-size:11px;font-weight:600;color:var(--vf-text-muted,#60657a);margin-bottom:4px;text-transform:capitalize;}
.vf-app-field input{width:100%;padding:8px 11px;border-radius:8px;border:1px solid var(--vf-border,#dfe1eb);font-size:13px;}
.vf-table-wrap{overflow-x:auto;background:var(--vf-surface,#fff);border:1px solid var(--vf-border,#dfe1eb);border-radius:12px;}
.vf-data-table{width:100%;border-collapse:collapse;font-size:13px;}
.vf-data-table th,.vf-data-table td{padding:11px 14px;text-align:left;border-bottom:1px solid var(--vf-border,#dfe1eb);}
.vf-data-table th{font-size:11px;text-transform:uppercase;color:var(--vf-text-muted,#60657a);background:#f8f9fc;}
.vf-footer{background:var(--vf-surface,#fff);border-top:1px solid var(--vf-border,#dfe1eb);padding:24px 0;margin-top:24px;}
.vf-footer-bottom{font-size:12px;color:var(--vf-text-muted,#60657a);text-align:center;}`;

  return {
    html: `<body>\n${pages[0]?.html || ''}\n</body>`,
    css: baseCss,
    pages,
    generatedAssets,
    designSystem: ds,
  };
}

/** Keeps project routes synchronized with multi-page visual canvas structure. */
export function syncRoutesWithPages(
  pages: VFPageInfo[],
  existingRoutes: WebAppRoute[] = []
): WebAppRoute[] {
  const bySlug = new Map<string, WebAppRoute>();
  for (const rt of existingRoutes) {
    const clean = rt.path === '/' ? 'index' : rt.path.replace(/^\/+/, '').toLowerCase();
    bySlug.set(clean, rt);
  }
  return pages.map((p, idx) => {
    const key = p.isMain || p.slug === 'index' ? 'index' : p.slug.toLowerCase();
    const matched = bySlug.get(key);
    const routePath = p.isMain || p.slug === 'index' ? '/' : `/${p.slug.replace(/^\/+/, '')}`;
    const compName =
      matched?.componentName ||
      `${p.name.replace(/[^a-zA-Z0-9]/g, '') || `Page${idx + 1}`}Page`;
    return {
      id: matched?.id || p.id,
      path: routePath,
      title: p.name,
      componentName: compName,
      filePath: matched?.filePath || `src/pages/${compName}.tsx`,
      requiresAuth: matched?.requiresAuth ?? /auth|admin|settings|dashboard/i.test(routePath),
      description: matched?.description,
    };
  });
}
