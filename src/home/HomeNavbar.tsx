import { useState } from 'react';
import {
  Hexagon,
  Globe,
  Smartphone,
  LayoutTemplate,
  FolderClock,
  Sparkles,
  Plus,
  ChevronDown,
  Menu,
  X,
  FilePlus,
  Layers,
} from 'lucide-react';
import type { StudioMode } from '../types/componentModel';

interface HomeNavbarProps {
  onOpenStudio: (mode: StudioMode) => void;
  onNavigateSection: (sectionId: string) => void;
  onNewBlankProject: (mode: StudioMode) => void;
  onOpenAIGenerator: () => void;
  onOpenUrlImport?: () => void;
  onOpenTemplates?: () => void;
  onOpenProjects?: () => void;
}

export default function HomeNavbar({
  onOpenStudio,
  onNavigateSection,
  onNewBlankProject,
  onOpenAIGenerator,
  onOpenUrlImport,
  onOpenTemplates,
  onOpenProjects,
}: HomeNavbarProps) {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[var(--border)] bg-[var(--surface)]">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8 gap-3">
        {/* Brand + Primary Navigation */}
        <div className="flex items-center gap-7">
          <button
            type="button"
            onClick={() => onNavigateSection('hero')}
            className="flex items-center gap-2.5 text-left cursor-pointer shrink-0"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[var(--accent)] text-white">
              <Hexagon size={16} strokeWidth={2} />
            </div>
            <span className="text-sm font-semibold tracking-tight text-[var(--text-primary)]">
              Rebuild
            </span>
          </button>

          {/* Primary Navigation: Home, Website Studio, Mobile Studio, Templates, Projects, AI Generator */}
          <nav className="hidden lg:flex items-center gap-1">
            <button
              type="button"
              onClick={() => onNavigateSection('hero')}
              className="rounded-lg px-3 py-1.5 text-[13px] font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => onOpenStudio('website')}
              className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              <Globe size={14} />
              <span>Website Studio</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenStudio('mobile')}
              className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              <Smartphone size={14} />
              <span>Mobile Studio</span>
            </button>
            <button
              type="button"
              onClick={() => (onOpenTemplates ? onOpenTemplates() : onNavigateSection('templates'))}
              className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              <LayoutTemplate size={14} />
              <span>Templates</span>
            </button>
            <button
              type="button"
              onClick={() => (onOpenProjects ? onOpenProjects() : onNavigateSection('dimensions'))}
              className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              <FolderClock size={14} />
              <span>Projects</span>
            </button>
            <button
              type="button"
              onClick={onOpenAIGenerator}
              className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              <Sparkles size={13} />
              <span>AI Generator</span>
            </button>
          </nav>
        </div>

        {/* Right actions: Create */}
        <div className="flex items-center gap-2.5 shrink-0">

          <div className="relative">
            <button
              type="button"
              onClick={() => setIsCreateOpen(!isCreateOpen)}
              className="flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-2 text-[13px] font-medium text-white hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
            >
              <Plus size={14} strokeWidth={2} />
              <span>Create</span>
              <ChevronDown
                size={12}
                className={`transition-transform ${isCreateOpen ? 'rotate-180' : ''}`}
              />
            </button>

            {isCreateOpen && (
              <div
                className="absolute right-0 mt-2 w-52 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1.5 shadow-2xl z-50"
                onClick={() => setIsCreateOpen(false)}
              >
                <button
                  type="button"
                  onClick={() => onOpenStudio('website')}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
                >
                  <Globe size={14} className="text-[var(--text-secondary)]" />
                  <span>Website Studio</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenStudio('mobile')}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
                >
                  <Smartphone size={14} className="text-[var(--text-secondary)]" />
                  <span>Mobile Studio</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenAIGenerator}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
                >
                  <Sparkles size={14} className="text-[var(--text-secondary)]" />
                  <span>AI Generator</span>
                </button>
                {onOpenUrlImport && (
                  <button
                    type="button"
                    onClick={onOpenUrlImport}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
                  >
                    <Globe size={14} className="text-[var(--accent-cyan)]" />
                    <span>Import from URL</span>
                  </button>
                )}

                <div className="my-1 h-px bg-[var(--border)]" />

                <button
                  type="button"
                  onClick={() => onNewBlankProject('website')}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
                >
                  <FilePlus size={14} className="text-[var(--text-secondary)]" />
                  <span>Blank web canvas</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNewBlankProject('mobile')}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
                >
                  <Layers size={14} className="text-[var(--text-secondary)]" />
                  <span>Blank mobile screen</span>
                </button>
              </div>
            )}
          </div>

          {/* Mobile & tablet menu trigger */}
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            aria-label="Toggle navigation menu"
            className="lg:hidden rounded-lg p-2 text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            {isMobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile & tablet drawer */}
      {isMobileMenuOpen && (
        <div className="lg:hidden border-b border-[var(--border)] bg-[var(--surface)] px-4 py-3 space-y-1">
          <button
            type="button"
            onClick={() => {
              onNavigateSection('hero');
              setIsMobileMenuOpen(false);
            }}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--surface-hover)] cursor-pointer"
          >
            <span>Home</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onOpenStudio('website');
              setIsMobileMenuOpen(false);
            }}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--surface-hover)] cursor-pointer"
          >
            <Globe size={14} className="text-[var(--text-secondary)]" />
            <span>Website Studio</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onOpenStudio('mobile');
              setIsMobileMenuOpen(false);
            }}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--surface-hover)] cursor-pointer"
          >
            <Smartphone size={14} className="text-[var(--text-secondary)]" />
            <span>Mobile Studio</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (onOpenTemplates) onOpenTemplates();
              else onNavigateSection('templates');
              setIsMobileMenuOpen(false);
            }}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--surface-hover)] cursor-pointer"
          >
            <LayoutTemplate size={14} className="text-[var(--text-secondary)]" />
            <span>Templates</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (onOpenProjects) onOpenProjects();
              else onNavigateSection('dimensions');
              setIsMobileMenuOpen(false);
            }}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--surface-hover)] cursor-pointer"
          >
            <FolderClock size={14} className="text-[var(--text-secondary)]" />
            <span>Projects</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onOpenAIGenerator();
              setIsMobileMenuOpen(false);
            }}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--surface-hover)] cursor-pointer"
          >
            <Sparkles size={14} className="text-[var(--text-secondary)]" />
            <span>AI Generator</span>
          </button>
          {onOpenUrlImport && (
            <button
              type="button"
              onClick={() => {
                onOpenUrlImport();
                setIsMobileMenuOpen(false);
              }}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--surface-hover)] cursor-pointer"
            >
              <Globe size={14} className="text-[var(--accent-cyan)]" />
              <span>Import from URL</span>
            </button>
          )}
        </div>
      )}
    </header>
  );
}
