import { useState } from 'react';
import {
  Globe,
  Smartphone,
  Box,
  ArrowRight,
  Sliders,
  Layers,
} from 'lucide-react';
import type { StudioMode } from '../types/componentModel';

interface HeroSectionProps {
  onOpenStudio: (mode: StudioMode) => void;
  onExploreTemplates: () => void;
}

const PREVIEW_MODES: {
  id: StudioMode;
  label: string;
  filename: string;
  readout: string;
  icon: typeof Globe;
}[] = [
  {
    id: 'website',
    label: 'Website',
    filename: 'landing-v2.vf',
    readout: '1440 × 900',
    icon: Globe,
  },
  {
    id: 'mobile',
    label: 'Mobile App',
    filename: 'fintech-app.vf',
    readout: '390 × 844 · Expo',
    icon: Smartphone,
  },
  {
    id: 'three3d',
    label: '3D Scene',
    filename: 'orbital-stage.3d',
    readout: 'Three.js · WebGL',
    icon: Box,
  },
];

export default function HeroSection({
  onOpenStudio,
  onExploreTemplates,
}: HeroSectionProps) {
  const [previewMode, setPreviewMode] = useState<StudioMode>('website');
  const activeMeta = PREVIEW_MODES.find((m) => m.id === previewMode) || PREVIEW_MODES[0];

  return (
    <section
      id="hero"
      className="relative overflow-hidden bg-[#FAFAFB] border-b border-[#E4E4E7] pt-14 pb-16 sm:pt-20 sm:pb-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Asymmetric 5/7 split: editorial copy left, interactive studio preview right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left — Studio Positioning & CTAs */}
          <div className="lg:col-span-5 max-w-xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#71717A]">
              Visual Creation Studio
            </p>

            <h1 className="mt-3 text-4xl font-semibold tracking-[-0.03em] text-[#18181B] sm:text-5xl lg:text-[50px] leading-[1.08]">
              Design websites, mobile apps, and 3D scenes
            </h1>

            <p className="mt-5 text-base leading-relaxed text-[#52525B]">
              A browser-native visual studio with structured layout editing, multi-screen mobile prototyping, and real-time Three.js scenes. Export clean HTML/CSS or runnable Expo projects.
            </p>

            {/* Exactly one primary CTA and one secondary CTA */}
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                onClick={() => onOpenStudio(previewMode === 'three3d' ? 'website' : previewMode)}
                className="inline-flex items-center gap-2 rounded-lg bg-[#6D28D9] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#5B21B6] transition-colors cursor-pointer"
              >
                <span>Open studio</span>
                <ArrowRight size={15} />
              </button>

              <button
                onClick={onExploreTemplates}
                className="inline-flex items-center gap-2 rounded-lg border border-[#E4E4E7] bg-white px-5 py-2.5 text-sm font-medium text-[#18181B] hover:bg-[#F4F4F5] transition-colors cursor-pointer"
              >
                <span>Browse templates</span>
              </button>
            </div>

            {/* Quiet studio mode switcher (no decorative pills) */}
            <div className="mt-10 pt-6 border-t border-[#E4E4E7]">
              <div className="text-[11px] font-medium text-[#71717A] mb-3">
                Inspect workspace mode
              </div>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                {PREVIEW_MODES.map((mode) => {
                  const Icon = mode.icon;
                  const isActive = previewMode === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setPreviewMode(mode.id)}
                      className={`inline-flex items-center gap-1.5 text-[13px] font-medium transition-colors cursor-pointer pb-1 border-b-2 ${
                        isActive
                          ? 'border-[#6D28D9] text-[#18181B]'
                          : 'border-transparent text-[#71717A] hover:text-[#18181B]'
                      }`}
                    >
                      <Icon size={14} className={isActive ? 'text-[#6D28D9]' : 'text-[#71717A]'} />
                      <span>{mode.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right — Realistic VisualForge Studio Preview */}
          <div className="lg:col-span-7">
            <div className="rounded-xl border border-[#E4E4E7] bg-white shadow-[0_12px_36px_rgba(24,24,27,0.06)] overflow-hidden">
              {/* Studio Top Toolbar */}
              <div className="flex h-11 items-center justify-between border-b border-[#E4E4E7] bg-[#FAFAFB] px-3.5 gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#D4D4D8]" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[#D4D4D8]" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[#D4D4D8]" />
                  </div>
                  <span className="text-xs font-medium text-[#18181B] truncate">
                    {activeMeta.filename}
                  </span>
                </div>

                {/* Mode tabs inside studio bar */}
                <div className="hidden sm:flex items-center rounded-md border border-[#E4E4E7] bg-[#F4F4F5] p-0.5">
                  {PREVIEW_MODES.map((mode) => {
                    const active = previewMode === mode.id;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => setPreviewMode(mode.id)}
                        className={`rounded px-2.5 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                          active
                            ? 'bg-white text-[#18181B] shadow-2xs'
                            : 'text-[#71717A] hover:text-[#18181B]'
                        }`}
                      >
                        {mode.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="hidden md:inline-block rounded border border-[#E4E4E7] bg-white px-2 py-0.5 text-[10px] font-mono text-[#71717A] tabular-nums">
                    {activeMeta.readout}
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenStudio(previewMode === 'three3d' ? 'website' : previewMode)}
                    className="rounded-md bg-[#6D28D9] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#5B21B6] transition-colors cursor-pointer"
                  >
                    Launch
                  </button>
                </div>
              </div>

              {/* Three-panel Studio Workspace */}
              <div className="grid grid-cols-12 h-[340px] sm:h-[390px] overflow-hidden">
                {/* Left Sidebar: Blocks / Components / Geometries */}
                <div className="col-span-3 border-r border-[#E4E4E7] bg-white p-3 hidden sm:flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[#71717A] mb-2">
                      <span>
                        {previewMode === 'website'
                          ? 'Blocks'
                          : previewMode === 'mobile'
                          ? 'Components'
                          : 'Geometries'}
                      </span>
                      <Layers size={11} />
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(previewMode === 'website'
                        ? ['Navbar', 'Hero', 'Grid', '3D Embed', 'Pricing', 'Footer']
                        : previewMode === 'mobile'
                        ? ['TopBar', 'Card', 'Input', 'Button', 'List', 'TabBar']
                        : ['Sphere', 'Torus', 'Box', 'Text 3D', 'Ring', 'Light']
                      ).map((item) => (
                        <div
                          key={item}
                          className="rounded border border-[#E4E4E7] bg-[#FAFAFB] px-1.5 py-1.5 text-center text-[10px] font-medium text-[#52525B]"
                        >
                          {item}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#E4E4E7]">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-[#71717A] mb-1.5">
                      {previewMode === 'website'
                        ? 'Pages'
                        : previewMode === 'mobile'
                        ? 'Screens'
                        : 'Scene Tree'}
                    </div>
                    <div className="space-y-1">
                      {(previewMode === 'website'
                        ? ['Home', 'Product', 'Pricing']
                        : previewMode === 'mobile'
                        ? ['Overview', 'Activity', 'Settings']
                        : ['Orbital Core', 'Outer Ring', 'Studio Grid']
                      ).map((node, idx) => (
                        <div
                          key={node}
                          className={`rounded px-2 py-1 text-[10px] font-medium ${
                            idx === 0
                              ? 'bg-[#F5F3FF] text-[#6D28D9] border border-[#DDD6FE]'
                              : 'text-[#52525B]'
                          }`}
                        >
                          {node}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Center Canvas */}
                <div
                  className={`col-span-12 sm:col-span-6 flex items-center justify-center p-4 relative overflow-hidden ${
                    previewMode === 'three3d' ? 'bg-[#18181B]' : 'bg-[#F4F4F5]'
                  }`}
                  style={
                    previewMode === 'three3d'
                      ? {
                          backgroundImage:
                            'linear-gradient(to right, rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.05) 1px, transparent 1px)',
                          backgroundSize: '24px 24px',
                        }
                      : {
                          backgroundImage: 'radial-gradient(#D4D4D8 1px, transparent 1px)',
                          backgroundSize: '16px 16px',
                        }
                  }
                >
                  {previewMode === 'website' && (
                    <div className="w-full max-w-[300px] rounded-md border border-[#E4E4E7] bg-white shadow-sm overflow-hidden">
                      <div className="flex items-center justify-between border-b border-[#E4E4E7] px-3 py-2">
                        <div className="flex items-center gap-1.5">
                          <span className="h-2 w-2 rounded-xs bg-[#6D28D9]" />
                          <span className="text-[10px] font-semibold text-[#18181B]">Acme Studio</span>
                        </div>
                        <div className="flex gap-2.5 text-[8px] font-medium text-[#71717A]">
                          <span>Product</span>
                          <span>Pricing</span>
                          <span>Docs</span>
                        </div>
                      </div>
                      <div className="p-4">
                        <div className="h-2 w-28 rounded-xs bg-[#18181B]" />
                        <div className="mt-2 h-1.5 w-full rounded-xs bg-[#E4E4E7]" />
                        <div className="mt-1 h-1.5 w-4/5 rounded-xs bg-[#E4E4E7]" />
                        <div className="mt-3 flex items-center gap-2">
                          <div className="h-5 w-16 rounded bg-[#6D28D9]" />
                          <div className="h-5 w-14 rounded border border-[#E4E4E7] bg-[#FAFAFB]" />
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-2 px-4 pb-4">
                        {[0, 1, 2].map((card) => (
                          <div key={card} className="rounded border border-[#E4E4E7] bg-[#FAFAFB] p-2">
                            <div className="h-6 rounded-xs bg-[#E4E4E7]/70 mb-1.5" />
                            <div className="h-1 w-full rounded-xs bg-[#D4D4D8]" />
                            <div className="mt-1 h-1 w-2/3 rounded-xs bg-[#E4E4E7]" />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {previewMode === 'mobile' && (
                    <div className="w-[168px] rounded-[24px] border-[3px] border-[#18181B] bg-white shadow-md overflow-hidden">
                      {/* Dynamic Island + Status */}
                      <div className="flex items-center justify-between px-3.5 pt-2 pb-1.5">
                        <span className="text-[8px] font-semibold text-[#18181B] tabular-nums">9:41</span>
                        <div className="h-2.5 w-10 rounded-full bg-[#18181B]" />
                        <span className="text-[8px] font-medium text-[#71717A]">5G</span>
                      </div>
                      {/* App Body */}
                      <div className="px-3 py-2 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <div className="h-2 w-14 rounded-xs bg-[#18181B]" />
                          <div className="h-4 w-4 rounded-full bg-[#F4F4F5] border border-[#E4E4E7]" />
                        </div>
                        <div className="rounded-xl bg-[#6D28D9] p-2.5 text-white">
                          <div className="text-[8px] opacity-80">Total Balance</div>
                          <div className="mt-0.5 text-xs font-semibold tabular-nums">$14,820.00</div>
                          <div className="mt-2 h-1 w-12 rounded-full bg-white/30" />
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          <div className="rounded-lg border border-[#E4E4E7] bg-[#FAFAFB] p-2">
                            <div className="h-1.5 w-8 rounded-xs bg-[#18181B]" />
                            <div className="mt-1.5 h-1 w-10 rounded-xs bg-[#D4D4D8]" />
                          </div>
                          <div className="rounded-lg border border-[#E4E4E7] bg-[#FAFAFB] p-2">
                            <div className="h-1.5 w-8 rounded-xs bg-[#18181B]" />
                            <div className="mt-1.5 h-1 w-10 rounded-xs bg-[#D4D4D8]" />
                          </div>
                        </div>
                      </div>
                      {/* Bottom Tab Bar */}
                      <div className="mt-2 flex items-center justify-around border-t border-[#E4E4E7] bg-[#FAFAFB] py-2 px-3">
                        <span className="h-2 w-2 rounded-full bg-[#6D28D9]" />
                        <span className="h-2 w-2 rounded-full bg-[#D4D4D8]" />
                        <span className="h-2 w-2 rounded-full bg-[#D4D4D8]" />
                      </div>
                    </div>
                  )}

                  {previewMode === 'three3d' && (
                    <div className="relative w-full h-full flex flex-col items-center justify-center">
                      {/* Clean geometric 3D scene schematic */}
                      <svg
                        viewBox="0 0 220 180"
                        className="w-48 h-40"
                        aria-label="3D Scene Viewport Preview"
                      >
                        {/* Perspective floor ellipse */}
                        <ellipse
                          cx="110"
                          cy="132"
                          rx="74"
                          ry="18"
                          fill="none"
                          stroke="#3F3F46"
                          strokeWidth="1"
                          strokeDasharray="3 3"
                        />
                        {/* Outer orbital ring */}
                        <ellipse
                          cx="110"
                          cy="84"
                          rx="66"
                          ry="24"
                          transform="rotate(-18 110 84)"
                          fill="none"
                          stroke="#A1A1AA"
                          strokeWidth="1.5"
                        />
                        {/* Solid purple core icosahedron/sphere */}
                        <circle cx="110" cy="84" r="32" fill="#6D28D9" />
                        <ellipse
                          cx="110"
                          cy="84"
                          rx="32"
                          ry="11"
                          fill="none"
                          stroke="#DDD6FE"
                          strokeWidth="1"
                          opacity="0.7"
                        />
                        <ellipse
                          cx="110"
                          cy="84"
                          rx="11"
                          ry="32"
                          fill="none"
                          stroke="#DDD6FE"
                          strokeWidth="1"
                          opacity="0.7"
                        />
                        {/* Orbiting satellite node */}
                        <circle cx="168" cy="64" r="7" fill="#F4F4F5" />
                      </svg>
                      <div className="absolute bottom-2.5 left-3 flex items-center gap-2 font-mono text-[9px] text-[#A1A1AA] tabular-nums">
                        <span>X 0.0</span>
                        <span>Y 1.2</span>
                        <span>Z 0.0</span>
                      </div>
                      <div className="absolute bottom-2.5 right-3 font-mono text-[9px] text-[#A1A1AA] tabular-nums">
                        OrbitControls · 60fps
                      </div>
                    </div>
                  )}
                </div>

                {/* Right Inspector */}
                <div className="col-span-3 border-l border-[#E4E4E7] bg-white p-3 hidden sm:flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[#71717A] mb-3">
                      <span>Inspector</span>
                      <Sliders size={11} />
                    </div>

                    <div className="space-y-3">
                      <div>
                        <div className="text-[10px] font-medium text-[#71717A]">
                          {previewMode === 'three3d' ? 'Material' : 'Selection'}
                        </div>
                        <div className="mt-1 rounded border border-[#E4E4E7] bg-[#FAFAFB] px-2 py-1 text-[10px] font-medium text-[#18181B]">
                          {previewMode === 'website'
                            ? 'PrimaryButton'
                            : previewMode === 'mobile'
                            ? 'BalanceCard'
                            : 'Standard PBR'}
                        </div>
                      </div>

                      <div>
                        <div className="text-[10px] font-medium text-[#71717A]">Accent</div>
                        <div className="flex items-center gap-2 mt-1">
                          <div className="h-4 w-4 rounded border border-[#E4E4E7] bg-[#6D28D9]" />
                          <span className="text-[10px] font-mono text-[#52525B] tabular-nums">#6D28D9</span>
                        </div>
                      </div>

                      <div>
                        <div className="text-[10px] font-medium text-[#71717A]">
                          {previewMode === 'three3d' ? 'Metalness' : 'Radius'}
                        </div>
                        <div className="mt-1 rounded border border-[#E4E4E7] bg-[#F4F4F5] px-2 py-1 text-[10px] font-mono text-[#52525B] tabular-nums">
                          {previewMode === 'website'
                            ? '8px'
                            : previewMode === 'mobile'
                            ? '16px'
                            : '0.85'}
                        </div>
                      </div>

                      <div>
                        <div className="text-[10px] font-medium text-[#71717A]">
                          {previewMode === 'three3d' ? 'Animation' : 'Action'}
                        </div>
                        <div className="mt-1 rounded border border-[#DDD6FE] bg-[#F5F3FF] px-2 py-1 text-[10px] font-medium text-[#6D28D9]">
                          {previewMode === 'website'
                            ? 'Navigate → Pricing'
                            : previewMode === 'mobile'
                            ? 'Push → Activity'
                            : 'Spin 0.4 rad/s'}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[#E4E4E7] flex items-center justify-between text-[10px] text-[#71717A]">
                    <span>Target</span>
                    <span className="font-mono text-[#18181B]">
                      {previewMode === 'website'
                        ? 'HTML/CSS'
                        : previewMode === 'mobile'
                        ? 'Expo 52'
                        : 'WebGL'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
