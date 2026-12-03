import { useState, useCallback, useEffect, useMemo } from 'react';
import Toolbar, { type UnifiedEditorSurface } from './components/Toolbar';
import LeftSidebar, { type LeftSidebarTab } from './components/LeftSidebar';
import RightSidebar from './components/RightSidebar';
import { type UnifiedAIScope } from './components/UnifiedAIPanel';
import EditorCanvas from './editor/EditorCanvas';
import PreviewModal from './components/PreviewModal';
import WebsiteExportModal from './components/WebsiteExportModal';
import PublishModal from './components/PublishModal';
import AIGeneratorModal, { type AIGeneratedApplyPayload } from './components/AIGeneratorModal';
import UrlImportModal from './components/UrlImportModal';
import Toast, { type ToastType } from './components/Toast';
import { useGrapesEditor } from './editor/useGrapesEditor';
import type { ExportPageItem } from './utils/exportWebsite';
import type {
  ProjectAssetItem,
  ReusableComponentCategory,
  ReusableComponentItem,
} from './types/designSystem';
import type { WebsitePlan } from './types/aiWebsite';
import type { ProjectBackendState } from './types/backend';
import type {
  WebAppBackendBlueprint,
  WebAppCompileDiagnostic,
  WebAppFile,
  WebAppRoute,
  WebAppSpec,
} from './types/webApp';
import { buildVisualFromWebAppSpec, syncRoutesWithPages } from './utils/webAppVisualAdapter';
import { DEFAULT_DESIGN_SYSTEM } from './data/themePresets';
import {
  addAssetToLibrary,
  deleteAssetFromLibrary,
  deleteReusableComponent,
  loadAssetLibrary,
  loadReusableComponents,
  persistAssetLibrary,
  saveReusableComponent,
  updateAssetInLibrary,
} from './utils/designSystemStorage';
import WebAppStudio from './webapp/WebAppStudio';
import WebAppExportModal from './webapp/WebAppExportModal';
import { createDefaultWebAppData } from './webapp/webAppTemplates';
import { buildSqlFromBackendState } from './webapp/webAppExport';
import BackendStudio from './backend/BackendStudio';
import { fetchBackendState, provisionBackendBlueprint } from './utils/backendClient';

// Mobile Studio Components
import type { StudioMode } from './types/componentModel';
import { useMobileProject } from './mobile/useMobileProject';
import MobileCanvas from './mobile/MobileCanvas';
import MobileLeftSidebar from './mobile/MobileLeftSidebar';
import MobileRightSidebar from './mobile/MobileRightSidebar';
import MobilePreviewModal from './mobile/MobilePreviewModal';
import GenerateAppModal from './mobile/GenerateAppModal';

// Canva-Inspired Homepage & Templates
import HomePage from './home/HomePage';
import type { MobileGeneratedPayload } from './home/HomeAICreatorSection';
import TemplatesPage from './templates/TemplatesPage';
import ProjectsPage from './projects/ProjectsPage';
import AddPageModal from './components/AddPageModal';
import type { WebsiteTemplate, MobileTemplate } from './templates/starterTemplates';
import {
  createProject,
  saveProject as persistProject,
  getProjectById,
  getActiveProjectId,
  setActiveProjectId,
  renameProject,
} from './utils/projectStorage';
import type {
  ProjectCapabilities,
  UnifiedProjectData,
  VFMobileProjectData,
  VFWebsiteProjectData,
  VFWebAppProjectData,
} from './types/project';

// Stable IDs for GrapesJS container mount points
const CANVAS_ID = 'gjs-editor';
const BLOCK_CONTAINER_ID = 'gjs-blocks';
const LAYER_CONTAINER_ID = 'gjs-layers';
const STYLE_CONTAINER_ID = 'gjs-styles';
const TRAIT_CONTAINER_ID = 'gjs-traits';

interface ToastState {
  message: string;
  type: ToastType;
  visible: boolean;
}

interface PreviewData {
  html: string;
  css: string;
}

export default function App() {
  // Navigation: Home vs Templates vs Projects vs Studio
  const [currentView, setCurrentView] = useState<'home' | 'templates' | 'projects' | 'studio'>('home');
  const [studioMode, setStudioMode] = useState<StudioMode>('website');
  const [unifiedSurface, setUnifiedSurface] = useState<UnifiedEditorSurface>('visual');
  const [leftSidebarTab, setLeftSidebarTab] = useState<LeftSidebarTab>('ai');
  const [aiRequestedScope, setAiRequestedScope] = useState<UnifiedAIScope>('site');

  // Multi-Project state
  const [activeProjectId, setActiveProjectIdState] = useState<string | null>(() => {
    return getActiveProjectId('website');
  });
  const [projectName, setProjectName] = useState<string>(() => {
    const initialId = getActiveProjectId('website');
    if (initialId) {
      const p = getProjectById(initialId);
      if (p) return p.name;
    }
    return 'My Rebuild Project';
  });

  // Website preview, Web App & AI modals
  const [isWebsitePreviewOpen, setIsWebsitePreviewOpen] = useState(false);
  const [isWebsiteExportOpen, setIsWebsiteExportOpen] = useState(false);
  const [isWebAppExportOpen, setIsWebAppExportOpen] = useState(false);
  const [isPublishModalOpen, setIsPublishModalOpen] = useState(false);
  const [isMobilePreviewOpen, setIsMobilePreviewOpen] = useState(false);
  const [isGenerateAppOpen, setIsGenerateAppOpen] = useState(false);
  const [isAIGeneratorOpen, setIsAIGeneratorOpen] = useState(false);
  const [isUrlImportOpen, setIsUrlImportOpen] = useState(false);
  const [urlImportInitialUrl, setUrlImportInitialUrl] = useState('');
  const [isToolbarAddPageModalOpen, setIsToolbarAddPageModalOpen] = useState(false);
  const [previewData, setPreviewData] = useState<PreviewData>({ html: '', css: '' });

  // Web App Studio & Backend Studio State
  const [webAppData, setWebAppData] = useState<VFWebAppProjectData>(() => {
    const savedAppId = getActiveProjectId('webapp');
    if (savedAppId) {
      const savedProj = getProjectById<VFWebAppProjectData>(savedAppId);
      if (savedProj?.data?.files?.length) return savedProj.data;
    }
    return createDefaultWebAppData();
  });
  const [compiledWebAppHtml, setCompiledWebAppHtml] = useState<string>('');
  const [webAppCompileDiags, setWebAppCompileDiags] = useState<WebAppCompileDiagnostic[]>([]);
  const [webAppRuntimeErr, setWebAppRuntimeErr] = useState<string | null>(null);
  const [backendState, setBackendState] = useState<ProjectBackendState | null>(null);
  const [websiteExportSnapshot, setWebsiteExportSnapshot] = useState<{
    html: string;
    css: string;
    js: string;
    pages: ExportPageItem[];
    projectDataJson: Record<string, unknown> | null;
  }>({ html: '', css: '', js: '', pages: [], projectDataJson: null });

  // Responsive panel visibility for Website Studio and Mobile Studio
  const [mobileDrawer, setMobileDrawer] = useState<'none' | 'left' | 'right'>('none');
  const [desktopLeftOpen, setDesktopLeftOpen] = useState(true);
  const [desktopRightOpen, setDesktopRightOpen] = useState(true);

  // Phase 3.7 + 3.8 Reusable Components, Assets & AI Website Plan state
  const [reusableComponents, setReusableComponents] = useState<ReusableComponentItem[]>(() =>
    loadReusableComponents()
  );
  const [assets, setAssets] = useState<ProjectAssetItem[]>(() => loadAssetLibrary());
  const [activeAiPlan, setActiveAiPlan] = useState<WebsitePlan | undefined>(undefined);

  // Toast notifications
  const [toast, setToast] = useState<ToastState>({
    message: '',
    type: 'success',
    visible: false,
  });

  const showToast = useCallback((message: string, type: ToastType = 'success') => {
    setToast({ message, type, visible: true });
  }, []);

  const hideToast = useCallback(() => {
    setToast((t) => ({ ...t, visible: false }));
  }, []);

  // Website Studio (GrapesJS) Hook
  const {
    undo: grapesUndo,
    redo: grapesRedo,
    setDevice,
    save: grapesSave,
    loadDesign,
    loadMultiPageDesign,
    loadProjectData,
    getProjectData,
    getHtml,
    getCss,
    getJs,
    currentDevice,
    canvasZoom,
    setCanvasZoom,
    saveStatus: websiteSaveStatus,
    isCanvasEmpty: websiteIsCanvasEmpty,
    selectedInfo: websiteSelectedInfo,
    deleteSelected: websiteDeleteSelected,
    duplicateSelected: websiteDuplicateSelected,
    selectParent: websiteSelectParent,
    insertHtml: websiteInsertHtml,
    getSelectedHtml: grapesGetSelectedHtml,
    replaceSelectedWithHtml: grapesReplaceSelectedHtml,
    getCanvasSummary: grapesGetCanvasSummary,
    updateSelectedStyle: websiteUpdateSelectedStyle,
    updateSelectedAttributes: websiteUpdateSelectedAttributes,
    updateSelectedContent: websiteUpdateSelectedContent,
    clearCanvas: websiteClearCanvas,
    resetToStarter: websiteResetToStarter,
    // Design System state & actions
    designSystem: grapesDesignSystem,
    previousDesignSystem: grapesPreviousDesignSystem,
    applyDesignSystem: grapesApplyDesignSystem,
    resetPreviousDesignSystem: grapesResetPreviousDesignSystem,
    // Reusable Components & Asset Replacement actions
    saveSelectedAsReusable: grapesSaveSelectedAsReusable,
    insertReusableComponent: grapesInsertReusableComponent,
    syncReusableComponentInstances: grapesSyncReusableInstances,
    detachSelectedReusableInstance: grapesDetachReusableInstance,
    replaceSelectedImageAsset: grapesReplaceSelectedImage,
    // Multi-page website management
    pages: grapesPages,
    activePageId: grapesActivePageId,
    addPage: grapesAddPage,
    selectPage: grapesSelectPage,
    renamePage: grapesRenamePage,
    updatePageSlug: grapesUpdatePageSlug,
    reorderPage: grapesReorderPage,
    duplicatePage: grapesDuplicatePage,
    deletePage: grapesDeletePage,
    getAllPagesHtml: grapesGetAllPagesHtml,
  } = useGrapesEditor({
    canvasId: CANVAS_ID,
    blockContainerId: BLOCK_CONTAINER_ID,
    styleContainerId: STYLE_CONTAINER_ID,
    traitContainerId: TRAIT_CONTAINER_ID,
    layerContainerId: LAYER_CONTAINER_ID,
  });

  // Mobile App Studio Hook
  const {
    elements: mobileElements,
    selectedId: mobileSelectedId,
    selectedElement: mobileSelectedElement,
    selectElement: mobileSelectElement,
    addElement: mobileAddElement,
    updateProperties: mobileUpdateProperties,
    updateStyles: mobileUpdateStyles,
    removeElement: mobileRemoveElement,
    duplicateElement: mobileDuplicateElement,
    moveElementByDelta: mobileMoveElementByDelta,
    undo: mobileUndo,
    redo: mobileRedo,
    canUndo: mobileCanUndo,
    canRedo: mobileCanRedo,
    saveProject: mobileSaveProject,
    newBlankScreen: mobileNewBlankScreen,
    resetToTemplate: mobileResetToTemplate,
    loadScreens: mobileLoadScreens,
    // Multi-screen additions
    project: mobileProject,
    screens: mobileScreens,
    activeScreenId: mobileActiveScreenId,
    initialScreenId: mobileInitialScreenId,
    navigationPattern: mobileNavigationPattern,
    activeScreen: mobileActiveScreen,
    switchScreen: mobileSwitchScreen,
    addScreen: mobileAddScreen,
    removeScreen: mobileRemoveScreen,
    renameScreen: mobileRenameScreen,
    duplicateScreen: mobileDuplicateScreen,
    reorderScreens: mobileReorderScreens,
    updateScreenBackground: mobileUpdateScreenBackground,
    setInitialScreen: mobileSetInitialScreen,
    setNavigationPattern: mobileSetNavigationPattern,
  } = useMobileProject();

  const handleNewBlankScreen = useCallback(() => {
    mobileNewBlankScreen();
    showToast('Created new blank mobile screen', 'info');
  }, [mobileNewBlankScreen, showToast]);

  const handleResetToTemplate = useCallback(() => {
    mobileResetToTemplate();
    showToast('Reset to starter mobile template', 'info');
  }, [mobileResetToTemplate, showToast]);

  const handleClearWebsiteCanvas = useCallback(() => {
    const confirmed = window.confirm(
      'Are you sure you want to clear the canvas? All elements will be removed. You can undo this action if needed.'
    );
    if (!confirmed) return;
    websiteClearCanvas();
    showToast('Website canvas cleared to blank', 'info');
  }, [websiteClearCanvas, showToast]);

  const handleResetToStarterWebsite = useCallback(() => {
    const confirmed = window.confirm(
      'Reset canvas to the starter website design? Any unsaved edits will be replaced.'
    );
    if (!confirmed) return;
    websiteResetToStarter();
    setProjectName('Starter Website');
    showToast('Reset to starter website template', 'info');
  }, [websiteResetToStarter, showToast]);

  // Unified Save & Autosave (Visual + Routes + Code + Backend Blueprints)
  const effectiveBackendProjectId = activeProjectId || 'default-rebuild-project';

  const persistCurrentProject = useCallback(
    (quiet: boolean = false) => {
      try {
        const currentId = activeProjectId || getActiveProjectId(studioMode);
        if (studioMode !== 'mobile') {
          grapesSave();
          const gjsProjectData = getProjectData();
          const liveHtml = getHtml();
          const liveCss = getCss();
          const liveJs = getJs();
          const syncedRoutes = syncRoutesWithPages(grapesPages, webAppData.routes);

          const capabilities: ProjectCapabilities = {
            hasPages: true,
            hasRoutes: syncedRoutes.length > 0,
            hasCodeFiles: webAppData.files.length > 0,
            hasBackend: Boolean(
              backendState?.tables?.length ||
                backendState?.endpoints?.length ||
                webAppData.backendBlueprint?.tables?.length ||
                webAppData.backendBlueprint?.endpoints?.length
            ),
            hasAuth: Boolean(
              backendState?.users?.length || webAppData.backendBlueprint?.authRequired
            ),
            hasDatabase: Boolean(
              backendState?.tables?.length || webAppData.backendBlueprint?.databaseNeeded
            ),
            hasStorage: Boolean(
              backendState?.storageFiles?.length ||
                webAppData.backendBlueprint?.storageBuckets?.length
            ),
          };

          const existing = currentId ? getProjectById<UnifiedProjectData>(currentId) : null;
          const unifiedData: UnifiedProjectData = {
            ...(existing?.data || {}),
            projectData: gjsProjectData || existing?.data?.projectData,
            html: liveHtml || existing?.data?.html || '',
            css: liveCss || existing?.data?.css || '',
            js: liveJs || existing?.data?.js || '',
            designSystem: grapesDesignSystem,
            reusableComponents,
            assets,
            aiPlan: activeAiPlan,
            prompt: webAppData.prompt,
            description: webAppData.description,
            architectureSummary: webAppData.architectureSummary,
            routes: syncedRoutes,
            files: webAppData.files,
            activeRouteId: webAppData.activeRouteId,
            activeFilePath: webAppData.activeFilePath,
            backendBlueprint: webAppData.backendBlueprint,
          };

          const projectSummary = `${Math.max(1, grapesPages.length)} page${
            grapesPages.length === 1 ? '' : 's'
          } • ${webAppData.files.length} files${
            capabilities.hasBackend ? ' • Full-stack' : ''
          }`;

          if (existing) {
            persistProject<UnifiedProjectData>({
              ...existing,
              name: projectName,
              summary: projectSummary,
              capabilities,
              data: unifiedData,
            });
          } else {
            const targetType = studioMode === 'webapp' ? 'webapp' : 'website';
            const created = createProject<UnifiedProjectData>(
              projectName,
              targetType,
              unifiedData,
              {
                summary: projectSummary,
                thumbnailColor:
                  targetType === 'webapp'
                    ? 'from-violet-600 to-cyan-600'
                    : 'from-purple-600 to-indigo-700',
              }
            );
            setActiveProjectIdState(created.id);
          }

          if (!quiet) {
            showToast('Project saved cleanly (Visual + Routes + Code)', 'success');
          }
        } else {
          mobileSaveProject(projectName);
          if (currentId) {
            const existing = getProjectById<VFMobileProjectData>(currentId);
            if (existing) {
              persistProject<VFMobileProjectData>({
                ...existing,
                name: projectName,
                summary: `${mobileScreens.length} screen${mobileScreens.length === 1 ? '' : 's'} • Mobile app design`,
                data: {
                  screens: mobileScreens,
                  activeScreenId: mobileActiveScreenId,
                  initialScreenId: mobileInitialScreenId,
                  navigationPattern: mobileNavigationPattern,
                },
              });
            } else {
              const created = createProject<VFMobileProjectData>(
                projectName,
                'mobile',
                {
                  screens: mobileScreens,
                  activeScreenId: mobileActiveScreenId,
                  initialScreenId: mobileInitialScreenId,
                  navigationPattern: mobileNavigationPattern,
                },
                {
                  summary: `${mobileScreens.length} screen${mobileScreens.length === 1 ? '' : 's'} • Mobile app design`,
                }
              );
              setActiveProjectIdState(created.id);
            }
          } else {
            const created = createProject<VFMobileProjectData>(
              projectName,
              'mobile',
              {
                screens: mobileScreens,
                activeScreenId: mobileActiveScreenId,
                initialScreenId: mobileInitialScreenId,
                navigationPattern: mobileNavigationPattern,
              },
              {
                summary: `${mobileScreens.length} screen${mobileScreens.length === 1 ? '' : 's'} • Mobile app design`,
              }
            );
            setActiveProjectIdState(created.id);
          }
          if (!quiet) {
            showToast('Mobile app project saved successfully', 'success');
          }
        }
      } catch (err) {
        console.error('Failed to save project:', err);
        if (!quiet) {
          showToast('Failed to save project', 'error');
        }
      }
    },
    [
      activeProjectId,
      studioMode,
      grapesSave,
      getProjectData,
      getHtml,
      getCss,
      getJs,
      grapesPages,
      webAppData,
      backendState,
      grapesDesignSystem,
      reusableComponents,
      assets,
      activeAiPlan,
      projectName,
      mobileSaveProject,
      mobileScreens,
      mobileActiveScreenId,
      mobileInitialScreenId,
      mobileNavigationPattern,
      showToast,
    ]
  );

  const handleSave = useCallback(() => {
    persistCurrentProject(false);
  }, [persistCurrentProject]);

  useEffect(() => {
    if (currentView !== 'studio' || !activeProjectId || studioMode === 'mobile') {
      return;
    }
    const timer = window.setTimeout(() => {
      persistCurrentProject(true);
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [
    currentView,
    studioMode,
    activeProjectId,
    websiteSaveStatus,
    webAppData,
    projectName,
    grapesPages,
    assets,
    reusableComponents,
    persistCurrentProject,
  ]);

  const refreshBackendState = useCallback(
    async (targetId?: string) => {
      try {
        const next = await fetchBackendState(targetId || effectiveBackendProjectId);
        setBackendState(next);
      } catch {
        // Ignore transient offline errors on initial mount
      }
    },
    [effectiveBackendProjectId]
  );

  useEffect(() => {
    let active = true;
    fetchBackendState(effectiveBackendProjectId)
      .then((next) => {
        if (active) setBackendState(next);
      })
      .catch(() => {
        // Ignore transient errors on initial load
      });
    return () => {
      active = false;
    };
  }, [effectiveBackendProjectId]);

  const handleProvisionSuggestedBackend = useCallback(async () => {
    if (!webAppData.backendBlueprint) return;
    try {
      const next = await provisionBackendBlueprint(
        effectiveBackendProjectId,
        webAppData.backendBlueprint
      );
      setBackendState(next);
      showToast('Provisioned database tables & REST endpoints in Backend Studio', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to provision schema', 'error');
    }
  }, [effectiveBackendProjectId, webAppData.backendBlueprint, showToast]);

  // Project name change
  const handleProjectNameChange = useCallback(
    (name: string) => {
      setProjectName(name);
      if (activeProjectId) {
        renameProject(activeProjectId, name);
      }
    },
    [activeProjectId]
  );

  // Switch studio mode / unified surface while preserving single-project context
  const handleUnifiedSurfaceChange = useCallback(
    (surface: UnifiedEditorSurface) => {
      if (studioMode === 'mobile') {
        const unifiedId = getActiveProjectId('website');
        if (unifiedId) {
          const existing = getProjectById<UnifiedProjectData>(unifiedId);
          if (existing) {
            setActiveProjectIdState(unifiedId);
            setProjectName(existing.name);
          }
        }
        setStudioMode('website');
      }
      setUnifiedSurface(surface);
      if (surface === 'backend') {
        void refreshBackendState();
      }
    },
    [studioMode, refreshBackendState]
  );

  const handleStudioModeChange = useCallback(
    (mode: StudioMode) => {
      if (mode === 'mobile') {
        setStudioMode('mobile');
        const mobileId = getActiveProjectId('mobile');
        if (mobileId) {
          setActiveProjectIdState(mobileId);
          const existing = getProjectById(mobileId);
          if (existing) setProjectName(existing.name);
        }
        return;
      }
      if (mode === 'backend') {
        handleUnifiedSurfaceChange('backend');
        return;
      }
      if (mode === 'webapp') {
        setStudioMode(studioMode === 'webapp' ? 'webapp' : 'website');
        handleUnifiedSurfaceChange('runtime');
        return;
      }
      setStudioMode('website');
      handleUnifiedSurfaceChange('visual');
    },
    [studioMode, handleUnifiedSurfaceChange]
  );

  // Open existing project by ID (Unified Editor for Website + WebApp, Mobile Studio for Mobile)
  const handleOpenProjectById = useCallback(
    (id: string, type: StudioMode) => {
      const proj = getProjectById(id);
      if (!proj) {
        showToast('Could not find selected project', 'error');
        return;
      }

      setActiveProjectId(type, id);
      setActiveProjectIdState(id);
      setProjectName(proj.name);

      if (type === 'mobile') {
        setStudioMode('mobile');
        const mobData = proj.data as VFMobileProjectData;
        if (mobData?.screens && mobData.screens.length > 0) {
          mobileLoadScreens(
            mobData.screens,
            mobData.activeScreenId,
            mobData.initialScreenId,
            mobData.navigationPattern
          );
        } else {
          mobileNewBlankScreen();
        }
      } else {
        const unified = proj.data as UnifiedProjectData;
        setStudioMode(type === 'webapp' ? 'webapp' : 'website');
        setUnifiedSurface('visual');

        // 1. Hydrate Visual GrapesJS Canvas with graceful fallback if snapshot is partial
        let loadedFromProjectData = false;
        if (unified?.projectData && Object.keys(unified.projectData).length > 0) {
          loadedFromProjectData = loadProjectData(unified.projectData);
        }
        if (!loadedFromProjectData) {
          if (unified?.routes && unified.routes.length > 0 && (!unified.html || !unified.html.trim())) {
            const visual = buildVisualFromWebAppSpec({
              title: proj.name,
              slug: proj.name.toLowerCase().replace(/[^a-z0-9-]+/g, '-') || 'app',
              description: unified.description || proj.summary || 'Unified Application',
              architectureSummary: unified.architectureSummary || 'Unified Visual + Code Workspace',
              designSystem: unified.designSystem || DEFAULT_DESIGN_SYSTEM,
              routes: unified.routes,
              files: unified.files || [],
              backendBlueprint: unified.backendBlueprint,
            });
            loadMultiPageDesign(visual.pages, visual.css, visual.designSystem);
          } else if (unified?.html) {
            loadDesign(unified.html, unified.css || '');
          } else if (unified?.routes && unified.routes.length > 0) {
            const visual = buildVisualFromWebAppSpec({
              title: proj.name,
              slug: proj.name.toLowerCase().replace(/[^a-z0-9-]+/g, '-') || 'app',
              description: unified.description || proj.summary || 'Unified Application',
              architectureSummary: unified.architectureSummary || 'Unified Visual + Code Workspace',
              designSystem: unified.designSystem || DEFAULT_DESIGN_SYSTEM,
              routes: unified.routes,
              files: unified.files || [],
              backendBlueprint: unified.backendBlueprint,
            });
            loadMultiPageDesign(visual.pages, visual.css, visual.designSystem);
          } else {
            loadDesign('', '');
          }
        }

        grapesApplyDesignSystem(unified?.designSystem || DEFAULT_DESIGN_SYSTEM, false);
        if (unified?.assets && unified.assets.length > 0) {
          setAssets(persistAssetLibrary(unified.assets));
        }
        setActiveAiPlan(unified?.aiPlan);

        // 2. Hydrate Code Files, Routes & Backend Blueprint onto same project
        const baseApp = createDefaultWebAppData();
        setWebAppData({
          ...baseApp,
          prompt: unified?.prompt || '',
          description: unified?.description || proj.summary || baseApp.description,
          architectureSummary: unified?.architectureSummary || baseApp.architectureSummary,
          routes:
            unified?.routes && unified.routes.length > 0 ? unified.routes : baseApp.routes,
          files: unified?.files && unified.files.length > 0 ? unified.files : baseApp.files,
          activeRouteId: unified?.activeRouteId || unified?.routes?.[0]?.id || baseApp.activeRouteId,
          activeFilePath:
            unified?.activeFilePath || unified?.files?.[0]?.path || baseApp.activeFilePath,
          designSystem: unified?.designSystem || DEFAULT_DESIGN_SYSTEM,
          backendBlueprint: unified?.backendBlueprint,
        });
      }

      setCurrentView('studio');
      showToast(`Opened "${proj.name}" in Unified Studio`, 'success');
    },
    [
      loadProjectData,
      loadMultiPageDesign,
      loadDesign,
      grapesApplyDesignSystem,
      mobileLoadScreens,
      mobileNewBlankScreen,
      showToast,
    ]
  );

  // Unified Preview
  const handleOpenPreview = useCallback(() => {
    if (studioMode === 'mobile') {
      setIsMobilePreviewOpen(true);
      return;
    }
    if (unifiedSurface === 'runtime') {
      if (!compiledWebAppHtml) {
        showToast('Compiling live app runtime — try again in a moment', 'info');
        return;
      }
      setPreviewData({ html: compiledWebAppHtml, css: '' });
      setIsWebsitePreviewOpen(true);
      return;
    }
    if (unifiedSurface === 'backend') {
      showToast('Use API & Functions -> Run inside Backend surface to test live endpoints', 'info');
      return;
    }
    try {
      const liveHtml = getHtml();
      const liveCss = getCss();
      if (!liveHtml || liveHtml.trim().length === 0) {
        showToast('No visual content to preview', 'info');
        return;
      }
      setPreviewData({ html: liveHtml, css: liveCss });
      setIsWebsitePreviewOpen(true);
    } catch (err) {
      console.error('Failed to generate preview:', err);
      showToast('Could not open preview. Please try again.', 'error');
    }
  }, [studioMode, unifiedSurface, getHtml, getCss, compiledWebAppHtml, showToast]);

  const captureWebsiteSnapshot = useCallback(() => {
    const html = getHtml();
    const css = getCss();
    const js = getJs();
    const allPages = grapesGetAllPagesHtml();
    const projectDataJson = getProjectData();
    setWebsiteExportSnapshot({ html, css, js, pages: allPages, projectDataJson });
    return { html, css, js, pages: allPages };
  }, [getHtml, getCss, getJs, grapesGetAllPagesHtml, getProjectData]);

  // Unified Export (Website, Web App Code, SQL, or Mobile Expo)
  const handleExport = useCallback(() => {
    if (studioMode === 'mobile') {
      setIsGenerateAppOpen(true);
      return;
    }
    if (unifiedSurface === 'runtime') {
      setIsWebAppExportOpen(true);
      return;
    }
    if (unifiedSurface === 'backend') {
      const sql = buildSqlFromBackendState(backendState);
      const blob = new Blob([sql], { type: 'text/sql;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${(projectName || 'rebuild').toLowerCase().replace(/[^a-z0-9-]+/g, '-')}-schema.sql`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast('Downloaded SQL migration schema', 'success');
      return;
    }
    const snap = captureWebsiteSnapshot();
    if (!snap.html || snap.html.trim().length === 0) {
      showToast('Add sections or content before exporting', 'error');
      return;
    }
    setIsWebsiteExportOpen(true);
  }, [studioMode, unifiedSurface, captureWebsiteSnapshot, backendState, projectName, showToast]);

  const handleOpenPublish = useCallback(() => {
    if (studioMode === 'mobile') {
      setIsGenerateAppOpen(true);
      return;
    }
    if (unifiedSurface === 'runtime' && compiledWebAppHtml) {
      setWebsiteExportSnapshot({
        html: compiledWebAppHtml,
        css: '',
        js: '',
        pages: [{ id: 'app-root', name: 'Home', html: compiledWebAppHtml }],
        projectDataJson: null,
      });
      setIsPublishModalOpen(true);
      return;
    }
    const snap = captureWebsiteSnapshot();
    if (!snap.html || snap.html.trim().length === 0) {
      showToast('Add sections or content before publishing', 'error');
      return;
    }
    setIsPublishModalOpen(true);
  }, [studioMode, unifiedSurface, compiledWebAppHtml, captureWebsiteSnapshot, showToast]);

  // AI Generator callbacks
  const handleOpenAIGenerator = useCallback(() => {
    setIsAIGeneratorOpen(true);
  }, []);

  const handleCloseAIGenerator = useCallback(() => {
    setIsAIGeneratorOpen(false);
  }, []);

  const handleOpenUrlImport = useCallback((initialUrl: string = '') => {
    setUrlImportInitialUrl(initialUrl);
    setIsUrlImportOpen(true);
  }, []);

  const handleOpenImportedWebsite = useCallback(
    (html: string, css: string, customName: string) => {
      const finalName = customName.trim() || 'Imported Website';
      const newProj = createProject<VFWebsiteProjectData>(
        finalName,
        'website',
        { html, css },
        {
          summary: 'Imported & reconstructed via URL/Reference Capture',
          thumbnailColor: 'from-cyan-600 to-indigo-700',
        }
      );
      setActiveProjectIdState(newProj.id);
      setProjectName(newProj.name);
      setStudioMode('website');
      setUnifiedSurface('visual');
      loadDesign(html, css);
      setCurrentView('studio');
      showToast(`Imported "${newProj.name}" into Unified Editor`, 'success');
    },
    [loadDesign, showToast]
  );

  const handleToggleLeftSidebar = useCallback(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setMobileDrawer((prev) => (prev === 'left' ? 'none' : 'left'));
    } else {
      setDesktopLeftOpen((prev) => !prev);
    }
  }, []);

  const handleToggleRightSidebar = useCallback(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setMobileDrawer((prev) => (prev === 'right' ? 'none' : 'right'));
    } else {
      setDesktopRightOpen((prev) => !prev);
    }
  }, []);

  const handleApplyAIDesign = useCallback(
    (payload: AIGeneratedApplyPayload) => {
      const finalTitle =
        payload.title && payload.title.trim() ? payload.title.trim() : 'AI Generated Website';

      // Register generated assets seamlessly into the centralized Asset Library
      if (payload.generatedAssets.length > 0) {
        let nextAssets = loadAssetLibrary();
        for (const asset of payload.generatedAssets) {
          nextAssets = [asset, ...nextAssets.filter((a) => a.id !== asset.id)];
        }
        setAssets(persistAssetLibrary(nextAssets));
      }

      const initialRoutes = syncRoutesWithPages(
        payload.pages.map((p, idx) => ({
          id: `page-${idx + 1}`,
          name: p.name,
          slug:
            p.name
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, '-')
              .replace(/^-|-$/g, '') || `page-${idx + 1}`,
          isMain: idx === 0,
        }))
      );
      const baseApp = createDefaultWebAppData();
      const nextAppData: VFWebAppProjectData = {
        ...baseApp,
        routes: initialRoutes,
        designSystem: payload.designSystem,
      };
      setWebAppData(nextAppData);

      const newProj = createProject<UnifiedProjectData>(
        finalTitle,
        'website',
        {
          html: payload.html,
          css: payload.css,
          designSystem: payload.designSystem,
          assets: payload.generatedAssets,
          aiPlan: payload.aiPlan,
          routes: initialRoutes,
          files: baseApp.files,
        },
        {
          summary: `${payload.pages.length} page${payload.pages.length === 1 ? '' : 's'} • Generated with Rebuild AI`,
          thumbnailColor: 'from-fuchsia-600 to-purple-800',
        }
      );
      setActiveProjectIdState(newProj.id);
      setProjectName(newProj.name);
      setActiveAiPlan(payload.aiPlan);
      setStudioMode('website');
      setUnifiedSurface('visual');
      loadMultiPageDesign(
        payload.pages.map((p) => ({ name: p.name, html: p.html })),
        payload.css,
        payload.designSystem
      );
      setCurrentView('studio');
      showToast('AI multi-page site loaded into Unified Visual Editor!', 'success');
    },
    [loadMultiPageDesign, showToast]
  );

  const handleCreateWebAppFromAI = useCallback(
    async (spec: WebAppSpec, rawPrompt: string) => {
      // 1. Convert generated application into genuine editable visual pages, blocks & assets
      const visual = buildVisualFromWebAppSpec(spec);

      if (visual.generatedAssets.length > 0) {
        let nextAssets = loadAssetLibrary();
        for (const asset of visual.generatedAssets) {
          nextAssets = [asset, ...nextAssets.filter((a) => a.id !== asset.id)];
        }
        setAssets(persistAssetLibrary(nextAssets));
      }

      const appPayload: UnifiedProjectData = {
        html: visual.html,
        css: visual.css,
        designSystem: visual.designSystem,
        assets: visual.generatedAssets,
        prompt: rawPrompt,
        description: spec.description,
        architectureSummary: spec.architectureSummary,
        routes: spec.routes,
        files: spec.files,
        activeRouteId: spec.routes[0]?.id,
        activeFilePath: spec.files[0]?.path || 'src/App.tsx',
        backendBlueprint: spec.backendBlueprint,
      };

      const newProj = createProject<UnifiedProjectData>(
        spec.title || 'AI Web Application',
        'webapp',
        appPayload,
        {
          summary: `${spec.routes.length} routes • ${spec.files.length} files • Unified App`,
          thumbnailColor: 'from-violet-600 to-cyan-600',
        }
      );

      setActiveProjectIdState(newProj.id);
      setProjectName(newProj.name);
      setWebAppData({
        prompt: rawPrompt,
        description: spec.description,
        architectureSummary: spec.architectureSummary,
        routes: spec.routes,
        files: spec.files,
        activeRouteId: spec.routes[0]?.id,
        activeFilePath: spec.files[0]?.path || 'src/App.tsx',
        designSystem: visual.designSystem,
        backendBlueprint: spec.backendBlueprint,
      });
      setStudioMode('webapp');
      setUnifiedSurface('visual');
      loadMultiPageDesign(visual.pages, visual.css, visual.designSystem);

      if (
        spec.backendBlueprint &&
        ((spec.backendBlueprint.tables && spec.backendBlueprint.tables.length > 0) ||
          (spec.backendBlueprint.endpoints && spec.backendBlueprint.endpoints.length > 0))
      ) {
        try {
          const provisioned = await provisionBackendBlueprint(newProj.id, spec.backendBlueprint);
          setBackendState(provisioned);
        } catch {
          // Allow studio to still launch cleanly
        }
      }

      setCurrentView('studio');
      showToast(
        `"${newProj.name}" ready in Visual Editor (drag & drop) + Code Runtime + Backend!`,
        'success'
      );
    },
    [loadMultiPageDesign, showToast]
  );

  // Unified Code Files, Routes, Backend & Visual Sync handlers
  const handleSelectCodeFile = useCallback((path: string) => {
    setWebAppData((prev) => ({ ...prev, activeFilePath: path }));
    setUnifiedSurface('runtime');
  }, []);

  const handleAddCodeFile = useCallback((rawName: string) => {
    const clean = rawName.trim().replace(/^\/+/, '');
    if (!clean) return;
    const finalPath = clean.startsWith('src/') ? clean : `src/components/${clean}`;
    const compName =
      clean.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9]/g, '') || 'CustomPanel';
    const content = finalPath.endsWith('.css')
      ? `/* ${finalPath} */\n`
      : `import React from 'react';\n\nexport default function ${compName}() {\n  return (\n    <div className="app-card">\n      <h3 style={{ margin: '0 0 6px' }}>${compName}</h3>\n      <p style={{ margin: 0, fontSize: 13, color: 'var(--app-muted)' }}>Editable component ready.</p>\n    </div>\n  );\n}\n`;
    setWebAppData((prev) => {
      if (prev.files.some((f) => f.path === finalPath)) return prev;
      return {
        ...prev,
        activeFilePath: finalPath,
        files: [
          ...prev.files,
          {
            path: finalPath,
            language: finalPath.endsWith('.css')
              ? 'css'
              : finalPath.endsWith('.ts')
              ? 'ts'
              : 'tsx',
            content,
          },
        ],
      };
    });
    setUnifiedSurface('runtime');
  }, []);

  const handleDeleteCodeFile = useCallback((path: string) => {
    if (path === 'src/App.tsx' || path === 'src/main.tsx') return;
    setWebAppData((prev) => {
      const remaining = prev.files.filter((f) => f.path !== path);
      return {
        ...prev,
        files: remaining,
        activeFilePath:
          prev.activeFilePath === path ? remaining[0]?.path || 'src/App.tsx' : prev.activeFilePath,
      };
    });
  }, []);

  const handleToggleRouteAuth = useCallback((routeId: string) => {
    setWebAppData((prev) => ({
      ...prev,
      routes: prev.routes.map((r) =>
        r.id === routeId ? { ...r, requiresAuth: !r.requiresAuth } : r
      ),
    }));
  }, []);

  const handleApplyCodeUpdate = useCallback(
    (updatedFiles: WebAppFile[], updatedRoutes?: WebAppRoute[]) => {
      const norm = (p: string) => p.replace(/^\/+/, '').trim();
      setWebAppData((prev) => {
        const map = new Map<string, WebAppFile>();
        for (const f of prev.files) {
          const k = norm(f.path);
          if (k) map.set(k, { ...f, path: k });
        }
        for (const nf of updatedFiles) {
          const k = norm(nf.path);
          if (k) map.set(k, { ...nf, path: k });
        }
        const nextFiles = Array.from(map.values());
        return {
          ...prev,
          files: nextFiles,
          routes: updatedRoutes && updatedRoutes.length > 0 ? updatedRoutes : prev.routes,
          activeFilePath: norm(updatedFiles[0]?.path || '') || prev.activeFilePath,
        };
      });
    },
    []
  );

  const handleApplyBackendBlueprint = useCallback(
    async (bp: WebAppBackendBlueprint) => {
      setWebAppData((prev) => ({ ...prev, backendBlueprint: bp }));
      try {
        const next = await provisionBackendBlueprint(effectiveBackendProjectId, bp);
        setBackendState(next);
        showToast('Applied & provisioned Backend Studio schema cleanly', 'success');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to apply schema', 'error');
      }
    },
    [effectiveBackendProjectId, showToast]
  );

  const handleSyncToVisualCanvas = useCallback(() => {
    const visual = buildVisualFromWebAppSpec({
      title: projectName,
      slug: projectName.toLowerCase().replace(/[^a-z0-9-]+/g, '-') || 'app',
      description: webAppData.description || 'Unified Application',
      architectureSummary: webAppData.architectureSummary || '',
      designSystem: webAppData.designSystem || grapesDesignSystem,
      routes: webAppData.routes,
      files: webAppData.files,
      backendBlueprint: webAppData.backendBlueprint,
    });
    loadMultiPageDesign(visual.pages, visual.css, visual.designSystem);
    setUnifiedSurface('visual');
    showToast(`Synced ${visual.pages.length} route pages to Visual Editor`, 'success');
  }, [projectName, webAppData, grapesDesignSystem, loadMultiPageDesign, showToast]);

  const handleOpenUnifiedAI = useCallback((scope: UnifiedAIScope = 'element') => {
    setAiRequestedScope(scope);
    setLeftSidebarTab('ai');
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setMobileDrawer('left');
    } else {
      setDesktopLeftOpen(true);
    }
  }, []);

  const syncedAppRoutes = useMemo(
    () => syncRoutesWithPages(grapesPages, webAppData.routes),
    [grapesPages, webAppData.routes]
  );

  // Phase 3.8 Reusable Components & Asset handlers
  const handleSaveSelectedReusable = useCallback(
    (name: string, category: ReusableComponentCategory, description: string) => {
      const snapshot = grapesSaveSelectedAsReusable();
      if (!snapshot) return null;
      const item: ReusableComponentItem = {
        id: `rc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name,
        category,
        description,
        html: snapshot.html,
        css: snapshot.css,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      const updated = saveReusableComponent(item);
      setReusableComponents(updated);
      websiteUpdateSelectedAttributes({ 'data-vf-component-id': item.id });
      showToast(`Saved reusable component "${item.name}"`, 'success');
      return item;
    },
    [grapesSaveSelectedAsReusable, websiteUpdateSelectedAttributes, showToast]
  );

  const handleUpdateReusable = useCallback(
    (id: string, patch: Partial<ReusableComponentItem>) => {
      const current = loadReusableComponents().find((c) => c.id === id);
      if (!current) return;
      setReusableComponents(
        saveReusableComponent({
          ...current,
          ...patch,
          updatedAt: new Date().toISOString(),
        })
      );
    },
    []
  );

  const handleDeleteReusable = useCallback((id: string) => {
    setReusableComponents(deleteReusableComponent(id));
  }, []);

  const handleAddAsset = useCallback((item: ProjectAssetItem) => {
    setAssets(addAssetToLibrary(item));
  }, []);

  const handleUpdateAsset = useCallback((id: string, patch: Partial<ProjectAssetItem>) => {
    setAssets(updateAssetInLibrary(id, patch));
  }, []);

  const handleDeleteAsset = useCallback((id: string) => {
    setAssets(deleteAssetFromLibrary(id));
  }, []);

  // Template loaders from Homepage & LeftSidebar
  const handleSelectWebsiteTemplate = useCallback(
    (template: WebsiteTemplate) => {
      const newProj = createProject<VFWebsiteProjectData>(
        template.title,
        'website',
        {
          html: template.html,
          css: template.css,
        },
        {
          templateId: template.id,
          summary: `${template.category} • Created from ${template.title} template`,
          thumbnailColor: template.previewColor,
        }
      );
      setActiveProjectIdState(newProj.id);
      setProjectName(newProj.name);
      setStudioMode('website');
      setUnifiedSurface('visual');
      loadDesign(template.html, template.css);
      setCurrentView('studio');
      showToast(`Created new project "${newProj.name}" from template`, 'success');
    },
    [loadDesign, showToast]
  );

  const handleSelectMobileTemplate = useCallback(
    (template: MobileTemplate) => {
      const newProj = createProject<VFMobileProjectData>(
        template.title,
        'mobile',
        {
          screens: template.screens,
          activeScreenId: template.screens[0]?.id,
        },
        {
          templateId: template.id,
          summary: `${template.category} • Created from ${template.title} template`,
          thumbnailColor: template.previewColor,
        }
      );
      setActiveProjectIdState(newProj.id);
      setProjectName(newProj.name);
      setStudioMode('mobile');
      mobileLoadScreens(template.screens);
      setCurrentView('studio');
      showToast(`Created new project "${newProj.name}" from template`, 'success');
    },
    [mobileLoadScreens, showToast]
  );

  // Template loaders from dedicated Templates Library Page
  const handleTemplatesPageSelectWebsite = useCallback(
    (template: WebsiteTemplate, customName: string) => {
      const finalName = customName.trim() || template.title;
      const newProj = createProject<VFWebsiteProjectData>(
        finalName,
        'website',
        {
          html: template.html,
          css: template.css,
        },
        {
          templateId: template.id,
          summary: `${template.category} • Created from ${template.title} template`,
          thumbnailColor: template.previewColor,
        }
      );
      setActiveProjectIdState(newProj.id);
      setProjectName(newProj.name);
      setStudioMode('website');
      setUnifiedSurface('visual');
      loadDesign(template.html, template.css);
      setCurrentView('studio');
      showToast(`Created project "${newProj.name}"`, 'success');
    },
    [loadDesign, showToast]
  );

  const handleTemplatesPageSelectMobile = useCallback(
    (template: MobileTemplate, customName: string) => {
      const finalName = customName.trim() || template.title;
      const newProj = createProject<VFMobileProjectData>(
        finalName,
        'mobile',
        {
          screens: template.screens,
          activeScreenId: template.screens[0]?.id,
        },
        {
          templateId: template.id,
          summary: `${template.category} • Created from ${template.title} template`,
          thumbnailColor: template.previewColor,
        }
      );
      setActiveProjectIdState(newProj.id);
      setProjectName(newProj.name);
      setStudioMode('mobile');
      mobileLoadScreens(template.screens);
      setCurrentView('studio');
      showToast(`Created project "${newProj.name}"`, 'success');
    },
    [mobileLoadScreens, showToast]
  );

  const handleCreateMobileFromAI = useCallback(
    (payload: MobileGeneratedPayload) => {
      const newProj = createProject<VFMobileProjectData>(
        payload.title || 'AI Mobile App',
        'mobile',
        {
          screens: payload.screens,
          activeScreenId: payload.screens[0]?.id,
          initialScreenId: payload.screens[0]?.id,
          navigationPattern: payload.navigationPattern,
        },
        {
          summary: `${payload.screens.length} screens • Generated with Rebuild AI`,
          thumbnailColor: 'from-violet-600 to-purple-800',
        }
      );
      setActiveProjectIdState(newProj.id);
      setProjectName(newProj.name);
      setStudioMode('mobile');
      mobileLoadScreens(
        payload.screens,
        payload.screens[0]?.id,
        payload.screens[0]?.id,
        payload.navigationPattern
      );
      setCurrentView('studio');
      showToast(`"${newProj.name}" opened in Mobile Expo Studio`, 'success');
    },
    [mobileLoadScreens, showToast]
  );

  const handleNewBlankProject = useCallback(
    (mode: StudioMode) => {
      const defaultName =
        mode === 'website'
          ? 'Untitled Website'
          : mode === 'webapp'
          ? 'Untitled Web App'
          : 'Untitled Mobile App';
      const blankApp = mode === 'webapp' ? createDefaultWebAppData() : undefined;
      const newProj = createProject(
        defaultName,
        mode,
        mode === 'website'
          ? ({ html: '', css: '' } as VFWebsiteProjectData)
          : mode === 'webapp'
          ? (blankApp as VFWebAppProjectData)
          : ({ screens: [] } as VFMobileProjectData),
        {
          summary: `Blank ${mode === 'website' ? 'website' : mode === 'webapp' ? 'web application' : 'mobile app'} workspace`,
          thumbnailColor: mode === 'website' ? 'from-purple-600 to-indigo-700' : 'from-violet-600 to-purple-800',
        }
      );
      setActiveProjectIdState(newProj.id);
      setProjectName(newProj.name);
      setStudioMode(mode);
      if (mode === 'website') {
        setUnifiedSurface('visual');
        loadDesign('', '');
      } else if (mode === 'webapp' && blankApp) {
        setUnifiedSurface('visual');
        setWebAppData(blankApp);
        const visual = buildVisualFromWebAppSpec({
          title: defaultName,
          slug: 'untitled-app',
          description: blankApp.description || '',
          architectureSummary: blankApp.architectureSummary || '',
          designSystem: blankApp.designSystem || DEFAULT_DESIGN_SYSTEM,
          routes: blankApp.routes,
          files: blankApp.files,
          backendBlueprint: blankApp.backendBlueprint,
        });
        loadMultiPageDesign(visual.pages, visual.css, visual.designSystem);
      } else {
        handleNewBlankScreen();
      }
      setCurrentView('studio');
      showToast(`Created blank ${mode} workspace`, 'info');
    },
    [loadDesign, loadMultiPageDesign, handleNewBlankScreen, showToast]
  );

  return (
    <div className="h-full w-full">
      {/* 1. Canva-Inspired Homepage View */}
      {currentView === 'home' && (
        <HomePage
          onOpenStudio={(mode) => {
            handleStudioModeChange(mode);
            setCurrentView('studio');
          }}
          onSelectWebsiteTemplate={handleSelectWebsiteTemplate}
          onSelectMobileTemplate={handleSelectMobileTemplate}
          onNewBlankProject={handleNewBlankProject}
          onOpenAIGenerator={handleOpenAIGenerator}
          onCreateWebsiteFromAI={handleApplyAIDesign}
          onCreateWebAppFromAI={handleCreateWebAppFromAI}
          onCreateMobileFromAI={handleCreateMobileFromAI}
          onOpenUrlImport={handleOpenUrlImport}
          onOpenTemplatesPage={() => setCurrentView('templates')}
          onOpenProjectsPage={() => setCurrentView('projects')}
          onOpenProjectById={handleOpenProjectById}
        />
      )}

      {/* 2. Full Templates Library View */}
      {currentView === 'templates' && (
        <TemplatesPage
          onSelectWebsiteTemplate={handleTemplatesPageSelectWebsite}
          onSelectMobileTemplate={handleTemplatesPageSelectMobile}
          onBackToHome={() => setCurrentView('home')}
          onOpenUrlImport={handleOpenUrlImport}
        />
      )}

      {/* 3. My Projects Management View */}
      {currentView === 'projects' && (
        <ProjectsPage
          onOpenProject={handleOpenProjectById}
          onNewBlankProject={handleNewBlankProject}
          onOpenAIGenerator={handleOpenAIGenerator}
          onExploreTemplates={() => setCurrentView('templates')}
          onBackToHome={() => setCurrentView('home')}
        />
      )}

      {/* 4. VisualForge Studio View (Always retained in DOM to preserve GrapesJS & Canvas state) */}
      <div
        className="vf-studio-chrome flex h-screen w-screen flex-col overflow-hidden bg-[var(--background)] text-[var(--text-primary)]"
        style={{ display: currentView === 'studio' ? 'flex' : 'none' }}
      >
        {/* Top Application Toolbar */}
        <Toolbar
          projectName={projectName}
          onProjectNameChange={handleProjectNameChange}
          studioMode={studioMode}
          onStudioModeChange={handleStudioModeChange}
          unifiedSurface={unifiedSurface}
          onUnifiedSurfaceChange={handleUnifiedSurfaceChange}
          onUndo={studioMode === 'mobile' ? mobileUndo : grapesUndo}
          onRedo={studioMode === 'mobile' ? mobileRedo : grapesRedo}
          canUndo={studioMode === 'mobile' ? mobileCanUndo : undefined}
          canRedo={studioMode === 'mobile' ? mobileCanRedo : undefined}
          currentDevice={currentDevice}
          onSetDevice={setDevice}
          canvasZoom={canvasZoom}
          onChangeCanvasZoom={setCanvasZoom}
          onSave={handleSave}
          saveStatus={studioMode !== 'mobile' ? websiteSaveStatus : 'saved'}
          onPreview={handleOpenPreview}
          onExport={handleExport}
          onPublish={handleOpenPublish}
          onOpenAIGenerator={handleOpenAIGenerator}
          onOpenUrlImport={() => handleOpenUrlImport()}
          isExporting={false}
          onToggleLeftSidebar={handleToggleLeftSidebar}
          onToggleRightSidebar={handleToggleRightSidebar}
          isLeftSidebarOpen={typeof window !== 'undefined' && window.innerWidth < 1024 ? mobileDrawer === 'left' : desktopLeftOpen}
          isRightSidebarOpen={typeof window !== 'undefined' && window.innerWidth < 1024 ? mobileDrawer === 'right' : desktopRightOpen}
          onNewBlankScreen={handleNewBlankScreen}
          onResetToTemplate={handleResetToTemplate}
          onClearWebsiteCanvas={handleClearWebsiteCanvas}
          onResetToStarterWebsite={handleResetToStarterWebsite}
          onNavigateHome={() => {
            setMobileDrawer('none');
            setCurrentView('home');
          }}
          pages={grapesPages}
          activePageId={grapesActivePageId}
          onSelectPage={grapesSelectPage}
          onOpenAddPageModal={() => setIsToolbarAddPageModalOpen(true)}
          mobileScreens={mobileScreens}
          mobileActiveScreenId={mobileActiveScreenId}
          onSwitchMobileScreen={mobileSwitchScreen}
        />

        {/* Responsive Drawer Backdrop on Tablet/Mobile (<1024px) */}
        {mobileDrawer !== 'none' && (
          <div
            className="fixed inset-x-0 bottom-0 top-[85px] z-30 bg-black/45 lg:hidden"
            onClick={() => setMobileDrawer('none')}
          />
        )}

        {/* ONE UNIFIED STUDIO SHELL (Visual Editor + Code & Runtime + Backend) */}
        <div
          className="relative flex flex-1 overflow-hidden"
          style={{ display: studioMode !== 'mobile' ? 'flex' : 'none' }}
        >
          <div
            className={`${
              mobileDrawer === 'left'
                ? 'fixed bottom-0 top-[85px] left-0 z-40 flex h-[calc(100vh-85px)] shadow-2xl'
                : 'hidden'
            } ${
              desktopLeftOpen
                ? 'lg:relative lg:inset-auto lg:z-auto lg:flex lg:h-full lg:shadow-none'
                : 'lg:hidden'
            }`}
          >
            <LeftSidebar
              activeTabOverride={leftSidebarTab}
              onTabChange={setLeftSidebarTab}
              aiRequestedScope={aiRequestedScope}
              projectId={effectiveBackendProjectId}
              projectName={projectName}
              blockContainerId={BLOCK_CONTAINER_ID}
              layerContainerId={LAYER_CONTAINER_ID}
              onLoadWebsiteTemplate={handleSelectWebsiteTemplate}
              onOpenUrlImport={() => handleOpenUrlImport()}
              onInsertHtml={websiteInsertHtml}
              pages={grapesPages}
              activePageId={grapesActivePageId}
              onAddPage={grapesAddPage}
              onSelectPage={grapesSelectPage}
              onRenamePage={grapesRenamePage}
              onUpdatePageSlug={grapesUpdatePageSlug}
              onReorderPage={grapesReorderPage}
              onDuplicatePage={grapesDuplicatePage}
              onDeletePage={grapesDeletePage}
              designSystem={grapesDesignSystem}
              hasPreviousDesignSystem={Boolean(grapesPreviousDesignSystem)}
              onChangeDesignSystem={grapesApplyDesignSystem}
              onResetPreviousDesignSystem={grapesResetPreviousDesignSystem}
              selectedInfo={websiteSelectedInfo}
              reusableComponents={reusableComponents}
              onSaveSelectedComponent={handleSaveSelectedReusable}
              onInsertReusableComponent={grapesInsertReusableComponent}
              onUpdateReusableComponent={handleUpdateReusable}
              onSyncReusableInstances={grapesSyncReusableInstances}
              onDeleteReusableComponent={handleDeleteReusable}
              assets={assets}
              onAddAsset={handleAddAsset}
              onUpdateAsset={handleUpdateAsset}
              onDeleteAsset={handleDeleteAsset}
              onReplaceSelectedImage={grapesReplaceSelectedImage}
              getSelectedHtml={grapesGetSelectedHtml}
              getCanvasSummary={grapesGetCanvasSummary}
              onReplaceSelectedHtml={grapesReplaceSelectedHtml}
              onUndoLastCanvasEdit={grapesUndo}
              appFiles={webAppData.files}
              appRoutes={syncedAppRoutes}
              activeFilePath={webAppData.activeFilePath}
              onSelectCodeFile={handleSelectCodeFile}
              onAddCodeFile={handleAddCodeFile}
              onDeleteCodeFile={handleDeleteCodeFile}
              onToggleRouteAuth={handleToggleRouteAuth}
              backendState={backendState}
              compileDiagnostics={webAppCompileDiags}
              runtimeError={webAppRuntimeErr}
              onApplyCodeUpdate={handleApplyCodeUpdate}
              onApplyBackendBlueprint={handleApplyBackendBlueprint}
            />
          </div>

          {/* Center Surface 1: Visual Drag-and-Drop Canvas (retained in DOM) */}
          <div
            className="flex-1 min-w-0 min-h-0 flex"
            style={{ display: unifiedSurface === 'visual' ? 'flex' : 'none' }}
          >
            <EditorCanvas canvasId={CANVAS_ID} isEmpty={websiteIsCanvasEmpty} />
          </div>

          {/* Center Surface 2: Code & Live React 19 Runtime */}
          {unifiedSurface === 'runtime' && (
            <div className="flex-1 min-w-0 min-h-0 flex">
              <WebAppStudio
                projectId={effectiveBackendProjectId}
                projectName={projectName}
                appData={webAppData}
                onChangeAppData={setWebAppData}
                backendState={backendState}
                onOpenBackendStudio={() => handleUnifiedSurfaceChange('backend')}
                onProvisionSuggestedBackend={handleProvisionSuggestedBackend}
                onCompiledHtmlChange={setCompiledWebAppHtml}
                onDiagnosticsChange={(diags, runtimeErr) => {
                  setWebAppCompileDiags(diags);
                  setWebAppRuntimeErr(runtimeErr);
                }}
                onOpenAIDebug={() => handleOpenUnifiedAI('code')}
                onSyncToVisualCanvas={handleSyncToVisualCanvas}
                showLeftSidebar={false}
                showRightSidebar={false}
              />
            </div>
          )}

          {/* Center Surface 3: Integrated Project Backend Studio */}
          {unifiedSurface === 'backend' && (
            <div className="flex-1 min-w-0 min-h-0 flex">
              <BackendStudio
                projectId={effectiveBackendProjectId}
                projectName={projectName}
                state={backendState}
                onStateChange={setBackendState}
                onRefreshState={() => refreshBackendState()}
              />
            </div>
          )}

          <div
            className={`${
              mobileDrawer === 'right'
                ? 'fixed bottom-0 top-[85px] right-0 z-40 flex h-[calc(100vh-85px)] shadow-2xl'
                : 'hidden'
            } ${
              desktopRightOpen
                ? 'lg:relative lg:inset-auto lg:z-auto lg:flex lg:h-full lg:shadow-none'
                : 'lg:hidden'
            }`}
          >
            <RightSidebar
              styleContainerId={STYLE_CONTAINER_ID}
              traitContainerId={TRAIT_CONTAINER_ID}
              selectedInfo={websiteSelectedInfo}
              pages={grapesPages}
              onUpdateStyle={websiteUpdateSelectedStyle}
              onUpdateAttributes={websiteUpdateSelectedAttributes}
              onUpdateContent={websiteUpdateSelectedContent}
              onDelete={websiteDeleteSelected}
              onDuplicate={websiteDuplicateSelected}
              onSelectParent={websiteSelectParent}
              onDetachReusable={grapesDetachReusableInstance}
              onOpenUnifiedAI={() => handleOpenUnifiedAI('element')}
              projectName={projectName}
              backendState={backendState}
              routesCount={syncedAppRoutes.length}
              filesCount={webAppData.files.length}
              compileDiagnostics={webAppCompileDiags}
              onOpenBackendSurface={() => handleUnifiedSurfaceChange('backend')}
              onProvisionBackend={handleProvisionSuggestedBackend}
              hasBackendBlueprint={Boolean(webAppData.backendBlueprint)}
            />
          </div>
        </div>

        {/* Mobile App Studio Mode (Preserved in DOM to retain Mobile canvas state) */}
        <div
          className="relative flex flex-1 overflow-hidden"
          style={{ display: studioMode === 'mobile' ? 'flex' : 'none' }}
        >
          <div
            className={`${
              mobileDrawer === 'left'
                ? 'fixed bottom-0 top-[85px] left-0 z-40 flex h-[calc(100vh-85px)] shadow-2xl'
                : 'hidden'
            } ${
              desktopLeftOpen
                ? 'lg:relative lg:inset-auto lg:z-auto lg:flex lg:h-full lg:shadow-none'
                : 'lg:hidden'
            }`}
          >
            <MobileLeftSidebar
              elements={mobileElements}
              selectedId={mobileSelectedId}
              onSelectElement={mobileSelectElement}
              onAddElement={mobileAddElement}
              onRemoveElement={mobileRemoveElement}
              onDuplicateElement={mobileDuplicateElement}
              onMoveElementByDelta={mobileMoveElementByDelta}
              onNewBlankScreen={handleNewBlankScreen}
              onResetToTemplate={handleResetToTemplate}
              screens={mobileScreens}
              activeScreenId={mobileActiveScreenId}
              initialScreenId={mobileInitialScreenId}
              navigationPattern={mobileNavigationPattern}
              onSwitchScreen={mobileSwitchScreen}
              onAddScreen={(name, elements) => mobileAddScreen(name, elements)}
              onDuplicateScreen={mobileDuplicateScreen}
              onRemoveScreen={mobileRemoveScreen}
              onRenameScreen={mobileRenameScreen}
              onReorderScreen={mobileReorderScreens}
              onSetInitialScreen={mobileSetInitialScreen}
              onChangeNavigationPattern={mobileSetNavigationPattern}
              activeScreenBackgroundColor={mobileActiveScreen?.backgroundColor}
              onUpdateScreenBackground={mobileUpdateScreenBackground}
            />
          </div>
          <MobileCanvas
            elements={mobileElements}
            selectedId={mobileSelectedId}
            onSelect={mobileSelectElement}
            onAddElement={mobileAddElement}
            onRemoveElement={mobileRemoveElement}
            onDuplicateElement={mobileDuplicateElement}
            onMoveElementByDelta={mobileMoveElementByDelta}
            screens={mobileScreens}
            activeScreenId={mobileActiveScreenId}
            onSwitchScreen={mobileSwitchScreen}
            onAddScreen={mobileAddScreen}
            onNavigate={mobileSwitchScreen}
            backgroundColor={mobileActiveScreen?.backgroundColor}
          />
          <div
            className={`${
              mobileDrawer === 'right'
                ? 'fixed bottom-0 top-[85px] right-0 z-40 flex h-[calc(100vh-85px)] shadow-2xl'
                : 'hidden'
            } ${
              desktopRightOpen
                ? 'lg:relative lg:inset-auto lg:z-auto lg:flex lg:h-full lg:shadow-none'
                : 'lg:hidden'
            }`}
          >
            <MobileRightSidebar
              selectedElement={mobileSelectedElement}
              onUpdateProperties={mobileUpdateProperties}
              onUpdateStyles={mobileUpdateStyles}
              onDuplicateElement={mobileDuplicateElement}
              onRemoveElement={mobileRemoveElement}
              screens={mobileScreens}
            />
          </div>
        </div>
      </div>

      {/* Standalone Website Preview Modal */}
      <PreviewModal
        isOpen={isWebsitePreviewOpen}
        onClose={() => setIsWebsitePreviewOpen(false)}
        html={previewData.html}
        css={previewData.css}
        projectName={projectName}
        designSystem={grapesDesignSystem}
      />

      {/* Standalone Mobile App Preview Modal */}
      <MobilePreviewModal
        isOpen={isMobilePreviewOpen}
        onClose={() => setIsMobilePreviewOpen(false)}
        project={{ ...mobileProject, name: projectName }}
        initialScreenId={mobileActiveScreenId}
        projectName={projectName}
      />

      {/* Standalone Mobile App Code Generator Modal */}
      <GenerateAppModal
        isOpen={isGenerateAppOpen}
        onClose={() => setIsGenerateAppOpen(false)}
        project={{ ...mobileProject, name: projectName }}
        onOpenSimulatedPreview={() => setIsMobilePreviewOpen(true)}
      />

      {/* Website Production Export Engine Modal (Phase 3.9) */}
      <WebsiteExportModal
        isOpen={isWebsiteExportOpen}
        onClose={() => setIsWebsiteExportOpen(false)}
        onOpenPublish={() => setIsPublishModalOpen(true)}
        projectName={projectName}
        html={websiteExportSnapshot.html}
        css={websiteExportSnapshot.css}
        js={websiteExportSnapshot.js}
        pages={websiteExportSnapshot.pages}
        designSystem={grapesDesignSystem}
        reusableComponents={reusableComponents}
        assets={assets}
        aiPlan={activeAiPlan}
        projectDataJson={websiteExportSnapshot.projectDataJson}
      />

      {/* Full-Stack Web App Export Modal */}
      <WebAppExportModal
        isOpen={isWebAppExportOpen}
        onClose={() => setIsWebAppExportOpen(false)}
        onOpenPublish={() => {
          setIsWebAppExportOpen(false);
          handleOpenPublish();
        }}
        projectName={projectName}
        appData={webAppData}
        backendState={backendState}
      />

      {/* Website Publishing & Deployment Modal (Phase 4.0) */}
      <PublishModal
        isOpen={isPublishModalOpen}
        onClose={() => setIsPublishModalOpen(false)}
        projectId={activeProjectId || 'default-website-project'}
        projectName={projectName}
        html={websiteExportSnapshot.html}
        css={websiteExportSnapshot.css}
        js={websiteExportSnapshot.js}
        pages={websiteExportSnapshot.pages}
        designSystem={grapesDesignSystem}
        reusableComponents={reusableComponents}
        assets={assets}
      />

      {/* AI Website Generator Modal */}
      <AIGeneratorModal
        isOpen={isAIGeneratorOpen}
        onClose={handleCloseAIGenerator}
        activeDesignSystem={grapesDesignSystem}
        hasActiveProjectInStudio={currentView === 'studio' && !websiteIsCanvasEmpty}
        onApplyDesign={handleApplyAIDesign}
      />

      {/* URL-to-Website Import Modal */}
      <UrlImportModal
        key={isUrlImportOpen ? `url-${urlImportInitialUrl}` : 'url-closed'}
        isOpen={isUrlImportOpen}
        initialUrl={urlImportInitialUrl}
        onClose={() => setIsUrlImportOpen(false)}
        onOpenInStudio={handleOpenImportedWebsite}
      />

      {/* Toolbar Add Page Modal */}
      <AddPageModal
        isOpen={isToolbarAddPageModalOpen}
        onClose={() => setIsToolbarAddPageModalOpen(false)}
        onAddPage={grapesAddPage}
        existingPageNames={grapesPages.map((p) => p.name)}
      />

      {/* User notifications toast */}
      <Toast
        message={toast.message}
        type={toast.type}
        visible={toast.visible}
        onClose={hideToast}
      />
    </div>
  );
}
