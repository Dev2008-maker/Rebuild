import { useState } from 'react';
import {
  Sliders,
  Sun,
  Type,
  Trash2,
  Play,
  Pause,
  Grid,
  Sparkles,
} from 'lucide-react';
import type {
  ThreeDObject,
  ThreeDSceneConfig,
  ThreeDMaterialType,
} from '../types/threeDModel';

interface ThreeRightSidebarProps {
  selectedObject: ThreeDObject | null;
  sceneConfig: ThreeDSceneConfig;
  onUpdateObject: (id: string, partial: Partial<ThreeDObject>) => void;
  onDeleteObject: (id: string) => void;
  onUpdateSceneConfig: (partial: Partial<ThreeDSceneConfig>) => void;
}

const PRESET_COLORS = [
  '#6D28D9', // Deep Purple
  '#8B5CF6', // Purple
  '#06B6D4', // Cyan
  '#3B82F6', // Blue
  '#10B981', // Emerald
  '#EC4899', // Pink
  '#F59E0B', // Amber
  '#EF4444', // Red
  '#FFFFFF', // White
  '#18181B', // Zinc Dark
];

export default function ThreeRightSidebar({
  selectedObject,
  sceneConfig,
  onUpdateObject,
  onDeleteObject,
  onUpdateSceneConfig,
}: ThreeRightSidebarProps) {
  const [activeTab, setActiveTab] = useState<'object' | 'environment' | 'typography'>('object');

  // Helpers for selected object updates
  const updatePos = (index: 0 | 1 | 2, val: number) => {
    if (!selectedObject) return;
    const newPos: [number, number, number] = [...selectedObject.position];
    newPos[index] = val;
    onUpdateObject(selectedObject.id, { position: newPos });
  };

  const updateRot = (index: 0 | 1 | 2, degVal: number) => {
    if (!selectedObject) return;
    const radVal = (degVal * Math.PI) / 180;
    const newRot: [number, number, number] = [...selectedObject.rotation];
    newRot[index] = radVal;
    onUpdateObject(selectedObject.id, { rotation: newRot });
  };

  const updateScale = (val: number) => {
    if (!selectedObject) return;
    onUpdateObject(selectedObject.id, { scale: [val, val, val] });
  };

  const updateMaterial = (partial: Partial<ThreeDObject['material']>) => {
    if (!selectedObject) return;
    onUpdateObject(selectedObject.id, {
      material: { ...selectedObject.material, ...partial },
    });
  };

  const updateAnimation = (partial: Partial<ThreeDObject['animation']>) => {
    if (!selectedObject) return;
    onUpdateObject(selectedObject.id, {
      animation: { ...selectedObject.animation, ...partial },
    });
  };

  const updateSpinSpeed = (index: 0 | 1 | 2, val: number) => {
    if (!selectedObject) return;
    const newSpin: [number, number, number] = [...selectedObject.animation.spinSpeed];
    newSpin[index] = val;
    updateAnimation({ spinSpeed: newSpin });
  };

  return (
    <aside className="flex w-80 shrink-0 flex-col border-l border-[#E4E4E7] bg-white select-none text-xs">
      {/* 3 Tabs Header: Object, Environment, Typography */}
      <div className="grid grid-cols-3 border-b border-[#E4E4E7] bg-[#FAFAFC] p-1 gap-1">
        <button
          type="button"
          onClick={() => setActiveTab('object')}
          className={`flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
            activeTab === 'object'
              ? 'bg-white text-[#6D28D9] shadow-2xs font-bold'
              : 'text-[#71717A] hover:text-[#18181B]'
          }`}
        >
          <Sliders size={13} />
          <span>Object</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('environment')}
          className={`flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
            activeTab === 'environment'
              ? 'bg-white text-[#6D28D9] shadow-2xs font-bold'
              : 'text-[#71717A] hover:text-[#18181B]'
          }`}
        >
          <Sun size={13} />
          <span>Scene</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('typography')}
          className={`flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
            activeTab === 'typography'
              ? 'bg-white text-[#6D28D9] shadow-2xs font-bold'
              : 'text-[#71717A] hover:text-[#18181B]'
          }`}
        >
          <Type size={13} />
          <span>Typography</span>
        </button>
      </div>

      {/* TAB 1: OBJECT PROPERTIES INSPECTOR */}
      {activeTab === 'object' && (
        <div className="sidebar-scroll flex-1 overflow-y-auto p-4 space-y-5 bg-[#FAFAFC]">
          {!selectedObject ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-200 bg-white p-8 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-50 text-[#6D28D9] mb-3">
                <Sliders size={20} />
              </div>
              <p className="font-bold text-zinc-900 text-sm">No Object Selected</p>
              <p className="text-zinc-500 text-[11px] mt-1 max-w-[200px]">
                Click any 3D mesh in the central viewport or select one from the Left Sidebar layers list.
              </p>
            </div>
          ) : (
            <>
              {/* Object Header & Rename */}
              <div className="rounded-xl border border-zinc-200 bg-white p-3 shadow-2xs">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-purple-600">
                    {selectedObject.type.toUpperCase()} MESH
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteObject(selectedObject.id)}
                    title="Delete mesh"
                    className="flex items-center gap-1 rounded px-2 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                  >
                    <Trash2 size={12} />
                    <span>Delete</span>
                  </button>
                </div>
                <input
                  type="text"
                  value={selectedObject.name}
                  onChange={(e) =>
                    onUpdateObject(selectedObject.id, { name: e.target.value })
                  }
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs font-semibold text-zinc-800 focus:border-[#6D28D9] focus:bg-white focus:outline-hidden"
                  placeholder="Object name..."
                />
              </div>

              {/* 1. Transform Section */}
              <div className="rounded-xl border border-zinc-200 bg-white p-3 shadow-2xs space-y-3">
                <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-700 block">
                  Transform Controls
                </span>

                {/* Position (X, Y, Z) */}
                <div>
                  <div className="flex items-center justify-between text-[11px] text-zinc-500 mb-1">
                    <span>Position (X, Y, Z)</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {(['X', 'Y', 'Z'] as const).map((axis, i) => (
                      <div key={axis} className="flex items-center rounded-lg border border-zinc-200 bg-zinc-50 px-2 py-1">
                        <span className="font-bold text-zinc-400 mr-1 text-[10px]">{axis}</span>
                        <input
                          type="number"
                          step="0.1"
                          min="-10"
                          max="10"
                          value={Number(selectedObject.position[i].toFixed(2))}
                          onChange={(e) => updatePos(i as 0 | 1 | 2, parseFloat(e.target.value) || 0)}
                          className="w-full bg-transparent text-right text-xs font-mono font-medium text-zinc-800 focus:outline-hidden"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Rotation (X, Y, Z in degrees) */}
                <div>
                  <div className="flex items-center justify-between text-[11px] text-zinc-500 mb-1">
                    <span>Rotation (Degrees)</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {(['X', 'Y', 'Z'] as const).map((axis, i) => {
                      const deg = Math.round((selectedObject.rotation[i] * 180) / Math.PI) % 360;
                      return (
                        <div key={axis} className="flex items-center rounded-lg border border-zinc-200 bg-zinc-50 px-2 py-1">
                          <span className="font-bold text-zinc-400 mr-1 text-[10px]">{axis}</span>
                          <input
                            type="number"
                            step="5"
                            value={deg}
                            onChange={(e) => updateRot(i as 0 | 1 | 2, parseFloat(e.target.value) || 0)}
                            className="w-full bg-transparent text-right text-xs font-mono font-medium text-zinc-800 focus:outline-hidden"
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Uniform Scale */}
                <div>
                  <div className="flex items-center justify-between text-[11px] text-zinc-500 mb-1">
                    <span>Uniform Scale</span>
                    <span className="font-mono text-zinc-700">{selectedObject.scale[0].toFixed(2)}x</span>
                  </div>
                  <input
                    type="range"
                    min="0.2"
                    max="3.5"
                    step="0.05"
                    value={selectedObject.scale[0]}
                    onChange={(e) => updateScale(parseFloat(e.target.value))}
                    className="w-full accent-[#6D28D9] cursor-pointer"
                  />
                </div>
              </div>

              {/* 2. Material & Shading Section */}
              <div className="rounded-xl border border-zinc-200 bg-white p-3 shadow-2xs space-y-3">
                <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-700 block">
                  Material & Shading
                </span>

                {/* Material Type */}
                <div>
                  <label className="text-[11px] text-zinc-500 block mb-1">Material Shading Model</label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(['standard', 'physical', 'wireframe', 'hologram'] as ThreeDMaterialType[]).map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => updateMaterial({ type })}
                        className={`py-1.5 px-2 text-center text-[11px] font-semibold rounded-lg capitalize border transition-all cursor-pointer ${
                          selectedObject.material.type === type
                            ? 'border-[#6D28D9] bg-purple-50 text-[#6D28D9] font-bold shadow-2xs'
                            : 'border-zinc-200 bg-zinc-50 text-zinc-600 hover:bg-zinc-100'
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Base Color & Presets */}
                <div>
                  <div className="flex items-center justify-between text-[11px] text-zinc-500 mb-1.5">
                    <span>Base Color</span>
                    <span className="font-mono text-[10px] text-zinc-600">{selectedObject.material.color}</span>
                  </div>
                  <div className="flex items-center gap-2 mb-2">
                    <input
                      type="color"
                      value={selectedObject.material.color}
                      onChange={(e) => updateMaterial({ color: e.target.value })}
                      className="h-8 w-12 rounded cursor-pointer border border-zinc-200 bg-white p-0.5"
                    />
                    <div className="flex flex-wrap gap-1.5">
                      {PRESET_COLORS.slice(0, 7).map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => updateMaterial({ color: c })}
                          className="h-5 w-5 rounded-full border border-black/10 transition-transform hover:scale-110 cursor-pointer"
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Roughness & Metalness */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex justify-between text-[10px] text-zinc-500 mb-1">
                      <span>Roughness</span>
                      <span className="font-mono">{selectedObject.material.roughness.toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={selectedObject.material.roughness}
                      onChange={(e) => updateMaterial({ roughness: parseFloat(e.target.value) })}
                      className="w-full accent-[#6D28D9] cursor-pointer"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[10px] text-zinc-500 mb-1">
                      <span>Metalness</span>
                      <span className="font-mono">{selectedObject.material.metalness.toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={selectedObject.material.metalness}
                      onChange={(e) => updateMaterial({ metalness: parseFloat(e.target.value) })}
                      className="w-full accent-[#6D28D9] cursor-pointer"
                    />
                  </div>
                </div>

                {/* Opacity */}
                <div>
                  <div className="flex justify-between text-[10px] text-zinc-500 mb-1">
                    <span>Opacity</span>
                    <span className="font-mono">{(selectedObject.material.opacity * 100).toFixed(0)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0.1"
                    max="1"
                    step="0.05"
                    value={selectedObject.material.opacity}
                    onChange={(e) => updateMaterial({ opacity: parseFloat(e.target.value) })}
                    className="w-full accent-[#6D28D9] cursor-pointer"
                  />
                </div>

                {/* Wireframe Toggle */}
                <div className="flex items-center justify-between border-t border-zinc-100 pt-2">
                  <span className="text-[11px] font-semibold text-zinc-700">Wireframe Mesh</span>
                  <input
                    type="checkbox"
                    checked={selectedObject.material.wireframe}
                    onChange={(e) => updateMaterial({ wireframe: e.target.checked })}
                    className="h-4 w-4 rounded accent-[#6D28D9] cursor-pointer"
                  />
                </div>

                {/* Emissive Glow */}
                <div className="border-t border-zinc-100 pt-2 space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-zinc-500">
                    <span>Emissive Glow</span>
                    <span className="font-mono">{selectedObject.material.emissiveIntensity.toFixed(1)}x</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={selectedObject.material.emissive || '#000000'}
                      onChange={(e) => updateMaterial({ emissive: e.target.value })}
                      className="h-6 w-9 rounded cursor-pointer border border-zinc-200 p-0.5"
                    />
                    <input
                      type="range"
                      min="0"
                      max="2"
                      step="0.1"
                      value={selectedObject.material.emissiveIntensity}
                      onChange={(e) => updateMaterial({ emissiveIntensity: parseFloat(e.target.value) })}
                      className="w-full accent-[#6D28D9] cursor-pointer"
                    />
                  </div>
                </div>
              </div>

              {/* 3. Kinetic Animation Physics */}
              <div className="rounded-xl border border-zinc-200 bg-white p-3 shadow-2xs space-y-3">
                <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-700 block">
                  Kinetic Animation
                </span>

                {/* Spin Speeds */}
                <div>
                  <div className="flex justify-between text-[11px] text-zinc-500 mb-1">
                    <span>Spin Velocity (X, Y, Z)</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {(['X', 'Y', 'Z'] as const).map((axis, i) => (
                      <div key={axis} className="flex items-center rounded-lg border border-zinc-200 bg-zinc-50 px-2 py-1">
                        <span className="font-bold text-zinc-400 mr-1 text-[10px]">{axis}</span>
                        <input
                          type="number"
                          step="0.002"
                          value={selectedObject.animation.spinSpeed[i]}
                          onChange={(e) => updateSpinSpeed(i as 0 | 1 | 2, parseFloat(e.target.value) || 0)}
                          className="w-full bg-transparent text-right text-xs font-mono font-medium text-zinc-800 focus:outline-hidden"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Floating Amplitude */}
                <div>
                  <div className="flex justify-between text-[10px] text-zinc-500 mb-1">
                    <span>Floating Amplitude (Height)</span>
                    <span className="font-mono">{selectedObject.animation.floatIntensity.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1.5"
                    step="0.05"
                    value={selectedObject.animation.floatIntensity}
                    onChange={(e) => updateAnimation({ floatIntensity: parseFloat(e.target.value) })}
                    className="w-full accent-[#6D28D9] cursor-pointer"
                  />
                </div>

                {/* Floating Speed */}
                <div>
                  <div className="flex justify-between text-[10px] text-zinc-500 mb-1">
                    <span>Floating Frequency (Speed)</span>
                    <span className="font-mono">{selectedObject.animation.floatSpeed.toFixed(1)}x</span>
                  </div>
                  <input
                    type="range"
                    min="0.2"
                    max="4.0"
                    step="0.1"
                    value={selectedObject.animation.floatSpeed}
                    onChange={(e) => updateAnimation({ floatSpeed: parseFloat(e.target.value) })}
                    className="w-full accent-[#6D28D9] cursor-pointer"
                  />
                </div>
              </div>

              {/* 4. Text Overlay Configuration (If type is text) */}
              {selectedObject.type === 'text' && selectedObject.textConfig && (
                <div className="rounded-xl border border-zinc-200 bg-white p-3 shadow-2xs space-y-3">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-purple-600 block">
                    Spatial Text Configuration
                  </span>
                  <div>
                    <label className="text-[10px] text-zinc-500 block mb-1">Text String</label>
                    <input
                      type="text"
                      value={selectedObject.textConfig.text}
                      onChange={(e) =>
                        onUpdateObject(selectedObject.id, {
                          textConfig: {
                            ...selectedObject.textConfig!,
                            text: e.target.value,
                          },
                        })
                      }
                      className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs font-semibold text-zinc-800 focus:border-[#6D28D9] focus:bg-white focus:outline-hidden"
                    />
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* TAB 2: SCENE & ENVIRONMENT */}
      {activeTab === 'environment' && (
        <div className="sidebar-scroll flex-1 overflow-y-auto p-4 space-y-4 bg-[#FAFAFC]">
          {/* Background Color */}
          <div className="rounded-xl border border-zinc-200 bg-white p-3 shadow-2xs space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-700 block">
              Canvas Background
            </span>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={sceneConfig.backgroundColor}
                onChange={(e) => onUpdateSceneConfig({ backgroundColor: e.target.value })}
                className="h-8 w-12 rounded cursor-pointer border border-zinc-200 bg-white p-0.5"
              />
              <span className="font-mono text-xs font-bold text-zinc-700">
                {sceneConfig.backgroundColor}
              </span>
            </div>
            <div className="flex gap-1.5 pt-1">
              {['#09090D', '#050508', '#0F172A', '#18181B', '#F8FAFC', '#FFFFFF'].map((bg) => (
                <button
                  key={bg}
                  type="button"
                  onClick={() => onUpdateSceneConfig({ backgroundColor: bg })}
                  className="h-5 w-5 rounded-full border border-black/10 transition-transform hover:scale-110 cursor-pointer"
                  style={{ backgroundColor: bg }}
                />
              ))}
            </div>
          </div>

          {/* Lighting Controls */}
          <div className="rounded-xl border border-zinc-200 bg-white p-3 shadow-2xs space-y-3">
            <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-700 block">
              Lighting & Shadows
            </span>

            {/* Ambient Light */}
            <div>
              <div className="flex justify-between text-[11px] text-zinc-500 mb-1">
                <span>Ambient Intensity</span>
                <span className="font-mono">{sceneConfig.ambientLightIntensity.toFixed(2)}x</span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={sceneConfig.ambientLightColor}
                  onChange={(e) => onUpdateSceneConfig({ ambientLightColor: e.target.value })}
                  className="h-6 w-9 rounded cursor-pointer border border-zinc-200 p-0.5"
                />
                <input
                  type="range"
                  min="0"
                  max="2"
                  step="0.05"
                  value={sceneConfig.ambientLightIntensity}
                  onChange={(e) => onUpdateSceneConfig({ ambientLightIntensity: parseFloat(e.target.value) })}
                  className="w-full accent-[#6D28D9] cursor-pointer"
                />
              </div>
            </div>

            {/* Directional Light */}
            <div>
              <div className="flex justify-between text-[11px] text-zinc-500 mb-1">
                <span>Directional Key Light</span>
                <span className="font-mono">{sceneConfig.directionalLightIntensity.toFixed(2)}x</span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={sceneConfig.directionalLightColor}
                  onChange={(e) => onUpdateSceneConfig({ directionalLightColor: e.target.value })}
                  className="h-6 w-9 rounded cursor-pointer border border-zinc-200 p-0.5"
                />
                <input
                  type="range"
                  min="0"
                  max="5"
                  step="0.1"
                  value={sceneConfig.directionalLightIntensity}
                  onChange={(e) => onUpdateSceneConfig({ directionalLightIntensity: parseFloat(e.target.value) })}
                  className="w-full accent-[#6D28D9] cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* Helpers & Physics Simulation */}
          <div className="rounded-xl border border-zinc-200 bg-white p-3 shadow-2xs space-y-3">
            <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-700 block">
              Simulation & Helpers
            </span>

            {/* Grid Toggle */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-zinc-700">
                <Grid size={14} className="text-zinc-500" />
                <span className="font-semibold text-xs">Floor Grid Helper</span>
              </div>
              <input
                type="checkbox"
                checked={sceneConfig.showGrid}
                onChange={(e) => onUpdateSceneConfig({ showGrid: e.target.checked })}
                className="h-4 w-4 rounded accent-[#6D28D9] cursor-pointer"
              />
            </div>

            {/* Kinetic Physics Toggle */}
            <div className="flex items-center justify-between border-t border-zinc-100 pt-2">
              <div className="flex items-center gap-2 text-zinc-700">
                {sceneConfig.isPlaying ? (
                  <Play size={14} className="text-emerald-600" />
                ) : (
                  <Pause size={14} className="text-amber-600" />
                )}
                <span className="font-semibold text-xs">Kinetic Simulation</span>
              </div>
              <button
                type="button"
                onClick={() => onUpdateSceneConfig({ isPlaying: !sceneConfig.isPlaying })}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition-all cursor-pointer ${
                  sceneConfig.isPlaying
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-amber-50 text-amber-700 border border-amber-200'
                }`}
              >
                {sceneConfig.isPlaying ? 'Active' : 'Paused'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: EDITORIAL OVERLAY TYPOGRAPHY */}
      {activeTab === 'typography' && (
        <div className="sidebar-scroll flex-1 overflow-y-auto p-4 space-y-4 bg-[#FAFAFC]">
          {/* Overlay Toggle */}
          <div className="rounded-xl border border-zinc-200 bg-white p-3 shadow-2xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-zinc-700">
                <Sparkles size={14} className="text-[#6D28D9]" />
                <span className="font-bold text-xs">Enable Typography Overlay</span>
              </div>
              <input
                type="checkbox"
                checked={sceneConfig.overlayTypography.enabled}
                onChange={(e) =>
                  onUpdateSceneConfig({
                    overlayTypography: {
                      ...sceneConfig.overlayTypography,
                      enabled: e.target.checked,
                    },
                  })
                }
                className="h-4 w-4 rounded accent-[#6D28D9] cursor-pointer"
              />
            </div>
          </div>

          {sceneConfig.overlayTypography.enabled && (
            <div className="rounded-xl border border-zinc-200 bg-white p-3 shadow-2xs space-y-3">
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block mb-1">
                  Eyebrow Badge
                </label>
                <input
                  type="text"
                  value={sceneConfig.overlayTypography.badge}
                  onChange={(e) =>
                    onUpdateSceneConfig({
                      overlayTypography: {
                        ...sceneConfig.overlayTypography,
                        badge: e.target.value,
                      },
                    })
                  }
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs font-semibold text-zinc-800 focus:border-[#6D28D9] focus:bg-white focus:outline-hidden"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block mb-1">
                  Main Headline
                </label>
                <textarea
                  rows={3}
                  value={sceneConfig.overlayTypography.headline}
                  onChange={(e) =>
                    onUpdateSceneConfig({
                      overlayTypography: {
                        ...sceneConfig.overlayTypography,
                        headline: e.target.value,
                      },
                    })
                  }
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs font-semibold text-zinc-800 focus:border-[#6D28D9] focus:bg-white focus:outline-hidden"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block mb-1">
                  Body Description
                </label>
                <textarea
                  rows={3}
                  value={sceneConfig.overlayTypography.description}
                  onChange={(e) =>
                    onUpdateSceneConfig({
                      overlayTypography: {
                        ...sceneConfig.overlayTypography,
                        description: e.target.value,
                      },
                    })
                  }
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs text-zinc-700 focus:border-[#6D28D9] focus:bg-white focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1 border-t border-zinc-100">
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block mb-1">
                    Button Label
                  </label>
                  <input
                    type="text"
                    value={sceneConfig.overlayTypography.buttonText}
                    onChange={(e) =>
                      onUpdateSceneConfig({
                        overlayTypography: {
                          ...sceneConfig.overlayTypography,
                          buttonText: e.target.value,
                        },
                      })
                    }
                    className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-2 py-1.5 text-xs font-semibold text-zinc-800 focus:border-[#6D28D9] focus:bg-white focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block mb-1">
                    Button URL
                  </label>
                  <input
                    type="text"
                    value={sceneConfig.overlayTypography.buttonUrl}
                    onChange={(e) =>
                      onUpdateSceneConfig({
                        overlayTypography: {
                          ...sceneConfig.overlayTypography,
                          buttonUrl: e.target.value,
                        },
                      })
                    }
                    className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-2 py-1.5 text-xs font-mono text-zinc-800 focus:border-[#6D28D9] focus:bg-white focus:outline-hidden"
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </aside>
  );
}
