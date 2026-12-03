import React, { useState, useRef, useEffect } from 'react';
import {
  Wifi,
  Battery,
  Signal,
  Trash2,
  Copy,
  ChevronUp,
  ChevronDown,
  Plus,
  ZoomIn,
  ZoomOut,
  Smartphone,
} from 'lucide-react';
import type { VFElement, VFScreen } from '../types/componentModel';
import { MOBILE_BLOCKS } from './mobileBlocks';
import { RenderMobileElement } from './renderMobileElement';
import { StudioButton, StudioIconButton, StudioSelect } from '../components/ui';

interface MobileCanvasProps {
  elements: VFElement[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onAddElement: (element: VFElement, targetIndex?: number) => void;
  onRemoveElement: (id: string) => void;
  onDuplicateElement: (id: string) => void;
  onMoveElementByDelta: (id: string, delta: number) => void;
  deviceType?: 'iphone' | 'android';
  screens?: VFScreen[];
  activeScreenId?: string;
  onSwitchScreen?: (id: string) => void;
  onAddScreen?: (name?: string) => void;
  onNavigate?: (screenId: string) => void;
  backgroundColor?: string;
}

export default function MobileCanvas({
  elements,
  selectedId,
  onSelect,
  onAddElement,
  onRemoveElement,
  onDuplicateElement,
  onMoveElementByDelta,
  screens = [],
  activeScreenId,
  onSwitchScreen,
  onAddScreen,
  onNavigate,
  backgroundColor,
}: MobileCanvasProps) {
  const [dropIndex, setDropIndex] = useState<number | null>(null);
  const [zoomLevel, setZoomLevel] = useState<number>(0.85);
  const [deviceModel, setDeviceModel] = useState<'iphone' | 'android' | 'tablet'>('iphone');
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState<number>(800);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => setContainerWidth(el.clientWidth || 800);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const handleDragOver = (e: React.DragEvent, index?: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    setDropIndex(index !== undefined ? index : elements.length);
  };

  const handleDragLeave = () => {
    setDropIndex(null);
  };

  const handleDrop = (e: React.DragEvent, targetIndex?: number) => {
    e.preventDefault();
    setDropIndex(null);
    const blockType = e.dataTransfer.getData('application/visualforge-mobile-block');
    if (!blockType) return;

    const blockDef = MOBILE_BLOCKS.find((b) => b.type === blockType);
    if (blockDef) {
      const newEl = blockDef.createDefault();
      onAddElement(newEl, targetIndex ?? elements.length);
    }
  };

  const handleZoomChange = (delta: number) => {
    setZoomLevel((prev) => {
      const next = Math.round((prev + delta) * 10) / 10;
      return Math.min(Math.max(next, 0.6), 1.2);
    });
  };

  const phoneWidth = deviceModel === 'tablet' ? 680 : deviceModel === 'iphone' ? 390 : 360;
  const phoneHeight = deviceModel === 'tablet' ? 920 : deviceModel === 'iphone' ? 844 : 800;
  const fitScale =
    containerWidth > 0 && containerWidth < phoneWidth + 48
      ? Math.max(0.55, (containerWidth - 28) / (phoneWidth + 24))
      : zoomLevel;
  const effectiveScale = Math.min(zoomLevel, fitScale);

  return (
    <div
      ref={containerRef}
      className="relative flex flex-1 flex-col items-center justify-start overflow-y-auto overflow-x-hidden p-3 sm:p-5 select-none bg-[var(--workspace-bg)] sidebar-scroll"
      style={{
        backgroundImage: 'radial-gradient(var(--canvas-dot) 1.25px, transparent 1.25px)',
        backgroundSize: '20px 20px',
      }}
      onClick={() => onSelect(null)}
    >
      {/* Top Floating Workspace Controls Pill */}
      <div
        className="sticky top-0 z-30 mb-5 flex flex-wrap items-center justify-center gap-2 sm:gap-2.5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-[var(--text-primary)] max-w-full"
        style={{ boxShadow: 'var(--shadow-panel)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Screen Switcher */}
        {screens.length > 0 && (
          <div className="flex items-center gap-1.5 border-r border-[var(--border)] pr-2.5">
            <span className="h-2 w-2 rounded-full bg-[var(--accent-cyan)] shrink-0" />
            <span className="hidden sm:inline text-[10.5px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
              Screen
            </span>
            <StudioSelect
              value={activeScreenId || ''}
              onChange={(e) => onSwitchScreen && onSwitchScreen(e.target.value)}
              aria-label="Active mobile screen"
              className="h-7 w-auto min-w-[115px] max-w-[155px] font-semibold text-[var(--accent)]"
            >
              {screens.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.elements.length})
                </option>
              ))}
            </StudioSelect>

            {onAddScreen && (
              <StudioButton
                variant="soft"
                size="xs"
                onClick={() => onAddScreen()}
                title="Add New Screen"
              >
                <Plus size={11} strokeWidth={2.5} />
                <span>New</span>
              </StudioButton>
            )}
          </div>
        )}

        {/* Zoom Controls */}
        <div className="flex items-center gap-0.5 border-r border-[var(--border)] pr-2.5">
          <StudioIconButton
            size="sm"
            onClick={() => handleZoomChange(-0.1)}
            disabled={zoomLevel <= 0.6}
            title="Zoom Out"
            aria-label="Zoom Out"
          >
            <ZoomOut size={13} />
          </StudioIconButton>
          <button
            type="button"
            onClick={() => setZoomLevel(0.85)}
            title="Reset zoom to 85%"
            className="min-w-11 rounded-md px-1.5 py-0.5 text-center text-[11px] font-mono font-bold text-[var(--text-primary)] hover:bg-[var(--surface-hover)] cursor-pointer tabular-nums"
          >
            {Math.round(zoomLevel * 100)}%
          </button>
          <StudioIconButton
            size="sm"
            onClick={() => handleZoomChange(0.1)}
            disabled={zoomLevel >= 1.2}
            title="Zoom In"
            aria-label="Zoom In"
          >
            <ZoomIn size={13} />
          </StudioIconButton>
        </div>

        {/* Device Preset Selector */}
        <div className="flex items-center gap-1.5">
          <Smartphone size={13} className="text-[var(--accent)] shrink-0" />
          <StudioSelect
            value={deviceModel}
            onChange={(e) => setDeviceModel(e.target.value as 'iphone' | 'android' | 'tablet')}
            aria-label="Device frame model"
            className="h-7 w-auto font-semibold"
          >
            <option value="iphone">iPhone 15 (390×844)</option>
            <option value="android">Android (360×800)</option>
            <option value="tablet">Tablet (680×920)</option>
          </StudioSelect>
        </div>
      </div>

      {/* Device Frame Container (preserved user mobile screen — never themed dark) */}
      <div
        className="vf-user-canvas-preserve transition-transform duration-200 ease-out origin-top pb-10"
        style={{ transform: `scale(${effectiveScale})` }}
      >
        <div
          className="relative flex shrink-0 flex-col overflow-hidden rounded-[46px] border-[10px] border-[#1A1C27] shadow-[0_24px_60px_-14px_rgba(12,15,32,0.38)] ring-1 ring-black/15 transition-all select-none"
          style={{
            width: `${phoneWidth}px`,
            height: `${phoneHeight}px`,
            backgroundColor: backgroundColor || '#FFFFFF',
          }}
          onClick={(e) => e.stopPropagation()}
          onDragOver={(e) => handleDragOver(e)}
          onDragLeave={handleDragLeave}
          onDrop={(e) => handleDrop(e)}
        >
          {/* Status Bar + Dynamic Island / Camera Cutout */}
          <div className="relative z-20 flex h-11 shrink-0 items-center justify-between px-7 pt-2 text-[#18181B]">
            <span className="text-[13px] font-semibold tracking-tight">9:41</span>

            {deviceModel === 'iphone' ? (
              <div className="absolute left-1/2 top-2.5 h-6.5 w-24 -translate-x-1/2 rounded-full bg-black flex items-center justify-end px-2.5">
                <div className="h-2 w-2 rounded-full bg-[#1C1C1E] border border-[#2C2C2E]" />
              </div>
            ) : (
              <div className="absolute left-1/2 top-3 h-3 w-3 -translate-x-1/2 rounded-full bg-black" />
            )}

            <div className="flex items-center gap-1.5">
              <Signal size={13} strokeWidth={2.5} />
              <Wifi size={13} strokeWidth={2.5} />
              <Battery size={15} strokeWidth={2.5} />
            </div>
          </div>

          {/* Scrollable User Screen Content */}
          <div className="relative flex-1 overflow-y-auto overflow-x-hidden pt-2 pb-6">
            {elements.length === 0 ? (
              <div
                className="flex h-full flex-col items-center justify-center p-6 text-center"
                onDragOver={(e) => handleDragOver(e, 0)}
                onDrop={(e) => handleDrop(e, 0)}
              >
                <div className="rounded-2xl border border-dashed border-zinc-200 bg-zinc-50/70 p-6 flex flex-col items-center">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F3EFFF] text-[#7047FF] mb-3">
                    <Plus size={22} />
                  </div>
                  <h3 className="text-sm font-bold text-[#202236]">Empty App Screen</h3>
                  <p className="mt-1 text-xs text-[#60657A] max-w-[210px] leading-relaxed">
                    Drag or click components from the Widgets panel on the left to compose this screen.
                  </p>
                </div>
              </div>
            ) : (
              elements.map((element, index) => {
                const isSelected = selectedId === element.id;
                const isDropTarget = dropIndex === index;

                return (
                  <div key={element.id} className="relative group">
                    {/* Drop Indicator Line */}
                    {isDropTarget && (
                      <div className="h-1 w-full bg-[#7047FF] rounded-full mx-2 my-1 shadow-sm animate-pulse" />
                    )}

                    {/* Element Wrapper */}
                    <div
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelect(element.id);
                      }}
                      onDragOver={(e) => handleDragOver(e, index)}
                      onDrop={(e) => handleDrop(e, index)}
                      className={`relative cursor-pointer transition-all duration-150 ${
                        isSelected
                          ? 'ring-2 ring-[#7047FF] ring-offset-1 z-10'
                          : 'hover:ring-1 hover:ring-[#7047FF]/45'
                      }`}
                    >
                      <RenderMobileElement element={element} onNavigate={onNavigate} />

                      {/* Floating Quick-Actions Toolbar */}
                      {isSelected && (
                        <div
                          className="absolute -top-8 right-2 z-30 flex items-center gap-0.5 rounded-xl border border-white/15 bg-[#202236] px-1.5 py-1 text-white shadow-xl"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <span className="text-[10px] font-bold text-[#A58EFF] px-1.5 border-r border-white/15 mr-0.5">
                            {element.type}
                          </span>
                          <button
                            type="button"
                            title="Move up"
                            disabled={index === 0}
                            onClick={() => onMoveElementByDelta(element.id, -1)}
                            className="rounded-md p-1 hover:bg-white/10 disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer"
                          >
                            <ChevronUp size={12} />
                          </button>
                          <button
                            type="button"
                            title="Move down"
                            disabled={index === elements.length - 1}
                            onClick={() => onMoveElementByDelta(element.id, 1)}
                            className="rounded-md p-1 hover:bg-white/10 disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer"
                          >
                            <ChevronDown size={12} />
                          </button>
                          <button
                            type="button"
                            title="Duplicate"
                            onClick={() => onDuplicateElement(element.id)}
                            className="rounded-md p-1 hover:bg-white/10 cursor-pointer"
                          >
                            <Copy size={12} />
                          </button>
                          <button
                            type="button"
                            title="Delete"
                            onClick={() => onRemoveElement(element.id)}
                            className="rounded-md p-1 hover:bg-rose-500/30 text-rose-300 cursor-pointer"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}

            {/* Trailing drop zone below last element */}
            {elements.length > 0 && dropIndex === elements.length && (
              <div className="h-1 w-full bg-[#7047FF] rounded-full mx-2 mt-2 shadow-sm animate-pulse" />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
