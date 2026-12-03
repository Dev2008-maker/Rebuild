import { ArrowRight } from 'lucide-react';
import { useRevealOnScroll } from './useScrollMotion';
import type { StudioMode } from '../types/componentModel';

interface FinalCTAProps {
  onOpenStudio: (mode: StudioMode) => void;
  onOpenTemplates?: () => void;
}

export default function FinalCTA({ onOpenStudio, onOpenTemplates }: FinalCTAProps) {
  const { ref, isVisible } = useRevealOnScroll<HTMLElement>(0.01);

  return (
    <section
      ref={ref}
      className="bg-[var(--surface-raised)] py-20 sm:py-28 border-b border-[var(--border)]"
    >
      <div
        className="vf-reveal mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 text-center"
        data-visible={isVisible}
      >
        <p
          className="text-xs font-medium tracking-[0.12em] uppercase text-[var(--text-muted)]"
          style={{ fontFamily: "'JetBrains Mono', monospace" }}
        >
          Ready in your browser
        </p>

        <h2 className="mt-4 text-3xl sm:text-5xl lg:text-6xl font-semibold tracking-[-0.03em] leading-[1.06] text-[var(--text-primary)]">
          Your next creation starts here.
        </h2>

        <p className="mt-5 text-base text-[var(--text-secondary)] max-w-lg mx-auto leading-relaxed">
          Open Website Studio, Mobile Studio, or browse starter templates with zero account setup.
        </p>

        <div className="mt-9 flex flex-wrap items-center justify-center gap-3.5">
          <button
            type="button"
            onClick={() => onOpenStudio('website')}
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-6 py-3 text-sm font-medium text-white hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
          >
            <span>Open Rebuild</span>
            <ArrowRight size={16} />
          </button>

          {onOpenTemplates && (
            <button
              type="button"
              onClick={onOpenTemplates}
              className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-6 py-3 text-sm font-medium text-[var(--text-primary)] shadow-2xs hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
            >
              <span>Explore Templates</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
