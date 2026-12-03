import { useState, useEffect, useCallback } from 'react';
import {
  X,
  Smartphone,
  Download,
  Check,
  Code2,
  Signal,
  Wifi,
  Battery,
} from 'lucide-react';
import type { VFElement, VFScreen, MobileAppProject } from '../types/componentModel';
import { RenderMobileElement } from './renderMobileElement';

interface MobilePreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  elements?: VFElement[];
  projectName?: string;
  screens?: VFScreen[];
  activeScreenId?: string;
  project?: MobileAppProject;
  initialScreenId?: string;
}

export default function MobilePreviewModal({
  isOpen,
  onClose,
  elements = [],
  projectName = 'My Mobile App',
  screens: propScreens,
  activeScreenId: propActiveScreenId,
  project,
  initialScreenId,
}: MobilePreviewModalProps) {
  const [copied, setCopied] = useState(false);
  const [selectedScreenId, setSelectedScreenId] = useState<string | null>(null);
  const [navStack, setNavStack] = useState<string[]>([]);
  const [deviceSize, setDeviceSize] = useState<'iphone' | 'android' | 'tablet'>('iphone');
  const [submitBanner, setSubmitBanner] = useState<string | null>(null);

  const screens = project ? project.screens : (propScreens || []);
  const activeScreenId = initialScreenId || propActiveScreenId || project?.initialScreenId;
  const effectiveProjectName = project?.name || projectName;
  const currentScreenId = selectedScreenId ?? activeScreenId ?? screens[0]?.id ?? '';

  // Close modal on Escape key
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    },
    [onClose]
  );

  useEffect(() => {
    if (!isOpen) return;
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, handleKeyDown]);

  if (!isOpen) return null;

  // Determine active elements to display
  const currentScreen = screens.find((s) => s.id === currentScreenId);
  const activeElements = currentScreen ? currentScreen.elements : elements;

  const handleDownloadJSON = () => {
    const data = JSON.stringify(
      {
        projectName: effectiveProjectName,
        exportedAt: new Date().toISOString(),
        targetPlatform: 'mobile-react-native-expo',
        screens: screens.length > 0 ? screens : [{ id: 'screen-1', name: 'Home', elements }],
      },
      null,
      2
    );
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${effectiveProjectName.toLowerCase().replace(/\s+/g, '-')}-spec.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyJSON = async () => {
    const data = JSON.stringify(
      screens.length > 0 ? screens : elements,
      null,
      2
    );
    await navigator.clipboard.writeText(data);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleNavigate = (targetScreenId: string) => {
    if (screens.some((s) => s.id === targetScreenId)) {
      setNavStack((prev) => [...prev, currentScreenId]);
      setSelectedScreenId(targetScreenId);
    } else {
      alert(`Navigate to screen ID: ${targetScreenId}`);
    }
  };

  const handleGoBack = () => {
    if (navStack.length > 0) {
      const prevId = navStack[navStack.length - 1];
      setNavStack((s) => s.slice(0, -1));
      setSelectedScreenId(prevId);
    } else if (screens[0]) {
      setSelectedScreenId(screens[0].id);
    }
  };

  const handleFormSubmit = (message: string) => {
    setSubmitBanner(message);
    window.setTimeout(() => setSubmitBanner(null), 2600);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="vf-themed-modal flex h-[94vh] max-h-[920px] w-full max-w-4xl flex-col rounded-2xl bg-white shadow-2xl overflow-hidden border border-[#E4E4E7]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--border)] bg-[var(--surface)] px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--border)]">
              <Smartphone size={17} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[var(--text-primary)]">
                Mobile Screen Preview
              </h2>
              <p className="text-[11px] text-[var(--text-secondary)]">
                {effectiveProjectName} • Interactive Simulated Mobile View
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyJSON}
              className="flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check size={13} className="text-[var(--success)]" />
                  <span className="text-[var(--success)]">Copied!</span>
                </>
              ) : (
                <>
                  <Code2 size={13} className="text-[var(--text-secondary)]" />
                  <span>Copy Spec</span>
                </>
              )}
            </button>

            <button
              onClick={handleDownloadJSON}
              className="flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] transition-colors cursor-pointer shadow-xs"
            >
              <Download size={13} />
              <span>Export Screen JSON</span>
            </button>

            <div className="h-4 w-px bg-[var(--border)] mx-1" />

            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              title="Close Preview (Esc)"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Preview Canvas */}
        <div
          className="flex flex-1 flex-col items-center justify-center overflow-auto bg-[var(--workspace-bg)] p-6"
          style={{
            backgroundImage: 'radial-gradient(var(--canvas-dot) 1.25px, transparent 1.25px)',
            backgroundSize: '20px 20px',
          }}
        >
          {/* Multi-screen & device size toolbar in preview */}
          <div className="mb-4 flex flex-wrap items-center justify-center gap-2 z-10">
            <div className="flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface)] p-1 shadow-sm">
              {(['iphone', 'android', 'tablet'] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setDeviceSize(sz)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold cursor-pointer transition-all ${
                    deviceSize === sz
                      ? 'bg-[var(--accent)] text-white'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {sz === 'iphone' ? 'iPhone 15' : sz === 'android' ? 'Android' : 'Tablet'}
                </button>
              ))}
            </div>
            {screens.length > 1 && (
              <div className="flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface)] p-1 shadow-sm">
                <span className="text-[10px] font-bold text-[var(--text-muted)] px-2 uppercase tracking-wider">Screen:</span>
                {screens.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => {
                      setNavStack((prev) => [...prev, currentScreenId]);
                      setSelectedScreenId(s.id);
                    }}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition-all cursor-pointer ${
                      currentScreenId === s.id
                        ? 'bg-[var(--accent)] text-white shadow-2xs'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {s.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Device Frame (iPhone 390px, Android 360px, Tablet 640px) */}
          <div
            className="vf-user-canvas-preserve relative flex h-[820px] max-h-[78vh] shrink-0 flex-col overflow-hidden rounded-[44px] border-[10px] border-[#18181B] shadow-2xl transition-all"
            style={{
              width: deviceSize === 'tablet' ? '640px' : deviceSize === 'android' ? '360px' : '390px',
              backgroundColor: currentScreen?.backgroundColor || '#FFFFFF',
            }}
          >
            {/* Dynamic Island & Status Bar */}
            <div className="relative z-20 flex h-11 shrink-0 items-center justify-between px-7 pt-2 text-[#18181B]">
              <span className="text-[13px] font-semibold tracking-tight">9:41</span>
              <div className="absolute left-1/2 top-2.5 h-7 w-26 -translate-x-1/2 rounded-full bg-black flex items-center justify-end px-2.5">
                <div className="h-2.5 w-2.5 rounded-full bg-[#1C1C1E] border border-[#2C2C2E]" />
              </div>
              <div className="flex items-center gap-1.5">
                <Signal size={13} strokeWidth={2.5} />
                <Wifi size={13} strokeWidth={2.5} />
                <Battery size={15} strokeWidth={2.5} />
              </div>
            </div>

            {/* Screen Content without editor outlines */}
            <div className="relative flex-1 overflow-y-auto overflow-x-hidden pt-2 pb-6">
              {submitBanner && (
                <div className="mx-4 mb-2 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white shadow-sm">
                  {submitBanner}
                </div>
              )}
              {activeElements.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center p-6 text-center">
                  <p className="text-xs text-[#71717A]">Empty mobile screen</p>
                </div>
              ) : (
                activeElements.map((element) => (
                  <div key={element.id} className="relative">
                    <RenderMobileElement
                      element={element}
                      options={{
                        isInteractive: true,
                        onNavigate: handleNavigate,
                        onGoBack: handleGoBack,
                        onFormSubmit: handleFormSubmit,
                      }}
                    />
                  </div>
                ))
              )}
            </div>

            {project?.navigationPattern === 'bottom-tabs' && screens.length > 1 && (
              <div className="flex items-center justify-around border-t border-[#E4E4E7] bg-white px-2 py-2 text-[11px] shrink-0">
                {screens.slice(0, 5).map((sc) => {
                  const active = sc.id === currentScreenId;
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => setSelectedScreenId(sc.id)}
                      className="flex flex-col items-center gap-0.5 cursor-pointer"
                      style={{ color: active ? '#6D28D9' : '#71717A', fontWeight: active ? 700 : 500 }}
                    >
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: active ? '#6D28D9' : '#D4D4D8' }}
                      />
                      <span className="truncate max-w-[70px]">{sc.name}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Home Indicator */}
            <div className="relative z-20 flex h-6 shrink-0 items-center justify-center pb-2 bg-transparent">
              <div className="h-1 w-32 rounded-full bg-[#18181B]" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
