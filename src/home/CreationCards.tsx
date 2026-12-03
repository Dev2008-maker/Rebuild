import {
  Globe,
  Smartphone,
  Box,
  ArrowRight,
  FilePlus,
} from 'lucide-react';
import type { StudioMode } from '../types/componentModel';

interface CreationCardsProps {
  onOpenStudio: (mode: StudioMode) => void;
  onExploreTemplates: () => void;
  onNewBlankProject: (mode: StudioMode) => void;
}

export default function CreationCards({
  onOpenStudio,
  onNewBlankProject,
}: CreationCardsProps) {
  return (
    <section className="py-16 bg-white border-b border-[#E4E4E7]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-10">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#71717A]">
            Three Creation Engines
          </p>
          <h2 className="mt-2 text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#18181B]">
            Choose your studio
          </h2>
          <p className="mt-2 text-sm text-[#52525B] leading-relaxed">
            Dedicated visual editors for responsive websites, native mobile applications, and interactive 3D web scenes.
          </p>
        </div>

        {/* Balanced 3-column studio grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* 1. Website Studio */}
          <div
            onClick={() => onOpenStudio('website')}
            className="group flex flex-col justify-between rounded-xl border border-[#E4E4E7] bg-white p-6 transition-colors hover:border-[#6D28D9] cursor-pointer"
          >
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E4E4E7] bg-[#FAFAFB] text-[#18181B]">
                  <Globe size={18} />
                </div>
                <span className="text-[11px] font-mono text-[#71717A]">GrapesJS · ZIP</span>
              </div>
              <h3 className="text-base font-semibold text-[#18181B]">
                Website Studio
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#52525B]">
                Multi-page drag-and-drop web builder with responsive breakpoints, style inspector, and clean HTML/CSS ZIP export.
              </p>
            </div>

            {/* Clean website schematic */}
            <div className="mt-6 rounded-lg bg-[#FAFAFB] border border-[#E4E4E7] p-3 space-y-2">
              <div className="flex items-center justify-between">
                <div className="h-1.5 w-14 rounded-xs bg-[#6D28D9]" />
                <div className="flex gap-1">
                  <div className="h-1 w-4 rounded-xs bg-[#D4D4D8]" />
                  <div className="h-1 w-4 rounded-xs bg-[#D4D4D8]" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-1.5 pt-1">
                <div className="h-6 rounded-xs bg-white border border-[#E4E4E7]" />
                <div className="h-6 rounded-xs bg-white border border-[#E4E4E7]" />
                <div className="h-6 rounded-xs bg-white border border-[#E4E4E7]" />
              </div>
            </div>

            <div className="mt-5 flex items-center gap-1.5 text-[13px] font-medium text-[#6D28D9]">
              <span>Open Website Studio</span>
              <ArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
            </div>
          </div>

          {/* 2. Mobile App Studio */}
          <div
            onClick={() => onOpenStudio('mobile')}
            className="group flex flex-col justify-between rounded-xl border border-[#E4E4E7] bg-white p-6 transition-colors hover:border-[#6D28D9] cursor-pointer"
          >
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E4E4E7] bg-[#FAFAFB] text-[#18181B]">
                  <Smartphone size={18} />
                </div>
                <span className="text-[11px] font-mono text-[#71717A]">Expo · React Native</span>
              </div>
              <h3 className="text-base font-semibold text-[#18181B]">
                Mobile App Studio
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#52525B]">
                Design multi-screen iOS and Android flows inside a realistic device frame and export runnable Expo projects.
              </p>
            </div>

            {/* Clean mobile schematic */}
            <div className="mt-6 rounded-lg bg-[#FAFAFB] border border-[#E4E4E7] p-3 flex items-center justify-center">
              <div className="h-14 w-9 rounded-lg border-2 border-[#18181B] bg-white flex flex-col justify-between p-1">
                <div className="h-1 w-3.5 rounded-full bg-[#18181B] mx-auto" />
                <div className="space-y-1">
                  <div className="h-2 w-full bg-[#F4F4F5] rounded-xs" />
                  <div className="h-2.5 w-full bg-[#6D28D9] rounded-xs" />
                </div>
                <div className="h-1 w-full bg-[#E4E4E7] rounded-full" />
              </div>
            </div>

            <div className="mt-5 flex items-center gap-1.5 text-[13px] font-medium text-[#6D28D9]">
              <span>Open Mobile Studio</span>
              <ArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
            </div>
          </div>

          {/* 3. 3D Web Studio */}
          <div
            onClick={() => onOpenStudio('website')}
            className="group flex flex-col justify-between rounded-xl border border-[#E4E4E7] bg-white p-6 transition-colors hover:border-[#6D28D9] cursor-pointer"
          >
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E4E4E7] bg-[#FAFAFB] text-[#18181B]">
                  <Box size={18} />
                </div>
                <span className="text-[11px] font-mono text-[#71717A]">Three.js · WebGL</span>
              </div>
              <h3 className="text-base font-semibold text-[#18181B]">
                3D Web Studio
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#52525B]">
                Compose interactive 3D geometries, PBR materials, lighting, and scene presets directly in the browser.
              </p>
            </div>

            {/* Clean 3D viewport schematic */}
            <div className="mt-6 rounded-lg bg-[#18181B] border border-[#27272A] p-3 flex items-center justify-center h-[82px]">
              <svg viewBox="0 0 120 56" className="w-28 h-12" aria-hidden="true">
                <ellipse cx="60" cy="44" rx="42" ry="7" fill="none" stroke="#3F3F46" strokeWidth="1" />
                <ellipse
                  cx="60"
                  cy="27"
                  rx="30"
                  ry="10"
                  transform="rotate(-14 60 27)"
                  fill="none"
                  stroke="#A1A1AA"
                  strokeWidth="1.2"
                />
                <circle cx="60" cy="27" r="12" fill="#6D28D9" />
              </svg>
            </div>

            <div className="mt-5 flex items-center gap-1.5 text-[13px] font-medium text-[#6D28D9]">
              <span>Open 3D Studio</span>
              <ArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
            </div>
          </div>
        </div>

        {/* Compact blank-canvas quick bar */}
        <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[#E4E4E7] bg-[#FAFAFB] px-5 py-3.5">
          <div className="flex items-center gap-2.5 text-xs text-[#52525B]">
            <FilePlus size={15} className="text-[#71717A]" />
            <span>
              <strong className="font-medium text-[#18181B]">Start from scratch:</strong> Open an empty canvas without a starter template.
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => onNewBlankProject('website')}
              className="rounded-lg border border-[#E4E4E7] bg-white px-3 py-1.5 text-xs font-medium text-[#18181B] hover:border-[#6D28D9] hover:text-[#6D28D9] transition-colors cursor-pointer"
            >
              Blank website
            </button>
            <button
              onClick={() => onNewBlankProject('mobile')}
              className="rounded-lg border border-[#E4E4E7] bg-white px-3 py-1.5 text-xs font-medium text-[#18181B] hover:border-[#6D28D9] hover:text-[#6D28D9] transition-colors cursor-pointer"
            >
              Blank mobile app
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
