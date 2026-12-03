import { useState, useMemo } from 'react';
import {
  X,
  Download,
  CheckCircle2,
  AlertTriangle,
  Code2,
  FileCode,
  Copy,
  Check,
  Smartphone,
  ExternalLink,
  BookOpen,
} from 'lucide-react';
import type { MobileAppProject } from '../types/componentModel';
import { validateMobileProject } from './codegen/validator';
import { generateExpoProject } from './codegen/expoProjectGenerator';
import { downloadExpoProjectZip } from './codegen/exportMobileZip';

interface GenerateAppModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: MobileAppProject;
  onOpenSimulatedPreview?: () => void;
}

export default function GenerateAppModal({
  isOpen,
  onClose,
  project,
  onOpenSimulatedPreview,
}: GenerateAppModalProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'code' | 'instructions'>('overview');
  const [selectedFileIndex, setSelectedFileIndex] = useState(0);
  const [isExporting, setIsExporting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // 1. Validate Project
  const validation = useMemo(() => {
    return validateMobileProject(project);
  }, [project]);

  // 2. Generate Expo Bundle in memory
  const bundle = useMemo(() => {
    return generateExpoProject(project);
  }, [project]);

  if (!isOpen) return null;

  const currentFile = bundle.files[selectedFileIndex] || bundle.files[0];

  const handleDownload = async () => {
    try {
      setIsExporting(true);
      await downloadExpoProjectZip(bundle);
      setToastMessage('Expo project downloaded successfully!');
      setTimeout(() => setToastMessage(null), 3000);
    } catch (err) {
      console.error('Failed to download ZIP:', err);
      alert('Failed to generate project ZIP. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleCopyCurrentFile = async () => {
    if (!currentFile) return;
    await navigator.clipboard.writeText(currentFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="vf-themed-modal flex h-[92vh] max-h-[860px] w-full max-w-4xl flex-col rounded-2xl bg-[var(--surface)] shadow-2xl overflow-hidden border border-[var(--border)]"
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
                Export Expo Project (React Native)
              </h2>
              <p className="text-[11px] text-[var(--text-secondary)]">
                {project.name} • Standalone Native Expo Application
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleDownload}
              disabled={isExporting}
              className="flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] transition-colors shadow-xs cursor-pointer"
            >
              <Download size={13} />
              <span>{isExporting ? 'Packaging Expo ZIP...' : 'Export Expo Project (.zip)'}</span>
            </button>

            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              title="Close (Esc)"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Tabs Bar */}
        <div className="flex border-b border-[var(--border)] bg-[var(--surface-raised)] px-6">
          <button
            onClick={() => setActiveTab('overview')}
            className={`flex items-center gap-1.5 py-2.5 px-3 text-xs font-semibold transition-colors border-b-2 cursor-pointer ${
              activeTab === 'overview'
                ? 'border-[var(--accent)] text-[var(--accent)]'
                : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <CheckCircle2 size={13} />
            <span>Validation & Overview</span>
          </button>

          <button
            onClick={() => setActiveTab('code')}
            className={`flex items-center gap-1.5 py-2.5 px-3 text-xs font-semibold transition-colors border-b-2 cursor-pointer ${
              activeTab === 'code'
                ? 'border-[var(--accent)] text-[var(--accent)]'
                : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Code2 size={13} />
            <span>Generated Source Code ({bundle.files.length} files)</span>
          </button>

          <button
            onClick={() => setActiveTab('instructions')}
            className={`flex items-center gap-1.5 py-2.5 px-3 text-xs font-semibold transition-colors border-b-2 cursor-pointer ${
              activeTab === 'instructions'
                ? 'border-[var(--accent)] text-[var(--accent)]'
                : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <BookOpen size={13} />
            <span>How to Run with Expo</span>
          </button>
        </div>

        {/* Tab 1: Overview & Validation */}
        {activeTab === 'overview' && (
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* Status Card */}
            <div
              className={`rounded-xl border p-4 flex items-start gap-3 ${
                validation.isValid
                  ? 'border-[var(--accent-lime)]/40 bg-[var(--accent-lime-soft)] text-[var(--text-primary)]'
                  : 'border-amber-500/40 bg-amber-500/10 text-[var(--text-primary)]'
              }`}
            >
              {validation.isValid ? (
                <CheckCircle2 size={20} className="text-[var(--accent-lime)] shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle size={20} className="text-amber-500 shrink-0 mt-0.5" />
              )}
              <div>
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  {validation.isValid
                    ? 'Project is ready for native export'
                    : 'Project has validation warnings'}
                </h3>
                <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                  Generated code uses standard <strong>Expo SDK 52</strong>, <strong>React Native 0.76</strong>, and{' '}
                  <strong>
                    {project.navigationPattern === 'bottom-tabs'
                      ? 'React Navigation Bottom Tabs'
                      : 'React Navigation Native Stack'}
                  </strong>{' '}
                  (including <code>eas.json</code> for future EAS cloud builds). Zero AI API key required.
                </p>
              </div>
            </div>

            {/* Metrics Grid */}
            <div className="grid grid-cols-3 gap-4">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-4 text-center">
                <span className="text-2xl font-bold text-[var(--text-primary)]">{validation.screenCount}</span>
                <p className="text-xs text-[var(--text-muted)] mt-1 font-medium">Native Screens</p>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-4 text-center">
                <span className="text-2xl font-bold text-[var(--accent)]">{validation.elementCount}</span>
                <p className="text-xs text-[var(--text-muted)] mt-1 font-medium">UI Components</p>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-4 text-center">
                <span className="text-2xl font-bold text-[var(--accent-lime)]">{bundle.files.length}</span>
                <p className="text-xs text-[var(--text-muted)] mt-1 font-medium">Generated Files</p>
              </div>
            </div>

            {/* Screen Breakdown */}
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-3">
                Screen Architecture
              </h4>
              <div className="space-y-2">
                {project.screens.map((screen, idx) => (
                  <div
                    key={screen.id}
                    className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-3 text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[11px] font-bold text-[var(--accent)]">
                        {idx + 1}
                      </span>
                      <div>
                        <span className="font-semibold text-[var(--text-primary)]">{screen.name}</span>
                        <p className="text-[11px] text-[var(--text-muted)]">
                          File: <code className="font-mono text-[var(--accent)]">src/screens/{screen.name.replace(/[^a-zA-Z0-9]/g, '')}Screen.tsx</code>
                        </p>
                      </div>
                    </div>
                    <span className="text-[11px] text-[var(--text-muted)] font-medium">
                      {screen.elements.length} components
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Validation Issues / Warnings */}
            {validation.issues.length > 0 && (
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2">
                  Validation Notes & Fallbacks ({validation.issues.length})
                </h4>
                <div className="space-y-1.5">
                  {validation.issues.map((issue, i) => (
                    <div
                      key={i}
                      className="flex items-start gap-2 rounded-md bg-[var(--surface-raised)] border border-[var(--border)] p-2 text-xs text-[var(--text-secondary)]"
                    >
                      <AlertTriangle size={13} className="text-amber-500 shrink-0 mt-0.5" />
                      <span>{issue.message}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Code Preview */}
        {activeTab === 'code' && (
          <div className="flex flex-1 overflow-hidden">
            {/* File List Sidebar */}
            <div className="w-56 border-r border-[var(--border)] bg-[var(--surface-raised)] overflow-y-auto p-2 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] px-2 py-1 block">
                Project Files
              </span>
              {bundle.files.map((file, idx) => (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => setSelectedFileIndex(idx)}
                  className={`w-full flex items-center gap-2 rounded-md px-2.5 py-1.5 text-xs text-left truncate transition-colors cursor-pointer ${
                    selectedFileIndex === idx
                      ? 'bg-[var(--accent-soft)] text-[var(--accent)] font-semibold border border-[var(--accent)]/40'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] border border-transparent'
                  }`}
                >
                  <FileCode size={13} className="shrink-0" />
                  <span className="truncate">{file.path}</span>
                </button>
              ))}
            </div>

            {/* File Content Viewer */}
            <div className="flex-1 flex flex-col overflow-hidden bg-[var(--surface)]">
              <div className="flex h-10 items-center justify-between border-b border-[var(--border)] px-4 bg-[var(--surface-raised)]">
                <span className="text-xs font-mono font-semibold text-[var(--text-primary)] truncate">
                  {currentFile?.path}
                </span>
                <button
                  type="button"
                  onClick={handleCopyCurrentFile}
                  className="flex items-center gap-1 rounded border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check size={12} className="text-[var(--accent-lime)]" />
                      <span className="text-[var(--accent-lime)]">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy size={12} />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>

              <div className="flex-1 overflow-auto p-4 bg-[#121218]">
                <pre className="text-xs font-mono text-zinc-200 leading-relaxed">
                  <code>{currentFile?.content}</code>
                </pre>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Instructions */}
        {activeTab === 'instructions' && (
          <div className="flex-1 overflow-y-auto p-6 space-y-5">
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-5 space-y-4">
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                How to Run Your App on Physical Devices & Simulators
              </h3>

              <ol className="list-decimal list-inside space-y-3 text-xs text-[var(--text-secondary)] leading-relaxed">
                <li>
                  <strong className="text-[var(--text-primary)]">Download & Extract:</strong> Click <strong>Download Expo ZIP</strong> at the top right to download <code className="font-mono text-[var(--accent)]">{bundle.slug}-expo-app.zip</code> and extract it anywhere on your computer.
                </li>
                <li>
                  <strong className="text-[var(--text-primary)]">Install Dependencies:</strong> Open terminal / command prompt in the extracted folder and run:
                  <div className="mt-1 rounded bg-[#121218] border border-[var(--border)] p-2.5 font-mono text-xs text-zinc-100">
                    npm install
                  </div>
                </li>
                <li>
                  <strong className="text-[var(--text-primary)]">Start Dev Server:</strong> Run:
                  <div className="mt-1 rounded bg-[#121218] border border-[var(--border)] p-2.5 font-mono text-xs text-zinc-100">
                    npx expo start
                  </div>
                </li>
                <li>
                  <strong className="text-[var(--text-primary)]">Test on Mobile:</strong>
                  <ul className="list-disc list-inside ml-4 mt-1 space-y-1">
                    <li>Install <strong>Expo Go</strong> on your Android phone (Google Play) or iPhone (App Store).</li>
                    <li>Scan the terminal QR code to open your app live.</li>
                    <li>Or press <code className="font-mono text-[var(--accent)]">w</code> in your terminal to preview immediately in your computer browser!</li>
                  </ul>
                </li>
              </ol>
            </div>

            <div className="rounded-xl bg-[var(--accent-soft)] border border-[var(--accent)]/35 p-4 text-xs text-[var(--text-primary)] leading-relaxed flex items-start gap-2.5">
              <ExternalLink size={16} className="shrink-0 mt-0.5 text-[var(--accent)]" />
              <div>
                <strong>Physical Testing vs Cloud Builds:</strong> Expo Go lets you preview and iterate on Android & iOS without compiling native binary files. To create standalone installable <code>.apk</code> or <code>.ipa</code> packages, use Expo Application Services (<code>eas build</code>).
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="flex h-14 shrink-0 items-center justify-between border-t border-[var(--border)] px-6 bg-[var(--surface-raised)]">
          {toastMessage ? (
            <span className="text-xs font-semibold text-[var(--accent-lime)] animate-in fade-in">
              ✓ {toastMessage}
            </span>
          ) : (
            <span className="text-xs text-[var(--text-muted)]">
              Deterministic generation • Zero AI API dependencies
            </span>
          )}

          <div className="flex items-center gap-2">
            {onOpenSimulatedPreview && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenSimulatedPreview();
                }}
                className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
              >
                Open Simulated Preview
              </button>
            )}

            <button
              type="button"
              onClick={handleDownload}
              disabled={isExporting}
              className="flex items-center gap-1.5 rounded-md bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] transition-colors shadow-xs cursor-pointer"
            >
              <Download size={13} />
              <span>{isExporting ? 'Generating ZIP...' : 'Download Expo ZIP'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
