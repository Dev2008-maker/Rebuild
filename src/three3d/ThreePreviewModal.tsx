import { useEffect } from 'react';
import { X, Eye } from 'lucide-react';
import type { ThreeDSceneConfig } from '../types/threeDModel';
import ThreeCanvas from './ThreeCanvas';

interface ThreePreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  sceneConfig: ThreeDSceneConfig;
}

export default function ThreePreviewModal({
  isOpen,
  onClose,
  sceneConfig,
}: ThreePreviewModalProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black/90 backdrop-blur-md animate-in fade-in duration-200">
      {/* Top Floating Action Pill */}
      <div className="absolute top-4 right-4 z-50 flex items-center gap-2">
        <div className="flex items-center gap-2 rounded-full border border-white/20 bg-black/60 px-3.5 py-1.5 text-xs text-white/90 backdrop-blur-md shadow-lg">
          <Eye size={14} className="text-purple-400" />
          <span className="font-semibold">Interactive 3D Preview</span>
          <span className="text-zinc-400 text-[10px]">• Orbit with mouse</span>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white/90 hover:bg-white/20 transition-all cursor-pointer backdrop-blur-md shadow-lg"
          title="Close Preview (Esc)"
        >
          <X size={16} />
        </button>
      </div>

      {/* Real-time 3D Fullscreen Canvas */}
      <div className="h-full w-full flex-1">
        <ThreeCanvas
          sceneConfig={sceneConfig}
          selectedObjectId={null}
          onSelectObject={() => {}}
          readOnly={true}
        />
      </div>
    </div>
  );
}
