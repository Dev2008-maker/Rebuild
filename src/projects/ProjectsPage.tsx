import { useState, useMemo, useCallback, useEffect } from 'react';
import {
  FolderClock,
  Search,
  Globe,
  Smartphone,
  ExternalLink,
  Trash2,
  Copy,
  Edit2,
  ArrowLeft,
  X,
  Plus,
  Clock,
  AlertTriangle,
  ArrowUpDown,
  Sparkles,
  AppWindow,
} from 'lucide-react';
import type { StudioMode } from '../types/componentModel';
import type {
  VFProjectMetadata,
  ProjectSortOption,
  ProjectType,
  VFWebsiteProjectData,
  VFMobileProjectData,
} from '../types/project';
import {
  getAllProjectMetadata,
  getFilteredProjects,
  getProjectById,
  duplicateProject,
  deleteProject,
  renameProject,
} from '../utils/projectStorage';
import StudioPreviewThumbnail from '../components/StudioPreviewThumbnail';
import { hasThreeDContent } from '../utils/previewHelpers';

interface ProjectsPageProps {
  onOpenProject: (id: string, type: ProjectType) => void;
  onNewBlankProject: (type: StudioMode) => void;
  onOpenAIGenerator?: () => void;
  onExploreTemplates: () => void;
  onBackToHome: () => void;
}

export default function ProjectsPage({
  onOpenProject,
  onNewBlankProject,
  onOpenAIGenerator,
  onExploreTemplates,
  onBackToHome,
}: ProjectsPageProps) {
  const [typeFilter, setTypeFilter] = useState<'all' | ProjectType>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<ProjectSortOption>('updated_desc');
  const [refreshKey, setRefreshKey] = useState(0);

  // Rename modal state
  const [renameTarget, setRenameTarget] = useState<VFProjectMetadata | null>(null);
  const [newProjectName, setNewProjectName] = useState('');

  // Delete modal state
  const [deleteTarget, setDeleteTarget] = useState<VFProjectMetadata | null>(null);

  const refresh = useCallback(() => {
    setRefreshKey((k) => k + 1);
  }, []);

  // Close active modal on Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (renameTarget) setRenameTarget(null);
        if (deleteTarget) setDeleteTarget(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [renameTarget, deleteTarget]);

  const allProjects = useMemo(() => {
    void refreshKey;
    return getAllProjectMetadata();
  }, [refreshKey]);

  const totalCount = allProjects.length;
  const websiteCount = useMemo(
    () => allProjects.filter((p) => p.type === 'website').length,
    [allProjects]
  );
  const webappCount = useMemo(
    () => allProjects.filter((p) => p.type === 'webapp').length,
    [allProjects]
  );
  const mobileCount = useMemo(
    () => allProjects.filter((p) => p.type === 'mobile').length,
    [allProjects]
  );

  const projects = useMemo(() => {
    void refreshKey;
    return getFilteredProjects(typeFilter, sortBy, searchQuery);
  }, [typeFilter, sortBy, searchQuery, refreshKey]);

  const recentProjects = useMemo(() => {
    void refreshKey;
    if (typeFilter !== 'all' || searchQuery.trim() || sortBy !== 'updated_desc') {
      return [];
    }
    return getFilteredProjects('all', 'updated_desc', '').slice(0, 3);
  }, [typeFilter, searchQuery, sortBy, refreshKey]);

  // Read project payloads once per refresh for genuine visual thumbnails
  const projectPayloads = useMemo(() => {
    void refreshKey;
    const map = new Map<
      string,
      { html?: string; css?: string; screens?: VFMobileProjectData['screens']; is3D: boolean }
    >();
    for (const meta of allProjects) {
      const full = getProjectById<VFWebsiteProjectData | VFMobileProjectData>(meta.id);
      if (meta.type === 'website') {
        const webData = full?.data as VFWebsiteProjectData | undefined;
        const html = webData?.html || '';
        map.set(meta.id, {
          html,
          css: webData?.css || '',
          is3D: hasThreeDContent(html),
        });
      } else {
        const mobData = full?.data as VFMobileProjectData | undefined;
        map.set(meta.id, {
          screens: mobData?.screens || [],
          is3D: false,
        });
      }
    }
    return map;
  }, [allProjects, refreshKey]);

  const handleDuplicate = (project: VFProjectMetadata) => {
    duplicateProject(project.id);
    refresh();
  };

  const handleConfirmRename = (e: React.FormEvent) => {
    e.preventDefault();
    if (!renameTarget || !newProjectName.trim()) return;
    renameProject(renameTarget.id, newProjectName.trim());
    setRenameTarget(null);
    refresh();
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    deleteProject(deleteTarget.id);
    setDeleteTarget(null);
    refresh();
  };

  const formatDate = (isoString?: string) => {
    if (!isoString) return 'Recently';
    try {
      const date = new Date(isoString);
      return date.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return 'Recently';
    }
  };

  const renderProjectCard = (proj: VFProjectMetadata) => {
    const payload = projectPayloads.get(proj.id);
    const typeLabel =
      proj.type === 'website'
        ? payload?.is3D
          ? 'Website · 3D'
          : 'Website'
        : proj.type === 'webapp'
        ? 'Web App'
        : 'Mobile App';

    return (
      <article
        key={proj.id}
        className="group flex flex-col justify-between overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] transition-colors hover:border-[var(--accent)]"
      >
        <StudioPreviewThumbnail
          type={proj.type === 'mobile' ? 'mobile' : 'website'}
          title={proj.name}
          html={payload?.html}
          css={payload?.css}
          screens={payload?.screens}
        />

        <div className="flex-1 p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-secondary)]">
                {proj.type === 'website' ? (
                  <Globe size={12} />
                ) : proj.type === 'webapp' ? (
                  <AppWindow size={12} />
                ) : (
                  <Smartphone size={12} />
                )}
                <span>{typeLabel}</span>
              </span>
              <span
                className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)] tabular-nums"
                style={{ fontFamily: "'JetBrains Mono', monospace" }}
              >
                <Clock size={11} />
                <span>{formatDate(proj.updatedAt)}</span>
              </span>
            </div>

            <h3 className="text-base font-semibold text-[var(--text-primary)] truncate group-hover:text-[var(--accent)] transition-colors">
              {proj.name}
            </h3>
            <p className="mt-1 text-xs text-[var(--text-secondary)] line-clamp-1">
              {proj.summary || (proj.type === 'website' ? 'Responsive web design' : 'Mobile app design')}
            </p>
          </div>

          {/* Card Actions Toolbar */}
          <div className="mt-5 pt-3 border-t border-[var(--border)] flex items-center justify-between gap-1.5">
            <button
              type="button"
              onClick={() => onOpenProject(proj.id, proj.type)}
              className="flex-1 flex items-center justify-center gap-1.5 rounded-lg bg-[var(--accent)] py-2 text-xs font-medium text-white hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
            >
              <ExternalLink size={13} />
              <span>Open Studio</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setRenameTarget(proj);
                setNewProjectName(proj.name);
              }}
              title="Rename project"
              aria-label={`Rename ${proj.name}`}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              <Edit2 size={13} />
            </button>

            <button
              type="button"
              onClick={() => handleDuplicate(proj)}
              title="Duplicate project"
              aria-label={`Duplicate ${proj.name}`}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              <Copy size={13} />
            </button>

            <button
              type="button"
              onClick={() => setDeleteTarget(proj)}
              title="Delete project"
              aria-label={`Delete ${proj.name}`}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] text-[var(--text-secondary)] hover:border-[var(--danger)] hover:text-[var(--danger)] transition-colors cursor-pointer"
            >
              <Trash2 size={13} />
            </button>
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--text-primary)] flex flex-col">
      {/* Top Header Bar */}
      <header className="sticky top-0 z-30 w-full border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8 gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBackToHome}
              title="Return to Home"
              className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft size={14} />
              <span className="hidden sm:inline">Back to Home</span>
            </button>
            <div className="h-4 w-px bg-[var(--border)] shrink-0" />
            <div className="flex items-center gap-2 min-w-0">
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[var(--accent)] text-white shrink-0">
                <FolderClock size={14} />
              </div>
              <h1 className="text-sm font-semibold text-[var(--text-primary)] truncate">Projects</h1>
            </div>
          </div>

          {/* Quick Create Buttons */}
          <div className="flex items-center gap-2 shrink-0">
            {onOpenAIGenerator && (
              <button
                type="button"
                onClick={onOpenAIGenerator}
                className="flex items-center gap-1.5 rounded-lg border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--accent)] hover:border-[var(--accent)] transition-colors cursor-pointer"
              >
                <Sparkles size={13} />
                <span className="hidden sm:inline">AI Website</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onNewBlankProject('website')}
              className="flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
            >
              <Globe size={13} className="text-[var(--text-secondary)]" />
              <span className="hidden sm:inline">New Website</span>
              <span className="sm:hidden">Web</span>
            </button>
            <button
              type="button"
              onClick={() => onNewBlankProject('webapp')}
              className="flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
            >
              <AppWindow size={13} className="text-[var(--accent)]" />
              <span className="hidden sm:inline">New Web App</span>
              <span className="sm:hidden">App</span>
            </button>
            <button
              type="button"
              onClick={() => onNewBlankProject('mobile')}
              className="flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-medium text-white hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
            >
              <Smartphone size={13} />
              <span className="hidden sm:inline">New Mobile App</span>
              <span className="sm:hidden">Mobile</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {/* Page Heading & Overview Count */}
        <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[var(--text-muted)]">Workspace Storage</p>
            <h2 className="mt-1 text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
              Saved projects
            </h2>
            <p className="mt-1.5 text-sm text-[var(--text-secondary)] max-w-xl">
              Open, rename, duplicate, and manage website and mobile app projects stored locally in your browser.
            </p>
          </div>
          <div
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--text-secondary)] tabular-nums self-start sm:self-auto"
            style={{ fontFamily: "'JetBrains Mono', monospace" }}
          >
            <span className="font-semibold text-[var(--text-primary)]">{totalCount}</span>
            <span>{totalCount === 1 ? 'project' : 'projects'}</span>
          </div>
        </div>

        {/* Filter & Controls Bar */}
        <div className="mb-8 flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[var(--border)] pb-5">
          {/* Type Filters */}
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[var(--surface-raised)] p-1 border border-[var(--border)] self-start">
            <button
              type="button"
              onClick={() => setTypeFilter('all')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                typeFilter === 'all'
                  ? 'bg-[var(--surface)] text-[var(--text-primary)] shadow-2xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              All <span className="font-mono tabular-nums text-[var(--text-muted)] ml-1">{totalCount}</span>
            </button>
            <button
              type="button"
              onClick={() => setTypeFilter('website')}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                typeFilter === 'website'
                  ? 'bg-[var(--surface)] text-[var(--text-primary)] shadow-2xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Globe size={13} />
              <span>Websites</span>
              <span className="font-mono tabular-nums text-[var(--text-muted)]">{websiteCount}</span>
            </button>
            <button
              type="button"
              onClick={() => setTypeFilter('webapp')}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                typeFilter === 'webapp'
                  ? 'bg-[var(--surface)] text-[var(--text-primary)] shadow-2xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <AppWindow size={13} />
              <span>Web Apps</span>
              <span className="font-mono tabular-nums text-[var(--text-muted)]">{webappCount}</span>
            </button>
            <button
              type="button"
              onClick={() => setTypeFilter('mobile')}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                typeFilter === 'mobile'
                  ? 'bg-[var(--surface)] text-[var(--text-primary)] shadow-2xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Smartphone size={13} />
              <span>Mobile Apps</span>
              <span className="font-mono tabular-nums text-[var(--text-muted)]">{mobileCount}</span>
            </button>
          </div>

          {/* Search & Sort Controls */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full lg:w-auto">
            <div className="relative w-full sm:w-64">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none"
              />
              <input
                type="text"
                placeholder="Search projects"
                aria-label="Search projects"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] pl-8 pr-8 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)] transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 h-9 text-xs text-[var(--text-primary)] w-full sm:w-auto">
              <ArrowUpDown size={13} className="text-[var(--text-muted)] shrink-0" />
              <select
                aria-label="Sort projects"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as ProjectSortOption)}
                className="bg-[var(--surface)] font-medium text-xs text-[var(--text-primary)] focus:outline-none cursor-pointer w-full"
              >
                <option value="updated_desc">Recently Modified</option>
                <option value="updated_asc">Oldest First</option>
                <option value="name_asc">Name (A–Z)</option>
                <option value="name_desc">Name (Z–A)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Empty States or Project Grids */}
        {projects.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-12 text-center my-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--surface-raised)] text-[var(--text-secondary)] mb-4">
              <FolderClock size={22} />
            </div>
            {totalCount === 0 ? (
              <>
                <h3 className="text-base font-semibold text-[var(--text-primary)]">No saved projects yet</h3>
                <p className="mt-1.5 text-xs sm:text-sm text-[var(--text-secondary)] max-w-md mx-auto leading-relaxed">
                  Create a blank website or mobile app canvas, or start from a template in the gallery.
                </p>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onNewBlankProject('website')}
                    className="flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
                  >
                    <Plus size={14} />
                    <span>New Website</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNewBlankProject('mobile')}
                    className="flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
                  >
                    <Smartphone size={14} className="text-[var(--text-secondary)]" />
                    <span>New Mobile App</span>
                  </button>
                  <button
                    type="button"
                    onClick={onExploreTemplates}
                    className="rounded-lg px-4 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                  >
                    Browse Templates
                  </button>
                </div>
              </>
            ) : (
              <>
                <h3 className="text-base font-semibold text-[var(--text-primary)]">No matching projects</h3>
                <p className="mt-1 text-xs text-[var(--text-secondary)] max-w-sm mx-auto">
                  No projects match &ldquo;{searchQuery}&rdquo; under the selected filter.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setTypeFilter('all');
                  }}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
                >
                  Clear filters
                </button>
              </>
            )}
          </div>
        ) : (
          <div className="space-y-10">
            {recentProjects.length > 0 && totalCount > 3 && (
              <section aria-labelledby="recent-projects-heading">
                <div className="flex items-center justify-between mb-4">
                  <h3 id="recent-projects-heading" className="text-sm font-semibold text-[var(--text-primary)]">
                    Recent projects
                  </h3>
                  <span className="text-xs font-mono text-[var(--text-muted)] tabular-nums">
                    Latest {recentProjects.length}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {recentProjects.map((proj) => renderProjectCard(proj))}
                </div>
              </section>
            )}

            <section aria-labelledby="all-projects-heading">
              <div className="flex items-center justify-between mb-4">
                <h3 id="all-projects-heading" className="text-sm font-semibold text-[var(--text-primary)]">
                  {typeFilter === 'all' && !searchQuery.trim()
                    ? 'All projects'
                    : 'Matching projects'}
                </h3>
                <span className="text-xs font-mono text-[var(--text-muted)] tabular-nums">
                  {projects.length} {projects.length === 1 ? 'result' : 'results'}
                </span>
              </div>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {projects.map((proj) => renderProjectCard(proj))}
              </div>
            </section>
          </div>
        )}
      </main>

      {/* Rename Modal */}
      {renameTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="rename-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-md rounded-xl bg-[var(--surface)] p-6 shadow-2xl border border-[var(--border)]">
            <div className="flex items-center justify-between mb-4">
              <h3 id="rename-dialog-title" className="text-base font-semibold text-[var(--text-primary)]">
                Rename project
              </h3>
              <button
                type="button"
                aria-label="Close rename dialog"
                onClick={() => setRenameTarget(null)}
                className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleConfirmRename}>
              <label
                htmlFor="rename-project-input"
                className="text-xs font-medium text-[var(--text-secondary)] block mb-1.5"
              >
                Project name
              </label>
              <input
                id="rename-project-input"
                type="text"
                value={newProjectName}
                onChange={(e) => setNewProjectName(e.target.value)}
                placeholder="Enter project name"
                autoFocus
                className="h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] px-3 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)] mb-5"
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRenameTarget(null)}
                  className="rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!newProjectName.trim()}
                  className="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--accent-hover)] disabled:opacity-40 transition-colors cursor-pointer"
                >
                  Save name
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-md rounded-xl bg-[var(--surface)] p-6 shadow-2xl border border-[var(--border)]">
            <div className="flex items-center gap-3 mb-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--danger)]/15 text-[var(--danger)] shrink-0">
                <AlertTriangle size={18} />
              </div>
              <h3 id="delete-dialog-title" className="text-base font-semibold text-[var(--text-primary)]">
                Delete project?
              </h3>
            </div>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed mb-6">
              Are you sure you want to delete{' '}
              <span className="font-semibold text-[var(--text-primary)]">&ldquo;{deleteTarget.name}&rdquo;</span>?
              All saved data for this project will be permanently removed from browser storage.
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="rounded-lg bg-[var(--danger)] px-4 py-2 text-xs font-medium text-white hover:opacity-90 transition-opacity cursor-pointer"
              >
                Delete project
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
