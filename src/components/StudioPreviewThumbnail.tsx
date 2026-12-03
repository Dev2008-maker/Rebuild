import { useEffect, useRef, useState } from 'react';
import { Globe, Smartphone } from 'lucide-react';
import type { VFScreen, VFElement } from '../types/componentModel';
import { buildWebsitePreviewDoc, hasThreeDContent } from '../utils/previewHelpers';

interface StudioPreviewThumbnailProps {
  type: 'website' | 'mobile';
  title: string;
  html?: string;
  css?: string;
  screens?: VFScreen[];
  heightClass?: string;
}

function renderMiniMobileElement(el: VFElement) {
  const props = el.properties || {};
  switch (el.type) {
    case 'TopBar':
    case 'Navigation':
      return (
        <div
          key={el.id}
          className="flex items-center justify-between px-2 py-1 border-b border-[#E4E4E7] bg-white"
        >
          <span className="text-[7px] font-semibold text-[#171717] truncate">
            {props.title || props.content || 'Screen'}
          </span>
          <span className="h-1.5 w-3 rounded-xs bg-[#D4D4D8] shrink-0" />
        </div>
      );
    case 'BottomNav':
    case 'TabBar':
      return (
        <div
          key={el.id}
          className="mt-auto flex items-center justify-around border-t border-[#E4E4E7] bg-[#FAFAFA] py-1.5 px-2"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-[#6D28D9]" />
          <span className="h-1.5 w-1.5 rounded-full bg-[#D4D4D8]" />
          <span className="h-1.5 w-1.5 rounded-full bg-[#D4D4D8]" />
        </div>
      );
    case 'Button':
      return (
        <div
          key={el.id}
          className="rounded px-2 py-1 text-center text-[7px] font-medium text-white truncate"
          style={{
            backgroundColor: el.styles?.backgroundColor || '#6D28D9',
            color: el.styles?.color || '#FFFFFF',
          }}
        >
          {props.label || props.content || 'Action'}
        </div>
      );
    case 'Card':
    case 'ProductCard':
      return (
        <div
          key={el.id}
          className="rounded border border-[#E4E4E7] bg-white p-1.5 space-y-0.5"
        >
          <div className="text-[7px] font-semibold text-[#171717] truncate">
            {props.title || 'Card'}
          </div>
          {props.subtitle && (
            <div className="text-[6px] text-[#737373] truncate">{props.subtitle}</div>
          )}
          {props.price && (
            <div className="text-[6px] font-semibold text-[#6D28D9]">{props.price}</div>
          )}
        </div>
      );
    case 'Heading':
      return (
        <div key={el.id} className="text-[8px] font-semibold text-[#171717] truncate">
          {props.content || props.title || 'Heading'}
        </div>
      );
    case 'Input':
    case 'PasswordInput':
    case 'SearchBar':
    case 'SelectInput':
      return (
        <div
          key={el.id}
          className="h-3.5 w-full rounded border border-[#E4E4E7] bg-white px-1.5 flex items-center text-[6px] text-[#737373] truncate"
        >
          {props.placeholder || props.label || ''}
        </div>
      );
    case 'Image':
      return <div key={el.id} className="h-6 w-full rounded bg-[#E4E4E7]" />;
    case 'List':
      return (
        <div key={el.id} className="space-y-1">
          <div className="h-2.5 w-full rounded-xs bg-white border border-[#E4E4E7]" />
          <div className="h-2.5 w-full rounded-xs bg-white border border-[#E4E4E7]" />
        </div>
      );
    default:
      return (
        <div key={el.id} className="text-[6px] text-[#525252] truncate">
          {props.content || ''}
        </div>
      );
  }
}

/**
 * Renders a genuine, responsive visual preview thumbnail for a Website or Mobile project/template.
 * Website iframes scale dynamically to fit the card container width with zero horizontal clipping.
 */
export default function StudioPreviewThumbnail({
  type,
  title,
  html,
  css,
  screens,
  heightClass = 'h-52',
}: StudioPreviewThumbnailProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.3);

  useEffect(() => {
    if (type !== 'website') return;
    const el = containerRef.current;
    if (!el) return;

    const updateScale = () => {
      const w = el.clientWidth;
      if (w > 0) {
        setScale(w / 1280);
      }
    };
    updateScale();

    const ro = new ResizeObserver(updateScale);
    ro.observe(el);
    return () => ro.disconnect();
  }, [type]);

  if (type === 'website') {
    const trimmedHtml = html?.trim() || '';
    if (!trimmedHtml) {
      return (
        <div
          className={`${heightClass} w-full bg-[var(--surface-raised)] border-b border-[var(--border)] flex flex-col items-center justify-center p-5 text-center`}
        >
          <div className="w-full max-w-[230px] rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3.5 space-y-2.5">
            <div className="flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--border)]" />
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--border)]" />
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--border)]" />
            </div>
            <div className="h-16 rounded border border-dashed border-[var(--border)] bg-[var(--background)] flex items-center justify-center gap-1.5 text-xs text-[var(--text-muted)]">
              <Globe size={13} />
              <span>Blank canvas</span>
            </div>
          </div>
        </div>
      );
    }

    const needs3DRuntime = hasThreeDContent(trimmedHtml);

    return (
      <div
        ref={containerRef}
        className={`relative ${heightClass} w-full overflow-hidden bg-[var(--surface-raised)] border-b border-[var(--border)]`}
      >
        <div className="vf-user-canvas-preserve absolute inset-0 overflow-hidden pointer-events-none select-none">
          <iframe
            title={`${title} preview`}
            srcDoc={buildWebsitePreviewDoc(trimmedHtml, css, needs3DRuntime)}
            sandbox={needs3DRuntime ? 'allow-scripts' : ''}
            tabIndex={-1}
            loading="lazy"
            className="border-0 bg-white origin-top-left"
            style={{
              width: '1280px',
              height: '800px',
              transform: `scale(${scale})`,
              pointerEvents: 'none',
            }}
          />
        </div>
      </div>
    );
  }

  // Mobile preview from actual VFScreen structure
  const firstScreen = screens && screens.length > 0 ? screens[0] : null;
  const elements = firstScreen?.elements || [];

  return (
    <div
      className={`${heightClass} w-full bg-[var(--surface-raised)] border-b border-[var(--border)] flex items-end justify-center pt-5 px-4 overflow-hidden`}
    >
      <div
        className="vf-user-canvas-preserve w-[146px] h-[182px] rounded-t-[22px] border-[2.5px] border-b-0 border-[#171717] shadow-sm overflow-hidden flex flex-col"
        style={{ backgroundColor: firstScreen?.backgroundColor || '#FFFFFF' }}
      >
        {/* Dynamic island notch */}
        <div className="pt-2 pb-1 flex justify-center shrink-0">
          <div className="h-1.5 w-9 rounded-full bg-[#171717]" />
        </div>

        {elements.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center px-2 text-center gap-1.5 text-[#737373]">
            <Smartphone size={15} />
            <span className="text-[10px] font-medium">Blank screen</span>
          </div>
        ) : (
          <div className="flex-1 flex flex-col gap-1.5 px-2.5 pb-2 overflow-hidden">
            {elements.slice(0, 6).map((el) => renderMiniMobileElement(el))}
          </div>
        )}
      </div>
    </div>
  );
}
