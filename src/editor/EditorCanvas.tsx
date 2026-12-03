import { LayoutGrid, Sparkles, MousePointerClick } from 'lucide-react';
import { EmptyState, StatusBadge } from '../components/ui';

interface EditorCanvasProps {
  canvasId: string;
  isEmpty?: boolean;
}

export default function EditorCanvas({ canvasId, isEmpty = false }: EditorCanvasProps) {
  return (
    <main
      className="relative flex-1 overflow-hidden bg-[var(--workspace-bg)] p-2 sm:p-4"
      style={{
        backgroundImage: 'radial-gradient(var(--canvas-dot) 1.25px, transparent 1.25px)',
        backgroundSize: '22px 22px',
      }}
    >
      {/* GrapesJS Canvas Mount Point */}
      <div id={canvasId} className="h-full w-full" />

      {/* Helpful Blank Canvas Empty-State (Rendered outside website iframe so it never exports) */}
      {isEmpty && (
        <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center p-6">
          <div className="max-w-md rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)] shadow-xl">
            <EmptyState
              icon={<LayoutGrid size={22} />}
              title="Blank Website Canvas"
              description="Drag components from the Widgets panel on the left onto this frame, or pick a curated starter layout from Templates."
              tip={
                <span className="inline-flex items-center gap-1.5">
                  <MousePointerClick size={12} className="text-[var(--accent-cyan)] shrink-0" />
                  <span>Tip: Select any element to style spacing, type, and 3D motion.</span>
                </span>
              }
            >
              <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5">
                <StatusBadge tone="violet">
                  <Sparkles size={10} /> Hero &amp; Heading
                </StatusBadge>
                <StatusBadge tone="cyan">2 Columns</StatusBadge>
                <StatusBadge tone="lime">Card &amp; Grid</StatusBadge>
                <StatusBadge tone="amber">3D Object</StatusBadge>
              </div>
            </EmptyState>
          </div>
        </div>
      )}
    </main>
  );
}
