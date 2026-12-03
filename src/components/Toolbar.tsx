import { useState, useRef, useEffect } from 'react';
import {
  Undo2,
  Redo2,
  Monitor,
  Tablet,
  Smartphone,
  Save,
  Download,
  Eye,
  Hexagon,
  Loader2,
  Sparkles,
  Globe,
  FilePlus,
  RotateCcw,
  ArrowLeft,
  ChevronDown,
  FileText,
  Plus,
  Laptop,
  PanelLeft,
  PanelRight,
  Rocket,
  Code2,
  Database,
  ZoomIn,
  ZoomOut,
  MoreHorizontal,
  LayoutGrid,
} from 'lucide-react';
import type { StudioMode, VFScreen } from '../types/componentModel';
import type { VFPageInfo } from '../editor/useGrapesEditor';
import { StudioButton, StudioIconButton } from './ui';

export type UnifiedEditorSurface = 'visual' | 'runtime' | 'backend';

interface ToolbarProps {
  projectName: string;
  onProjectNameChange: (name: string) => void;
  studioMode: StudioMode;
  onStudioModeChange: (mode: StudioMode) => void;
  unifiedSurface?: UnifiedEditorSurface;
  onUnifiedSurfaceChange?: (surface: UnifiedEditorSurface) => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
  currentDevice: string;
  onSetDevice: (device: 'Desktop' | 'Laptop' | 'Tablet' | 'Mobile') => void;
  canvasZoom?: number;
  onChangeCanvasZoom?: (zoom: number) => void;
  onSave: () => void;
  saveStatus?: 'saved' | 'unsaved';
  onPreview: () => void;
  onExport: () => void;
  onPublish?: () => void;
  onOpenAIGenerator: () => void;
  onOpenUrlImport?: () => void;
  isExporting?: boolean;
  onToggleLeftSidebar?: () => void;
  onToggleRightSidebar?: () => void;
  isLeftSidebarOpen?: boolean;
  isRightSidebarOpen?: boolean;
  onNewBlankScreen?: () => void;
  onResetToTemplate?: () => void;
  onClearWebsiteCanvas?: () => void;
  onResetToStarterWebsite?: () => void;
  onNavigateHome?: () => void;
  pages?: VFPageInfo[];
  activePageId?: string;
  onSelectPage?: (pageId: string) => void;
  onOpenAddPageModal?: () => void;
  mobileScreens?: VFScreen[];
  mobileActiveScreenId?: string;
  onSwitchMobileScreen?: (screenId: string) => void;
}

export default function Toolbar({
  projectName,
  onProjectNameChange,
  studioMode,
  onStudioModeChange,
  unifiedSurface = 'visual',
  onUnifiedSurfaceChange,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  currentDevice,
  onSetDevice,
  canvasZoom = 100,
  onChangeCanvasZoom,
  onSave,
  saveStatus = 'saved',
  onPreview,
  onExport,
  onPublish,
  onOpenAIGenerator,
  onOpenUrlImport,
  isExporting = false,
  onToggleLeftSidebar,
  onToggleRightSidebar,
  isLeftSidebarOpen = true,
  isRightSidebarOpen = true,
  onNewBlankScreen,
  onResetToTemplate,
  onClearWebsiteCanvas,
  onResetToStarterWebsite,
  onNavigateHome,
  pages = [],
  activePageId,
  onSelectPage,
  onOpenAddPageModal,
  mobileScreens = [],
  mobileActiveScreenId,
  onSwitchMobileScreen,
}: ToolbarProps) {
  const [isPageDropdownOpen, setIsPageDropdownOpen] = useState(false);
  const [isScreenDropdownOpen, setIsScreenDropdownOpen] = useState(false);
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState(false);
  const pageDropdownRef = useRef<HTMLDivElement>(null);
  const screenDropdownRef = useRef<HTMLDivElement>(null);
  const moreMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (pageDropdownRef.current && !pageDropdownRef.current.contains(e.target as Node)) {
        setIsPageDropdownOpen(false);
      }
      if (screenDropdownRef.current && !screenDropdownRef.current.contains(e.target as Node)) {
        setIsScreenDropdownOpen(false);
      }
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target as Node)) {
        setIsMoreMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const activePage = pages.find((p) => p.id === activePageId) || pages[0];
  const activeScreen =
    mobileScreens.find((s) => s.id === mobileActiveScreenId) || mobileScreens[0];
  const isUnifiedEditor = studioMode !== 'mobile';

  const deviceDimensionLabel =
    isUnifiedEditor
      ? currentDevice === 'Desktop'
        ? '1440 px'
        : currentDevice === 'Laptop'
        ? '1024 px'
        : currentDevice === 'Tablet'
        ? '768 px'
        : '375 px'
      : '390 × 844';

  return (
    <header className="flex flex-col shrink-0 border-b border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)] select-none">
      {/* ROW 1 — PROJECT, WORKSPACE MODES & SAVE */}
      <div className="flex h-11 items-center justify-between gap-2 px-2.5 sm:px-3.5 border-b border-[var(--border)]">
        {/* Left: Dashboard Back + Logo + Project Name */}
        <div className="flex items-center gap-1.5 min-w-0">
          {onNavigateHome && (
            <StudioIconButton
              size="sm"
              onClick={onNavigateHome}
              title="Back to dashboard & home"
              aria-label="Back to dashboard & home"
            >
              <ArrowLeft size={14} />
            </StudioIconButton>
          )}

          {onToggleLeftSidebar && (
            <StudioIconButton
              size="sm"
              active={isLeftSidebarOpen}
              onClick={onToggleLeftSidebar}
              title="Toggle Left Library Panel"
              aria-label="Toggle Left Library Panel"
            >
              <PanelLeft size={14} />
            </StudioIconButton>
          )}

          <div className="hidden sm:block h-4 w-px bg-[var(--border)] mx-0.5" />

          <div className="flex items-center gap-2 shrink-0">
            <div
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--accent)] text-white shadow-2xs"
              aria-hidden="true"
            >
              <Hexagon size={14} strokeWidth={2.4} />
            </div>
            <span className="hidden md:inline text-[13px] font-bold tracking-tight text-[var(--text-primary)]">
              Rebuild
            </span>
          </div>

          <input
            type="text"
            value={projectName}
            onChange={(e) => onProjectNameChange(e.target.value)}
            aria-label="Project name"
            title="Click to rename project"
            spellCheck={false}
            className="h-7 w-28 sm:w-40 md:w-48 rounded-lg border border-transparent bg-transparent px-2 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--border)] hover:bg-[var(--surface-raised)] focus:border-[var(--accent)] focus:bg-[var(--surface-raised)] focus:outline-none truncate"
          />
        </div>

        {/* Center: Unified Workspace Surface Switcher OR Mobile Studio Header */}
        {isUnifiedEditor ? (
          <div
            role="group"
            aria-label="Workspace tools"
            className="flex items-center rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-0.5 shrink-0"
          >
            <button
              type="button"
              onClick={() => onUnifiedSurfaceChange?.('visual')}
              title="Visual Drag-and-Drop Editor"
              className={`inline-flex h-7 items-center gap-1.5 rounded-lg px-2.5 sm:px-3 text-[11px] sm:text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                unifiedSurface === 'visual'
                  ? 'bg-[var(--surface)] text-[var(--accent)] shadow-2xs border border-[var(--border)]'
                  : 'text-[var(--text-secondary)] border border-transparent hover:text-[var(--text-primary)]'
              }`}
            >
              <LayoutGrid size={12} />
              <span>Visual Editor</span>
            </button>

            <button
              type="button"
              onClick={() => onUnifiedSurfaceChange?.('runtime')}
              title="Live React 19 Compiler & Source Code"
              className={`inline-flex h-7 items-center gap-1.5 rounded-lg px-2.5 sm:px-3 text-[11px] sm:text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                unifiedSurface === 'runtime'
                  ? 'bg-[var(--surface)] text-[var(--accent)] shadow-2xs border border-[var(--border)]'
                  : 'text-[var(--text-secondary)] border border-transparent hover:text-[var(--text-primary)]'
              }`}
            >
              <Code2 size={12} />
              <span className="hidden sm:inline">Code &amp; Runtime</span>
              <span className="sm:hidden">Code</span>
            </button>

            <button
              type="button"
              onClick={() => onUnifiedSurfaceChange?.('backend')}
              title="Database, Auth, Storage & REST APIs"
              className={`inline-flex h-7 items-center gap-1.5 rounded-lg px-2.5 sm:px-3 text-[11px] sm:text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                unifiedSurface === 'backend'
                  ? 'bg-[var(--surface)] text-[var(--accent-cyan)] shadow-2xs border border-[var(--border)]'
                  : 'text-[var(--text-secondary)] border border-transparent hover:text-[var(--text-primary)]'
              }`}
            >
              <Database size={12} />
              <span>Backend</span>
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1">
            <Smartphone size={13} className="text-[var(--accent)]" />
            <span className="text-xs font-semibold text-[var(--text-primary)]">
              Mobile Expo Studio
            </span>
            <button
              type="button"
              onClick={() => onStudioModeChange('website')}
              className="ml-1 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[11px] font-semibold text-[var(--accent)] hover:border-[var(--accent)] cursor-pointer"
            >
              Back to Unified Editor
            </button>
          </div>
        )}

        {/* Right: Save Status + Save + Workspace Menu + Right Inspector Toggle */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div
            className="hidden sm:flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-medium text-[var(--text-secondary)]"
            title={saveStatus === 'saved' ? 'All changes saved locally' : 'Unsaved canvas edits'}
          >
            <span
              className={`h-2 w-2 rounded-full transition-colors ${
                saveStatus === 'saved'
                  ? 'bg-[var(--accent-lime-dot)]'
                  : 'bg-[var(--accent-amber-dot)]'
              }`}
            />
            <span className="hidden md:inline">
              {saveStatus === 'saved' ? 'Saved' : 'Unsaved'}
            </span>
          </div>

          <StudioButton
            variant="secondary"
            size="xs"
            title={
              studioMode === 'website'
                ? 'Save website project to browser storage'
                : 'Save active project to browser storage'
            }
            onClick={onSave}
          >
            <Save size={13} />
            <span>Save</span>
          </StudioButton>

          {/* Secondary Actions Dropdown (Starter Site / Blank Page / Mobile Studio) */}
          <div className="relative" ref={moreMenuRef}>
            <StudioIconButton
              size="sm"
              active={isMoreMenuOpen}
              onClick={() => setIsMoreMenuOpen((prev) => !prev)}
              title="More workspace actions"
              aria-label="More workspace actions"
            >
              <MoreHorizontal size={14} />
            </StudioIconButton>

            {isMoreMenuOpen && (
              <div className="absolute right-0 top-full mt-1.5 w-52 rounded-xl border border-[var(--border)] bg-[var(--surface)] py-1 shadow-xl z-50">
                <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] border-b border-[var(--border)]">
                  Workspace Actions
                </div>
                {isUnifiedEditor ? (
                  <>
                    {onResetToStarterWebsite && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsMoreMenuOpen(false);
                          onResetToStarterWebsite();
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] text-left cursor-pointer"
                      >
                        <RotateCcw size={13} />
                        <span>Reset to Starter Site</span>
                      </button>
                    )}
                    {onClearWebsiteCanvas && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsMoreMenuOpen(false);
                          onClearWebsiteCanvas();
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] text-left cursor-pointer"
                      >
                        <FilePlus size={13} />
                        <span>Clear to Blank Page</span>
                      </button>
                    )}
                    <div className="my-1 border-t border-[var(--border)]" />
                    <button
                      type="button"
                      onClick={() => {
                        setIsMoreMenuOpen(false);
                        onStudioModeChange('mobile');
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] text-left cursor-pointer"
                    >
                      <Smartphone size={13} />
                      <span>Open Mobile Expo Builder</span>
                    </button>
                  </>
                ) : (
                  <>
                    {onNewBlankScreen && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsMoreMenuOpen(false);
                          onNewBlankScreen();
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] text-left cursor-pointer"
                      >
                        <FilePlus size={13} />
                        <span>New Blank Screen</span>
                      </button>
                    )}
                    {onResetToTemplate && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsMoreMenuOpen(false);
                          onResetToTemplate();
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] text-left cursor-pointer"
                      >
                        <RotateCcw size={13} />
                        <span>Reset to Starter App</span>
                      </button>
                    )}
                  </>
                )}
              </div>
            )}
          </div>

          {onToggleRightSidebar && (
            <StudioIconButton
              size="sm"
              active={isRightSidebarOpen}
              onClick={onToggleRightSidebar}
              title="Toggle Inspector Panel"
              aria-label="Toggle Inspector Panel"
            >
              <PanelRight size={14} />
            </StudioIconButton>
          )}
        </div>
      </div>

      {/* ROW 2 — CONTEXTUAL EDITING CONTROLS, VIEWPORT & OUTPUTS */}
      <div className="flex min-h-10 flex-wrap sm:flex-nowrap items-center justify-between gap-2 bg-[var(--surface-raised)] px-2.5 sm:px-3.5 py-1">
        {/* Row 2 Left: Page/Screen Selector + Undo / Redo */}
        <div className="flex items-center gap-1.5 shrink-0">
          {isUnifiedEditor && unifiedSurface === 'visual' && pages.length > 0 && (
            <div className="relative" ref={pageDropdownRef}>
              <button
                type="button"
                onClick={() => setIsPageDropdownOpen((prev) => !prev)}
                title="Switch or create website page"
                className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors cursor-pointer whitespace-nowrap"
              >
                <FileText size={12} className="text-[var(--accent)] shrink-0" />
                <span className="max-w-[96px] sm:max-w-[130px] truncate">{activePage?.name || 'Home'}</span>
                <ChevronDown size={11} className="text-[var(--text-muted)] shrink-0" />
              </button>

              {isPageDropdownOpen && (
                <div className="absolute left-0 top-full mt-1.5 w-52 rounded-xl border border-[var(--border)] bg-[var(--surface)] py-1 shadow-xl z-50">
                  <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] border-b border-[var(--border)]">
                    Site Pages &amp; Routes ({pages.length})
                  </div>
                  <div className="max-h-52 overflow-y-auto py-1 sidebar-scroll">
                    {pages.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          onSelectPage?.(p.id);
                          setIsPageDropdownOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-3 py-1.5 text-xs text-left transition-colors cursor-pointer ${
                          p.id === activePageId
                            ? 'bg-[var(--accent-soft)] text-[var(--accent)] font-bold'
                            : 'text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <span className="truncate">{p.name}</span>
                        {p.isMain && (
                          <span className="rounded bg-[var(--accent-soft)] px-1.5 py-0.2 text-[9px] font-semibold text-[var(--accent)]">
                            Home
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                  {onOpenAddPageModal && (
                    <div className="border-t border-[var(--border)] p-1">
                      <button
                        type="button"
                        onClick={() => {
                          setIsPageDropdownOpen(false);
                          onOpenAddPageModal();
                        }}
                        className="w-full flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[var(--accent)] hover:bg-[var(--accent-soft)] transition-colors cursor-pointer"
                      >
                        <Plus size={13} />
                        <span>Add New Page</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {studioMode === 'mobile' && mobileScreens.length > 0 && (
            <div className="relative" ref={screenDropdownRef}>
              <button
                type="button"
                onClick={() => setIsScreenDropdownOpen((prev) => !prev)}
                title="Switch mobile screen"
                className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Smartphone size={12} className="text-[var(--accent)] shrink-0" />
                <span className="max-w-[110px] truncate">{activeScreen?.name || 'Screen'}</span>
                <ChevronDown size={11} className="text-[var(--text-muted)] shrink-0" />
              </button>

              {isScreenDropdownOpen && (
                <div className="absolute left-0 top-full mt-1.5 w-52 rounded-xl border border-[var(--border)] bg-[var(--surface)] py-1 shadow-xl z-50">
                  <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] border-b border-[var(--border)]">
                    Screens ({mobileScreens.length})
                  </div>
                  <div className="max-h-52 overflow-y-auto py-1 sidebar-scroll">
                    {mobileScreens.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          onSwitchMobileScreen?.(s.id);
                          setIsScreenDropdownOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-3 py-1.5 text-xs text-left transition-colors cursor-pointer ${
                          s.id === mobileActiveScreenId
                            ? 'bg-[var(--accent-soft)] text-[var(--accent)] font-bold'
                            : 'text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <span className="truncate">{s.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {((isUnifiedEditor && unifiedSurface === 'visual') || studioMode === 'mobile') && (
            <div className="flex items-center gap-0.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-0.5">
              <StudioIconButton
                size="xs"
                title="Undo (Ctrl+Z)"
                aria-label="Undo"
                onClick={onUndo}
                disabled={canUndo === false}
              >
                <Undo2 size={13} />
              </StudioIconButton>
              <StudioIconButton
                size="xs"
                title="Redo (Ctrl+Y)"
                aria-label="Redo"
                onClick={onRedo}
                disabled={canRedo === false}
              >
                <Redo2 size={13} />
              </StudioIconButton>
            </div>
          )}

          {isUnifiedEditor && unifiedSurface === 'runtime' && (
            <span className="text-[11px] font-medium text-[var(--text-secondary)]">
              Live React 19 + TypeScript Compiler &amp; Source Code
            </span>
          )}

          {isUnifiedEditor && unifiedSurface === 'backend' && (
            <span className="text-[11px] font-medium text-[var(--text-secondary)]">
              Database Tables, Auth Users, Storage &amp; REST APIs
            </span>
          )}
        </div>

        {/* Row 2 Center: Responsive Viewport Breakpoints & Canvas Zoom */}
        {isUnifiedEditor && unifiedSurface === 'visual' && (
          <div className="hidden md:flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-1.5 py-0.5 shrink-0">
            <div className="flex items-center gap-0.5">
              {(
                [
                  { id: 'Desktop', label: 'Desktop view (1440px)', Icon: Monitor },
                  { id: 'Laptop', label: 'Laptop view (1024px)', Icon: Laptop },
                  { id: 'Tablet', label: 'Tablet view (768px)', Icon: Tablet },
                  { id: 'Mobile', label: 'Mobile view (375px)', Icon: Smartphone },
                ] as const
              ).map(({ id, label, Icon }) => (
                <StudioIconButton
                  key={id}
                  size="xs"
                  active={currentDevice === id}
                  title={label}
                  aria-label={label}
                  onClick={() => onSetDevice(id)}
                >
                  <Icon size={13} />
                </StudioIconButton>
              ))}
            </div>

            <span className="hidden lg:inline-flex items-center gap-1.5 border-l border-[var(--border)] pl-2 pr-1 text-[11px] font-mono text-[var(--text-secondary)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-cyan)]" />
              {deviceDimensionLabel}
            </span>

            {onChangeCanvasZoom && (
              <div className="flex items-center gap-0.5 border-l border-[var(--border)] pl-1.5">
                <StudioIconButton
                  size="xs"
                  title="Zoom out"
                  aria-label="Zoom out"
                  onClick={() => onChangeCanvasZoom(canvasZoom - 10)}
                >
                  <ZoomOut size={12} />
                </StudioIconButton>
                <button
                  type="button"
                  onClick={() => onChangeCanvasZoom(100)}
                  title="Reset zoom to 100%"
                  className="min-w-[38px] text-center text-[11px] font-mono font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  {canvasZoom}%
                </button>
                <StudioIconButton
                  size="xs"
                  title="Zoom in"
                  aria-label="Zoom in"
                  onClick={() => onChangeCanvasZoom(canvasZoom + 10)}
                >
                  <ZoomIn size={12} />
                </StudioIconButton>
              </div>
            )}
          </div>
        )}

        {/* Row 2 Right: Import URL, AI, Preview, Publish, Export */}
        <div className="flex items-center gap-1.5 shrink-0">
          {isUnifiedEditor && (
            <>
              {onOpenUrlImport && (
                <StudioButton
                  variant="secondary"
                  size="xs"
                  title="Import layout from public URL or screenshot"
                  onClick={onOpenUrlImport}
                >
                  <Globe size={12} className="text-[var(--accent-cyan)]" />
                  <span className="hidden sm:inline">Import URL</span>
                </StudioButton>
              )}
              <StudioButton
                variant="soft"
                size="xs"
                title="Generate website or application with Rebuild AI"
                onClick={onOpenAIGenerator}
              >
                <Sparkles size={12} />
                <span>AI Generate</span>
              </StudioButton>
              <div className="hidden sm:block h-4 w-px bg-[var(--border)] mx-0.5" />
            </>
          )}

          {(!isUnifiedEditor || unifiedSurface !== 'backend') && (
            <StudioButton
              variant="secondary"
              size="xs"
              title="Open standalone multi-device live preview"
              onClick={onPreview}
            >
              <Eye size={12} />
              <span>Preview</span>
            </StudioButton>
          )}

          {isUnifiedEditor && onPublish && (
            <StudioButton
              variant="cyan"
              size="xs"
              title="Validate production bundle and publish online"
              onClick={onPublish}
            >
              <Rocket size={12} />
              <span>Publish</span>
            </StudioButton>
          )}

          <StudioButton
            variant="primary"
            size="xs"
            disabled={isExporting}
            title={
              isUnifiedEditor
                ? unifiedSurface === 'backend'
                  ? 'Download SQL migration schema'
                  : 'Export visual site & full-stack app bundle (.zip)'
                : 'Validate & generate runnable React Native / Expo project (.zip)'
            }
            onClick={onExport}
          >
            {isExporting ? (
              <>
                <Loader2 size={12} className="animate-spin" />
                <span>Exporting...</span>
              </>
            ) : (
              <>
                <Download size={12} />
                <span>
                  {isUnifiedEditor
                    ? unifiedSurface === 'backend'
                      ? 'Export SQL'
                      : 'Export'
                    : 'Export Expo'}
                </span>
              </>
            )}
          </StudioButton>
        </div>
      </div>
    </header>
  );
}
