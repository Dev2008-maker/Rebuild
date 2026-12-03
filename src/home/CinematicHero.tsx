import { lazy, Suspense } from 'react';
import { ArrowRight, ArrowDown } from 'lucide-react';
import type { StudioMode } from '../types/componentModel';
import { useTheme } from '../theme/useTheme';

const HeroScene = lazy(() => import('./HeroScene'));

interface CinematicHeroProps {
  onOpenStudio: (mode: StudioMode) => void;
  onExploreStudio: () => void;
}

const HEADLINE_LINE_1 = ['Turn', 'imagination', 'into'];
const HEADLINE_LINE_2 = ['something', 'you', 'can', 'build.'];

export default function CinematicHero({
  onOpenStudio,
  onExploreStudio,
}: CinematicHeroProps) {
  const { resolvedTheme } = useTheme();

  return (
    <section
      id="hero"
      className="relative min-h-[min(calc(100vh-3.5rem),860px)] flex items-center overflow-hidden bg-[var(--background)] border-b border-[var(--border)]"
    >
      {/* Real-time Three.js Desktop + Smartphone composition */}
      <div className="absolute inset-0 z-0">
        <Suspense fallback={<div className="h-full w-full bg-[var(--background)]" />}>
          <HeroScene theme={resolvedTheme} className="h-full w-full" />
        </Suspense>
      </div>

      {/* Soft directional fade behind headline for crisp legibility */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1]"
        style={{
          background:
            'linear-gradient(90deg, rgba(238,241,246,0.96) 0%, rgba(238,241,246,0.80) 48%, rgba(238,241,246,0.12) 100%)',
        }}
      />

      {/* Foreground editorial content */}
      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-20 sm:py-24">
        <div className="max-w-xl">
          <p
            className="vf-hero-fade text-xs font-medium tracking-[0.14em] uppercase text-[var(--text-secondary)]"
            style={{
              fontFamily: "'JetBrains Mono', monospace",
              animationDelay: '40ms',
            }}
          >
            Website &amp; Mobile App Studio
          </p>

          <h1 className="mt-5 text-4xl sm:text-6xl lg:text-[64px] font-semibold tracking-[-0.035em] leading-[1.04] text-[var(--text-primary)]">
            <span className="block">
              {HEADLINE_LINE_1.map((word, idx) => (
                <span
                  key={word}
                  className="vf-hero-word mr-[0.26em]"
                  style={{ animationDelay: `${100 + idx * 70}ms` }}
                >
                  {word}
                </span>
              ))}
            </span>
            <span className="block mt-1">
              {HEADLINE_LINE_2.map((word, idx) => (
                <span
                  key={word}
                  className={`vf-hero-word mr-[0.26em] ${
                    word === 'build.' ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]'
                  }`}
                  style={{ animationDelay: `${320 + idx * 70}ms` }}
                >
                  {word}
                </span>
              ))}
            </span>
          </h1>

          <p
            className="vf-hero-fade mt-6 text-base sm:text-lg leading-relaxed text-[var(--text-secondary)] max-w-lg"
            style={{ animationDelay: '580ms' }}
          >
            Build responsive websites, native mobile apps, and AI-assisted layouts in one visual workspace.
          </p>

          {/* Primary & Secondary CTAs */}
          <div
            className="vf-hero-fade mt-9 flex flex-wrap items-center gap-3.5"
            style={{ animationDelay: '700ms' }}
          >
            <button
              type="button"
              onClick={() => onOpenStudio('website')}
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-6 py-3 text-sm font-medium text-white hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
            >
              <span>Start Creating</span>
              <ArrowRight size={16} />
            </button>

            <button
              type="button"
              onClick={onExploreStudio}
              className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-6 py-3 text-sm font-medium text-[var(--text-primary)] shadow-2xs hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
            >
              <span>Explore the Studio</span>
            </button>
          </div>

          {/* Quiet capability index with purposeful accent dots */}
          <div
            className="vf-hero-fade mt-12 pt-6 border-t border-[var(--border)] flex flex-wrap items-center gap-x-7 gap-y-2 text-xs text-[var(--text-secondary)]"
            style={{
              fontFamily: "'JetBrains Mono', monospace",
              animationDelay: '820ms',
            }}
          >
            <span className="inline-flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-cyan)]" />
              01 / Website Studio
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--success)]" />
              02 / Mobile Studio
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
              03 / URL &amp; AI Import
            </span>
          </div>
        </div>
      </div>

      {/* Subtle scroll cue */}
      <button
        type="button"
        onClick={onExploreStudio}
        aria-label="Scroll to studio introduction"
        className="vf-hero-fade hidden sm:inline-flex items-center gap-1.5 absolute bottom-6 left-1/2 -translate-x-1/2 z-10 text-[11px] font-mono text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
        style={{ animationDelay: '950ms' }}
      >
        <span>Scroll</span>
        <ArrowDown size={12} />
      </button>
    </section>
  );
}
