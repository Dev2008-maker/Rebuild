import { Globe, Smartphone, Sparkles, ArrowRight } from 'lucide-react';
import { useRevealOnScroll } from './useScrollMotion';
import type { StudioMode } from '../types/componentModel';

interface StudioIntroductionProps {
  onOpenStudio: (mode: StudioMode) => void;
  onOpenAIGenerator: () => void;
  onNavigateSection: (sectionId: string) => void;
}

export default function StudioIntroduction({
  onOpenStudio,
  onOpenAIGenerator,
  onNavigateSection,
}: StudioIntroductionProps) {
  const { ref, isVisible } = useRevealOnScroll<HTMLElement>(0.01);

  return (
    <section
      id="dimensions"
      ref={ref}
      className="bg-[var(--background)] py-24 sm:py-28 border-b border-[var(--border)]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="vf-reveal max-w-2xl" data-visible={isVisible}>
          <p
            className="text-xs font-medium tracking-[0.12em] uppercase text-[var(--text-muted)]"
            style={{ fontFamily: "'JetBrains Mono', monospace" }}
          >
            01 / Platform Architecture
          </p>
          <h2 className="mt-3 text-3xl sm:text-5xl font-semibold tracking-[-0.03em] leading-[1.08] text-[var(--text-primary)]">
            One workspace. Websites, mobile apps, and AI creation.
          </h2>
          <p className="mt-4 text-base text-[var(--text-secondary)] leading-relaxed">
            Build multi-page websites with optional 3D web blocks, prototype native mobile apps for Expo, and generate structured layouts with AI.
          </p>
        </div>

        {/* 3 Core Product Pillars */}
        <div className="mt-14 grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Pillar 1: Website Studio (Cyan supporting accent) */}
          <div
            className="vf-reveal group flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xs hover:border-[var(--accent-cyan)] transition-colors"
            data-visible={isVisible}
            style={{ transitionDelay: '60ms' }}
          >
            <div>
              <div className="h-44 rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-4 flex flex-col justify-between overflow-hidden">
                <div className="flex items-center justify-between border-b border-[var(--border)] pb-2.5">
                  <div className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[var(--text-muted)]/40" />
                    <span className="h-2 w-2 rounded-full bg-[var(--text-muted)]/40" />
                    <span className="h-2 w-2 rounded-full bg-[var(--text-muted)]/40" />
                  </div>
                  <span className="text-[10px] font-mono text-[var(--accent-cyan)] font-medium">1440px</span>
                </div>
                <div className="space-y-2 my-auto">
                  <div className="h-2.5 w-28 rounded-xs bg-[var(--text-primary)]/85" />
                  <div className="h-1.5 w-44 rounded-xs bg-[var(--text-muted)]/40" />
                  <div className="pt-2 grid grid-cols-3 gap-2">
                    <div className="h-12 rounded border border-[var(--border)] bg-[var(--surface)]" />
                    <div className="h-12 rounded border border-[var(--accent-cyan)] bg-[var(--accent-cyan-soft)]" />
                    <div className="h-12 rounded border border-[var(--border)] bg-[var(--surface)]" />
                  </div>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between">
                <div className="flex items-center gap-2 text-[var(--text-primary)]">
                  <Globe size={16} className="text-[var(--accent-cyan)]" />
                  <h3 className="text-lg font-semibold">Website Studio</h3>
                </div>
                <span className="text-[11px] font-mono font-medium px-2 py-0.5 rounded bg-[var(--accent-cyan-soft)] text-[var(--accent-cyan)]">HTML / CSS</span>
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                Visual drag-and-drop web builder with multi-page navigation, optional 3D web blocks, and clean static ZIP export.
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-[var(--border)] flex items-center justify-between">
              <button
                type="button"
                onClick={() => onNavigateSection('website-showcase')}
                className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                Inspect editor
              </button>
              <button
                type="button"
                onClick={() => onOpenStudio('website')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-cyan)] hover:opacity-80 transition-opacity cursor-pointer"
              >
                <span>Open studio</span>
                <ArrowRight size={13} />
              </button>
            </div>
          </div>

          {/* Pillar 2: Mobile Studio (Green supporting accent) */}
          <div
            className="vf-reveal group flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xs hover:border-[var(--success)] transition-colors"
            data-visible={isVisible}
            style={{ transitionDelay: '120ms' }}
          >
            <div>
              <div className="h-44 rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] px-4 pt-4 flex items-end justify-center overflow-hidden">
                <div className="w-32 h-36 rounded-t-[20px] border-2 border-b-0 border-[var(--text-muted)]/60 bg-[var(--surface)] p-2.5 flex flex-col justify-between">
                  <div className="h-1.5 w-8 rounded-full bg-[var(--text-muted)]/50 mx-auto" />
                  <div className="space-y-1.5">
                    <div className="h-9 rounded-md bg-[var(--success-soft)] border border-[var(--success)]/40 p-1.5">
                      <div className="h-1.5 w-10 rounded-xs bg-[var(--success)]" />
                      <div className="mt-1.5 h-2 w-14 rounded-xs bg-[var(--text-primary)]/75" />
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <div className="h-8 rounded border border-[var(--border)] bg-[var(--surface-raised)]" />
                      <div className="h-8 rounded border border-[var(--border)] bg-[var(--surface-raised)]" />
                    </div>
                  </div>
                  <div className="flex justify-around pt-1 border-t border-[var(--border)]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--success)]" />
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--text-muted)]/40" />
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--text-muted)]/40" />
                  </div>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between">
                <div className="flex items-center gap-2 text-[var(--text-primary)]">
                  <Smartphone size={16} className="text-[var(--success)]" />
                  <h3 className="text-lg font-semibold">Mobile Studio</h3>
                </div>
                <span className="text-[11px] font-mono font-medium px-2 py-0.5 rounded bg-[var(--success-soft)] text-[var(--success)]">Expo 52</span>
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                Design multi-screen iOS and Android interfaces inside a realistic phone viewport and export runnable React Native projects.
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-[var(--border)] flex items-center justify-between">
              <button
                type="button"
                onClick={() => onNavigateSection('mobile-showcase')}
                className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                Inspect screens
              </button>
              <button
                type="button"
                onClick={() => onOpenStudio('mobile')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--success)] hover:opacity-80 transition-opacity cursor-pointer"
              >
                <span>Open studio</span>
                <ArrowRight size={13} />
              </button>
            </div>
          </div>

          {/* Pillar 3: AI-Assisted Creation (Primary Purple accent) */}
          <div
            className="vf-reveal group flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xs hover:border-[var(--accent)] transition-colors"
            data-visible={isVisible}
            style={{ transitionDelay: '180ms' }}
          >
            <div>
              <div className="h-44 rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-4 flex flex-col justify-between overflow-hidden">
                <div className="flex items-center justify-between text-[10px] font-mono text-[var(--text-muted)]">
                  <span>AI Generator</span>
                  <span>Prompt → Components</span>
                </div>
                <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 space-y-2">
                  <div className="text-[11px] font-mono text-[var(--accent)]">
                    &gt; Portfolio for a product engineer
                  </div>
                  <div className="h-1.5 w-full rounded-xs bg-[var(--text-muted)]/30" />
                  <div className="h-1.5 w-3/4 rounded-xs bg-[var(--text-muted)]/20" />
                </div>
                <div className="flex items-center justify-between text-[10px] font-mono text-[var(--text-muted)]">
                  <span>Editable DOM + CSS</span>
                  <span>Ready in Studio</span>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between">
                <div className="flex items-center gap-2 text-[var(--text-primary)]">
                  <Sparkles size={16} className="text-[var(--accent)]" />
                  <h3 className="text-lg font-semibold">AI Generator</h3>
                </div>
                <span className="text-[11px] font-mono text-[var(--text-muted)]">Structured</span>
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                Turn a natural-language brief into structured, fully editable Website Studio sections and styling in seconds.
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-[var(--border)] flex items-center justify-between">
              <button
                type="button"
                onClick={() => onNavigateSection('templates')}
                className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                View templates
              </button>
              <button
                type="button"
                onClick={onOpenAIGenerator}
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:text-[var(--accent-hover)] transition-colors cursor-pointer"
              >
                <span>Open AI Generator</span>
                <ArrowRight size={13} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
