import { useEffect, useRef, useState, useCallback } from 'react';
import grapesjs, { type Editor } from 'grapesjs';
import { blocks, styleSectors } from './config';
import { sampleHtml, sampleCss } from './sampleTemplate';
import { PAGE_LAYOUTS } from './pageLayouts';
import { loadProject, saveProject } from '../utils/storage';
import { VF_3D_CSS, VF_3D_RUNTIME_SCRIPT, THREE_D_BLOCKS } from './three/three3dEngine.ts';
import { importTemplateIntoGrapes, prepareTemplateForImport } from './templateImporter';
import type { ProjectDesignSystem, ReusableComponentItem } from '../types/designSystem';
import { DEFAULT_DESIGN_SYSTEM } from '../data/themePresets';
import { compileDesignSystemCss } from '../utils/designSystemCss';
import { buildGoogleFontsHref } from '../data/fontCatalog';

interface UseGrapesEditorOptions {
  canvasId: string;
  blockContainerId: string;
  styleContainerId: string;
  traitContainerId: string;
  layerContainerId?: string;
}

export interface VFPageInfo {
  id: string;
  name: string;
  slug: string;
  isMain: boolean;
}

export interface SelectedComponentInfo {
  id: string;
  tagName: string;
  type: string;
  name: string;
  content: string;
  attributes: Record<string, string>;
  style: Record<string, string>;
  hasParent: boolean;
  is3D?: boolean;
  threeDType?: string;
  reusableComponentId?: string;
  imageSrc?: string;
}

export interface EditorAPI {
  editor: Editor | null;
  undo: () => void;
  redo: () => void;
  setDevice: (device: 'Desktop' | 'Laptop' | 'Tablet' | 'Mobile') => void;
  save: () => void;
  loadDesign: (html: string, css: string) => void;
  loadMultiPageDesign: (
    pageItems: Array<{ name: string; html: string }>,
    css: string,
    nextDesignSystem?: ProjectDesignSystem
  ) => void;
  loadProjectData: (data: Record<string, unknown>) => boolean;
  getProjectData: () => Record<string, unknown> | null;
  getHtml: () => string;
  getCss: () => string;
  getJs: () => string;
  currentDevice: string;
  canvasZoom: number;
  setCanvasZoom: (zoom: number) => void;
  saveStatus: 'saved' | 'unsaved';
  isCanvasEmpty: boolean;
  selectedComponent: any | null;
  selectedInfo: SelectedComponentInfo | null;
  deleteSelected: () => void;
  duplicateSelected: () => void;
  selectParent: () => void;
  insertHtml: (html: string) => void;
  getSelectedHtml: () => string;
  replaceSelectedWithHtml: (newHtml: string) => boolean;
  getCanvasSummary: () => { pageNames: string[]; currentHtmlSnippet: string; sectionCount: number };
  updateSelectedStyle: (style: Record<string, string>) => void;
  updateSelectedAttributes: (attrs: Record<string, string>) => void;
  updateSelectedContent: (content: string) => void;
  clearCanvas: () => void;
  resetToStarter: () => void;
  // Design System state & actions
  designSystem: ProjectDesignSystem;
  previousDesignSystem: ProjectDesignSystem | null;
  applyDesignSystem: (next: ProjectDesignSystem, recordPrevious?: boolean) => void;
  resetPreviousDesignSystem: () => boolean;
  // Reusable Components actions
  saveSelectedAsReusable: () => { name: string; tagName: string; html: string; css: string } | null;
  insertReusableComponent: (item: ReusableComponentItem, linked?: boolean) => void;
  syncReusableComponentInstances: (componentId: string, newHtml: string) => number;
  detachSelectedReusableInstance: () => boolean;
  // Asset replacement on canvas
  replaceSelectedImageAsset: (url: string, alt?: string) => boolean;
  // Multi-page management
  pages: VFPageInfo[];
  activePageId: string;
  activePageName: string;
  addPage: (name: string, layout: 'general' | 'about' | 'contact' | 'blank') => void;
  selectPage: (pageId: string) => void;
  renamePage: (pageId: string, name: string) => void;
  updatePageSlug: (pageId: string, slug: string) => void;
  reorderPage: (pageId: string, direction: 'up' | 'down') => void;
  duplicatePage: (pageId: string) => void;
  deletePage: (pageId: string) => void;
  getAllPagesHtml: () => { id: string; name: string; html: string }[];
}

// Use zero-specificity :where() so base defaults never override imported template colors or typography
const BASE_CANVAS_CSS = `
  :where(*, *::before, *::after) { box-sizing: border-box; }
  :where(html, body) {
    margin: 0;
    padding: 0;
    background-color: #FFFFFF;
    color: #18181B;
    font-family: 'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    line-height: 1.6;
    -webkit-font-smoothing: antialiased;
  }
  :where(h1, h2, h3, h4, h5, h6) {
    font-family: inherit;
    color: inherit;
  }
  :where(a) {
    color: inherit;
  }
`;

/** Wraps/tags the first root element inside an HTML fragment with data-vf-component-id. */
export function tagRootElementWithComponentId(html: string, componentId: string): string {
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(`<body>${html}</body>`, 'text/html');
    const firstEl = doc.body.firstElementChild;
    if (firstEl) {
      firstEl.setAttribute('data-vf-component-id', componentId);
      firstEl.removeAttribute('data-vf-detached');
      return firstEl.outerHTML;
    }
  } catch {
    // Fallback wrapper
  }
  return `<div data-vf-component-id="${componentId}">${html}</div>`;
}

// Helper to inject base reset, external stylesheets, Design System tokens, fonts, and 3D runtime
function ensureCanvasRuntime(
  editor: Editor | null,
  externalStylesheets: string[] = [],
  designSystem?: ProjectDesignSystem | null
): void {
  if (!editor) return;
  try {
    const doc = editor.Canvas.getDocument();
    if (!doc || !doc.head) return;

    if (!doc.getElementById('vf-base-styles')) {
      const styleEl = doc.createElement('style');
      styleEl.id = 'vf-base-styles';
      styleEl.innerHTML = BASE_CANVAS_CSS;
      doc.head.appendChild(styleEl);
    }

    if (designSystem) {
      const fontHref = buildGoogleFontsHref(
        designSystem.typography.headingFont,
        designSystem.typography.bodyFont
      );
      let fontLink = doc.getElementById('vf-design-fonts') as HTMLLinkElement | null;
      if (!fontLink) {
        fontLink = doc.createElement('link');
        fontLink.id = 'vf-design-fonts';
        fontLink.rel = 'stylesheet';
        doc.head.appendChild(fontLink);
      }
      if (fontLink.href !== fontHref) {
        fontLink.href = fontHref;
      }

      let dsStyle = doc.getElementById('vf-design-tokens') as HTMLStyleElement | null;
      if (!dsStyle) {
        dsStyle = doc.createElement('style');
        dsStyle.id = 'vf-design-tokens';
        doc.head.appendChild(dsStyle);
      }
      dsStyle.innerHTML = compileDesignSystemCss(designSystem);
    }

    if (!doc.getElementById('vf-3d-styles')) {
      const style3d = doc.createElement('style');
      style3d.id = 'vf-3d-styles';
      style3d.innerHTML = VF_3D_CSS;
      doc.head.appendChild(style3d);
    }

    for (const href of externalStylesheets) {
      const existing = Array.from(doc.querySelectorAll('link[rel="stylesheet"]')).some(
        (lnk) => lnk.getAttribute('href') === href
      );
      if (!existing) {
        const linkEl = doc.createElement('link');
        linkEl.rel = 'stylesheet';
        linkEl.href = href;
        doc.head.appendChild(linkEl);
      }
    }

    if (!doc.getElementById('vf-3d-runtime')) {
      const script3d = doc.createElement('script');
      script3d.id = 'vf-3d-runtime';
      script3d.innerHTML = VF_3D_RUNTIME_SCRIPT;
      doc.head.appendChild(script3d);
    }

    try {
      (doc.defaultView as { __vfInit3D?: () => void } | null)?.__vfInit3D?.();
    } catch {
      // Ignore iframe window sandbox quirks
    }
  } catch {
    // Ignore iframe access quirks
  }
}

function mapPagesToInfo(allPages: any[], main: any): VFPageInfo[] {
  return allPages.map((p: any, idx: number) => {
    const pName = (p.get ? p.get('name') : p.name) || 'Page';
    const isMain = p === main || (p.getId && main && p.getId() === main.getId());
    const rawSlug = p.get ? p.get('slug') : p.slug;
    const fallbackSlug =
      idx === 0 || isMain
        ? 'index.html'
        : `${pName.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || `page-${idx + 1}`}.html`;
    return {
      id: String(p.getId ? p.getId() : p.id),
      name: pName,
      slug: rawSlug || fallbackSlug,
      isMain,
    };
  });
}

export function useGrapesEditor(opts: UseGrapesEditorOptions): EditorAPI {
  const editorRef = useRef<Editor | null>(null);
  const [currentDevice, setCurrentDevice] = useState('Desktop');
  const [canvasZoom, setCanvasZoomState] = useState(100);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'unsaved'>('saved');
  const [designSystem, setDesignSystem] = useState<ProjectDesignSystem>(DEFAULT_DESIGN_SYSTEM);
  const [previousDesignSystem, setPreviousDesignSystem] = useState<ProjectDesignSystem | null>(null);
  const designSystemRef = useRef<ProjectDesignSystem>(DEFAULT_DESIGN_SYSTEM);
  const [isCanvasEmpty, setIsCanvasEmpty] = useState(false);
  const [selectedComponent, setSelectedComponent] = useState<any | null>(null);
  const [selectedInfo, setSelectedInfo] = useState<SelectedComponentInfo | null>(null);

  // Multi-page management state
  const [pages, setPages] = useState<VFPageInfo[]>([]);
  const [activePageId, setActivePageId] = useState<string>('');

  // Helper to extract clean component info for inspector
  const extractComponentInfo = useCallback((comp: any): SelectedComponentInfo | null => {
    if (!comp) return null;
    try {
      const tagName = (comp.get('tagName') || comp.get('type') || 'div').toLowerCase();
      const type = comp.get('type') || tagName;
      const id = comp.getId ? comp.getId() : comp.get('id') || 'el';
      let content = typeof comp.get('content') === 'string' ? comp.get('content') : '';
      if (!content) {
        const childModels = comp.components ? comp.components()?.models || [] : [];
        if (
          childModels.length > 0 &&
          childModels.every((c: any) => (c.get?.('type') || '') === 'textnode')
        ) {
          content = childModels.map((c: any) => String(c.get?.('content') || '')).join('');
        } else if (
          ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'span', 'a', 'button', 'label', 'li'].includes(
            tagName
          )
        ) {
          const domText = comp.view?.el?.textContent;
          if (typeof domText === 'string' && domText.trim()) {
            content = domText.trim();
          }
        }
      }
      const attributes = comp.getAttributes ? comp.getAttributes() : {};
      const style = comp.getStyle ? comp.getStyle() : {};
      const parent = comp.parent ? comp.parent() : null;

      // Clean readable display name
      let name = tagName.toUpperCase();
      if (tagName.startsWith('h') && tagName.length === 2) name = `Heading (${tagName.toUpperCase()})`;
      else if (tagName === 'p') name = 'Paragraph Text';
      else if (tagName === 'a') name = 'Link / Button';
      else if (tagName === 'img') name = 'Image';
      else if (tagName === 'div') name = 'Container';
      else if (tagName === 'section') name = 'Section';
      else if (tagName === 'iframe') name = 'Embed / Video';

      // 3D Object Detection
      const classStr = String(attributes.class || '');
      const has3DAttrs = !!(
        attributes['data-vf-3d'] ||
        attributes['data-vf-mesh'] ||
        attributes['data-vf-motion'] ||
        classStr.includes('vf-3d-') ||
        classStr.includes('vf-cube-') ||
        classStr.includes('vf-sphere-') ||
        classStr.includes('vf-gem-') ||
        classStr.includes('vf-tilt-')
      );

      let threeDType = attributes['data-vf-3d'] || attributes['data-vf-mesh'] || '';
      if (!threeDType && classStr.includes('vf-cube')) threeDType = 'cube';
      if (!threeDType && classStr.includes('vf-sphere')) threeDType = 'sphere';
      if (!threeDType && classStr.includes('vf-gem')) threeDType = 'gem';
      if (!threeDType && classStr.includes('vf-3d-tilt-card')) threeDType = 'card';
      if (!threeDType && classStr.includes('vf-3d-canvas')) threeDType = 'canvas';

      if (has3DAttrs) {
        name = `3D ${threeDType ? threeDType.toUpperCase() : 'OBJECT'}`;
      }

      return {
        id,
        tagName,
        type,
        name,
        content: typeof content === 'string' ? content : '',
        attributes: attributes || {},
        style: style || {},
        hasParent: !!parent && parent.get('tagName') !== 'body',
        is3D: has3DAttrs,
        threeDType: threeDType || undefined,
        reusableComponentId: attributes?.['data-vf-component-id'] || undefined,
        imageSrc: tagName === 'img' ? attributes?.src || undefined : undefined,
      };
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    const container = document.getElementById(opts.canvasId);
    if (!container || editorRef.current) return;

    const saved = loadProject();

    const editor = grapesjs.init({
      container: `#${opts.canvasId}`,
      height: '100%',
      width: 'auto',
      fromElement: false,
      storageManager: false,
      // Panels: we render custom React panels so disable defaults
      panels: { defaults: [] },
      // Blocks: rendered into our left sidebar container
      blockManager: {
        appendTo: `#${opts.blockContainerId}`,
      },
      // Layer Manager: rendered into our left sidebar layers tab
      layerManager: opts.layerContainerId
        ? {
            appendTo: `#${opts.layerContainerId}`,
          }
        : undefined,
      // Style Manager: rendered into our right sidebar container
      styleManager: {
        appendTo: `#${opts.styleContainerId}`,
        sectors: styleSectors as any,
      },
      // Trait Manager: rendered into our right sidebar
      traitManager: {
        appendTo: `#${opts.traitContainerId}`,
      },
      // Canvas styling
      canvas: {
        styles: [
          'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&family=Playfair+Display:ital,wght@0,600;0,700;1,400&family=Montserrat:wght@400;600;700;800&family=Roboto:wght@400;500;700&display=swap',
          'data:text/css;charset=utf-8,' + encodeURIComponent(BASE_CANVAS_CSS),
        ],
      },
      // Device manager for responsive preview
      deviceManager: {
        devices: [
          { name: 'Desktop', width: '' },
          { name: 'Laptop', width: '1024px', widthMedia: '1200px' },
          { name: 'Tablet', width: '768px', widthMedia: '992px' },
          { name: 'Mobile', width: '375px', widthMedia: '480px' },
        ],
      },
    });

    const injectCanvasBaseStyles = () =>
      ensureCanvasRuntime(editor, [], designSystemRef.current);

    editor.on('load', injectCanvasBaseStyles);
    editor.on('canvas:load', injectCanvasBaseStyles);
    editor.on('page:select', () => {
      requestAnimationFrame(() =>
        ensureCanvasRuntime(editor, [], designSystemRef.current)
      );
    });

    // Register custom standard blocks
    const bm = editor.BlockManager;
    for (const block of blocks) {
      bm.add(block.id, {
        label: block.label,
        category: block.category,
        content: block.content as any,
        media: block.media,
      });
    }

    // Register 3D & Motion blocks
    for (const block of THREE_D_BLOCKS) {
      bm.add(block.id, {
        label: block.title,
        category: '3D & Motion',
        content: block.html,
      });
    }

    // Load saved project or sample template cleanly
    let loadedSaved = false;
    if (
      saved &&
      typeof saved === 'object' &&
      (!Array.isArray((saved as any).pages) || (saved as any).pages.length > 0)
    ) {
      try {
        editor.loadProjectData(saved);
        if (editor.Pages?.getAll()?.length && editor.getWrapper()) {
          const comps = editor.getComponents?.();
          setIsCanvasEmpty(!comps || comps.length === 0);
          loadedSaved = true;
        }
      } catch (err) {
        console.warn('Recovering from corrupted saved canvas snapshot:', err);
      }
    }
    if (!loadedSaved) {
      try {
        if (!editor.Pages?.getMain()) {
          editor.Pages?.add({ name: 'Home', component: '<div></div>' }, { select: true });
        }
        importTemplateIntoGrapes(editor, sampleHtml, sampleCss);
        setIsCanvasEmpty(false);
      } catch {
        setIsCanvasEmpty(true);
      }
    }

    // Canvas empty tracker (defensive against transient undefined wrapper during page resets)
    const updateCanvasEmptyState = () => {
      try {
        const comps = editor.getComponents?.();
        setIsCanvasEmpty(!comps || comps.length === 0);
      } catch {
        // Ignore transient state during clear/load cycles
      }
    };

    editor.on('component:add', updateCanvasEmptyState);
    editor.on('component:remove', updateCanvasEmptyState);

    // Selection listener
    editor.on('component:selected', (comp) => {
      setSelectedComponent(comp);
      setSelectedInfo(extractComponentInfo(comp));
    });

    editor.on('component:deselected', () => {
      setSelectedComponent(null);
      setSelectedInfo(null);
    });

    // Change listeners for save status & info synchronization
    editor.on('component:update', (comp) => {
      setSaveStatus('unsaved');
      if (comp && comp === editor.getSelected()) {
        setSelectedInfo(extractComponentInfo(comp));
      }
    });

    editor.on('component:styleUpdate', (comp) => {
      setSaveStatus('unsaved');
      if (comp && comp === editor.getSelected()) {
        setSelectedInfo(extractComponentInfo(comp));
      }
    });

    editor.on('change:changesCount', () => {
      setSaveStatus('unsaved');
      updateCanvasEmptyState();
    });

    // Multi-page synchronizer
    const syncPages = () => {
      try {
        if (!editor.Pages) return;
        const allPages = editor.Pages.getAll();
        const main = editor.Pages.getMain();
        const selected = editor.Pages.getSelected();

        if (main && !main.get('name')) {
          main.set('name', 'Home');
        }

        const pageList = mapPagesToInfo(allPages, main);

        setPages(pageList);
        if (selected) {
          setActivePageId(String(selected.getId ? selected.getId() : selected.id));
        } else if (main) {
          setActivePageId(String(main.getId ? main.getId() : main.id));
        }
      } catch (err) {
        console.error('Error synchronizing GrapesJS pages:', err);
      }
    };

    editor.on('page:add page:remove page:select page:update', syncPages);
    editor.on('load', syncPages);
    syncPages();

    editorRef.current = editor;

    return () => {
      editor.destroy();
      editorRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const undo = useCallback(() => {
    editorRef.current?.UndoManager.undo();
  }, []);

  const redo = useCallback(() => {
    editorRef.current?.UndoManager.redo();
  }, []);

  const setDevice = useCallback((device: 'Desktop' | 'Laptop' | 'Tablet' | 'Mobile') => {
    editorRef.current?.setDevice(device);
    setCurrentDevice(device);
  }, []);

  const setCanvasZoom = useCallback((zoom: number) => {
    const clamped = Math.max(50, Math.min(150, Math.round(zoom)));
    setCanvasZoomState(clamped);
    try {
      editorRef.current?.Canvas?.setZoom(clamped);
    } catch {
      // Ignore if canvas not initialized
    }
  }, []);

  const save = useCallback(() => {
    if (!editorRef.current) return;
    const data = editorRef.current.getProjectData();
    saveProject(data);
    setSaveStatus('saved');
  }, []);

  const scheduleRuntimeSync = useCallback((externalStylesheets: string[] = []) => {
    requestAnimationFrame(() =>
      ensureCanvasRuntime(editorRef.current, externalStylesheets, designSystemRef.current)
    );
    window.setTimeout(
      () => ensureCanvasRuntime(editorRef.current, externalStylesheets, designSystemRef.current),
      100
    );
  }, []);

  const applyDesignSystem = useCallback(
    (next: ProjectDesignSystem, recordPrevious: boolean = true) => {
      if (recordPrevious) {
        setPreviousDesignSystem(designSystemRef.current);
      }
      designSystemRef.current = next;
      setDesignSystem(next);
      setSaveStatus('unsaved');
      ensureCanvasRuntime(editorRef.current, [], next);
      window.setTimeout(() => ensureCanvasRuntime(editorRef.current, [], next), 80);
    },
    []
  );

  const resetPreviousDesignSystem = useCallback(() => {
    if (!previousDesignSystem) return false;
    const target = previousDesignSystem;
    setPreviousDesignSystem(designSystemRef.current);
    designSystemRef.current = target;
    setDesignSystem(target);
    setSaveStatus('unsaved');
    ensureCanvasRuntime(editorRef.current, [], target);
    return true;
  }, [previousDesignSystem]);

  const ensureEditorHealthy = useCallback((editor: Editor) => {
    try {
      if (!editor.Pages) return;
      const all = editor.Pages.getAll();
      if (!all || all.length === 0) {
        editor.Pages.add({ name: 'Home', component: '<div></div>' }, { select: true });
      }
      if (!editor.Pages.getSelected()) {
        const first = editor.Pages.getMain() || editor.Pages.getAll()[0];
        if (first) editor.Pages.select(first);
      }
    } catch {
      // Ignore recovery quirks
    }
  }, []);

  const loadMultiPageDesign = useCallback(
    (
      pageItems: Array<{ name: string; html: string }>,
      css: string,
      nextDesignSystem?: ProjectDesignSystem
    ) => {
      const editor = editorRef.current;
      if (!editor) return;

      if (nextDesignSystem) {
        designSystemRef.current = nextDesignSystem;
        setDesignSystem(nextDesignSystem);
      }

      const preparedCss = prepareTemplateForImport('', css).combinedCss;
      ensureEditorHealthy(editor);

      try {
        // Clear extra pages cleanly and keep/create a healthy main page
        let mainPage: any = editor.Pages.getMain() || editor.Pages.getAll()?.[0];
        const allExisting = [...(editor.Pages.getAll() || [])];
        allExisting.forEach((p: any) => {
          const pId = p?.getId ? p.getId() : p?.id;
          const mainId = mainPage?.getId ? mainPage.getId() : mainPage?.id;
          if (mainPage && pId !== mainId) {
            editor.Pages.remove(p);
          }
        });

        const safeItems = pageItems.length > 0 ? pageItems : [{ name: 'Home', html: '' }];
        mainPage = editor.Pages.getMain() || editor.Pages.getAll()?.[0];
        if (!mainPage) {
          mainPage = editor.Pages.add(
            { name: safeItems[0].name || 'Home', component: '<div></div>' },
            { select: true }
          );
        } else {
          mainPage.set('name', safeItems[0].name || 'Home');
          editor.Pages.select(mainPage);
        }

        const wrapper = editor.getWrapper();
        if (wrapper) {
          wrapper.setClass('');
          wrapper.setStyle({});
        }
        editor.setStyle('');
        const firstHtml = prepareTemplateForImport(safeItems[0].html, '').innerHtml;
        editor.setComponents(firstHtml || '<div></div>');

        for (let i = 1; i < safeItems.length; i++) {
          const pgHtml = prepareTemplateForImport(safeItems[i].html, '').innerHtml;
          editor.Pages.add({
            name: safeItems[i].name || `Page ${i + 1}`,
            component: pgHtml || '<div></div>',
          });
        }

        if (mainPage) {
          editor.Pages.select(mainPage);
        }
        if (preparedCss) {
          editor.addStyle(preparedCss);
        }
      } catch (err) {
        console.error('loadMultiPageDesign recovery:', err);
        importTemplateIntoGrapes(editor, pageItems[0]?.html || '', css);
      }

      editor.select(undefined as any);
      setSelectedComponent(null);
      setSelectedInfo(null);
      const comps = editor.getComponents?.();
      setIsCanvasEmpty(!comps || comps.length === 0);
      setSaveStatus('unsaved');
      try {
        const allPages = editor.Pages.getAll();
        const main = editor.Pages.getMain();
        const selected = editor.Pages.getSelected();
        setPages(mapPagesToInfo(allPages, main));
        if (selected) {
          setActivePageId(String(selected.getId ? selected.getId() : selected.id));
        }
      } catch {
        // Ignore page sync edge cases
      }
      scheduleRuntimeSync();
    },
    [ensureEditorHealthy, scheduleRuntimeSync]
  );

  const loadDesign = useCallback(
    (html: string, css: string) => {
      if (!editorRef.current) return;
      ensureEditorHealthy(editorRef.current);
      const report = importTemplateIntoGrapes(editorRef.current, html, css);
      editorRef.current.select(undefined as any);
      setSelectedComponent(null);
      setSelectedInfo(null);
      setIsCanvasEmpty(report.importedComponentCount === 0);
      setSaveStatus('unsaved');
      scheduleRuntimeSync(report.externalStylesheets);
    },
    [ensureEditorHealthy, scheduleRuntimeSync]
  );

  const loadProjectData = useCallback(
    (data: Record<string, unknown>): boolean => {
      const editor = editorRef.current;
      if (!editor || !data || typeof data !== 'object') return false;
      if (Array.isArray((data as any).pages) && (data as any).pages.length === 0) {
        return false;
      }
      try {
        editor.select(undefined as any);
        editor.loadProjectData(data);
        if (!editor.Pages?.getAll()?.length || !editor.getWrapper()) {
          ensureEditorHealthy(editor);
          return false;
        }
        setSelectedComponent(null);
        setSelectedInfo(null);
        const comps = editor.getComponents?.();
        setIsCanvasEmpty(!comps || comps.length === 0);
        setSaveStatus('saved');
        scheduleRuntimeSync();

        // Synchronize pages
        try {
          if (editor.Pages) {
            const allPages = editor.Pages.getAll();
            const main = editor.Pages.getMain();
            const selected = editor.Pages.getSelected();
            if (main && !main.get('name')) {
              main.set('name', 'Home');
            }
            setPages(mapPagesToInfo(allPages, main));
            if (selected) {
              setActivePageId(String(selected.getId ? selected.getId() : selected.id));
            } else if (main) {
              setActivePageId(String(main.getId ? main.getId() : main.id));
            }
          }
        } catch {
          // Ignore page sync quirks
        }
        return true;
      } catch (err) {
        console.error('Failed to load project data into GrapesJS:', err);
        ensureEditorHealthy(editor);
        return false;
      }
    },
    [ensureEditorHealthy, scheduleRuntimeSync]
  );

  const getProjectData = useCallback(() => {
    if (!editorRef.current) return null;
    return editorRef.current.getProjectData() as Record<string, unknown>;
  }, []);

  const getHtml = useCallback(() => {
    return editorRef.current?.getHtml() ?? '';
  }, []);

  const getCss = useCallback(() => {
    const rawCss = editorRef.current?.getCss() ?? '';
    const rawHtml = editorRef.current?.getHtml() ?? '';
    if (rawHtml.includes('vf-3d-') || rawHtml.includes('data-vf-3d') || rawHtml.includes('data-vf-mesh')) {
      if (!rawCss.includes('vf-3d-scene')) {
        return rawCss + '\n\n' + VF_3D_CSS;
      }
    }
    return rawCss;
  }, []);

  const getJs = useCallback(() => {
    const rawJs = editorRef.current?.getJs() ?? '';
    const rawHtml = editorRef.current?.getHtml() ?? '';
    if (rawHtml.includes('vf-3d-') || rawHtml.includes('data-vf-3d') || rawHtml.includes('data-vf-mesh') || rawHtml.includes('vf-tilt-')) {
      if (!rawJs.includes('initVisualForge3D')) {
        return (rawJs ? rawJs + '\n\n' : '') + VF_3D_RUNTIME_SCRIPT;
      }
    }
    return rawJs;
  }, []);

  // Contextual actions
  const deleteSelected = useCallback(() => {
    const selected = editorRef.current?.getSelected();
    if (selected) {
      selected.remove();
      setSelectedComponent(null);
      setSelectedInfo(null);
      setSaveStatus('unsaved');
      const comps = editorRef.current?.getComponents();
      setIsCanvasEmpty(!comps || comps.length === 0);
    }
  }, []);

  const duplicateSelected = useCallback(() => {
    const selected = editorRef.current?.getSelected();
    if (selected) {
      const clone = selected.clone();
      const parent = selected.parent();
      if (parent) {
        const index = selected.index();
        parent.append(clone, { at: index + 1 });
        editorRef.current?.select(clone);
        setSaveStatus('unsaved');
        setIsCanvasEmpty(false);
      }
    }
  }, []);

  const selectParent = useCallback(() => {
    const selected = editorRef.current?.getSelected();
    if (selected) {
      const parent = selected.parent();
      if (parent && parent.get('tagName') !== 'body') {
        editorRef.current?.select(parent);
      }
    }
  }, []);

  const insertHtml = useCallback(
    (html: string) => {
      const editor = editorRef.current;
      if (!editor) return;
      ensureEditorHealthy(editor);
      const added = editor.addComponents(html);
      const nextComp = Array.isArray(added) ? added[0] : added;
      if (nextComp) {
        editor.select(nextComp);
      }
      setIsCanvasEmpty(false);
      setSaveStatus('unsaved');
      scheduleRuntimeSync();
    },
    [ensureEditorHealthy, scheduleRuntimeSync]
  );

  const updateSelectedStyle = useCallback((style: Record<string, string>) => {
    const selected = editorRef.current?.getSelected();
    if (selected) {
      selected.addStyle(style);
      setSelectedInfo(extractComponentInfo(selected));
      setSaveStatus('unsaved');
    }
  }, [extractComponentInfo]);

  const updateSelectedAttributes = useCallback((attrs: Record<string, string>) => {
    const selected = editorRef.current?.getSelected();
    if (selected) {
      selected.addAttributes(attrs);
      setSelectedInfo(extractComponentInfo(selected));
      setSaveStatus('unsaved');
    }
  }, [extractComponentInfo]);

  const updateSelectedContent = useCallback((content: string) => {
    const selected = editorRef.current?.getSelected();
    if (selected) {
      const tag = String(selected.get?.('tagName') || '').toLowerCase();
      if (
        ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'span', 'a', 'button', 'label', 'li'].includes(
          tag
        )
      ) {
        selected.set('content', '');
        selected.components(content ? [{ type: 'textnode', content }] : []);
      } else {
        selected.set('content', content);
      }
      setSelectedInfo(extractComponentInfo(selected));
      setSaveStatus('unsaved');
    }
  }, [extractComponentInfo]);

  const clearCanvas = useCallback(() => {
    if (!editorRef.current) return;
    editorRef.current.setComponents('');
    editorRef.current.setStyle('');
    setSelectedComponent(null);
    setSelectedInfo(null);
    setIsCanvasEmpty(true);
    setSaveStatus('unsaved');
  }, []);

  const resetToStarter = useCallback(() => {
    if (!editorRef.current) return;
    importTemplateIntoGrapes(editorRef.current, sampleHtml, sampleCss);
    setSelectedComponent(null);
    setSelectedInfo(null);
    setIsCanvasEmpty(false);
    setSaveStatus('unsaved');
    scheduleRuntimeSync();
  }, [scheduleRuntimeSync]);

  // Multi-page management callbacks
  const addPage = useCallback(
    (name: string, layout: 'general' | 'about' | 'contact' | 'blank') => {
      if (!editorRef.current) return;
      const layoutConfig = PAGE_LAYOUTS.find((l) => l.id === layout) || PAGE_LAYOUTS[0];
      const newPage = editorRef.current.Pages.add({
        name: name.trim() || 'New Page',
        component: layoutConfig.html || '<div></div>',
        styles: layoutConfig.css || '',
      });
      if (newPage) {
        editorRef.current.Pages.select(newPage);
        setSaveStatus('unsaved');
        const comps = editorRef.current.getComponents();
        setIsCanvasEmpty(!comps || comps.length === 0);
      }
    },
    []
  );

  const selectPage = useCallback((pageId: string) => {
    if (!editorRef.current) return;
    editorRef.current.Pages.select(pageId);
    setSelectedComponent(null);
    setSelectedInfo(null);
    const comps = editorRef.current.getComponents();
    setIsCanvasEmpty(!comps || comps.length === 0);
  }, []);

  const syncPagesNow = useCallback(() => {
    const editor = editorRef.current;
    if (!editor?.Pages) return;
    const allPages = editor.Pages.getAll();
    const main = editor.Pages.getMain();
    setPages(mapPagesToInfo(allPages, main));
  }, []);

  const renamePage = useCallback((pageId: string, name: string) => {
    if (!editorRef.current) return;
    const page = editorRef.current.Pages.get(pageId);
    if (page) {
      page.set('name', name.trim());
      setSaveStatus('unsaved');
      syncPagesNow();
    }
  }, [syncPagesNow]);

  const updatePageSlug = useCallback((pageId: string, slug: string) => {
    if (!editorRef.current) return;
    const page = editorRef.current.Pages.get(pageId);
    if (page) {
      const clean = slug
        .trim()
        .toLowerCase()
        .replace(/^\/+/, '')
        .replace(/[^a-z0-9._-]+/g, '-');
      const finalSlug = clean ? (clean.endsWith('.html') ? clean : `${clean}.html`) : 'index.html';
      page.set('slug', finalSlug);
      setSaveStatus('unsaved');
      syncPagesNow();
    }
  }, [syncPagesNow]);

  const reorderPage = useCallback((pageId: string, direction: 'up' | 'down') => {
    const editor = editorRef.current;
    if (!editor?.Pages) return;
    const allPages = editor.Pages.getAll();
    const idx = allPages.findIndex((p: any) => String(p.getId ? p.getId() : p.id) === pageId);
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (idx < 0 || targetIdx < 0 || targetIdx >= allPages.length) return;
    const collection = (editor.Pages as any).getAll();
    if (Array.isArray(collection)) {
      const copy = [...allPages];
      const [moved] = copy.splice(idx, 1);
      copy.splice(targetIdx, 0, moved);
      const colModel = (moved as any).collection;
      if (colModel && typeof colModel.reset === 'function') {
        colModel.reset(copy);
        syncPagesNow();
        setSaveStatus('unsaved');
      }
    }
  }, [syncPagesNow]);

  const duplicatePage = useCallback((pageId: string) => {
    if (!editorRef.current) return;
    const page = editorRef.current.Pages.get(pageId);
    if (page) {
      const origName = page.get('name') || 'Page';
      const mainComp = page.getMainComponent();
      const html = mainComp ? mainComp.toHTML() : '';
      const newPage = editorRef.current.Pages.add({
        name: `${origName} (Copy)`,
        component: html,
      });
      if (newPage) {
        editorRef.current.Pages.select(newPage);
        setSaveStatus('unsaved');
      }
    }
  }, []);

  const deletePage = useCallback((pageId: string) => {
    if (!editorRef.current) return;
    const all = editorRef.current.Pages.getAll();
    if (all.length <= 1) return; // Guard: Cannot delete the only remaining page

    const page = editorRef.current.Pages.get(pageId);
    if (page) {
      editorRef.current.Pages.remove(page);
      setSaveStatus('unsaved');
    }
  }, []);

  const getAllPagesHtml = useCallback(() => {
    if (!editorRef.current) return [];
    const all = editorRef.current.Pages.getAll();
    return all.map((p: any) => {
      const mainComp = p.getMainComponent ? p.getMainComponent() : null;
      return {
        id: p.getId ? p.getId() : p.id,
        name: (p.get ? p.get('name') : p.name) || 'Page',
        html: mainComp ? mainComp.toHTML() : '',
      };
    });
  }, []);

  const getSelectedHtml = useCallback(() => {
    const selected = editorRef.current?.getSelected();
    return selected ? selected.toHTML() : '';
  }, []);

  const replaceSelectedWithHtml = useCallback(
    (newHtml: string): boolean => {
      const editor = editorRef.current;
      const selected = editor?.getSelected();
      if (!editor || !selected) return false;
      ensureEditorHealthy(editor);
      const parent = selected.parent();
      if (!parent) return false;

      const index = selected.index();
      const added = parent.append(newHtml, { at: index });
      selected.remove();

      const nextSelected = Array.isArray(added) ? added[0] : added;
      if (nextSelected) {
        editor.select(nextSelected);
        setSelectedComponent(nextSelected);
        setSelectedInfo(extractComponentInfo(nextSelected));
      } else {
        setSelectedComponent(null);
        setSelectedInfo(null);
      }

      setIsCanvasEmpty(false);
      setSaveStatus('unsaved');
      scheduleRuntimeSync();
      return true;
    },
    [ensureEditorHealthy, extractComponentInfo, scheduleRuntimeSync]
  );

  const getCanvasSummary = useCallback(() => {
    const editor = editorRef.current;
    const rawHtml = editor?.getHtml() || '';
    const comps = editor?.getComponents();
    return {
      pageNames: pages.map((p) => p.name),
      currentHtmlSnippet: rawHtml.slice(0, 6000),
      sectionCount: comps ? comps.length : 0,
    };
  }, [pages]);

  const saveSelectedAsReusable = useCallback(() => {
    const selected = editorRef.current?.getSelected();
    if (!selected) return null;
    const tagName = String(selected.get?.('tagName') || 'div');
    const name = String(selected.getName?.() || tagName || 'Component');
    const html = selected.toHTML?.() || '';
    return {
      name,
      tagName,
      html,
      css: '',
    };
  }, []);

  const insertReusableComponent = useCallback(
    (item: ReusableComponentItem, linked: boolean = true) => {
      const editor = editorRef.current;
      if (!editor) return;
      const markup = linked ? tagRootElementWithComponentId(item.html, item.id) : item.html;
      const added = editor.addComponents(markup);
      if (item.css && item.css.trim()) {
        editor.addStyle(item.css);
      }
      const nextComp = Array.isArray(added) ? added[0] : added;
      if (nextComp) {
        editor.select(nextComp);
      }
      setIsCanvasEmpty(false);
      setSaveStatus('unsaved');
      scheduleRuntimeSync();
    },
    [scheduleRuntimeSync]
  );

  const syncReusableComponentInstances = useCallback(
    (componentId: string, newHtml: string): number => {
      const editor = editorRef.current;
      if (!editor) return 0;

      const linkedMarkup = tagRootElementWithComponentId(newHtml, componentId);
      const originalPage = editor.Pages.getSelected();
      const allPages = editor.Pages.getAll();
      let updatedCount = 0;

      const collectMatches = (comp: any, acc: any[]) => {
        if (!comp) return;
        const attrs = comp.getAttributes ? comp.getAttributes() : {};
        if (attrs['data-vf-component-id'] === componentId && !attrs['data-vf-detached']) {
          acc.push(comp);
          return;
        }
        const children = comp.components ? comp.components() : null;
        if (children && children.each) {
          children.each((child: any) => collectMatches(child, acc));
        }
      };

      for (const page of allPages) {
        editor.Pages.select(page);
        const mainComp = page.getMainComponent ? page.getMainComponent() : editor.getWrapper();
        const matches: any[] = [];
        collectMatches(mainComp, matches);

        for (const match of matches) {
          const parent = match.parent?.();
          if (!parent) continue;
          const idx = match.index();
          parent.append(linkedMarkup, { at: idx });
          match.remove();
          updatedCount += 1;
        }
      }

      if (originalPage) {
        editor.Pages.select(originalPage);
      }
      if (updatedCount > 0) {
        setSaveStatus('unsaved');
        scheduleRuntimeSync();
      }
      return updatedCount;
    },
    [scheduleRuntimeSync]
  );

  const detachSelectedReusableInstance = useCallback((): boolean => {
    const selected = editorRef.current?.getSelected();
    if (!selected) return false;
    const attrs = { ...(selected.getAttributes ? selected.getAttributes() : {}) };
    delete attrs['data-vf-component-id'];
    attrs['data-vf-detached'] = 'true';
    selected.setAttributes(attrs);
    setSelectedInfo(extractComponentInfo(selected));
    setSaveStatus('unsaved');
    return true;
  }, [extractComponentInfo]);

  const replaceSelectedImageAsset = useCallback(
    (url: string, alt?: string): boolean => {
      const editor = editorRef.current;
      const selected = editor?.getSelected();
      if (!editor || !selected) return false;

      const tagName = String(selected.get?.('tagName') || '').toLowerCase();
      const applyToImageComp = (imgComp: any) => {
        imgComp.set('src', url);
        const nextAttrs: Record<string, string> = { src: url };
        if (alt !== undefined) nextAttrs.alt = alt;
        imgComp.addAttributes(nextAttrs);
      };

      if (tagName === 'img') {
        applyToImageComp(selected);
        setSelectedInfo(extractComponentInfo(selected));
        setSaveStatus('unsaved');
        return true;
      }

      const nestedImgs = selected.find ? selected.find('img') : [];
      if (nestedImgs && nestedImgs.length > 0) {
        applyToImageComp(nestedImgs[0]);
        setSelectedInfo(extractComponentInfo(selected));
        setSaveStatus('unsaved');
        return true;
      }

      const safeAlt = (alt || 'Visual asset').replace(/"/g, '&quot;');
      selected.append(
        `<img src="${url}" alt="${safeAlt}" style="max-width:100%;height:auto;border-radius:var(--vf-radius, 12px);display:block;" />`
      );
      setSelectedInfo(extractComponentInfo(selected));
      setSaveStatus('unsaved');
      return true;
    },
    [extractComponentInfo]
  );

  const activePageName = pages.find((p) => p.id === activePageId)?.name || 'Home';

  return {
    editor: editorRef.current,
    undo,
    redo,
    setDevice,
    save,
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
    saveStatus,
    isCanvasEmpty,
    selectedComponent,
    selectedInfo,
    deleteSelected,
    duplicateSelected,
    selectParent,
    insertHtml,
    getSelectedHtml,
    replaceSelectedWithHtml,
    getCanvasSummary,
    updateSelectedStyle,
    updateSelectedAttributes,
    updateSelectedContent,
    clearCanvas,
    resetToStarter,
    // Design System state & actions
    designSystem,
    previousDesignSystem,
    applyDesignSystem,
    resetPreviousDesignSystem,
    // Reusable Components actions
    saveSelectedAsReusable,
    insertReusableComponent,
    syncReusableComponentInstances,
    detachSelectedReusableInstance,
    // Asset replacement on canvas
    replaceSelectedImageAsset,
    // Multi-page management
    pages,
    activePageId,
    activePageName,
    addPage,
    selectPage,
    renamePage,
    updatePageSlug,
    reorderPage,
    duplicatePage,
    deletePage,
    getAllPagesHtml,
  };
}
