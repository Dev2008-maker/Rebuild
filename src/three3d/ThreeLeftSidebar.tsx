import { useState } from 'react';
import {
  Box,
  Circle,
  Disc,
  Sparkles,
  Type,
  Layers,
  Copy,
  Trash2,
  Plus,
  Compass,
} from 'lucide-react';
import type {
  ThreeDObject,
  ThreeDObjectType,
} from '../types/threeDModel';

interface ThreeLeftSidebarProps {
  objects: ThreeDObject[];
  selectedObjectId: string | null;
  onSelectObject: (id: string | null) => void;
  onAddObject: (type: ThreeDObjectType) => void;
  onDuplicateObject: (id: string) => void;
  onDeleteObject: (id: string) => void;
  onApplyPreset: (preset: 'agency' | 'web3' | 'minimal') => void;
}

export default function ThreeLeftSidebar({
  objects,
  selectedObjectId,
  onSelectObject,
  onAddObject,
  onDuplicateObject,
  onDeleteObject,
  onApplyPreset,
}: ThreeLeftSidebarProps) {
  const [activeTab, setActiveTab] = useState<'create' | 'layers' | 'presets'>('create');

  return (
    <aside className="flex w-72 shrink-0 flex-col border-r border-[#E4E4E7] bg-white select-none">
      {/* 3 Tabs Header (Create 3D, Hierarchy/Layers, Presets) */}
      <div className="grid grid-cols-3 border-b border-[#E4E4E7] bg-[#FAFAFC] p-1 gap-1">
        <button
          type="button"
          onClick={() => setActiveTab('create')}
          className={`flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
            activeTab === 'create'
              ? 'bg-white text-[#6D28D9] shadow-2xs font-bold'
              : 'text-[#71717A] hover:text-[#18181B]'
          }`}
        >
          <Plus size={13} />
          <span>Add 3D</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('layers')}
          className={`flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
            activeTab === 'layers'
              ? 'bg-white text-[#6D28D9] shadow-2xs font-bold'
              : 'text-[#71717A] hover:text-[#18181B]'
          }`}
        >
          <Layers size={13} />
          <span>Objects ({objects.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('presets')}
          className={`flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
            activeTab === 'presets'
              ? 'bg-white text-[#6D28D9] shadow-2xs font-bold'
              : 'text-[#71717A] hover:text-[#18181B]'
          }`}
        >
          <Compass size={13} />
          <span>Presets</span>
        </button>
      </div>

      {/* Tab 1: Add 3D Objects */}
      {activeTab === 'create' && (
        <div className="sidebar-scroll flex-1 overflow-y-auto p-3 space-y-3 bg-[#FAFAFC]">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#6D28D9] flex items-center gap-1">
              <Sparkles size={12} /> 3D Geometries & Meshes
            </span>
            <p className="text-[10px] text-zinc-500 mt-0.5">
              Click to insert genuine Three.js 3D objects
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2">
            {/* 1. Add Sphere */}
            <button
              type="button"
              onClick={() => onAddObject('sphere')}
              className="flex items-center justify-between rounded-xl border border-zinc-200 bg-white p-3 hover:border-purple-300 hover:shadow-xs transition-all cursor-pointer group text-left"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-50 text-[#7C3AED] group-hover:scale-105 transition-transform">
                  <Circle size={18} />
                </div>
                <div>
                  <div className="text-xs font-bold text-zinc-900 group-hover:text-[#6D28D9] transition-colors">
                    3D Sphere
                  </div>
                  <div className="text-[10px] text-zinc-500">Smooth shaded celestial orb</div>
                </div>
              </div>
              <Plus size={14} className="text-zinc-400 group-hover:text-[#6D28D9]" />
            </button>

            {/* 2. Add Cube */}
            <button
              type="button"
              onClick={() => onAddObject('cube')}
              className="flex items-center justify-between rounded-xl border border-zinc-200 bg-white p-3 hover:border-purple-300 hover:shadow-xs transition-all cursor-pointer group text-left"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 group-hover:scale-105 transition-transform">
                  <Box size={18} />
                </div>
                <div>
                  <div className="text-xs font-bold text-zinc-900 group-hover:text-[#6D28D9] transition-colors">
                    3D Cube
                  </div>
                  <div className="text-[10px] text-zinc-500">Geometric monolith box</div>
                </div>
              </div>
              <Plus size={14} className="text-zinc-400 group-hover:text-[#6D28D9]" />
            </button>

            {/* 3. Add Torus */}
            <button
              type="button"
              onClick={() => onAddObject('torus')}
              className="flex items-center justify-between rounded-xl border border-zinc-200 bg-white p-3 hover:border-purple-300 hover:shadow-xs transition-all cursor-pointer group text-left"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-50 text-cyan-600 group-hover:scale-105 transition-transform">
                  <Disc size={18} />
                </div>
                <div>
                  <div className="text-xs font-bold text-zinc-900 group-hover:text-[#6D28D9] transition-colors">
                    3D Torus
                  </div>
                  <div className="text-[10px] text-zinc-500">Cyber ring / torus knot</div>
                </div>
              </div>
              <Plus size={14} className="text-zinc-400 group-hover:text-[#6D28D9]" />
            </button>

            {/* 4. Add Floating Holographic Object */}
            <button
              type="button"
              onClick={() => onAddObject('hologram')}
              className="flex items-center justify-between rounded-xl border border-purple-200 bg-gradient-to-r from-purple-50/50 to-pink-50/50 p-3 hover:border-purple-300 hover:shadow-xs transition-all cursor-pointer group text-left"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-100 text-[#6D28D9] group-hover:scale-105 transition-transform">
                  <Sparkles size={18} />
                </div>
                <div>
                  <div className="text-xs font-bold text-zinc-900 group-hover:text-[#6D28D9] transition-colors">
                    Holographic Crystal
                  </div>
                  <div className="text-[10px] text-zinc-500">Faceted icosahedron gem</div>
                </div>
              </div>
              <Plus size={14} className="text-[#6D28D9]" />
            </button>

            {/* 5. Add 3D Text */}
            <button
              type="button"
              onClick={() => onAddObject('text')}
              className="flex items-center justify-between rounded-xl border border-zinc-200 bg-white p-3 hover:border-purple-300 hover:shadow-xs transition-all cursor-pointer group text-left"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600 group-hover:scale-105 transition-transform">
                  <Type size={18} />
                </div>
                <div>
                  <div className="text-xs font-bold text-zinc-900 group-hover:text-[#6D28D9] transition-colors">
                    3D Spatial Typography
                  </div>
                  <div className="text-[10px] text-zinc-500">Spatial plane typography</div>
                </div>
              </div>
              <Plus size={14} className="text-zinc-400 group-hover:text-[#6D28D9]" />
            </button>
          </div>

          <div className="rounded-xl border border-purple-200 bg-[#FAF5FF] p-3 shadow-2xs text-[11px] text-zinc-600 space-y-1">
            <span className="font-bold text-[#6D28D9] block">💡 Canvas Orbiting:</span>
            <p className="text-[10px] text-zinc-500 leading-relaxed">
              Left-click and drag in the central canvas to orbit the 3D camera. Scroll mouse wheel to zoom in and out.
            </p>
          </div>
        </div>
      )}

      {/* Tab 2: Scene Hierarchy / Objects List */}
      {activeTab === 'layers' && (
        <div className="sidebar-scroll flex-1 overflow-y-auto p-3 space-y-2 bg-[#FAFAFC]">
          <div className="flex items-center justify-between px-1 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
              Active Scene Meshes ({objects.length})
            </span>
          </div>

          {objects.length === 0 ? (
            <div className="rounded-xl border border-dashed border-zinc-200 p-6 text-center text-xs text-zinc-400">
              No objects in the scene. Click "Add 3D" to insert meshes.
            </div>
          ) : (
            objects.map((obj) => {
              const isSelected = obj.id === selectedObjectId;
              return (
                <div
                  key={obj.id}
                  onClick={() => onSelectObject(obj.id)}
                  className={`group flex items-center justify-between rounded-xl border p-2.5 transition-all cursor-pointer ${
                    isSelected
                      ? 'border-[#6D28D9] bg-white shadow-xs'
                      : 'border-zinc-200 bg-white hover:border-zinc-300 hover:bg-zinc-50/60'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: obj.material.color }}
                    />
                    <span className="text-xs font-semibold text-zinc-800 truncate max-w-[130px]">
                      {obj.name}
                    </span>
                  </div>

                  <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDuplicateObject(obj.id);
                      }}
                      title="Duplicate Object"
                      className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 cursor-pointer"
                    >
                      <Copy size={12} />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteObject(obj.id);
                      }}
                      title="Delete Object"
                      className="rounded p-1 text-zinc-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Tab 3: Starter Presets */}
      {activeTab === 'presets' && (
        <div className="sidebar-scroll flex-1 overflow-y-auto p-3 space-y-3 bg-[#FAFAFC]">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#6D28D9]">
              Scene Atmosphere Presets
            </span>
            <p className="text-[10px] text-zinc-500 mt-0.5">
              Instant aesthetic themes and arrangements
            </p>
          </div>

          <div className="space-y-2">
            <button
              type="button"
              onClick={() => onApplyPreset('agency')}
              className="w-full text-left rounded-xl border border-zinc-200 bg-white p-3 hover:border-purple-300 hover:shadow-xs transition-all cursor-pointer"
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold text-zinc-900">Dotlinecode Agency</span>
                <span className="rounded bg-purple-50 px-1.5 py-0.5 text-[9px] font-bold text-[#6D28D9]">
                  Light 3D
                </span>
              </div>
              <p className="text-[11px] text-zinc-500 leading-relaxed">
                White editorial background with floating holographic crystal and chromatic lighting.
              </p>
            </button>

            <button
              type="button"
              onClick={() => onApplyPreset('web3')}
              className="w-full text-left rounded-xl border border-zinc-200 bg-white p-3 hover:border-purple-300 hover:shadow-xs transition-all cursor-pointer"
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold text-zinc-900">ChainGPT Cyber Web3</span>
                <span className="rounded bg-cyan-50 px-1.5 py-0.5 text-[9px] font-bold text-cyan-600">
                  Dark Neon
                </span>
              </div>
              <p className="text-[11px] text-zinc-500 leading-relaxed">
                Dark cinematic background with central glowing cyan/purple cyber torus and particle rings.
              </p>
            </button>

            <button
              type="button"
              onClick={() => onApplyPreset('minimal')}
              className="w-full text-left rounded-xl border border-zinc-200 bg-white p-3 hover:border-purple-300 hover:shadow-xs transition-all cursor-pointer"
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold text-zinc-900">Minimal Studio</span>
                <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[9px] font-bold text-zinc-700">
                  Monochrome
                </span>
              </div>
              <p className="text-[11px] text-zinc-500 leading-relaxed">
                Warm slate minimal backdrop with central rotating geometric sculpture.
              </p>
            </button>
          </div>
        </div>
      )}
    </aside>
  );
}
