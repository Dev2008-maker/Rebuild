import { useState, useRef } from 'react';
import {
  Layers,
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  GripVertical,
  Smartphone,
  Edit2,
  Check,
  LayoutGrid,
  Copy,
  Image as ImageIcon,
  Upload,
  Home,
  X,
  Sparkles,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { MOBILE_BLOCKS } from './mobileBlocks';
import type { VFElement, VFScreen } from '../types/componentModel';
import AddScreenModal from './AddScreenModal';
import { MOBILE_SCREEN_LAYOUTS } from './mobileScreenLayouts';
import { executeUnifiedAI } from '../utils/aiClient';
import {
  ConfirmModal,
  EmptyState,
  FieldLabel,
  PanelHeader,
  StatusBadge,
  StudioButton,
  StudioColorField,
  StudioIconButton,
  StudioInput,
  StudioSearchInput,
  type AccentTone,
} from '../components/ui';

interface MobileLeftSidebarProps {
  elements: VFElement[];
  selectedId: string | null;
  onSelectElement: (id: string | null) => void;
  onAddElement: (element: VFElement) => void;
  onRemoveElement: (id: string) => void;
  onDuplicateElement?: (id: string) => void;
  onMoveElementByDelta: (id: string, delta: number) => void;
  onNewBlankScreen?: () => void;
  onResetToTemplate?: () => void;
  // Multi-Screen Props
  screens?: VFScreen[];
  activeScreenId?: string;
  initialScreenId?: string;
  navigationPattern?: 'stack' | 'bottom-tabs';
  onAddScreen?: (name?: string, initialElements?: VFElement[]) => void;
  onDuplicateScreen?: (screenId: string) => void;
  onRemoveScreen?: (screenId: string) => void;
  onSwitchScreen?: (screenId: string) => void;
  onRenameScreen?: (screenId: string, name: string) => void;
  onReorderScreen?: (fromIndex: number, toIndex: number) => void;
  onSetInitialScreen?: (screenId: string) => void;
  onChangeNavigationPattern?: (pattern: 'stack' | 'bottom-tabs') => void;
  activeScreenBackgroundColor?: string;
  onUpdateScreenBackground?: (screenId: string, color: string) => void;
}

interface MobileStockAsset {
  id: string;
  title: string;
  category: string;
  url: string;
}

const MOBILE_STOCK_ASSETS: MobileStockAsset[] = [
  {
    id: 'mob-1',
    title: 'Portrait 1',
    category: 'Avatar',
    url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
  },
  {
    id: 'mob-2',
    title: 'Portrait 2',
    category: 'Avatar',
    url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80',
  },
  {
    id: 'mob-3',
    title: 'Portrait 3',
    category: 'Avatar',
    url: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=400&q=80',
  },
  {
    id: 'mob-4',
    title: 'Smartwatch',
    category: 'Product',
    url: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: 'mob-5',
    title: 'Headphones',
    category: 'Product',
    url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: 'mob-6',
    title: 'Gradient Card',
    category: 'Background',
    url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: 'mob-7',
    title: 'Architecture',
    category: 'Background',
    url: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: 'mob-8',
    title: 'Nature',
    category: 'Background',
    url: 'https://images.unsplash.com/photo-1501854140801-50d01698950b?auto=format&fit=crop&w=600&q=80',
  },
];

// Group the blocks by category
const BLOCK_CATEGORIES = ['Basic', 'Layout', 'Forms', 'Navigation', 'App Elements'] as const;

export default function MobileLeftSidebar({
  elements,
  selectedId,
  onSelectElement,
  onAddElement,
  onRemoveElement,
  onDuplicateElement,
  onMoveElementByDelta,
  onNewBlankScreen,
  onResetToTemplate,
  screens = [],
  activeScreenId,
  initialScreenId,
  navigationPattern = 'stack',
  onAddScreen,
  onDuplicateScreen,
  onRemoveScreen,
  onSwitchScreen,
  onRenameScreen,
  onReorderScreen,
  onSetInitialScreen,
  onChangeNavigationPattern,
  activeScreenBackgroundColor,
  onUpdateScreenBackground,
}: MobileLeftSidebarProps) {
  const [activeTab, setActiveTab] = useState<'ai' | 'screens' | 'components' | 'layers' | 'assets'>('components');
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [editingScreenId, setEditingScreenId] = useState<string | null>(null);
  const [editScreenName, setEditScreenName] = useState('');
  const [isAddScreenModalOpen, setIsAddScreenModalOpen] = useState(false);
  const [deleteTargetScreen, setDeleteTargetScreen] = useState<VFScreen | null>(null);
  const [uploadedAssets, setUploadedAssets] = useState<MobileStockAsset[]>([]);
  const [expandedCategory, setExpandedCategory] = useState<string>('Basic');

  const fileInputRef = useRef<HTMLInputElement>(null);

  const filteredBlocks = searchQuery
    ? MOBILE_BLOCKS.filter((b) =>
        b.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
        b.category.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : null;

  const handleDragStart = (e: React.DragEvent, type: string) => {
    e.dataTransfer.setData('application/visualforge-mobile-block', type);
    e.dataTransfer.effectAllowed = 'copy';
  };

  const handleStartRename = (screen: VFScreen) => {
    setEditingScreenId(screen.id);
    setEditScreenName(screen.name);
  };

  const handleSaveRename = (screenId: string) => {
    if (onRenameScreen && editScreenName.trim().length > 0) {
      onRenameScreen(screenId, editScreenName.trim());
    }
    setEditingScreenId(null);
  };

  const handleConfirmAddScreen = (name: string, layoutId: 'feed' | 'profile' | 'details' | 'blank') => {
    if (!onAddScreen) return;
    const layout = MOBILE_SCREEN_LAYOUTS.find((l) => l.id === layoutId) || MOBILE_SCREEN_LAYOUTS[MOBILE_SCREEN_LAYOUTS.length - 1];
    const initialElements = layout.createElements();
    onAddScreen(name, initialElements);
  };

  const handleConfirmDeleteScreen = () => {
    if (!deleteTargetScreen || !onRemoveScreen) return;
    onRemoveScreen(deleteTargetScreen.id);
    setDeleteTargetScreen(null);
  };

  const handleInsertImageElement = (url: string, title?: string) => {
    const rand = Math.random().toString(36).substring(2, 8);
    const newEl: VFElement = {
      id: `img-${rand}`,
      type: 'Image',
      name: title || 'Image Block',
      properties: { src: url, alt: title || 'Photo' },
      styles: {
        width: '100%',
        height: '180px',
        borderRadius: '12px',
        margin: '0 16px 16px 16px',
      },
    };
    onAddElement(newEl);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      if (dataUrl) {
        const newAsset: MobileStockAsset = {
          id: `upload-${Date.now()}`,
          title: file.name.replace(/\.[^/.]+$/, ''),
          category: 'Uploaded',
          url: dataUrl,
        };
        setUploadedAssets((prev) => [newAsset, ...prev]);
        handleInsertImageElement(dataUrl, file.name);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const railItems: {
    id: typeof activeTab;
    label: string;
    title: string;
    Icon: typeof LayoutGrid;
  }[] = [
    { id: 'ai', label: 'AI', title: 'Mobile Expo AI Assistant', Icon: Sparkles },
    { id: 'screens', label: 'Screens', title: 'App Screens', Icon: Smartphone },
    { id: 'components', label: 'Widgets', title: 'Mobile Widgets Library', Icon: LayoutGrid },
    { id: 'layers', label: 'Layers', title: 'Screen Layer Tree', Icon: Layers },
    { id: 'assets', label: 'Assets', title: 'Photos & Avatars', Icon: ImageIcon },
  ];

  const handleGenerateMobileScreen = async () => {
    const clean = aiPrompt.trim();
    if (!clean || aiLoading) return;
    setAiLoading(true);
    setAiError(null);
    setAiSummary(null);
    try {
      const activeScreen = screens.find((s) => s.id === activeScreenId) || screens[0];
      const data = await executeUnifiedAI<{
        success?: boolean;
        summary?: string;
        screen?: VFScreen;
      }>({
        action: 'edit_mobile_screen',
        instruction: clean,
        mobileEditRequest: {
          instruction: clean,
          activeScreenName: activeScreen?.name || 'Home',
          screens,
        },
      });
      if (data.screen && onAddScreen) {
        onAddScreen(data.screen.name, data.screen.elements);
        setAiSummary(data.summary || `Added screen "${data.screen.name}".`);
        setAiPrompt('');
      } else {
        throw new Error('AI returned no mobile screen.');
      }
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to reach Mobile AI service.');
    } finally {
      setAiLoading(false);
    }
  };

  const categoryTone = (cat: string): AccentTone => {
    switch (cat) {
      case 'Basic':
        return 'violet';
      case 'Layout':
        return 'lime';
      case 'Forms':
        return 'cyan';
      case 'Navigation':
        return 'amber';
      default:
        return 'coral';
    }
  };

  const categoryDotClass = (tone: AccentTone) => {
    switch (tone) {
      case 'violet':
        return 'bg-[var(--accent)]';
      case 'lime':
        return 'bg-[var(--accent-lime-dot)]';
      case 'cyan':
        return 'bg-[var(--accent-cyan)]';
      case 'amber':
        return 'bg-[var(--accent-amber-dot)]';
      case 'coral':
        return 'bg-[var(--accent-coral)]';
      default:
        return 'bg-[var(--text-muted)]';
    }
  };

  return (
    <aside className="flex h-full w-full md:w-[276px] xl:w-[304px] shrink-0 border-r border-[var(--border)] bg-[var(--surface)] select-none overflow-hidden">
      {/* Slim Left Icon Rail */}
      <nav
        aria-label="Mobile builder tools"
        className="flex w-[62px] shrink-0 flex-col items-center gap-1 border-r border-[var(--border)] bg-[var(--surface-raised)] py-2.5 px-1.5"
      >
        {railItems.map(({ id, label, title, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              title={title}
              aria-label={title}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex w-full flex-col items-center justify-center gap-0.5 rounded-xl py-2 px-1 text-[9.5px] font-semibold transition-all duration-150 cursor-pointer border ${
                isActive
                  ? 'bg-[var(--surface)] text-[var(--accent)] border-[var(--border)] shadow-2xs font-bold'
                  : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]'
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-[var(--accent)]"
                />
              )}
              <Icon size={15} className={isActive ? 'text-[var(--accent)]' : ''} />
              <span className="leading-tight tracking-tight">{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Main Drawer Body */}
      <div className="flex flex-1 min-w-0 flex-col bg-[var(--surface)] overflow-hidden">
        {/* Tab 0: Mobile Expo AI */}
        {activeTab === 'ai' && (
          <div className="flex flex-1 flex-col overflow-hidden bg-[var(--surface)]">
            <PanelHeader
              title="Mobile AI"
              subtitle="Generate Expo screens via Gemini"
              tone="violet"
            />
            <div className="p-3 space-y-3 overflow-y-auto sidebar-scroll flex-1">
              <textarea
                rows={3}
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder="e.g. Add a Workout Timer screen with start/pause controls and stats card"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-2.5 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none resize-y"
              />
              <StudioButton
                size="sm"
                variant="primary"
                className="w-full"
                disabled={aiLoading || !aiPrompt.trim()}
                onClick={() => void handleGenerateMobileScreen()}
              >
                {aiLoading ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />}
                <span>{aiLoading ? 'Generating Screen...' : 'Add AI Screen'}</span>
              </StudioButton>
              {aiError && (
                <div className="rounded-lg border border-[var(--danger)]/40 bg-[var(--accent-coral-soft)] p-2.5 text-[11px] text-[var(--danger)] flex items-start gap-2">
                  <AlertCircle size={13} className="shrink-0 mt-0.5" />
                  <span>{aiError}</span>
                </div>
              )}
              {aiSummary && (
                <div className="rounded-lg border border-[var(--border)] bg-[var(--accent-soft)] p-2.5 text-[11px] text-[var(--accent)] font-medium">
                  {aiSummary}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 1: Screens */}
        {activeTab === 'screens' && (
          <div className="flex flex-1 flex-col overflow-hidden bg-[var(--surface)]">
            <PanelHeader
              title="Screens"
              count={screens.length}
              tone="cyan"
              action={
                <StudioButton
                  variant="soft"
                  size="xs"
                  onClick={() => setIsAddScreenModalOpen(true)}
                >
                  <Plus size={12} strokeWidth={2.5} />
                  <span>Add</span>
                </StudioButton>
              }
            />

            <div className="sidebar-scroll flex-1 overflow-y-auto p-2.5 space-y-1.5">
              {screens.map((screen, idx) => {
                const isActive = screen.id === activeScreenId;
                const isEditing = editingScreenId === screen.id;
                const isHome = initialScreenId ? screen.id === initialScreenId : idx === 0;

                return (
                  <div
                    key={screen.id}
                    onClick={() => onSwitchScreen && onSwitchScreen(screen.id)}
                    className={`group relative flex items-center justify-between rounded-xl border p-2.5 transition-all cursor-pointer ${
                      isActive
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] shadow-2xs'
                        : 'border-[var(--border)] bg-[var(--surface-raised)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)]'
                    }`}
                  >
                    {isEditing ? (
                      <div
                        className="flex flex-1 items-center gap-1 mr-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <StudioInput
                          type="text"
                          value={editScreenName}
                          onChange={(e) => setEditScreenName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleSaveRename(screen.id);
                            if (e.key === 'Escape') setEditingScreenId(null);
                          }}
                          autoFocus
                          className="h-7"
                        />
                        <StudioIconButton
                          size="xs"
                          tone="accent"
                          onClick={() => handleSaveRename(screen.id)}
                          title="Save"
                        >
                          <Check size={13} />
                        </StudioIconButton>
                        <StudioIconButton
                          size="xs"
                          onClick={() => setEditingScreenId(null)}
                          title="Cancel"
                        >
                          <X size={13} />
                        </StudioIconButton>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2.5 flex-1 min-w-0 mr-1">
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border text-[11px] font-bold tabular-nums ${
                            isActive
                              ? 'bg-[var(--accent)] border-transparent text-white shadow-2xs'
                              : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-secondary)]'
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`text-xs font-semibold truncate ${
                                isActive ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]'
                              }`}
                            >
                              {screen.name}
                            </span>
                            {isHome && (
                              <span title="Home Screen" className="flex items-center">
                                <Home size={10} className="text-[var(--accent-amber)] shrink-0" />
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] text-[var(--text-muted)] block">
                            {screen.elements.length} element{screen.elements.length !== 1 ? 's' : ''}
                          </span>
                        </div>
                      </div>
                    )}

                    {!isEditing && (
                      <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity shrink-0">
                        {onReorderScreen && idx > 0 && (
                          <StudioIconButton
                            size="xs"
                            title="Move up"
                            onClick={(e) => {
                              e.stopPropagation();
                              onReorderScreen(idx, idx - 1);
                            }}
                          >
                            <ChevronUp size={11} />
                          </StudioIconButton>
                        )}
                        {onReorderScreen && idx < screens.length - 1 && (
                          <StudioIconButton
                            size="xs"
                            title="Move down"
                            onClick={(e) => {
                              e.stopPropagation();
                              onReorderScreen(idx, idx + 1);
                            }}
                          >
                            <ChevronDown size={11} />
                          </StudioIconButton>
                        )}
                        {onSetInitialScreen && !isHome && (
                          <StudioIconButton
                            size="xs"
                            title="Set as Initial Launch Screen"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSetInitialScreen(screen.id);
                            }}
                          >
                            <Home size={11} />
                          </StudioIconButton>
                        )}
                        <StudioIconButton
                          size="xs"
                          title="Rename Screen"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleStartRename(screen);
                          }}
                        >
                          <Edit2 size={11} />
                        </StudioIconButton>
                        {onDuplicateScreen && (
                          <StudioIconButton
                            size="xs"
                            title="Duplicate Screen"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDuplicateScreen(screen.id);
                            }}
                          >
                            <Copy size={11} />
                          </StudioIconButton>
                        )}
                        {screens.length > 1 && onRemoveScreen && (
                          <StudioIconButton
                            size="xs"
                            tone="danger"
                            title="Delete Screen"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeleteTargetScreen(screen);
                            }}
                          >
                            <Trash2 size={11} />
                          </StudioIconButton>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {onChangeNavigationPattern && (
              <div className="border-t border-[var(--border)] px-3 py-2.5 bg-[var(--surface)] shrink-0">
                <FieldLabel>Navigation Mode</FieldLabel>
                <div className="grid grid-cols-2 gap-1.5">
                  <StudioButton
                    size="xs"
                    variant={navigationPattern === 'stack' ? 'soft' : 'secondary'}
                    onClick={() => onChangeNavigationPattern('stack')}
                  >
                    Stack Nav
                  </StudioButton>
                  <StudioButton
                    size="xs"
                    variant={navigationPattern === 'bottom-tabs' ? 'soft' : 'secondary'}
                    onClick={() => onChangeNavigationPattern('bottom-tabs')}
                  >
                    Bottom Tabs
                  </StudioButton>
                </div>
              </div>
            )}

            {activeScreenId && onUpdateScreenBackground && (
              <div className="border-t border-[var(--border)] p-3 bg-[var(--surface-raised)] shrink-0">
                <FieldLabel>Screen Background</FieldLabel>
                <StudioColorField
                  value={activeScreenBackgroundColor || '#FFFFFF'}
                  fallbackColor="#FFFFFF"
                  onChange={(val) => {
                    if (/^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(val)) {
                      onUpdateScreenBackground(activeScreenId, val);
                    }
                  }}
                />
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Components Library */}
        {activeTab === 'components' && (
          <div className="flex flex-1 flex-col overflow-hidden bg-[var(--surface)]">
            <PanelHeader
              title="Widgets"
              subtitle="Drag or click to add component"
              tone="violet"
            />
            <div className="p-2 border-b border-[var(--border)] shrink-0">
              <StudioSearchInput
                placeholder="Search components..."
                value={searchQuery}
                onChange={setSearchQuery}
              />
            </div>

            <div className="sidebar-scroll flex-1 overflow-y-auto p-2.5">
              {filteredBlocks ? (
                <div>
                  <p className="text-[10.5px] font-medium text-[var(--text-muted)] mb-2 px-0.5">
                    {filteredBlocks.length} result{filteredBlocks.length !== 1 ? 's' : ''}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {filteredBlocks.map((block) => {
                      const Icon = block.icon;
                      return (
                        <div
                          key={block.type}
                          draggable
                          onDragStart={(e) => handleDragStart(e, block.type)}
                          onClick={() => onAddElement(block.createDefault())}
                          className="group flex flex-col items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-2.5 text-center transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--accent)] hover:bg-[var(--surface)] cursor-grab active:cursor-grabbing"
                        >
                          <div className="mb-1.5 flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] group-hover:bg-[var(--accent-soft)] group-hover:text-[var(--accent)] group-hover:border-[var(--accent)] transition-colors">
                            <Icon size={15} />
                          </div>
                          <span className="text-[11px] font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)] leading-tight">
                            {block.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {BLOCK_CATEGORIES.map((category) => {
                    const categoryBlocks = MOBILE_BLOCKS.filter((b) => b.category === category);
                    const isExpanded = expandedCategory === category;
                    const tone = categoryTone(category);

                    return (
                      <div
                        key={category}
                        className="rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden"
                      >
                        <button
                          type="button"
                          aria-expanded={isExpanded}
                          onClick={() => setExpandedCategory(isExpanded ? '' : category)}
                          className="w-full flex items-center justify-between px-2.5 py-2 text-[10.5px] font-bold uppercase tracking-wider text-[var(--text-secondary)] bg-[var(--surface-raised)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                        >
                          <span className="flex items-center gap-2">
                            <span className={`h-1.5 w-1.5 rounded-full ${categoryDotClass(tone)}`} />
                            <span>{category}</span>
                          </span>
                          <ChevronDown
                            size={12}
                            className={`text-[var(--text-muted)] transition-transform duration-150 ${
                              isExpanded ? 'rotate-0' : '-rotate-90'
                            }`}
                          />
                        </button>

                        {isExpanded && (
                          <div className="grid grid-cols-2 gap-1.5 border-t border-[var(--border)] p-2">
                            {categoryBlocks.map((block) => {
                              const Icon = block.icon;
                              return (
                                <div
                                  key={block.type}
                                  draggable
                                  onDragStart={(e) => handleDragStart(e, block.type)}
                                  onClick={() => onAddElement(block.createDefault())}
                                  className="group flex flex-col items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-2 text-center transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--accent)] hover:bg-[var(--surface)] cursor-grab active:cursor-grabbing"
                                >
                                  <div className="mb-1 flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] group-hover:bg-[var(--accent-soft)] group-hover:text-[var(--accent)] group-hover:border-[var(--accent)] transition-colors">
                                    <Icon size={14} />
                                  </div>
                                  <span className="text-[10.5px] font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)] leading-tight">
                                    {block.label}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="border-t border-[var(--border)] px-3 py-2 bg-[var(--surface-raised)] shrink-0">
              <p className="text-[10px] text-[var(--text-muted)] text-center">
                Drag to canvas or click to append
              </p>
            </div>
          </div>
        )}

        {/* Tab 3: Layers */}
        {activeTab === 'layers' && (
          <div className="flex flex-1 flex-col overflow-hidden bg-[var(--surface)]">
            <PanelHeader
              title="Layers"
              count={elements.length}
              subtitle="Component hierarchy"
              tone="lime"
            />

            <div className="sidebar-scroll flex-1 overflow-y-auto p-2 space-y-1">
              {elements.length === 0 ? (
                <EmptyState
                  icon={<Layers size={20} />}
                  title="No Layers Yet"
                  description="Add mobile widgets from the Widgets rail tab to inspect and reorder them here."
                  className="py-10"
                />
              ) : (
                elements.map((el, index) => {
                  const isSelected = el.id === selectedId;
                  return (
                    <div
                      key={el.id}
                      onClick={() => onSelectElement(el.id)}
                      className={`group flex items-center justify-between rounded-xl px-2.5 py-2 text-xs transition-all cursor-pointer border ${
                        isSelected
                          ? 'bg-[var(--accent-soft)] text-[var(--accent)] font-semibold border-[var(--accent)]'
                          : 'bg-[var(--surface-raised)] text-[var(--text-primary)] hover:bg-[var(--surface-hover)] border-[var(--border)]'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 truncate flex-1">
                        <GripVertical size={12} className="text-[var(--text-muted)] shrink-0" />
                        <StatusBadge tone={isSelected ? 'violet' : 'neutral'}>
                          {el.type}
                        </StatusBadge>
                        <span className="truncate text-xs">{el.name}</span>
                      </div>

                      <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity shrink-0">
                        <StudioIconButton
                          size="xs"
                          title="Move up"
                          disabled={index === 0}
                          onClick={(e) => {
                            e.stopPropagation();
                            onMoveElementByDelta(el.id, -1);
                          }}
                        >
                          <ChevronUp size={12} />
                        </StudioIconButton>
                        <StudioIconButton
                          size="xs"
                          title="Move down"
                          disabled={index === elements.length - 1}
                          onClick={(e) => {
                            e.stopPropagation();
                            onMoveElementByDelta(el.id, 1);
                          }}
                        >
                          <ChevronDown size={12} />
                        </StudioIconButton>
                        {onDuplicateElement && (
                          <StudioIconButton
                            size="xs"
                            title="Duplicate"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDuplicateElement(el.id);
                            }}
                          >
                            <Copy size={11} />
                          </StudioIconButton>
                        )}
                        <StudioIconButton
                          size="xs"
                          tone="danger"
                          title="Delete"
                          onClick={(e) => {
                            e.stopPropagation();
                            onRemoveElement(el.id);
                          }}
                        >
                          <Trash2 size={11} />
                        </StudioIconButton>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {(onNewBlankScreen || onResetToTemplate) && onNewBlankScreen && (
              <div className="flex items-center gap-2 border-t border-[var(--border)] p-2.5 bg-[var(--surface-raised)] shrink-0">
                <StudioButton
                  variant="secondary"
                  size="xs"
                  onClick={onNewBlankScreen}
                  className="w-full"
                >
                  Clear Screen
                </StudioButton>
              </div>
            )}
          </div>
        )}

        {/* Tab 4: Assets */}
        {activeTab === 'assets' && (
          <div className="flex flex-1 flex-col overflow-hidden bg-[var(--surface)]">
            <PanelHeader
              title="Assets"
              subtitle="Images & avatar library"
              tone="coral"
            />
            <div className="sidebar-scroll flex-1 overflow-y-auto p-2.5 space-y-3">
              <div className="rounded-xl border border-dashed border-[var(--accent)]/45 bg-[var(--accent-soft)] p-3 text-center">
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  accept="image/*"
                  className="hidden"
                />
                <div className="flex flex-col items-center justify-center">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--accent)] mb-1.5">
                    <Upload size={15} />
                  </div>
                  <span className="text-xs font-bold text-[var(--text-primary)]">Upload Image</span>
                  <p className="text-[10px] text-[var(--text-secondary)] mt-0.5 mb-2">
                    PNG, JPG, WEBP from device
                  </p>
                  <StudioButton
                    variant="primary"
                    size="xs"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    Choose File
                  </StudioButton>
                </div>
              </div>

              {uploadedAssets.length > 0 && (
                <div>
                  <div className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--text-muted)] px-1 mb-2">
                    Your Uploads ({uploadedAssets.length})
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {uploadedAssets.map((asset) => (
                      <div
                        key={asset.id}
                        onClick={() => handleInsertImageElement(asset.url, asset.title)}
                        className="group relative rounded-xl overflow-hidden border border-[var(--border)] bg-[var(--surface-raised)] hover:border-[var(--accent)] transition-all cursor-pointer"
                      >
                        <img src={asset.url} alt={asset.title} className="h-16 w-full object-cover" />
                        <div className="p-1.5 bg-[var(--surface)]">
                          <p className="text-[10px] font-semibold text-[var(--text-primary)] truncate">
                            {asset.title}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <div className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--text-muted)] px-1 mb-2">
                  Stock Photos &amp; Avatars
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {MOBILE_STOCK_ASSETS.map((asset) => (
                    <div
                      key={asset.id}
                      onClick={() => handleInsertImageElement(asset.url, asset.title)}
                      className="group relative rounded-xl overflow-hidden border border-[var(--border)] bg-[var(--surface-raised)] hover:border-[var(--accent)] transition-all cursor-pointer"
                    >
                      <img
                        src={asset.url}
                        alt={asset.title}
                        className="h-20 w-full object-cover group-hover:scale-105 transition-transform duration-200"
                        loading="lazy"
                      />
                      <div className="p-1.5 bg-[var(--surface)]">
                        <p className="text-[10px] font-semibold text-[var(--text-primary)] truncate">
                          {asset.title}
                        </p>
                        <span className="text-[9px] text-[var(--accent)] font-medium">
                          {asset.category}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Add Screen Modal */}
      <AddScreenModal
        isOpen={isAddScreenModalOpen}
        onClose={() => setIsAddScreenModalOpen(false)}
        onAddScreen={handleConfirmAddScreen}
        existingScreenNames={screens.map((s) => s.name)}
      />

      {/* Delete Screen Confirmation Modal */}
      <ConfirmModal
        isOpen={Boolean(deleteTargetScreen)}
        title="Delete Screen?"
        confirmLabel="Delete Screen"
        onCancel={() => setDeleteTargetScreen(null)}
        onConfirm={handleConfirmDeleteScreen}
        message={
          <>
            Delete{' '}
            <span className="font-semibold text-[var(--text-primary)]">
              "{deleteTargetScreen?.name}"
            </span>
            ? All {deleteTargetScreen?.elements.length} component
            {deleteTargetScreen?.elements.length !== 1 ? 's' : ''} on this screen will be permanently removed.
          </>
        }
      />
    </aside>
  );
}
