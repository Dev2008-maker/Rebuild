import { useState } from 'react';
import { Sparkles, FileText, Layout, Users, Mail, Square } from 'lucide-react';
import { PAGE_LAYOUTS } from '../editor/pageLayouts';

interface AddPageModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddPage: (name: string, layout: 'general' | 'about' | 'contact' | 'blank') => void;
  existingPageNames: string[];
}

export default function AddPageModal({
  isOpen,
  onClose,
  onAddPage,
  existingPageNames,
}: AddPageModalProps) {
  const [selectedLayoutId, setSelectedLayoutId] = useState<'general' | 'about' | 'contact' | 'blank'>('about');
  const [pageName, setPageName] = useState('About Us');

  if (!isOpen) return null;

  const handleSelectLayout = (layoutId: 'general' | 'about' | 'contact' | 'blank') => {
    setSelectedLayoutId(layoutId);
    // Suggest an intuitive name if user hasn't typed a custom one
    const defaultName =
      layoutId === 'general'
        ? 'General'
        : layoutId === 'about'
        ? 'About Us'
        : layoutId === 'contact'
        ? 'Contact'
        : 'New Page';
    
    // If current name matches any standard default, switch it
    if (['General', 'About Us', 'Contact', 'New Page', 'Blank Page'].includes(pageName)) {
      // Ensure unique name
      let candidate = defaultName;
      let counter = 2;
      while (existingPageNames.some((n) => n.toLowerCase() === candidate.toLowerCase())) {
        candidate = `${defaultName} ${counter}`;
        counter++;
      }
      setPageName(candidate);
    }
  };

  const handleConfirm = () => {
    const finalName = pageName.trim() || 'New Page';
    onAddPage(finalName, selectedLayoutId);
    onClose();
  };

  const selectedLayout = PAGE_LAYOUTS.find((l) => l.id === selectedLayoutId) || PAGE_LAYOUTS[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
      <div className="vf-themed-modal relative flex w-full max-w-4xl flex-col rounded-2xl bg-white shadow-2xl border border-zinc-200 overflow-hidden max-h-[90vh]">
        {/* Top Header Bar */}
        <div className="flex h-14 items-center justify-between border-b border-[var(--border)] px-6 bg-[var(--surface)]">
          <button
            onClick={onClose}
            className="text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <h2 className="text-base font-bold text-[var(--text-primary)] tracking-tight flex items-center gap-2">
            <FileText size={17} className="text-[var(--accent)]" />
            Add Page
          </h2>
          <button
            onClick={handleConfirm}
            className="flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-1.5 text-sm font-semibold text-white shadow-xs hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
          >
            Add
          </button>
        </div>

        {/* Modal Body: 2 Columns */}
        <div className="flex flex-1 overflow-hidden flex-col md:flex-row">
          {/* Left Column: Layout & Name Selection */}
          <div className="w-full md:w-[380px] border-r border-[var(--border)] p-6 flex flex-col justify-between overflow-y-auto bg-[var(--surface)]">
            <div>
              <div className="mb-4">
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                  Page Name
                </label>
                <input
                  type="text"
                  value={pageName}
                  onChange={(e) => setPageName(e.target.value)}
                  placeholder="e.g. About Us"
                  className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900 focus:border-[#6D28D9] focus:outline-none focus:ring-1 focus:ring-[#6D28D9]"
                />
              </div>

              <div className="mb-3">
                <h3 className="text-sm font-bold text-zinc-900">Pages</h3>
                <p className="text-xs text-zinc-500 mt-0.5 leading-relaxed">
                  Select a single page type and layout to add to your website.
                </p>
              </div>

              {/* Layout Radio Cards */}
              <div className="space-y-2.5">
                {PAGE_LAYOUTS.map((layout) => {
                  const isSelected = selectedLayoutId === layout.id;
                  const Icon =
                    layout.id === 'general'
                      ? Layout
                      : layout.id === 'about'
                      ? Users
                      : layout.id === 'contact'
                      ? Mail
                      : Square;

                  return (
                    <div
                      key={layout.id}
                      onClick={() => handleSelectLayout(layout.id)}
                      className={`group flex items-center justify-between rounded-xl border p-3.5 cursor-pointer transition-all ${
                        isSelected
                          ? 'border-[#6D28D9] bg-[#FAF5FF] shadow-xs'
                          : 'border-zinc-200 bg-white hover:border-zinc-300 hover:bg-zinc-50/60'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-9 w-9 items-center justify-center rounded-lg transition-colors ${
                            isSelected
                              ? 'bg-[#6D28D9] text-white'
                              : 'bg-zinc-100 text-zinc-600 group-hover:bg-zinc-200'
                          }`}
                        >
                          <Icon size={17} />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-zinc-900">{layout.title}</span>
                            <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-medium text-zinc-600">
                              {layout.badge}
                            </span>
                          </div>
                          <p className="text-[11px] text-zinc-500 line-clamp-1 mt-0.5">
                            {layout.description}
                          </p>
                        </div>
                      </div>

                      {/* Custom Radio Ring */}
                      <div
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-all ${
                          isSelected
                            ? 'border-[#6D28D9] bg-[#6D28D9] text-white'
                            : 'border-zinc-300 bg-white'
                        }`}
                      >
                        {isSelected && <div className="h-2 w-2 rounded-full bg-white" />}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-6 rounded-lg bg-zinc-50 border border-zinc-200 p-3 text-[11px] text-zinc-500 flex items-start gap-2">
              <Sparkles size={14} className="text-[#6D28D9] shrink-0 mt-0.5" />
              <span>
                Each page is independently styled and automatically preserved in your project. You can rename or customize any page at any time.
              </span>
            </div>
          </div>

          {/* Right Column: Live Visual Layout Preview */}
          <div
            className="flex-1 bg-[var(--workspace-bg)] p-6 flex flex-col items-center justify-center overflow-y-auto"
            style={{
              backgroundImage: 'radial-gradient(var(--canvas-dot) 1.1px, transparent 1.1px)',
              backgroundSize: '18px 18px',
            }}
          >
            <div className="w-full max-w-lg">
              {/* Preview Header Pill */}
              <div className="flex items-center justify-between mb-3 px-1">
                <span className="text-xs font-bold text-zinc-700 tracking-wide">
                  {selectedLayout.title} Layout Preview
                </span>
                <span className="text-[11px] text-zinc-500 font-medium bg-white px-2.5 py-0.5 rounded-full border border-zinc-200 shadow-2xs">
                  {selectedLayout.id === 'blank' ? 'Empty Slate' : 'Pre-built Structure'}
                </span>
              </div>

              {/* Preview Paper Mockup */}
              <div className="w-full rounded-xl bg-white border border-zinc-200 shadow-md p-6 max-h-[460px] overflow-hidden relative">
                {selectedLayout.id === 'general' && (
                  <div className="space-y-4">
                    <div className="h-3 w-16 bg-purple-200 rounded-full mx-auto" />
                    <div className="space-y-1.5 text-center">
                      <div className="h-5 w-3/4 bg-zinc-800 rounded mx-auto" />
                      <div className="h-3 w-1/2 bg-zinc-300 rounded mx-auto" />
                    </div>
                    <div className="flex justify-center gap-2 pt-1">
                      <div className="h-7 w-24 bg-[#6D28D9] rounded-lg" />
                      <div className="h-7 w-20 border border-zinc-300 rounded-lg" />
                    </div>
                    <div className="grid grid-cols-3 gap-2 pt-4">
                      <div className="p-2.5 bg-zinc-50 border border-zinc-200 rounded-lg space-y-1.5">
                        <div className="h-4 w-4 bg-purple-100 rounded" />
                        <div className="h-3 w-12 bg-zinc-700 rounded" />
                        <div className="h-2 w-full bg-zinc-200 rounded" />
                      </div>
                      <div className="p-2.5 bg-zinc-50 border border-zinc-200 rounded-lg space-y-1.5">
                        <div className="h-4 w-4 bg-purple-100 rounded" />
                        <div className="h-3 w-12 bg-zinc-700 rounded" />
                        <div className="h-2 w-full bg-zinc-200 rounded" />
                      </div>
                      <div className="p-2.5 bg-zinc-50 border border-zinc-200 rounded-lg space-y-1.5">
                        <div className="h-4 w-4 bg-purple-100 rounded" />
                        <div className="h-3 w-12 bg-zinc-700 rounded" />
                        <div className="h-2 w-full bg-zinc-200 rounded" />
                      </div>
                    </div>
                  </div>
                )}

                {selectedLayout.id === 'about' && (
                  <div className="space-y-4">
                    <div className="h-3 w-16 bg-purple-200 rounded-full mx-auto" />
                    <div className="text-center space-y-1.5">
                      <div className="h-5 w-4/5 bg-zinc-800 rounded mx-auto" />
                      <div className="h-2.5 w-3/5 bg-zinc-300 rounded mx-auto" />
                    </div>
                    <div className="grid grid-cols-2 gap-3 pt-2 items-center">
                      <div className="h-28 bg-zinc-200 rounded-lg overflow-hidden relative">
                        <img
                          src="https://images.unsplash.com/photo-1542744094-3a31f272c490?auto=format&fit=crop&w=400&q=80"
                          alt="About"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="space-y-2">
                        <div className="h-3.5 w-3/4 bg-zinc-800 rounded" />
                        <div className="h-2 w-full bg-zinc-300 rounded" />
                        <div className="h-2 w-5/6 bg-zinc-300 rounded" />
                        <div className="h-2 w-4/6 bg-zinc-300 rounded" />
                        <div className="border-l-2 border-[#6D28D9] pl-2 pt-1 space-y-1">
                          <div className="h-1.5 w-full bg-purple-300 rounded" />
                        </div>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-2 pt-2">
                      <div className="h-12 bg-zinc-50 border border-zinc-200 rounded-lg" />
                      <div className="h-12 bg-zinc-50 border border-zinc-200 rounded-lg" />
                      <div className="h-12 bg-zinc-50 border border-zinc-200 rounded-lg" />
                    </div>
                  </div>
                )}

                {selectedLayout.id === 'contact' && (
                  <div className="space-y-4">
                    <div className="text-center space-y-1">
                      <div className="h-5 w-2/3 bg-zinc-800 rounded mx-auto" />
                      <div className="h-2.5 w-1/2 bg-zinc-300 rounded mx-auto" />
                    </div>
                    <div className="grid grid-cols-5 gap-3 pt-2">
                      <div className="col-span-3 border border-zinc-200 rounded-lg p-3 space-y-2">
                        <div className="h-2.5 w-1/3 bg-zinc-700 rounded" />
                        <div className="h-6 border border-zinc-200 rounded bg-zinc-50" />
                        <div className="h-6 border border-zinc-200 rounded bg-zinc-50" />
                        <div className="h-10 border border-zinc-200 rounded bg-zinc-50" />
                        <div className="h-6 bg-[#6D28D9] rounded" />
                      </div>
                      <div className="col-span-2 space-y-3 pt-2">
                        <div className="space-y-1">
                          <div className="h-2 w-12 bg-zinc-700 rounded" />
                          <div className="h-2 w-20 bg-zinc-400 rounded" />
                        </div>
                        <div className="space-y-1">
                          <div className="h-2 w-16 bg-zinc-700 rounded" />
                          <div className="h-2 w-24 bg-zinc-400 rounded" />
                        </div>
                        <div className="space-y-1">
                          <div className="h-2 w-14 bg-zinc-700 rounded" />
                          <div className="h-2 w-16 bg-zinc-400 rounded" />
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {selectedLayout.id === 'blank' && (
                  <div className="h-48 border-2 border-dashed border-zinc-300 rounded-lg flex flex-col items-center justify-center p-6 text-center">
                    <Square size={28} className="text-zinc-400 mb-2" />
                    <span className="text-xs font-semibold text-zinc-700">Blank Canvas</span>
                    <span className="text-[11px] text-zinc-400 mt-1 max-w-[200px]">
                      Build your layout from scratch using the Elements and Layouts panel.
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
