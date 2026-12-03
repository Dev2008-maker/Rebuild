import { useState } from 'react';
import {
  Monitor,
  Tablet,
  Smartphone,
  Sliders,
  Download,
  Layers,
  ArrowRight,
} from 'lucide-react';
import { useRevealOnScroll, useScrollProgressVar } from './useScrollMotion';
import type { StudioMode } from '../types/componentModel';

interface WebsiteShowcaseProps {
  onOpenStudio: (mode: StudioMode) => void;
}

const CAPABILITIES = [
  'Responsive desktop, tablet, and mobile viewports',
  'Structured drag-and-drop layout and block palette',
  'Real-time CSS inspector and multi-page management',
  'Self-contained HTML, CSS, and JS ZIP export',
];

export default function WebsiteShowcase({ onOpenStudio }: WebsiteShowcaseProps) {
  const { ref: revealRef, isVisible } = useRevealOnScroll<HTMLElement>(0.01);
  const scrollStageRef = useScrollProgressVar<HTMLDivElement>();
  const [viewport, setViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [selectedBlock, setSelectedBlock] = useState<'Hero' | 'Pricing' | 'Navbar'>('Hero');

  return (
    <section
      id="website-showcase"
      ref={revealRef}
      className="bg-[var(--surface-raised)] py-20 sm:py-28 border-b border-[var(--border)] overflow-hidden"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div
          className="vf-reveal grid grid-cols-1 lg:grid-cols-12 gap-8 items-end mb-12"
          data-visible={isVisible}
        >
          <div className="lg:col-span-7">
            <p
              className="text-xs font-medium tracking-[0.12em] uppercase text-[var(--accent-cyan)]"
              style={{ fontFamily: "'JetBrains Mono', monospace" }}
            >
              02 / Website Studio
            </p>
            <h2 className="mt-3 text-3xl sm:text-5xl font-semibold tracking-[-0.03em] leading-[1.08] text-[var(--text-primary)]">
              Precision visual editing for the web.
            </h2>
          </div>
          <div className="lg:col-span-5">
            <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
              Compose multi-page layouts on an interactive canvas, inspect every CSS token, preview across breakpoints, and export production-ready ZIP bundles.
            </p>
          </div>
        </div>

        {/* Scroll-linked Realistic Website Editor Stage */}
        <div
          ref={scrollStageRef}
          className="vf-scroll-stage rounded-2xl border border-[var(--border)] bg-[var(--surface-raised)] p-2 sm:p-3 shadow-xl"
        >
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)] overflow-hidden">
            {/* Editor Top Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-4 py-2.5">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[var(--border)]" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[var(--border)]" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[var(--border)]" />
                </div>
                <span className="text-xs font-semibold text-[var(--text-primary)]">
                  Website Studio — architecture-portfolio.vf
                </span>
              </div>

              {/* Live Breakpoint Switcher */}
              <div className="flex items-center rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-0.5">
                <button
                  type="button"
                  onClick={() => setViewport('desktop')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                    viewport === 'desktop'
                      ? 'bg-[var(--surface)] text-[var(--accent)] shadow-2xs'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Monitor size={12} />
                  <span>Desktop</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewport('tablet')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                    viewport === 'tablet'
                      ? 'bg-[var(--surface)] text-[var(--accent)] shadow-2xs'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Tablet size={12} />
                  <span>Tablet</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewport('mobile')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                    viewport === 'mobile'
                      ? 'bg-[var(--surface)] text-[var(--accent)] shadow-2xs'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Smartphone size={12} />
                  <span>Mobile</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => onOpenStudio('website')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-[11px] font-medium text-white hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
              >
                <Download size={12} />
                <span>Export ZIP</span>
              </button>
            </div>

            {/* 3-Pane Editor Layout (Sidebars visible on lg+ so tablet 768px has zero overflow) */}
            <div className="grid grid-cols-12 min-h-[380px] sm:min-h-[430px]">
              {/* Left Block Palette */}
              <div className="col-span-3 hidden lg:flex flex-col justify-between border-r border-[var(--border)] bg-[var(--surface)] p-3.5">
                <div>
                  <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--text-muted)] mb-3">
                    <span>Component Palette</span>
                    <Layers size={12} />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {['Navbar', 'Hero', 'Grid', 'Card', 'Button', '3D Block'].map((block) => (
                      <button
                        key={block}
                        type="button"
                        onClick={() => {
                          if (block === 'Navbar' || block === 'Hero') setSelectedBlock(block);
                        }}
                        className="rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-2 py-2.5 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors cursor-pointer"
                      >
                        {block}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-[var(--border)]">
                  <div className="text-[11px] font-semibold text-[var(--text-muted)] mb-2">Pages</div>
                  <div className="space-y-1 text-xs">
                    <div className="rounded-md bg-[var(--accent-soft)] border border-[var(--accent)]/40 px-2.5 py-1.5 font-medium text-[var(--accent)]">
                      index.html
                    </div>
                    <div className="rounded-md px-2.5 py-1.5 text-[var(--text-secondary)]">about.html</div>
                    <div className="rounded-md px-2.5 py-1.5 text-[var(--text-secondary)]">contact.html</div>
                  </div>
                </div>
              </div>

              {/* Center Live User Website Canvas (retains user's light website colors) */}
              <div
                className="col-span-12 lg:col-span-6 bg-[var(--background)] p-4 sm:p-6 flex items-center justify-center"
                style={{
                  backgroundImage: 'radial-gradient(var(--canvas-dot) 1px, transparent 1px)',
                  backgroundSize: '16px 16px',
                }}
              >
                <div
                  className={`rounded-lg border border-[#E2E8F0] bg-white text-[#111827] shadow-md overflow-hidden transition-[width] duration-300 ${
                    viewport === 'mobile'
                      ? 'w-[240px]'
                      : viewport === 'tablet'
                      ? 'w-[360px] max-w-full'
                      : 'w-full max-w-[480px]'
                  }`}
                >
                  <div
                    onClick={() => setSelectedBlock('Navbar')}
                    className={`flex items-center justify-between px-4 py-2.5 border-b border-[#E2E8F0] cursor-pointer ${
                      selectedBlock === 'Navbar' ? 'outline-2 outline-[#6D28D9] -outline-offset-2' : ''
                    }`}
                  >
                    <span className="text-[11px] font-semibold text-[#111827]">Atelier</span>
                    <div className="flex gap-3 text-[10px] text-[#64748B]">
                      <span>Work</span>
                      <span>Studio</span>
                      <span>Contact</span>
                    </div>
                  </div>

                  <div
                    onClick={() => setSelectedBlock('Hero')}
                    className={`p-5 cursor-pointer ${
                      selectedBlock === 'Hero' ? 'outline-2 outline-[#6D28D9] -outline-offset-2' : ''
                    }`}
                  >
                    <div className="text-[10px] font-mono text-[#6D28D9]">01 / FEATURED</div>
                    <div className="mt-1.5 text-base font-semibold tracking-tight text-[#111827]">
                      Architectural systems for modern brands
                    </div>
                    <div className="mt-2 h-1.5 w-4/5 rounded-xs bg-[#E2E8F0]" />
                    <div className="mt-1 h-1.5 w-3/5 rounded-xs bg-[#F1F5F9]" />
                    <div className="mt-4 flex items-center gap-2">
                      <span className="rounded bg-[#6D28D9] px-3 py-1 text-[10px] font-medium text-white">
                        View Case Study
                      </span>
                      <span className="rounded border border-[#E2E8F0] px-3 py-1 text-[10px] font-medium text-[#111827]">
                        Archive
                      </span>
                    </div>
                  </div>

                  <div
                    onClick={() => setSelectedBlock('Pricing')}
                    className={`grid gap-2 px-5 pb-5 cursor-pointer ${
                      viewport === 'mobile' ? 'grid-cols-1' : 'grid-cols-3'
                    } ${
                      selectedBlock === 'Pricing' ? 'outline-2 outline-[#6D28D9] -outline-offset-2' : ''
                    }`}
                  >
                    {[
                      { label: 'Identity', val: '2026' },
                      { label: 'Systems', val: 'v2.4' },
                      { label: 'Export', val: 'ZIP' },
                    ].map((card) => (
                      <div
                        key={card.label}
                        className="rounded border border-[#E2E8F0] bg-[#F8FAFC] p-2.5"
                      >
                        <div className="text-[9px] font-mono text-[#64748B]">{card.val}</div>
                        <div className="mt-1 text-[11px] font-medium text-[#111827]">
                          {card.label}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Contextual Inspector */}
              <div className="col-span-3 hidden lg:flex flex-col justify-between border-l border-[var(--border)] bg-[var(--surface)] p-3.5">
                <div>
                  <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--text-muted)] mb-3">
                    <span>Inspector</span>
                    <Sliders size={12} />
                  </div>
                  <div className="space-y-3 text-[11px]">
                    <div>
                      <span className="text-[var(--text-muted)]">Selected Element</span>
                      <div className="mt-1 rounded border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-2.5 py-1.5 font-medium text-[var(--accent)]">
                        {selectedBlock} Section
                      </div>
                    </div>
                    <div>
                      <span className="text-[var(--text-muted)]">Viewport Width</span>
                      <div className="mt-1 rounded border border-[var(--border)] bg-[var(--surface-raised)] px-2.5 py-1.5 font-mono text-[var(--text-primary)] tabular-nums">
                        {viewport === 'desktop' ? '1440px' : viewport === 'tablet' ? '768px' : '375px'}
                      </div>
                    </div>
                    <div>
                      <span className="text-[var(--text-muted)]">Background</span>
                      <div className="mt-1 flex items-center gap-2 rounded border border-[var(--border)] bg-[var(--surface-raised)] px-2.5 py-1.5">
                        <span className="h-3.5 w-3.5 rounded border border-[var(--border)] bg-white" />
                        <span className="font-mono text-[var(--text-primary)]">#FFFFFF</span>
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenStudio('website')}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors cursor-pointer"
                >
                  <span>Open Website Studio</span>
                  <ArrowRight size={12} />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Concise capability list */}
        <div
          className="vf-reveal mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
          data-visible={isVisible}
        >
          {CAPABILITIES.map((cap, idx) => (
            <div
              key={cap}
              className="rounded-lg border border-[var(--border)] bg-[var(--background)] px-4 py-3.5 text-xs text-[var(--text-secondary)] flex items-start gap-2.5"
            >
              <span className="font-mono text-[var(--accent)] shrink-0">0{idx + 1}</span>
              <span>{cap}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
