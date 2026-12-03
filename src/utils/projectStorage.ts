import type {
  ProjectCapabilities,
  ProjectSortOption,
  ProjectType,
  UnifiedProjectData,
  VFMobileProjectData,
  VFProject,
  VFProjectMetadata,
} from '../types/project';
import { buildVisualFromWebAppSpec } from './webAppVisualAdapter';
import { DEFAULT_DESIGN_SYSTEM } from '../data/themePresets';

const INDEX_KEY = 'visualforge_projects_index';
const DATA_KEY_PREFIX = 'vf_proj_';
const ACTIVE_KEY_PREFIX = 'vf_active_proj_';
const UNIFIED_ACTIVE_KEY = 'rebuild_active_unified_project';

// Legacy keys for automatic backward-compatibility migration
const LEGACY_WEBSITE_KEY = 'visualforge-project-v2';
const LEGACY_MOBILE_KEY = 'visualforge_mobile_project';

/** Generates a unique, URL-safe project ID */
export function generateProjectId(type: ProjectType): string {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 8);
  const prefix = type === 'website' ? 'web' : type === 'webapp' ? 'app' : 'mob';
  return `proj_${prefix}_${timestamp}_${random}`;
}

/** Safely parses JSON with fallback */
function safeJsonParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch (err) {
    console.error('Failed to parse stored JSON:', err);
    return fallback;
  }
}

/**
 * Migrates existing legacy projects into the new multi-project storage system
 * without deleting or overwriting any existing user data.
 */
function ensureMigration(): void {
  try {
    const existingIndex = localStorage.getItem(INDEX_KEY);
    const index: VFProjectMetadata[] = existingIndex
      ? safeJsonParse<VFProjectMetadata[]>(existingIndex, [])
      : [];

    let modified = false;

    // 1. Check legacy website project
    const legacyWeb = localStorage.getItem(LEGACY_WEBSITE_KEY);
    if (legacyWeb && !index.some((p) => p.id === 'legacy-website-project')) {
      const parsedWeb = safeJsonParse<Record<string, unknown>>(legacyWeb, {});
      const now = new Date().toISOString();
      const meta: VFProjectMetadata = {
        id: 'legacy-website-project',
        name: 'My Website Project',
        type: 'website',
        createdAt: now,
        updatedAt: now,
        summary: 'Imported from existing saved website design',
        thumbnailColor: 'from-purple-600 to-indigo-700',
      };
      const fullProj: VFProject<UnifiedProjectData> = {
        ...meta,
        data: {
          projectData: parsedWeb,
        },
      };
      index.unshift(meta);
      localStorage.setItem(`${DATA_KEY_PREFIX}legacy-website-project`, JSON.stringify(fullProj));
      modified = true;
    }

    // 2. Check legacy mobile project
    const legacyMob = localStorage.getItem(LEGACY_MOBILE_KEY);
    if (legacyMob && !index.some((p) => p.id === 'legacy-mobile-project')) {
      const parsedMob = safeJsonParse<{
        name?: string;
        screens?: any[];
        elements?: any[];
        savedAt?: string;
      }>(legacyMob, {});

      const now = parsedMob.savedAt || new Date().toISOString();
      const screens = Array.isArray(parsedMob.screens)
        ? parsedMob.screens
        : Array.isArray(parsedMob.elements)
        ? [
            {
              id: 'screen-1',
              name: 'Home Screen',
              width: 390,
              height: 844,
              backgroundColor: '#FFFFFF',
              elements: parsedMob.elements,
            },
          ]
        : [];

      const meta: VFProjectMetadata = {
        id: 'legacy-mobile-project',
        name: parsedMob.name || 'My Mobile App',
        type: 'mobile',
        createdAt: now,
        updatedAt: now,
        summary: `${screens.length} screen${screens.length === 1 ? '' : 's'} • Imported from saved mobile app`,
        thumbnailColor: 'from-violet-600 to-purple-800',
      };
      const fullProj: VFProject<VFMobileProjectData> = {
        ...meta,
        data: {
          screens,
        },
      };
      index.unshift(meta);
      localStorage.setItem(`${DATA_KEY_PREFIX}legacy-mobile-project`, JSON.stringify(fullProj));
      modified = true;
    }

    if (modified || !existingIndex) {
      localStorage.setItem(INDEX_KEY, JSON.stringify(index));
    }
  } catch (err) {
    console.error('Error during project storage migration:', err);
  }
}

/** Lists all project metadata, automatically running migrations on first call */
export function getAllProjectMetadata(): VFProjectMetadata[] {
  ensureMigration();
  const raw = localStorage.getItem(INDEX_KEY);
  return safeJsonParse<VFProjectMetadata[]>(raw, []);
}

/** Retrieves sorted and filtered project metadata */
export function getFilteredProjects(
  typeFilter: 'all' | ProjectType = 'all',
  sortBy: ProjectSortOption = 'updated_desc',
  searchQuery: string = ''
): VFProjectMetadata[] {
  let list = getAllProjectMetadata();

  if (typeFilter !== 'all') {
    list = list.filter((p) => p.type === typeFilter);
  }

  if (searchQuery.trim()) {
    const q = searchQuery.toLowerCase().trim();
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.summary && p.summary.toLowerCase().includes(q))
    );
  }

  list.sort((a, b) => {
    switch (sortBy) {
      case 'updated_asc':
        return new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
      case 'name_asc':
        return a.name.localeCompare(b.name);
      case 'name_desc':
        return b.name.localeCompare(a.name);
      case 'updated_desc':
      default:
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    }
  });

  return list;
}

/** Hydrates missing visual or app fields so legacy projects open seamlessly in the Unified Editor. */
export function normalizeUnifiedProjectData(
  project: VFProject<UnifiedProjectData>
): VFProject<UnifiedProjectData> {
  const d = project.data || ({} as UnifiedProjectData);
  const hasVisual = Boolean(
    (d.projectData && Object.keys(d.projectData).length > 0) ||
      (d.html && d.html.trim().length > 0)
  );

  let hydrated: UnifiedProjectData = { ...d };
  if (!hasVisual && Array.isArray(d.routes) && d.routes.length > 0) {
    const visual = buildVisualFromWebAppSpec({
      title: project.name,
      slug: project.name.toLowerCase().replace(/[^a-z0-9-]+/g, '-') || 'app',
      description: d.description || project.summary || 'Generated Rebuild Application',
      architectureSummary: d.architectureSummary || 'Unified Visual + React 19 Workspace',
      designSystem: d.designSystem || DEFAULT_DESIGN_SYSTEM,
      routes: d.routes,
      files: d.files || [],
      backendBlueprint: d.backendBlueprint,
    });
    hydrated = {
      ...hydrated,
      html: visual.html,
      css: visual.css,
      designSystem: visual.designSystem,
      assets: [...(hydrated.assets || []), ...visual.generatedAssets],
    };
  }

  const capabilities: ProjectCapabilities = {
    hasPages: true,
    hasRoutes: Boolean(hydrated.routes && hydrated.routes.length > 0),
    hasCodeFiles: Boolean(hydrated.files && hydrated.files.length > 0),
    hasBackend: Boolean(
      hydrated.backendBlueprint?.tables?.length ||
        hydrated.backendBlueprint?.endpoints?.length
    ),
    hasAuth: Boolean(hydrated.backendBlueprint?.authRequired),
    hasDatabase: Boolean(hydrated.backendBlueprint?.databaseNeeded),
    hasStorage: Boolean(hydrated.backendBlueprint?.storageBuckets?.length),
  };

  return {
    ...project,
    capabilities,
    data: hydrated,
  };
}

/** Retrieves full project data by project ID cleanly */
export function getProjectById<T = any>(id: string): VFProject<T> | null {
  try {
    const raw = localStorage.getItem(`${DATA_KEY_PREFIX}${id}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as VFProject<T>;
    if (parsed.type === 'website' || parsed.type === 'webapp') {
      return normalizeUnifiedProjectData(parsed as unknown as VFProject<UnifiedProjectData>) as unknown as VFProject<T>;
    }
    return parsed;
  } catch (err) {
    console.error(`Failed to load project ${id}:`, err);
    return null;
  }
}

/** Creates a new project and persists it to storage */
export function createProject<T = any>(
  name: string,
  type: ProjectType,
  data: T,
  options?: {
    templateId?: string;
    summary?: string;
    thumbnailColor?: string;
  }
): VFProject<T> {
  ensureMigration();
  const id = generateProjectId(type);
  const now = new Date().toISOString();

  const meta: VFProjectMetadata = {
    id,
    name:
      name.trim() ||
      (type === 'website'
        ? 'Untitled Website'
        : type === 'webapp'
        ? 'Untitled Web App'
        : 'Untitled Mobile App'),
    type,
    createdAt: now,
    updatedAt: now,
    templateId: options?.templateId,
    summary:
      options?.summary ||
      (type === 'website'
        ? 'Visual website project'
        : type === 'webapp'
        ? 'Full-stack web application'
        : 'Mobile app design'),
    thumbnailColor: options?.thumbnailColor || 'from-purple-600 to-indigo-700',
  };

  const project: VFProject<T> = {
    ...meta,
    data,
  };

  try {
    // 1. Save full project payload
    localStorage.setItem(`${DATA_KEY_PREFIX}${id}`, JSON.stringify(project));

    // 2. Update metadata index
    const index = getAllProjectMetadata();
    index.unshift(meta);
    localStorage.setItem(INDEX_KEY, JSON.stringify(index));

    // 3. Mark as active project
    setActiveProjectId(type, id);
  } catch (err) {
    console.error('Failed to create project in localStorage:', err);
  }

  return project;
}

/** Saves/updates an existing project */
export function saveProject<T = any>(project: VFProject<T>): void {
  ensureMigration();
  try {
    const now = new Date().toISOString();
    const updatedProject: VFProject<T> = {
      ...project,
      updatedAt: now,
    };

    // 1. Save project payload
    localStorage.setItem(
      `${DATA_KEY_PREFIX}${project.id}`,
      JSON.stringify(updatedProject)
    );

    // 2. Update metadata in index
    const index = getAllProjectMetadata();
    const itemIndex = index.findIndex((p) => p.id === project.id);
    const meta: VFProjectMetadata = {
      id: updatedProject.id,
      name: updatedProject.name,
      type: updatedProject.type,
      createdAt: updatedProject.createdAt,
      updatedAt: now,
      summary: updatedProject.summary,
      templateId: updatedProject.templateId,
      thumbnailColor: updatedProject.thumbnailColor,
    };

    if (itemIndex >= 0) {
      index[itemIndex] = meta;
    } else {
      index.unshift(meta);
    }

    localStorage.setItem(INDEX_KEY, JSON.stringify(index));

    // 3. Keep active project pointer synchronized
    setActiveProjectId(project.type, project.id);
  } catch (err) {
    console.error(`Failed to save project ${project.id}:`, err);
  }
}

/** Duplicates an existing project into a new, independent project */
export function duplicateProject(id: string): VFProject | null {
  ensureMigration();
  const original = getProjectById(id);
  if (!original) return null;

  const cloneName = `${original.name} (Copy)`;
  const clone = createProject(
    cloneName,
    original.type,
    JSON.parse(JSON.stringify(original.data)),
    {
      templateId: original.templateId,
      summary: original.summary ? `${original.summary} (Clone)` : undefined,
      thumbnailColor: original.thumbnailColor,
    }
  );

  return clone;
}

/** Renames a project */
export function renameProject(id: string, newName: string): boolean {
  ensureMigration();
  const trimmed = newName.trim();
  if (!trimmed) return false;

  const project = getProjectById(id);
  if (!project) return false;

  project.name = trimmed;
  saveProject(project);
  return true;
}

/** Deletes a project by ID */
export function deleteProject(id: string): boolean {
  ensureMigration();
  try {
    const project = getProjectById(id);
    if (!project) return false;

    // 1. Remove project data file
    localStorage.removeItem(`${DATA_KEY_PREFIX}${id}`);

    // 2. Remove from index
    const index = getAllProjectMetadata().filter((p) => p.id !== id);
    localStorage.setItem(INDEX_KEY, JSON.stringify(index));

    // 3. Clear active project if it was the deleted one
    const active = getActiveProjectId(project.type);
    if (active === id) {
      setActiveProjectId(project.type, null);
    }

    return true;
  } catch (err) {
    console.error(`Failed to delete project ${id}:`, err);
    return false;
  }
}

/** Gets the currently active project ID for a given studio mode */
export function getActiveProjectId(type: ProjectType): string | null {
  if (type === 'website' || type === 'webapp' || type === 'backend') {
    return (
      localStorage.getItem(UNIFIED_ACTIVE_KEY) ||
      localStorage.getItem(`${ACTIVE_KEY_PREFIX}webapp`) ||
      localStorage.getItem(`${ACTIVE_KEY_PREFIX}website`)
    );
  }
  return localStorage.getItem(`${ACTIVE_KEY_PREFIX}${type}`);
}

/** Sets the currently active project ID for a given studio mode */
export function setActiveProjectId(type: ProjectType, id: string | null): void {
  if (type === 'website' || type === 'webapp' || type === 'backend') {
    if (id) {
      localStorage.setItem(UNIFIED_ACTIVE_KEY, id);
      localStorage.setItem(`${ACTIVE_KEY_PREFIX}${type}`, id);
    } else {
      localStorage.removeItem(UNIFIED_ACTIVE_KEY);
      localStorage.removeItem(`${ACTIVE_KEY_PREFIX}${type}`);
    }
    return;
  }
  if (id) {
    localStorage.setItem(`${ACTIVE_KEY_PREFIX}${type}`, id);
  } else {
    localStorage.removeItem(`${ACTIVE_KEY_PREFIX}${type}`);
  }
}
