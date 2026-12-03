import { Hexagon } from 'lucide-react';
import type { StudioMode } from '../types/componentModel';

const CURRENT_YEAR = new Date().getFullYear();

interface HomeFooterProps {
  onOpenStudio: (mode: StudioMode) => void;
  onNavigateSection: (sectionId: string) => void;
  onOpenTemplates?: () => void;
  onOpenProjects?: () => void;
  onOpenAIGenerator?: () => void;
}

export default function HomeFooter({
  onOpenStudio,
  onNavigateSection,
  onOpenTemplates,
  onOpenProjects,
  onOpenAIGenerator,
}: HomeFooterProps) {
  return (
    <footer className="bg-[var(--background)] py-12 text-[var(--text-secondary)]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          {/* Brand */}
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[var(--accent)] text-white">
              <Hexagon size={16} strokeWidth={2} />
            </div>
            <div>
              <span className="text-sm font-semibold text-[var(--text-primary)]">Rebuild</span>
              <p className="text-xs text-[var(--text-secondary)]">
                AI-powered website builder, web app builder, and visual creation platform
              </p>
            </div>
          </div>

          {/* Primary Navigation Links */}
          <nav className="flex flex-wrap items-center gap-6 text-[13px] font-medium text-[var(--text-secondary)]">
            <button
              type="button"
              onClick={() => onNavigateSection('hero')}
              className="hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => onOpenStudio('website')}
              className="hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              Website Studio
            </button>
            <button
              type="button"
              onClick={() => onOpenStudio('mobile')}
              className="hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              Mobile Studio
            </button>
            <button
              type="button"
              onClick={() => (onOpenTemplates ? onOpenTemplates() : onNavigateSection('templates'))}
              className="hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              Templates
            </button>
            <button
              type="button"
              onClick={() => (onOpenProjects ? onOpenProjects() : onNavigateSection('dimensions'))}
              className="hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              Projects
            </button>
            {onOpenAIGenerator && (
              <button
                type="button"
                onClick={onOpenAIGenerator}
                className="hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                AI Generator
              </button>
            )}
          </nav>
        </div>

        <div className="mt-8 pt-6 border-t border-[var(--border)] flex flex-col sm:flex-row items-start sm:items-center justify-between text-xs text-[var(--text-muted)] gap-2">
          <div>© {CURRENT_YEAR} Rebuild. AI website &amp; full-stack web application builder.</div>
          <div>Built with React, GrapesJS, and React Native Expo codegen</div>
        </div>
      </div>
    </footer>
  );
}
