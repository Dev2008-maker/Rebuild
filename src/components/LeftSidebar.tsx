import { useState, useEffect } from 'react';
import {
  FileText,
  LayoutGrid,
  Layers,
  Image as ImageIcon,
  LayoutTemplate,
  ArrowRight,
  Plus,
  Trash2,
  Copy,
  Edit2,
  Check,
  X,
  Sparkles,
  Globe,
  Palette,
  ChevronUp,
  ChevronDown,
  Navigation,
  FolderCode,
  Lock,
  Unlock,
} from 'lucide-react';
import { WEBSITE_TEMPLATES, type WebsiteTemplate } from '../templates/starterTemplates';
import type { SelectedComponentInfo, VFPageInfo } from '../editor/useGrapesEditor';
import type {
  ProjectAssetItem,
  ProjectDesignSystem,
  ReusableComponentCategory,
  ReusableComponentItem,
} from '../types/designSystem';
import type { ProjectBackendState } from '../types/backend';
import type {
  WebAppBackendBlueprint,
  WebAppCompileDiagnostic,
  WebAppFile,
  WebAppRoute,
} from '../types/webApp';
import { DEFAULT_DESIGN_SYSTEM } from '../data/themePresets';
import { DEFAULT_PROJECT_ASSETS } from '../utils/designSystemStorage';
import { THREE_D_BLOCKS } from '../editor/three/three3dEngine.ts';
import AddPageModal from './AddPageModal';
import DesignSystemPanel from './DesignSystemPanel';
import ReusableComponentsPanel from './ReusableComponentsPanel';
import AssetLibraryPanel from './AssetLibraryPanel';
import UnifiedAIPanel, { type UnifiedAIScope } from './UnifiedAIPanel';
import {
  ConfirmModal,
  PanelHeader,
  StatusBadge,
  StudioButton,
  StudioIconButton,
  StudioInput,
  StudioSearchInput,
  type AccentTone,
} from './ui';

export type LeftSidebarTab =
  | 'ai'
  | 'elements'
  | 'pages'
  | 'layers'
  | 'assets'
  | 'files'
  | 'design'
  | 'templates';

interface LeftSidebarProps {
  activeTabOverride?: LeftSidebarTab;
  onTabChange?: (tab: LeftSidebarTab) => void;
  aiRequestedScope?: UnifiedAIScope;
  projectId?: string;
  projectName?: string;
  blockContainerId: string;
  layerContainerId?: string;
  onLoadWebsiteTemplate?: (template: WebsiteTemplate) => void;
  onOpenUrlImport?: () => void;
  onInsertHtml?: (html: string) => void;
  // Multi-page management props
  pages?: VFPageInfo[];
  activePageId?: string;
  onAddPage?: (name: string, layout: 'general' | 'about' | 'contact' | 'blank') => void;
  onSelectPage?: (pageId: string) => void;
  onRenamePage?: (pageId: string, name: string) => void;
  onUpdatePageSlug?: (pageId: string, slug: string) => void;
  onReorderPage?: (pageId: string, direction: 'up' | 'down') => void;
  onDuplicatePage?: (pageId: string) => void;
  onDeletePage?: (pageId: string) => void;
  // Phase 3.8 Design System, Reusable Components & Asset Library
  designSystem?: ProjectDesignSystem;
  hasPreviousDesignSystem?: boolean;
  onChangeDesignSystem?: (next: ProjectDesignSystem, recordPrevious?: boolean) => void;
  onResetPreviousDesignSystem?: () => void;
  selectedInfo?: SelectedComponentInfo | null;
  reusableComponents?: ReusableComponentItem[];
  onSaveSelectedComponent?: (
    name: string,
    category: ReusableComponentCategory,
    description: string
  ) => ReusableComponentItem | null;
  onInsertReusableComponent?: (item: ReusableComponentItem, linked: boolean) => void;
  onUpdateReusableComponent?: (id: string, patch: Partial<ReusableComponentItem>) => void;
  onSyncReusableInstances?: (id: string, html: string) => number;
  onDeleteReusableComponent?: (id: string) => void;
  assets?: ProjectAssetItem[];
  onAddAsset?: (item: ProjectAssetItem) => void;
  onUpdateAsset?: (id: string, patch: Partial<ProjectAssetItem>) => void;
  onDeleteAsset?: (id: string) => void;
  onReplaceSelectedImage?: (url: string, alt?: string) => boolean;
  // Unified AI + Routes + Files integration
  getSelectedHtml?: () => string;
  getCanvasSummary?: () => { pageNames: string[]; currentHtmlSnippet: string; sectionCount: number };
  onReplaceSelectedHtml?: (html: string) => boolean;
  onUndoLastCanvasEdit?: () => void;
  appFiles?: WebAppFile[];
  appRoutes?: WebAppRoute[];
  activeFilePath?: string;
  onSelectCodeFile?: (path: string) => void;
  onAddCodeFile?: (filename: string) => void;
  onDeleteCodeFile?: (path: string) => void;
  onToggleRouteAuth?: (routeId: string) => void;
  backendState?: ProjectBackendState | null;
  compileDiagnostics?: WebAppCompileDiagnostic[];
  runtimeError?: string | null;
  onApplyCodeUpdate?: (files: WebAppFile[], routes?: WebAppRoute[]) => void;
  onApplyBackendBlueprint?: (bp: WebAppBackendBlueprint) => Promise<void> | void;
}

export default function LeftSidebar({
  activeTabOverride,
  onTabChange,
  aiRequestedScope,
  projectId = 'default-rebuild-project',
  projectName = 'Rebuild Project',
  blockContainerId,
  layerContainerId = 'gjs-layers',
  onLoadWebsiteTemplate,
  onOpenUrlImport,
  onInsertHtml,
  pages = [],
  activePageId,
  onAddPage,
  onSelectPage,
  onRenamePage,
  onUpdatePageSlug,
  onReorderPage,
  onDuplicatePage,
  onDeletePage,
  designSystem = DEFAULT_DESIGN_SYSTEM,
  hasPreviousDesignSystem = false,
  onChangeDesignSystem,
  onResetPreviousDesignSystem,
  selectedInfo = null,
  reusableComponents = [],
  onSaveSelectedComponent,
  onInsertReusableComponent,
  onUpdateReusableComponent,
  onSyncReusableInstances,
  onDeleteReusableComponent,
  assets = DEFAULT_PROJECT_ASSETS,
  onAddAsset,
  onUpdateAsset,
  onDeleteAsset,
  onReplaceSelectedImage,
  getSelectedHtml,
  getCanvasSummary,
  onReplaceSelectedHtml,
  onUndoLastCanvasEdit,
  appFiles = [],
  appRoutes = [],
  activeFilePath,
  onSelectCodeFile,
  onAddCodeFile,
  onDeleteCodeFile,
  onToggleRouteAuth,
  backendState = null,
  compileDiagnostics = [],
  runtimeError = null,
  onApplyCodeUpdate,
  onApplyBackendBlueprint,
}: LeftSidebarProps) {
  const [internalTab, setInternalTab] = useState<LeftSidebarTab>('elements');
  const activeTab = activeTabOverride || internalTab;
  const setActiveTab = (next: LeftSidebarTab) => {
    setInternalTab(next);
    onTabChange?.(next);
  };
  const [compsSubTab, setCompsSubTab] = useState<'blocks' | 'parts'>('blocks');
  const [templatesSubTab, setTemplatesSubTab] = useState<'sites' | '3d'>('sites');
  const [newCodeFilename, setNewCodeFilename] = useState('');
  const [threeDCategory, setThreeDCategory] = useState<'All' | '3D Objects' | 'Interactive' | 'Scene Presets'>('All');
  const [blockSearch, setBlockSearch] = useState('');
  const [isAddPageModalOpen, setIsAddPageModalOpen] = useState(false);

  // Inline rename state for pages
  const [editingPageId, setEditingPageId] = useState<string | null>(null);
  const [editPageName, setEditPageName] = useState('');

  // Delete page confirmation modal state
  const [deleteTargetPage, setDeleteTargetPage] = useState<VFPageInfo | null>(null);

  const handleStartRename = (page: VFPageInfo) => {
    setEditingPageId(page.id);
    setEditPageName(page.name);
  };

  const handleSaveRename = (pageId: string) => {
    if (onRenamePage && editPageName.trim().length > 0) {
      onRenamePage(pageId, editPageName.trim());
    }
    setEditingPageId(null);
  };

  const handleConfirmDelete = () => {
    if (!deleteTargetPage || !onDeletePage) return;
    onDeletePage(deleteTargetPage.id);
    setDeleteTargetPage(null);
  };

  // Live filter GrapesJS #gjs-blocks cards without modifying GrapesJS internals
  useEffect(() => {
    const container = document.getElementById(blockContainerId);
    if (!container) return;

    const query = blockSearch.trim().toLowerCase();
    const categories = container.querySelectorAll<HTMLElement>('.gjs-block-category');
    categories.forEach((catEl) => {
      const blocks = catEl.querySelectorAll<HTMLElement>('.gjs-block');
      let visibleCount = 0;
      blocks.forEach((blockEl) => {
        const label = (
          blockEl.querySelector('.gjs-block-label')?.textContent ||
          blockEl.textContent ||
          ''
        )
          .trim()
          .toLowerCase();
        const matches = !query || label.includes(query);
        blockEl.style.display = matches ? '' : 'none';
        if (matches) visibleCount += 1;
      });
      catEl.style.display = query && visibleCount === 0 ? 'none' : '';
    });
  }, [blockSearch, blockContainerId, activeTab]);

  const railItems: {
    id: LeftSidebarTab;
    label: string;
    title: string;
    tone: AccentTone;
    Icon: typeof LayoutGrid;
  }[] = [
    { id: 'ai', label: 'AI', title: 'Unified Rebuild AI Assistant & Debugger', tone: 'violet', Icon: Sparkles },
    { id: 'elements', label: 'Comps', title: 'Drag-and-Drop Components & Reusable Parts', tone: 'violet', Icon: LayoutGrid },
    { id: 'pages', label: 'Pages', title: 'Pages & App Routes', tone: 'cyan', Icon: FileText },
    { id: 'layers', label: 'Layers', title: 'Document Layer Tree', tone: 'lime', Icon: Layers },
    { id: 'assets', label: 'Assets', title: 'Media & Image Assets', tone: 'coral', Icon: ImageIcon },
    { id: 'files', label: 'Files', title: 'Project Source Code Files', tone: 'cyan', Icon: FolderCode },
    { id: 'design', label: 'Design', title: 'Global Design System Tokens', tone: 'violet', Icon: Palette },
    { id: 'templates', label: 'Templates', title: 'Templates & 3D Web Blocks', tone: 'violet', Icon: LayoutTemplate },
  ];

  return (
    <aside className="flex h-full w-full md:w-[276px] xl:w-[304px] shrink-0 border-r border-[var(--border)] bg-[var(--surface)] select-none overflow-hidden">
      {/* Slim Left Icon Rail */}
      <nav
        aria-label="Website builder tools"
        className="sidebar-scroll flex w-[62px] shrink-0 flex-col items-center gap-1 overflow-y-auto border-r border-[var(--border)] bg-[var(--surface-raised)] py-2 px-1.5"
      >
        {railItems.map(({ id, label, title, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              title={title}
              aria-label={title}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex w-full flex-col items-center justify-center gap-0.5 rounded-xl py-2 px-1 text-[9.5px] font-semibold transition-all duration-150 cursor-pointer border ${
                isActive
                  ? 'bg-[var(--surface)] text-[var(--accent)] border-[var(--border)] shadow-2xs font-bold'
                  : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]'
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-[var(--accent)]"
                />
              )}
              <Icon
                size={15}
                className={isActive ? 'text-[var(--accent)]' : ''}
              />
              <span className="leading-tight tracking-tight">{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Main Drawer Body */}
      <div className="flex flex-1 min-w-0 flex-col bg-[var(--surface)] overflow-hidden">
        {/* 0. Unified Rebuild AI Tab */}
        {activeTab === 'ai' && (
          <UnifiedAIPanel
            projectId={projectId}
            projectName={projectName}
            selectedInfo={selectedInfo}
            pages={pages}
            activePageId={activePageId || pages[0]?.id || 'page-home'}
            designSystem={designSystem}
            getSelectedHtml={() => (getSelectedHtml ? getSelectedHtml() : '')}
            getCanvasSummary={() =>
              getCanvasSummary
                ? getCanvasSummary()
                : { pageNames: pages.map((p) => p.name), currentHtmlSnippet: '', sectionCount: 0 }
            }
            onReplaceSelectedHtml={(html) =>
              onReplaceSelectedHtml ? onReplaceSelectedHtml(html) : false
            }
            onInsertHtml={(html) => onInsertHtml?.(html)}
            onApplyDesignSystem={(next, recordPrev) => onChangeDesignSystem?.(next, recordPrev)}
            onUndoLastCanvasEdit={() => onUndoLastCanvasEdit?.()}
            appFiles={appFiles}
            appRoutes={appRoutes}
            activeFilePath={activeFilePath}
            backendState={backendState}
            compileDiagnostics={compileDiagnostics}
            runtimeError={runtimeError}
            onApplyCodeUpdate={(files, routes) => onApplyCodeUpdate?.(files, routes)}
            onApplyBackendBlueprint={onApplyBackendBlueprint}
            requestedScope={aiRequestedScope}
          />
        )}

        {/* 1. Pages & Routes Management Tab */}
        {activeTab === 'pages' && (
          <>
            <PanelHeader
              title="Site Pages"
              count={pages.length}
              tone="cyan"
              action={
                <StudioButton
                  variant="soft"
                  size="xs"
                  onClick={() => setIsAddPageModalOpen(true)}
                >
                  <Plus size={12} />
                  <span>Add</span>
                </StudioButton>
              }
            />
            <div className="sidebar-scroll flex-1 overflow-y-auto p-2.5 space-y-2 bg-[var(--surface)]">
              <div className="space-y-1.5">
                {pages.map((page, pageIdx) => {
                  const isActive = page.id === activePageId;
                  const isEditing = editingPageId === page.id;

                  return (
                    <div
                      key={page.id}
                      className={`group relative flex items-center justify-between rounded-xl border p-2.5 transition-all ${
                        isActive
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] shadow-2xs'
                          : 'border-[var(--border)] bg-[var(--surface-raised)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)]'
                      }`}
                    >
                      {isEditing ? (
                        <div className="flex flex-1 items-center gap-1 mr-1">
                          <StudioInput
                            type="text"
                            value={editPageName}
                            onChange={(e) => setEditPageName(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleSaveRename(page.id);
                              if (e.key === 'Escape') setEditingPageId(null);
                            }}
                            autoFocus
                            className="h-7"
                          />
                          <StudioIconButton
                            size="xs"
                            tone="accent"
                            onClick={() => handleSaveRename(page.id)}
                            title="Save"
                          >
                            <Check size={13} />
                          </StudioIconButton>
                          <StudioIconButton
                            size="xs"
                            onClick={() => setEditingPageId(null)}
                            title="Cancel"
                          >
                            <X size={13} />
                          </StudioIconButton>
                        </div>
                      ) : (
                        <div
                          onClick={() => onSelectPage && onSelectPage(page.id)}
                          className="flex flex-1 items-center gap-2.5 cursor-pointer min-w-0"
                        >
                          <div
                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${
                              isActive
                                ? 'bg-[var(--accent)] border-transparent text-white shadow-2xs'
                                : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-secondary)]'
                            }`}
                          >
                            <FileText size={13} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`text-xs font-semibold truncate ${
                                  isActive ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]'
                                }`}
                              >
                                {page.name}
                              </span>
                              {page.isMain && (
                                <StatusBadge tone="violet">Home</StatusBadge>
                              )}
                            </div>
                            <span className="text-[10px] text-[var(--text-muted)] block truncate font-mono">
                              /{page.slug === 'index.html' ? '' : (page.slug || '').replace(/\.html$/, '')} · {isActive ? 'editing' : 'open'}
                            </span>
                          </div>
                        </div>
                      )}

                      {!isEditing && (
                        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity shrink-0">
                          {onReorderPage && pageIdx > 0 && (
                            <StudioIconButton
                              size="xs"
                              onClick={(e) => {
                                e.stopPropagation();
                                onReorderPage(page.id, 'up');
                              }}
                              title="Move Page Up"
                            >
                              <ChevronUp size={11} />
                            </StudioIconButton>
                          )}
                          {onReorderPage && pageIdx < pages.length - 1 && (
                            <StudioIconButton
                              size="xs"
                              onClick={(e) => {
                                e.stopPropagation();
                                onReorderPage(page.id, 'down');
                              }}
                              title="Move Page Down"
                            >
                              <ChevronDown size={11} />
                            </StudioIconButton>
                          )}
                          {onUpdatePageSlug && !page.isMain && (
                            <StudioIconButton
                              size="xs"
                              onClick={(e) => {
                                e.stopPropagation();
                                const nextSlug = window.prompt('Enter page URL slug (e.g. pricing or about):', (page.slug || '').replace(/\.html$/, ''));
                                if (nextSlug !== null) onUpdatePageSlug(page.id, nextSlug);
                              }}
                              title="Configure URL Slug"
                            >
                              <Globe size={11} />
                            </StudioIconButton>
                          )}
                          <StudioIconButton
                            size="xs"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleStartRename(page);
                            }}
                            title="Rename Page"
                          >
                            <Edit2 size={11} />
                          </StudioIconButton>
                          {onDuplicatePage && (
                            <StudioIconButton
                              size="xs"
                              onClick={(e) => {
                                e.stopPropagation();
                                onDuplicatePage(page.id);
                              }}
                              title="Duplicate Page"
                            >
                              <Copy size={11} />
                            </StudioIconButton>
                          )}
                          {onDeletePage && pages.length > 1 && (
                            <StudioIconButton
                              size="xs"
                              tone="danger"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDeleteTargetPage(page);
                              }}
                              title="Delete Page"
                            >
                              <Trash2 size={11} />
                            </StudioIconButton>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {appRoutes.length > 0 && (
                <div className="mt-3 space-y-1.5">
                  <div className="px-1 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    App Routes &amp; Auth Guards ({appRoutes.length})
                  </div>
                  {appRoutes.map((rt) => (
                    <div
                      key={rt.id}
                      onClick={() => onSelectCodeFile?.(rt.filePath)}
                      className="rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-2 flex items-center justify-between gap-2 cursor-pointer hover:border-[var(--accent)]"
                    >
                      <div className="min-w-0">
                        <div className="text-[11px] font-semibold text-[var(--text-primary)] truncate">
                          {rt.title}
                        </div>
                        <div className="text-[10px] font-mono text-[var(--accent)] truncate">
                          {rt.path} · {rt.filePath.split('/').pop()}
                        </div>
                      </div>
                      {onToggleRouteAuth && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleRouteAuth(rt.id);
                          }}
                          title="Toggle protected route authentication"
                          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] cursor-pointer shrink-0"
                        >
                          {rt.requiresAuth ? <Lock size={10} className="text-[var(--accent)]" /> : <Unlock size={10} />}
                          <span>{rt.requiresAuth ? 'Auth' : 'Open'}</span>
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-3 rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-3 text-[11px] leading-relaxed text-[var(--text-secondary)] space-y-2.5">
                <div>
                  <span className="font-bold text-[var(--text-primary)] block mb-0.5">
                    Multi-Page &amp; Menu Routing
                  </span>
                  Reorder routes, customize URL slugs, and generate a synced navigation menu linking all site pages.
                </div>
                {onInsertHtml && pages.length > 0 && (
                  <StudioButton
                    size="xs"
                    variant="secondary"
                    className="w-full"
                    onClick={() => {
                      const links = pages
                        .map(
                          (pg, idx) =>
                            `<a href="${pg.slug || (idx === 0 ? 'index.html' : 'page.html')}" style="color:#202236;text-decoration:none;font-size:14px;font-weight:500;">${pg.name}</a>`
                        )
                        .join('');
                      onInsertHtml(
                        `<header style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:16px;padding:16px 32px;background:#FFFFFF;border-bottom:1px solid #DFE1EB;"><a href="index.html" style="font-weight:700;font-size:17px;color:#202236;text-decoration:none;">SiteBrand</a><nav style="display:flex;align-items:center;gap:22px;flex-wrap:wrap;">${links}</nav></header>`
                      );
                    }}
                  >
                    <Navigation size={12} />
                    <span>Insert Synced Page Navbar</span>
                  </StudioButton>
                )}
              </div>
            </div>
          </>
        )}

        {/* 2. Drag-and-Drop Components & Saved Reusable Parts */}
        {activeTab === 'elements' && (
          <>
            <PanelHeader
              title="Components"
              subtitle="Drag blocks or insert saved parts"
              tone="violet"
              action={
                <div className="flex rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-0.5 text-[10px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setCompsSubTab('blocks')}
                    className={`rounded-md px-2 py-0.5 cursor-pointer ${
                      compsSubTab === 'blocks' ? 'bg-[var(--surface)] text-[var(--accent)] shadow-2xs' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    Blocks
                  </button>
                  <button
                    type="button"
                    onClick={() => setCompsSubTab('parts')}
                    className={`rounded-md px-2 py-0.5 cursor-pointer ${
                      compsSubTab === 'parts' ? 'bg-[var(--surface)] text-[var(--accent)] shadow-2xs' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    Saved
                  </button>
                </div>
              }
            />
            {compsSubTab === 'blocks' && (
              <div className="border-b border-[var(--border)] bg-[var(--surface)] p-2 shrink-0">
                <StudioSearchInput
                  value={blockSearch}
                  onChange={setBlockSearch}
                  placeholder="Search website & app blocks..."
                />
              </div>
            )}
          </>
        )}

        {/* GrapesJS BlockManager Container (Always kept mounted in DOM) */}
        <div
          id={blockContainerId}
          className={`sidebar-scroll flex-1 overflow-y-auto bg-[var(--surface)] ${
            activeTab === 'elements' && compsSubTab === 'blocks' ? 'block' : 'hidden'
          }`}
        />

        {activeTab === 'elements' && compsSubTab === 'parts' && (
          <ReusableComponentsPanel
            components={reusableComponents}
            selectedInfo={selectedInfo}
            onSaveSelected={(name, category, description) =>
              onSaveSelectedComponent ? onSaveSelectedComponent(name, category, description) : null
            }
            onInsertComponent={(item, linked) => onInsertReusableComponent?.(item, linked)}
            onUpdateComponent={(id, patch) => onUpdateReusableComponent?.(id, patch)}
            onSyncInstances={(id, html) =>
              onSyncReusableInstances ? onSyncReusableInstances(id, html) : 0
            }
            onDeleteComponent={(id) => onDeleteReusableComponent?.(id)}
          />
        )}

        {/* 3. Project Code Files Tab */}
        {activeTab === 'files' && (
          <>
            <PanelHeader
              title="Source Files"
              count={appFiles.length}
              subtitle="Click any file to edit in Code & Runtime"
              tone="cyan"
            />
            <div className="p-2.5 border-b border-[var(--border)] flex gap-1.5">
              <StudioInput
                type="text"
                value={newCodeFilename}
                onChange={(e) => setNewCodeFilename(e.target.value)}
                placeholder="NewWidget.tsx"
                className="h-8 text-xs"
              />
              <StudioButton
                size="xs"
                variant="soft"
                onClick={() => {
                  if (!newCodeFilename.trim()) return;
                  onAddCodeFile?.(newCodeFilename.trim());
                  setNewCodeFilename('');
                }}
              >
                <Plus size={13} />
              </StudioButton>
            </div>
            <div className="sidebar-scroll flex-1 overflow-y-auto p-2 space-y-1 bg-[var(--surface)]">
              {appFiles.map((f) => (
                <div
                  key={f.path}
                  className={`group flex items-center justify-between rounded-lg px-2.5 py-2 text-xs transition-colors ${
                    f.path === activeFilePath
                      ? 'bg-[var(--accent-soft)] text-[var(--accent)] font-semibold'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectCodeFile?.(f.path)}
                    className="flex-1 text-left font-mono text-[11px] truncate cursor-pointer"
                  >
                    {f.path}
                  </button>
                  {f.path !== 'src/App.tsx' && onDeleteCodeFile && (
                    <button
                      type="button"
                      onClick={() => onDeleteCodeFile(f.path)}
                      title="Delete file"
                      className="opacity-0 group-hover:opacity-100 text-[var(--text-muted)] hover:text-[var(--danger)] cursor-pointer"
                    >
                      <Trash2 size={12} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </>
        )}

        {/* 4. GrapesJS LayerManager Header & Mounted Container */}
        {activeTab === 'layers' && (
          <PanelHeader
            title="Navigator"
            subtitle="Page element tree"
            tone="lime"
          />
        )}
        <div
          id={layerContainerId}
          className={`sidebar-scroll flex-1 overflow-y-auto bg-[var(--surface)] p-1.5 ${
            activeTab === 'layers' ? 'block' : 'hidden'
          }`}
        />

        {/* 5. Global Design System Panel */}
        {activeTab === 'design' && (
          <DesignSystemPanel
            designSystem={designSystem}
            hasPrevious={hasPreviousDesignSystem}
            onChangeDesignSystem={(next, recordPrevious) =>
              onChangeDesignSystem?.(next, recordPrevious)
            }
            onResetPrevious={() => onResetPreviousDesignSystem?.()}
          />
        )}

        {/* 7. Centralized Asset Library Panel */}
        {activeTab === 'assets' && (
          <AssetLibraryPanel
            assets={assets}
            selectedInfo={selectedInfo}
            onAddAsset={(item) => onAddAsset?.(item)}
            onUpdateAsset={(id, patch) => onUpdateAsset?.(id, patch)}
            onDeleteAsset={(id) => onDeleteAsset?.(id)}
            onInsertHtml={(html) => onInsertHtml?.(html)}
            onReplaceSelectedImage={(url, alt) =>
              onReplaceSelectedImage ? onReplaceSelectedImage(url, alt) : false
            }
          />
        )}

        {/* 8. Templates & 3D Web Blocks Panel */}
        {activeTab === 'templates' && (
          <>
            <PanelHeader
              title="Templates"
              subtitle="Starter sites, URL import & 3D blocks"
              tone="violet"
              action={
                <div className="flex rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-0.5 text-[10px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setTemplatesSubTab('sites')}
                    className={`rounded-md px-2 py-0.5 cursor-pointer ${
                      templatesSubTab === 'sites' ? 'bg-[var(--surface)] text-[var(--accent)] shadow-2xs' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    Sites
                  </button>
                  <button
                    type="button"
                    onClick={() => setTemplatesSubTab('3d')}
                    className={`rounded-md px-2 py-0.5 cursor-pointer ${
                      templatesSubTab === '3d' ? 'bg-[var(--surface)] text-[var(--accent)] shadow-2xs' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    3D FX
                  </button>
                </div>
              }
            />
            {templatesSubTab === 'sites' ? (
              <div className="sidebar-scroll flex-1 overflow-y-auto p-2.5 space-y-2.5 bg-[var(--surface)]">
                {onOpenUrlImport && (
                  <button
                    type="button"
                    onClick={onOpenUrlImport}
                    className="w-full flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--accent-cyan-soft)] px-3 py-2.5 text-left hover:border-[var(--accent-cyan)] transition-colors cursor-pointer"
                  >
                    <div className="min-w-0 pr-2">
                      <div className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                        <Globe size={13} className="text-[var(--accent-cyan)] shrink-0" />
                        <span className="truncate">Import Website from URL</span>
                      </div>
                      <div className="text-[10px] text-[var(--text-secondary)] mt-0.5">
                        Convert a live URL or screenshot into blocks
                      </div>
                    </div>
                    <ArrowRight size={13} className="text-[var(--accent-cyan)] shrink-0" />
                  </button>
                )}

                <div className="px-1 pt-1 text-[10.5px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Starter Designs ({WEBSITE_TEMPLATES.length})
                </div>

                {WEBSITE_TEMPLATES.map((tpl) => (
                  <div
                    key={tpl.id}
                    className="rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-3 transition-all hover:border-[var(--accent)] hover:bg-[var(--surface)]"
                  >
                    <div className="flex items-center justify-between text-[10px] font-bold mb-1">
                      <span className="text-[var(--accent)]">{tpl.category}</span>
                      <StatusBadge tone="neutral">{tpl.badge}</StatusBadge>
                    </div>
                    <h4 className="text-xs font-bold text-[var(--text-primary)]">{tpl.title}</h4>
                    <p className="text-[11px] text-[var(--text-secondary)] mt-1 line-clamp-2 leading-relaxed">
                      {tpl.description}
                    </p>

                    {onLoadWebsiteTemplate && (
                      <StudioButton
                        variant="soft"
                        size="xs"
                        className="mt-2.5 w-full"
                        onClick={() => onLoadWebsiteTemplate(tpl)}
                      >
                        <span>Apply Template</span>
                        <ArrowRight size={12} />
                      </StudioButton>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="sidebar-scroll flex-1 overflow-y-auto p-2.5 space-y-3 bg-[var(--surface)]">
                <div className="flex flex-wrap gap-1 border-b border-[var(--border)] pb-2.5">
                  {(['All', '3D Objects', 'Interactive', 'Scene Presets'] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setThreeDCategory(cat)}
                      className={`rounded-full px-2.5 py-1 text-[10px] font-semibold transition-colors cursor-pointer border ${
                        threeDCategory === cat
                          ? 'bg-[var(--accent)] text-white border-transparent shadow-2xs'
                          : 'bg-[var(--surface-raised)] text-[var(--text-secondary)] border-[var(--border)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
                <div className="space-y-2.5">
                  {THREE_D_BLOCKS.filter(
                    (b) => threeDCategory === 'All' || b.category === threeDCategory
                  ).map((block) => (
                    <div
                      key={block.id}
                      className="group rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-3 transition-all hover:border-[var(--accent)] hover:bg-[var(--surface)]"
                    >
                      <div className="flex items-start justify-between gap-1.5 mb-1">
                        <h4 className="text-xs font-bold text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors">
                          {block.title}
                        </h4>
                        <StatusBadge tone="violet">{block.badge}</StatusBadge>
                      </div>
                      <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed mb-2.5">
                        {block.description}
                      </p>
                      <StudioButton
                        variant="soft"
                        size="xs"
                        className="w-full"
                        onClick={() => onInsertHtml?.(block.html)}
                      >
                        <Plus size={12} />
                        <span>Insert into Canvas</span>
                      </StudioButton>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Add Page Modal */}
      <AddPageModal
        isOpen={isAddPageModalOpen}
        onClose={() => setIsAddPageModalOpen(false)}
        onAddPage={(name, layout) => {
          if (onAddPage) onAddPage(name, layout);
        }}
        existingPageNames={pages.map((p) => p.name)}
      />

      {/* Delete Page Confirmation Modal */}
      <ConfirmModal
        isOpen={Boolean(deleteTargetPage)}
        title="Delete Page?"
        confirmLabel="Delete Page"
        onCancel={() => setDeleteTargetPage(null)}
        onConfirm={handleConfirmDelete}
        message={
          <>
            Are you sure you want to delete{' '}
            <span className="font-semibold text-[var(--text-primary)]">
              "{deleteTargetPage?.name}"
            </span>
            ? All content and elements on this page will be permanently removed.
          </>
        }
      />
    </aside>
  );
}
