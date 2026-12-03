import { lazy, Suspense, useState } from 'react';
import { Box, ArrowRight, RotateCw } from 'lucide-react';
import { useRevealOnScroll } from './useScrollMotion';
import type { MaterialMode } from './ThreeDShowcaseScene';
import type { StudioMode } from '../types/componentModel';

const ThreeDShowcaseScene = lazy(() => import('./ThreeDShowcaseScene'));

interface ThreeDShowcaseProps {
  onOpenStudio: (mode: StudioMode) => void;
}

const MATERIALS: { id: MaterialMode; label: string; spec: string }[] = [
  { id: 'glass', label: 'Refractive Glass', spec: 'IOR 1.50 · Clearcoat 1.0' },
  { id: 'metal', label: 'Brushed Alloy', spec: 'Metalness 0.92 · Roughness 0.18' },
  { id: 'wireframe', label: 'Spatial Mesh', spec: 'Topology Wireframe' },
];

export default function ThreeDShowcase({ onOpenStudio }: ThreeDShowcaseProps) {
  const { ref, isVisible } = useRevealOnScroll<HTMLElement>(0.01);
  const [materialMode, setMaterialMode] = useState<MaterialMode>('glass');
  const activeSpec = MATERIALS.find((m) => m.id === materialMode)?.spec || '';

  return (
    <section
      id="three-showcase"
      ref={ref}
      className="bg-[var(--surface-raised)] py-20 sm:py-28 border-b border-[var(--border)]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left: Reframed as optional 3D web blocks inside Website Studio */}
          <div className="vf-reveal lg:col-span-5" data-visible={isVisible}>
            <p
              className="text-xs font-medium tracking-[0.12em] uppercase text-[var(--accent-cyan)]"
              style={{ fontFamily: "'JetBrains Mono', monospace" }}
            >
              04 / Optional Website 3D Blocks
            </p>
            <h2 className="mt-3 text-3xl sm:text-5xl font-semibold tracking-[-0.03em] leading-[1.08] text-[var(--text-primary)]">
              Interactive 3D elements inside Website Studio.
            </h2>
            <p className="mt-5 text-base text-[var(--text-secondary)] leading-relaxed">
              Enhance landing pages with optional 3D meshes, pointer-tracked tilt cards, and motion presets—bundled automatically into your static website export.
            </p>

            <div className="mt-8">
              <div className="text-xs font-medium text-[var(--text-secondary)] mb-2.5">
                Inspect shader material preset
              </div>
              <div className="flex flex-wrap gap-2">
                {MATERIALS.map((mat) => {
                  const active = materialMode === mat.id;
                  return (
                    <button
                      key={mat.id}
                      type="button"
                      onClick={() => setMaterialMode(mat.id)}
                      className={`rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                          : 'border-[var(--border)] bg-[var(--surface-raised)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {mat.label}
                    </button>
                  );
                })}
              </div>
              <p
                className="mt-2.5 text-[11px] text-[var(--text-muted)]"
                style={{ fontFamily: "'JetBrains Mono', monospace" }}
              >
                {activeSpec}
              </p>
            </div>

            <div className="mt-8">
              <button
                type="button"
                onClick={() => onOpenStudio('website')}
                className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-white hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
              >
                <Box size={15} />
                <span>Try 3D Blocks in Website Studio</span>
                <ArrowRight size={15} />
              </button>
            </div>
          </div>

          {/* Right: Live Interactive Three.js WebGL Stage */}
          <div
            className="vf-reveal lg:col-span-7"
            data-visible={isVisible}
            style={{ transitionDelay: '100ms' }}
          >
            <div className="rounded-2xl border border-[var(--border)] bg-[#0E1015] overflow-hidden shadow-xl">
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5 text-xs">
                <div className="flex items-center gap-2 text-white font-medium">
                  <Box size={13} className="text-[#A78BFA]" />
                  <span>WebGL Block Preview</span>
                </div>
                <div
                  className="inline-flex items-center gap-1.5 text-[11px] text-[#A1A1AA]"
                  style={{ fontFamily: "'JetBrains Mono', monospace" }}
                >
                  <RotateCw size={11} />
                  <span>Drag to orbit</span>
                </div>
              </div>

              <div className="h-[340px] sm:h-[420px] w-full cursor-grab active:cursor-grabbing">
                <Suspense
                  fallback={
                    <div className="h-full w-full flex items-center justify-center bg-[#0E1015] text-xs font-mono text-[#A1A1AA]">
                      Initializing WebGL preview...
                    </div>
                  }
                >
                  <ThreeDShowcaseScene
                    materialMode={materialMode}
                    className="h-full w-full"
                  />
                </Suspense>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
