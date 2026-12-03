import { useState, useCallback, useEffect, useRef } from 'react';
import type {
  VFElement,
  VFScreen,
  MobileAppProject,
  MobileNavigationPattern,
  ComponentProperties,
  ComponentStyles,
} from '../types/componentModel';
import { initialMobileScreens } from './initialMobileElements';

const STORAGE_KEY = 'visualforge_mobile_project';

interface StoredMobileProject {
  name: string;
  screens?: VFScreen[];
  elements?: VFElement[]; // Legacy single-screen format
  activeScreenId?: string;
  initialScreenId?: string;
  navigationPattern?: MobileNavigationPattern;
  savedAt: string;
}

function isValidElement(el: unknown): el is VFElement {
  if (!el || typeof el !== 'object') return false;
  const candidate = el as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.type === 'string' &&
    typeof candidate.name === 'string' &&
    candidate.properties !== null &&
    typeof candidate.properties === 'object' &&
    candidate.styles !== null &&
    typeof candidate.styles === 'object'
  );
}

function validateAndSanitizeElements(rawElements: unknown): VFElement[] {
  if (!Array.isArray(rawElements)) return [];
  return rawElements.filter(isValidElement);
}

function loadInitialScreens(): { screens: VFScreen[]; activeId: string } {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as StoredMobileProject;

      // Modern format: screens array
      if (Array.isArray(parsed.screens) && parsed.screens.length > 0) {
        const validScreens: VFScreen[] = parsed.screens
          .filter((s) => s && typeof s.id === 'string' && typeof s.name === 'string')
          .map((s) => ({
            id: s.id,
            name: s.name,
            width: s.width || 390,
            height: s.height || 844,
            backgroundColor: s.backgroundColor || '#FFFFFF',
            elements: validateAndSanitizeElements(s.elements),
          }));

        if (validScreens.length > 0) {
          const activeId =
            parsed.activeScreenId && validScreens.some((s) => s.id === parsed.activeScreenId)
              ? parsed.activeScreenId
              : validScreens[0].id;
          return { screens: validScreens, activeId };
        }
      }

      // Legacy format: flat elements array
      if (Array.isArray(parsed.elements) && parsed.elements.length > 0) {
        const validElements = validateAndSanitizeElements(parsed.elements);
        if (validElements.length > 0) {
          const migratedScreen: VFScreen = {
            id: 'screen-home',
            name: 'Home',
            backgroundColor: '#FFFFFF',
            elements: validElements,
          };
          return { screens: [migratedScreen], activeId: migratedScreen.id };
        }
      }
    }
  } catch (e) {
    console.warn('Failed to parse saved mobile project:', e);
  }

  return {
    screens: initialMobileScreens,
    activeId: initialMobileScreens[0].id,
  };
}

function loadInitialMeta(): {
  initialScreenId: string;
  navigationPattern: MobileNavigationPattern;
} {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as StoredMobileProject;
      return {
        initialScreenId: parsed.initialScreenId || initialMobileScreens[0].id,
        navigationPattern:
          parsed.navigationPattern === 'bottom-tabs' ? 'bottom-tabs' : 'stack',
      };
    }
  } catch {
    // Fallback
  }
  return {
    initialScreenId: initialMobileScreens[0].id,
    navigationPattern: 'stack',
  };
}

export function useMobileProject() {
  const [screens, setScreens] = useState<VFScreen[]>(() => loadInitialScreens().screens);
  const [activeScreenId, setActiveScreenId] = useState<string>(() => loadInitialScreens().activeId);
  const [initialScreenId, setInitialScreenIdState] = useState<string>(
    () => loadInitialMeta().initialScreenId
  );
  const [navigationPattern, setNavigationPattern] = useState<MobileNavigationPattern>(
    () => loadInitialMeta().navigationPattern
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Undo / Redo history stacks (records entire screens array snapshots)
  const [history, setHistory] = useState<{
    past: VFScreen[][];
    future: VFScreen[][];
  }>({
    past: [],
    future: [],
  });

  const screensRef = useRef(screens);
  useEffect(() => {
    screensRef.current = screens;
  }, [screens]);

  // Compute active screen safely
  const activeScreen =
    screens.find((s) => s.id === activeScreenId) || screens[0] || initialMobileScreens[0];

  // Helper to commit new screens state and record history
  const commitScreens = useCallback((newScreens: VFScreen[]) => {
    setHistory((prev) => ({
      past: [...prev.past.slice(-30), screensRef.current],
      future: [],
    }));
    setScreens(newScreens);
  }, []);

  // Update elements specifically within the active screen
  const commitActiveElements = useCallback(
    (newElements: VFElement[]) => {
      const updatedScreens = screensRef.current.map((screen) => {
        if (screen.id === activeScreenId) {
          return { ...screen, elements: newElements };
        }
        return screen;
      });
      commitScreens(updatedScreens);
    },
    [activeScreenId, commitScreens]
  );

  // ================= Screen Management =================
  const addScreen = useCallback(
    (name?: string, initialElements?: VFElement[]) => {
      const rand =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID().slice(0, 8)
          : Math.random().toString(36).substring(2, 9);
      const newScreenId = `screen-${rand}`;
      const screenName = name && name.trim().length > 0 ? name.trim() : `Screen ${screensRef.current.length + 1}`;

      const newScreen: VFScreen = {
        id: newScreenId,
        name: screenName,
        backgroundColor: '#FFFFFF',
        elements: initialElements && initialElements.length > 0 ? initialElements : [
          {
            id: `nav-${rand}`,
            type: 'Navigation',
            name: `${screenName} Header`,
            properties: { label: screenName, navItems: [] },
            styles: {
              backgroundColor: '#FFFFFF',
              padding: '12px 16px',
              borderBottom: '1px solid #E4E4E7',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            },
          },
        ],
      };

      const updated = [...screensRef.current, newScreen];
      commitScreens(updated);
      setActiveScreenId(newScreenId);
      setSelectedId(null);
    },
    [commitScreens]
  );

  const removeScreen = useCallback(
    (screenId: string) => {
      if (screensRef.current.length <= 1) return; // Keep at least one screen

      const remaining = screensRef.current.filter((s) => s.id !== screenId);
      commitScreens(remaining);

      if (activeScreenId === screenId) {
        setActiveScreenId(remaining[0].id);
      }
      setSelectedId(null);
    },
    [activeScreenId, commitScreens]
  );

  const switchScreen = useCallback((screenId: string) => {
    setActiveScreenId(screenId);
    setSelectedId(null);
  }, []);

  const renameScreen = useCallback(
    (screenId: string, name: string) => {
      const updated = screensRef.current.map((s) => {
        if (s.id === screenId) {
          return { ...s, name: name.trim() || s.name };
        }
        return s;
      });
      commitScreens(updated);
    },
    [commitScreens]
  );

  const duplicateScreen = useCallback(
    (screenId: string) => {
      const orig = screensRef.current.find((s) => s.id === screenId);
      if (!orig) return;
      const rand =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID().slice(0, 8)
          : Math.random().toString(36).substring(2, 9);
      const newScreenId = `screen-${rand}`;
      const clonedElements = orig.elements.map((el) => ({
        ...JSON.parse(JSON.stringify(el)),
        id: `${el.type.toLowerCase()}-${Math.random().toString(36).substring(2, 8)}`,
      }));
      const clone: VFScreen = {
        ...JSON.parse(JSON.stringify(orig)),
        id: newScreenId,
        name: `${orig.name} (Copy)`,
        elements: clonedElements,
      };
      const updated = [...screensRef.current, clone];
      commitScreens(updated);
      setActiveScreenId(newScreenId);
      setSelectedId(null);
    },
    [commitScreens]
  );

  const updateScreenBackground = useCallback(
    (screenId: string, color: string) => {
      const updated = screensRef.current.map((s) => {
        if (s.id === screenId) {
          return { ...s, backgroundColor: color };
        }
        return s;
      });
      commitScreens(updated);
    },
    [commitScreens]
  );

  // ================= Element Management (Active Screen) =================
  const selectElement = useCallback((id: string | null) => {
    setSelectedId(id);
  }, []);

  const addElement = useCallback(
    (newEl: VFElement, targetIndex?: number) => {
      const current = [...activeScreen.elements];
      if (targetIndex !== undefined && targetIndex >= 0 && targetIndex <= current.length) {
        current.splice(targetIndex, 0, newEl);
      } else {
        current.push(newEl);
      }
      commitActiveElements(current);
      setSelectedId(newEl.id);
    },
    [activeScreen.elements, commitActiveElements]
  );

  const updateElement = useCallback(
    (id: string, updates: Partial<VFElement>) => {
      const current = activeScreen.elements.map((el) => {
        if (el.id === id) {
          return { ...el, ...updates };
        }
        return el;
      });
      commitActiveElements(current);
    },
    [activeScreen.elements, commitActiveElements]
  );

  const updateProperties = useCallback(
    (id: string, props: Partial<ComponentProperties>) => {
      const current = activeScreen.elements.map((el) => {
        if (el.id === id) {
          return {
            ...el,
            properties: { ...el.properties, ...props },
          };
        }
        return el;
      });
      commitActiveElements(current);
    },
    [activeScreen.elements, commitActiveElements]
  );

  const updateStyles = useCallback(
    (id: string, styles: Partial<ComponentStyles>) => {
      const current = activeScreen.elements.map((el) => {
        if (el.id === id) {
          return {
            ...el,
            styles: { ...el.styles, ...styles },
          };
        }
        return el;
      });
      commitActiveElements(current);
    },
    [activeScreen.elements, commitActiveElements]
  );

  const removeElement = useCallback(
    (id: string) => {
      const current = activeScreen.elements.filter((el) => el.id !== id);
      commitActiveElements(current);
      setSelectedId((prev) => (prev === id ? null : prev));
    },
    [activeScreen.elements, commitActiveElements]
  );

  const duplicateElement = useCallback(
    (id: string) => {
      const idx = activeScreen.elements.findIndex((el) => el.id === id);
      if (idx === -1) return;
      const original = activeScreen.elements[idx];
      const rand =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID().slice(0, 8)
          : Math.random().toString(36).substring(2, 9);
      const clone: VFElement = {
        ...JSON.parse(JSON.stringify(original)),
        id: `${original.type.toLowerCase()}-${rand}`,
        name: `${original.name} (Copy)`,
      };
      const current = [...activeScreen.elements];
      current.splice(idx + 1, 0, clone);
      commitActiveElements(current);
      setSelectedId(clone.id);
    },
    [activeScreen.elements, commitActiveElements]
  );

  const moveElement = useCallback(
    (fromIndex: number, toIndex: number) => {
      if (fromIndex === toIndex) return;
      const current = [...activeScreen.elements];
      if (
        fromIndex < 0 ||
        fromIndex >= current.length ||
        toIndex < 0 ||
        toIndex >= current.length
      ) {
        return;
      }
      const [moved] = current.splice(fromIndex, 1);
      current.splice(toIndex, 0, moved);
      commitActiveElements(current);
    },
    [activeScreen.elements, commitActiveElements]
  );

  const reorderScreens = useCallback(
    (fromIndex: number, toIndex: number) => {
      if (fromIndex === toIndex) return;
      const arr = [...screensRef.current];
      if (fromIndex < 0 || fromIndex >= arr.length || toIndex < 0 || toIndex >= arr.length) return;
      const [moved] = arr.splice(fromIndex, 1);
      arr.splice(toIndex, 0, moved);
      commitScreens(arr);
    },
    [commitScreens]
  );

  const moveElementByDelta = useCallback(
    (id: string, delta: number) => {
      const idx = activeScreen.elements.findIndex((el) => el.id === id);
      if (idx === -1) return;
      const targetIdx = idx + delta;
      moveElement(idx, targetIdx);
    },
    [activeScreen.elements, moveElement]
  );

  // ================= Undo / Redo =================
  const undo = useCallback(() => {
    setHistory((prev) => {
      if (prev.past.length === 0) return prev;
      const previousScreens = prev.past[prev.past.length - 1];
      const newPast = prev.past.slice(0, prev.past.length - 1);
      setScreens(previousScreens);
      return {
        past: newPast,
        future: [screensRef.current, ...prev.future],
      };
    });
  }, []);

  const redo = useCallback(() => {
    setHistory((prev) => {
      if (prev.future.length === 0) return prev;
      const nextScreens = prev.future[0];
      const newFuture = prev.future.slice(1);
      setScreens(nextScreens);
      return {
        past: [...prev.past, screensRef.current],
        future: newFuture,
      };
    });
  }, []);

  // ================= Save / Load / Reset =================
  const saveProject = useCallback(
    (projectName: string) => {
      const data: StoredMobileProject = {
        name: projectName,
        screens: screensRef.current,
        activeScreenId,
        initialScreenId,
        navigationPattern,
        savedAt: new Date().toISOString(),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    },
    [activeScreenId, initialScreenId, navigationPattern]
  );

  const resetToTemplate = useCallback(() => {
    commitScreens(initialMobileScreens);
    setActiveScreenId(initialMobileScreens[0].id);
    setInitialScreenIdState(initialMobileScreens[0].id);
    setSelectedId(null);
  }, [commitScreens]);

  const loadScreens = useCallback(
    (
      newScreens: VFScreen[],
      targetActiveId?: string,
      targetInitialId?: string,
      targetNavPattern?: MobileNavigationPattern
    ) => {
      if (!newScreens || newScreens.length === 0) return;
      commitScreens(newScreens);
      setActiveScreenId(targetActiveId || newScreens[0].id);
      setInitialScreenIdState(
        targetInitialId && newScreens.some((s) => s.id === targetInitialId)
          ? targetInitialId
          : newScreens[0].id
      );
      if (targetNavPattern) {
        setNavigationPattern(targetNavPattern);
      }
      setSelectedId(null);
    },
    [commitScreens]
  );

  const setInitialScreen = useCallback((screenId: string) => {
    if (screensRef.current.some((s) => s.id === screenId)) {
      setInitialScreenIdState(screenId);
    }
  }, []);

  const newBlankScreen = useCallback(() => {
    commitActiveElements([]);
    setSelectedId(null);
  }, [commitActiveElements]);

  const selectedElement = activeScreen.elements.find((el) => el.id === selectedId) || null;
  const effectiveInitialScreenId = screens.some((s) => s.id === initialScreenId)
    ? initialScreenId
    : screens[0]?.id || '';

  // Complete MobileAppProject representation
  const project: MobileAppProject = {
    id: 'visualforge-mobile-project',
    name: 'My Mobile App',
    screens,
    activeScreenId,
    initialScreenId: effectiveInitialScreenId,
    navigationPattern,
    selectedElementId: selectedId,
  };

  return {
    screens,
    activeScreenId,
    initialScreenId: effectiveInitialScreenId,
    navigationPattern,
    activeScreen,
    elements: activeScreen.elements,
    selectedId,
    selectedElement,
    project,
    // Screen & navigation actions
    addScreen,
    removeScreen,
    switchScreen,
    renameScreen,
    duplicateScreen,
    reorderScreens,
    updateScreenBackground,
    setInitialScreen,
    setNavigationPattern,
    // Element actions
    selectElement,
    addElement,
    updateElement,
    updateProperties,
    updateStyles,
    removeElement,
    duplicateElement,
    moveElement,
    moveElementByDelta,
    // History & persistence
    undo,
    redo,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    saveProject,
    resetToTemplate,
    loadScreens,
    newBlankScreen,
  };
}
