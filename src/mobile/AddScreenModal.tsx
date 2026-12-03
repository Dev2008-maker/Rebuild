import { useState } from 'react';
import { Smartphone, Layout, User, ShoppingBag, Square, Sparkles } from 'lucide-react';
import { MOBILE_SCREEN_LAYOUTS } from './mobileScreenLayouts';

interface AddScreenModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddScreen: (name: string, layout: 'feed' | 'profile' | 'details' | 'blank') => void;
  existingScreenNames: string[];
}

export default function AddScreenModal({
  isOpen,
  onClose,
  onAddScreen,
  existingScreenNames,
}: AddScreenModalProps) {
  const [selectedLayoutId, setSelectedLayoutId] = useState<'feed' | 'profile' | 'details' | 'blank'>('feed');
  const [screenName, setScreenName] = useState('Feed');

  if (!isOpen) return null;

  const handleSelectLayout = (layoutId: 'feed' | 'profile' | 'details' | 'blank') => {
    setSelectedLayoutId(layoutId);
    const defaultName =
      layoutId === 'feed'
        ? 'Feed'
        : layoutId === 'profile'
        ? 'Profile'
        : layoutId === 'details'
        ? 'Details'
        : 'New Screen';

    if (['Feed', 'Profile', 'Details', 'New Screen', 'Blank Screen'].includes(screenName)) {
      let candidate = defaultName;
      let counter = 2;
      while (existingScreenNames.some((n) => n.toLowerCase() === candidate.toLowerCase())) {
        candidate = `${defaultName} ${counter}`;
        counter++;
      }
      setScreenName(candidate);
    }
  };

  const handleConfirm = () => {
    const finalName = screenName.trim() || 'New Screen';
    onAddScreen(finalName, selectedLayoutId);
    onClose();
  };

  const selectedLayout = MOBILE_SCREEN_LAYOUTS.find((l) => l.id === selectedLayoutId) || MOBILE_SCREEN_LAYOUTS[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
      <div className="vf-themed-modal relative flex w-full max-w-3xl flex-col rounded-2xl bg-white shadow-2xl border border-zinc-200 overflow-hidden max-h-[90vh]">
        {/* Top Header Bar */}
        <div className="flex h-14 items-center justify-between border-b border-[var(--border)] px-6 bg-[var(--surface)]">
          <button
            onClick={onClose}
            className="text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <h2 className="text-base font-bold text-[var(--text-primary)] tracking-tight flex items-center gap-2">
            <Smartphone size={17} className="text-[var(--accent)]" />
            Add Screen
          </h2>
          <button
            onClick={handleConfirm}
            className="flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-1.5 text-sm font-semibold text-white shadow-xs hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
          >
            Add Screen
          </button>
        </div>

        {/* Modal Body: 2 Columns */}
        <div className="flex flex-1 overflow-hidden flex-col md:flex-row">
          {/* Left Column: Layout & Name Selection */}
          <div className="w-full md:w-[360px] border-r border-[var(--border)] p-6 flex flex-col justify-between overflow-y-auto bg-[var(--surface)]">
            <div>
              <div className="mb-4">
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                  Screen Name
                </label>
                <input
                  type="text"
                  value={screenName}
                  onChange={(e) => setScreenName(e.target.value)}
                  placeholder="e.g. Profile"
                  className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900 focus:border-[#6D28D9] focus:outline-none focus:ring-1 focus:ring-[#6D28D9]"
                />
              </div>

              <div className="mb-3">
                <h3 className="text-sm font-bold text-zinc-900">Screen Layouts</h3>
                <p className="text-xs text-zinc-500 mt-0.5 leading-relaxed">
                  Choose a mobile layout template to start designing.
                </p>
              </div>

              {/* Layout Radio Cards */}
              <div className="space-y-2.5">
                {MOBILE_SCREEN_LAYOUTS.map((layout) => {
                  const isSelected = selectedLayoutId === layout.id;
                  const Icon =
                    layout.id === 'feed'
                      ? Layout
                      : layout.id === 'profile'
                      ? User
                      : layout.id === 'details'
                      ? ShoppingBag
                      : Square;

                  return (
                    <div
                      key={layout.id}
                      onClick={() => handleSelectLayout(layout.id)}
                      className={`group flex items-center justify-between rounded-xl border p-3 cursor-pointer transition-all ${
                        isSelected
                          ? 'border-[#6D28D9] bg-[#FAF5FF] shadow-xs'
                          : 'border-zinc-200 bg-white hover:border-zinc-300 hover:bg-zinc-50/60'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                            isSelected
                              ? 'bg-[#6D28D9] text-white'
                              : 'bg-zinc-100 text-zinc-600 group-hover:bg-zinc-200'
                          }`}
                        >
                          <Icon size={16} />
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-zinc-900">{layout.title}</span>
                            <span className="rounded-full bg-zinc-100 px-1.5 py-0.2 text-[9px] font-medium text-zinc-600">
                              {layout.badge}
                            </span>
                          </div>
                          <p className="text-[11px] text-zinc-500 line-clamp-1 mt-0.5">
                            {layout.description}
                          </p>
                        </div>
                      </div>

                      <div
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-all ${
                          isSelected
                            ? 'border-[#6D28D9] bg-[#6D28D9] text-white'
                            : 'border-zinc-300 bg-white'
                        }`}
                      >
                        {isSelected && <div className="h-1.5 w-1.5 rounded-full bg-white" />}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-4 rounded-lg bg-zinc-50 border border-zinc-200 p-2.5 text-[11px] text-zinc-500 flex items-start gap-2">
              <Sparkles size={14} className="text-[#6D28D9] shrink-0 mt-0.5" />
              <span>
                Screens are linked through button interaction actions and exported to your React Native navigation stack.
              </span>
            </div>
          </div>

          {/* Right Column: Preview of Mobile Screen */}
          <div
            className="flex-1 bg-[var(--workspace-bg)] p-6 flex flex-col items-center justify-center overflow-y-auto"
            style={{
              backgroundImage: 'radial-gradient(var(--canvas-dot) 1.1px, transparent 1.1px)',
              backgroundSize: '18px 18px',
            }}
          >
            <div className="vf-user-canvas-preserve w-[200px] h-[360px] rounded-3xl bg-white border-4 border-zinc-900 shadow-xl overflow-hidden p-3 flex flex-col justify-between relative">
              {/* Top Notch Pill */}
              <div className="w-16 h-3 bg-zinc-900 rounded-full mx-auto mb-2" />

              {/* Dynamic Preview Content */}
              <div className="flex-1 overflow-hidden space-y-2">
                {selectedLayout.id === 'feed' && (
                  <>
                    <div className="h-3 w-16 bg-purple-200 rounded" />
                    <div className="h-6 w-full bg-zinc-100 rounded-md" />
                    <div className="h-24 w-full bg-zinc-200 rounded-lg overflow-hidden relative">
                      <img
                        src="https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=300&q=80"
                        alt="Feed"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="h-2 w-3/4 bg-zinc-700 rounded" />
                    <div className="h-5 w-full bg-[#6D28D9] rounded-md" />
                  </>
                )}

                {selectedLayout.id === 'profile' && (
                  <div className="flex flex-col items-center pt-2 space-y-2 text-center">
                    <div className="h-14 w-14 rounded-full bg-zinc-200 overflow-hidden">
                      <img
                        src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80"
                        alt="Profile"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="h-3 w-20 bg-zinc-800 rounded" />
                    <div className="h-2 w-28 bg-zinc-400 rounded" />
                    <div className="h-5 w-3/4 bg-zinc-100 rounded border border-zinc-200" />
                    <div className="w-full space-y-1 pt-1">
                      <div className="h-4 bg-zinc-50 border border-zinc-200 rounded" />
                      <div className="h-4 bg-zinc-50 border border-zinc-200 rounded" />
                    </div>
                  </div>
                )}

                {selectedLayout.id === 'details' && (
                  <div className="space-y-2">
                    <div className="h-24 w-full bg-zinc-200 rounded-lg overflow-hidden">
                      <img
                        src="https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=300&q=80"
                        alt="Watch"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="h-3 w-3/4 bg-zinc-800 rounded" />
                    <div className="h-2.5 w-1/3 bg-purple-600 rounded" />
                    <div className="space-y-1">
                      <div className="h-1.5 w-full bg-zinc-300 rounded" />
                      <div className="h-1.5 w-4/5 bg-zinc-300 rounded" />
                    </div>
                    <div className="h-6 w-full bg-[#6D28D9] rounded-lg" />
                  </div>
                )}

                {selectedLayout.id === 'blank' && (
                  <div className="h-full flex flex-col items-center justify-center text-center p-2 border-2 border-dashed border-zinc-200 rounded-lg">
                    <Square size={20} className="text-zinc-400 mb-1" />
                    <span className="text-[10px] font-semibold text-zinc-500">Blank Canvas</span>
                  </div>
                )}
              </div>

              {/* Bottom bar indicator */}
              <div className="w-16 h-1 bg-zinc-400 rounded-full mx-auto mt-2" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
