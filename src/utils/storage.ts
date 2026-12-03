const STORAGE_KEY = 'visualforge-project-v2';

/** Save GrapesJS project data to localStorage. */
export function saveProject(data: Record<string, unknown>): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (err) {
    console.error('Failed to save project:', err);
  }
}

/** Load GrapesJS project data from localStorage. */
export function loadProject(): Record<string, unknown> | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, unknown>) : null;
  } catch (err) {
    console.error('Failed to load project:', err);
    return null;
  }
}

/** Clear saved project from localStorage. */
export function clearProject(): void {
  localStorage.removeItem(STORAGE_KEY);
}
