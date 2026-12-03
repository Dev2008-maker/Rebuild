import { useState } from 'react';
import { Smartphone, ArrowRight, Layers, Navigation, Code2 } from 'lucide-react';
import { useRevealOnScroll } from './useScrollMotion';
import type { StudioMode } from '../types/componentModel';

interface MobileShowcaseProps {
  onOpenStudio: (mode: StudioMode) => void;
}

const SCREENS = [
  {
    id: 'overview',
    name: 'Overview',
    title: 'Portfolio Balance',
    metric: '$42,890.00',
    delta: '+4.8% this month',
    cta: 'View Breakdown',
    targetId: 'analytics',
    rows: [
      { label: 'Design Systems Retainer', amount: '+$6,400' },
      { label: 'Cloud Infrastructure', amount: '-$340' },
    ],
  },
  {
    id: 'analytics',
    name: 'Analytics',
    title: 'Monthly Allocation',
    metric: '84.2%',
    delta: 'Active utilization',
    cta: 'Proceed to Checkout',
    targetId: 'checkout',
    rows: [
      { label: 'Core Engineering', amount: '62%' },
      { label: 'Mobile Design', amount: '22%' },
    ],
  },
  {
    id: 'checkout',
    name: 'Checkout',
    title: 'Pro Workspace Plan',
    metric: '$29 / mo',
    delta: 'Expo SDK 52 ready',
    cta: 'Back to Overview',
    targetId: 'overview',
    rows: [
      { label: 'Native iOS & Android Screens', amount: 'Included' },
      { label: 'React Native Codegen', amount: 'Included' },
    ],
  },
] as const;

export default function MobileShowcase({ onOpenStudio }: MobileShowcaseProps) {
  const { ref, isVisible } = useRevealOnScroll<HTMLElement>(0.01);
  const [activeScreenId, setActiveScreenId] = useState<(typeof SCREENS)[number]['id']>('overview');
  const activeScreen = SCREENS.find((s) => s.id === activeScreenId) || SCREENS[0];

  return (
    <section
      id="mobile-showcase"
      ref={ref}
      className="bg-[var(--background)] py-24 sm:py-28 border-b border-[var(--border)]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          {/* Left: Interactive Phone Mockup Stage */}
          <div
            className="vf-reveal lg:col-span-6 flex flex-col items-center"
            data-visible={isVisible}
          >
            <div className="mb-6 flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-1">
              {SCREENS.map((scr) => (
                <button
                  key={scr.id}
                  type="button"
                  onClick={() => setActiveScreenId(scr.id)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    activeScreenId === scr.id
                      ? 'bg-[var(--accent)] text-white'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {scr.name}
                </button>
              ))}
            </div>

            {/* Simulated Mobile Device Frame (retains authentic app colors) */}
            <div className="w-[290px] sm:w-[310px] rounded-[40px] border-[6px] border-[#1F2937] bg-white text-[#111827] shadow-2xl overflow-hidden">
              <div className="flex items-center justify-between px-6 pt-3 pb-2">
                <span className="text-[11px] font-semibold tabular-nums">9:41</span>
                <div className="h-3.5 w-16 rounded-full bg-[#111827]" />
                <span className="text-[10px] font-medium text-[#64748B]">5G</span>
              </div>

              <div
                key={activeScreen.id}
                className="vf-hero-fade p-5 min-h-[380px] flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#64748B]">
                      {activeScreen.name}
                    </span>
                    <span className="text-[10px] font-mono text-[#6D28D9]">
                      screen/{activeScreen.id}
                    </span>
                  </div>

                  <div className="mt-4 rounded-2xl bg-[#111827] p-4 text-white">
                    <div className="text-[11px] text-[#A1A1AA]">{activeScreen.title}</div>
                    <div className="mt-1 text-2xl font-semibold tabular-nums">
                      {activeScreen.metric}
                    </div>
                    <div className="mt-2 text-[11px] text-[#A78BFA]">{activeScreen.delta}</div>
                  </div>

                  <div className="mt-4 divide-y divide-[#E2E8F0] rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]">
                    {activeScreen.rows.map((row) => (
                      <div
                        key={row.label}
                        className="flex items-center justify-between px-3.5 py-2.5 text-xs"
                      >
                        <span className="text-[#475569]">{row.label}</span>
                        <span className="font-mono font-medium text-[#111827] tabular-nums">
                          {row.amount}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-5">
                  <button
                    type="button"
                    onClick={() => setActiveScreenId(activeScreen.targetId)}
                    className="w-full rounded-xl bg-[#6D28D9] py-2.5 text-xs font-medium text-white hover:bg-[#5B21B6] transition-colors cursor-pointer"
                  >
                    {activeScreen.cta}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-around border-t border-[#E2E8F0] bg-[#F8FAFC] py-3 px-4">
                {SCREENS.map((scr) => (
                  <button
                    key={scr.id}
                    type="button"
                    onClick={() => setActiveScreenId(scr.id)}
                    className={`text-[10px] font-medium cursor-pointer ${
                      activeScreenId === scr.id ? 'text-[#6D28D9]' : 'text-[#64748B]'
                    }`}
                  >
                    {scr.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Editorial Storytelling & Capabilities */}
          <div
            className="vf-reveal lg:col-span-6"
            data-visible={isVisible}
            style={{ transitionDelay: '100ms' }}
          >
            <p
              className="text-xs font-medium tracking-[0.12em] uppercase text-[var(--success)]"
              style={{ fontFamily: "'JetBrains Mono', monospace" }}
            >
              03 / Mobile Studio
            </p>
            <h2 className="mt-3 text-3xl sm:text-5xl font-semibold tracking-[-0.03em] leading-[1.08] text-[var(--text-primary)]">
              Multi-screen mobile apps, ready for Expo.
            </h2>
            <p className="mt-5 text-base text-[var(--text-secondary)] leading-relaxed max-w-lg">
              Build native mobile layouts, wire screen-to-screen navigation actions, and generate clean React Native TypeScript code with a single export.
            </p>

            <div className="mt-8 space-y-4">
              <div className="flex items-start gap-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-2xs">
                <Layers size={18} className="text-[var(--success)] shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                    27 native mobile blocks
                  </h3>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    Headers, cards, product tiles, inputs, lists, and bottom navigation bars tuned for 390 × 844 viewports.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-2xs">
                <Navigation size={18} className="text-[var(--accent-cyan)] shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                    Interactive screen transitions
                  </h3>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    Link buttons and bottom tabs across screens and test the full flow inside the live device preview.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-2xs">
                <Code2 size={18} className="text-[var(--accent)] shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                    Expo SDK 52 code generation
                  </h3>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    Download a structured React Native project ZIP with typed screens, navigation config, and stylesheets.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-8">
              <button
                type="button"
                onClick={() => onOpenStudio('mobile')}
                className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-white hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
              >
                <Smartphone size={15} />
                <span>Open Mobile Studio</span>
                <ArrowRight size={15} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
