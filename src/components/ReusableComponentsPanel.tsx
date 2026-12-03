import { useMemo, useState } from 'react';
import {
  Component,
  Plus,
  Link2,
  Copy,
  RefreshCw,
  Pencil,
  Trash2,
  Check,
  X,
} from 'lucide-react';
import type {
  ReusableComponentCategory,
  ReusableComponentItem,
} from '../types/designSystem';
import type { SelectedComponentInfo } from '../editor/useGrapesEditor';
import {
  EmptyState,
  FieldLabel,
  PanelHeader,
  StatusBadge,
  StudioButton,
  StudioInput,
  StudioSearchInput,
  StudioSelect,
  StudioTextarea,
} from './ui';

interface ReusableComponentsPanelProps {
  components: ReusableComponentItem[];
  selectedInfo: SelectedComponentInfo | null;
  onSaveSelected: (
    name: string,
    category: ReusableComponentCategory,
    description: string
  ) => ReusableComponentItem | null;
  onInsertComponent: (item: ReusableComponentItem, linked: boolean) => void;
  onUpdateComponent: (id: string, patch: Partial<ReusableComponentItem>) => void;
  onSyncInstances: (id: string, html: string) => number;
  onDeleteComponent: (id: string) => void;
}

const CATEGORIES: ReusableComponentCategory[] = [
  'Navbar',
  'Hero',
  'Features',
  'Pricing',
  'Testimonials',
  'CTA',
  'Footer',
  'Contact',
  'Custom',
];

export default function ReusableComponentsPanel({
  components,
  selectedInfo,
  onSaveSelected,
  onInsertComponent,
  onUpdateComponent,
  onSyncInstances,
  onDeleteComponent,
}: ReusableComponentsPanelProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [showSaveForm, setShowSaveForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<ReusableComponentCategory>('Custom');
  const [newDesc, setNewDesc] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editHtmlId, setEditHtmlId] = useState<string | null>(null);
  const [editHtmlDraft, setEditHtmlDraft] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return components.filter((c) => {
      const matchesCat = categoryFilter === 'All' || c.category === categoryFilter;
      const matchesQ =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q);
      return matchesCat && matchesQ;
    });
  }, [components, search, categoryFilter]);

  const showTempNotice = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback((cur) => (cur === msg ? null : cur)), 2800);
  };

  const handleOpenSaveForm = () => {
    if (selectedInfo) {
      setNewName(selectedInfo.name || selectedInfo.tagName || 'Component');
      setNewDesc(`Captured from <${selectedInfo.tagName}> element.`);
    }
    setShowSaveForm(true);
  };

  const handleCreateReusable = () => {
    const clean = newName.trim();
    if (!clean) return;
    const created = onSaveSelected(clean, newCategory, newDesc.trim());
    if (created) {
      setShowSaveForm(false);
      setNewName('');
      setNewDesc('');
      showTempNotice(`Saved "${created.name}" to library.`);
    }
  };

  const handleSaveRename = (id: string) => {
    const clean = editName.trim();
    if (clean) {
      onUpdateComponent(id, { name: clean });
    }
    setEditingId(null);
  };

  const handleSaveAndSyncHtml = (comp: ReusableComponentItem) => {
    onUpdateComponent(comp.id, {
      html: editHtmlDraft,
    });
    const updatedInstances = onSyncInstances(comp.id, editHtmlDraft);
    setEditHtmlId(null);
    showTempNotice(
      updatedInstances > 0
        ? `Updated ${updatedInstances} linked instance${updatedInstances === 1 ? '' : 's'} across pages.`
        : `Updated "${comp.name}" source definition.`
    );
  };

  return (
    <div className="flex flex-col h-full bg-[var(--surface)]">
      <PanelHeader
        title="Components"
        subtitle="Reusable & linked across pages"
        count={components.length}
        tone="cyan"
        action={
          <StudioButton
            size="xs"
            variant="primary"
            disabled={!selectedInfo}
            onClick={handleOpenSaveForm}
            title={selectedInfo ? 'Save selected canvas element as reusable component' : 'Select a canvas element first'}
          >
            <Plus size={11} />
            Save Sel
          </StudioButton>
        }
      />

      {feedback && (
        <div className="border-b border-[var(--border)] bg-[var(--accent-cyan-soft)] px-3 py-1.5 text-[11px] font-semibold text-[var(--accent-cyan)]">
          {feedback}
        </div>
      )}

      {showSaveForm && (
        <div className="border-b border-[var(--border)] bg-[var(--surface-raised)] p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-[var(--text-primary)]">
              Save Selected Element
            </span>
            <button
              type="button"
              onClick={() => setShowSaveForm(false)}
              className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              aria-label="Close save form"
            >
              <X size={13} />
            </button>
          </div>
          <div>
            <FieldLabel>Component Name</FieldLabel>
            <StudioInput
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Primary Pricing Card"
              aria-label="Reusable component name"
            />
          </div>
          <div>
            <FieldLabel>Category</FieldLabel>
            <StudioSelect
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as ReusableComponentCategory)}
              aria-label="Reusable component category"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </StudioSelect>
          </div>
          <div>
            <FieldLabel>Notes</FieldLabel>
            <StudioInput
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Short usage summary"
            />
          </div>
          <div className="flex justify-end gap-1.5 pt-1">
            <StudioButton size="xs" variant="ghost" onClick={() => setShowSaveForm(false)}>
              Cancel
            </StudioButton>
            <StudioButton
              size="xs"
              variant="primary"
              onClick={handleCreateReusable}
              disabled={!newName.trim()}
            >
              Save Component
            </StudioButton>
          </div>
        </div>
      )}

      {/* Search & Category Filter */}
      <div className="border-b border-[var(--border)] p-2.5 space-y-2 bg-[var(--surface)]">
        <StudioSearchInput
          value={search}
          onChange={setSearch}
          placeholder="Filter components..."
        />
        <StudioSelect
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filter component category"
        >
          <option value="All">All Categories</option>
          {CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </StudioSelect>
      </div>

      {/* Component Library List */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2.5 custom-scrollbar">
        {filtered.length === 0 ? (
          <EmptyState
            icon={<Component size={20} />}
            title="No Reusable Components"
            description="Select any navbar, card, hero, or footer on the canvas and click Save Sel to reuse it across pages."
            tone="cyan"
            tip={
              selectedInfo ? (
                <StudioButton size="xs" variant="soft" onClick={handleOpenSaveForm} className="w-full">
                  <Plus size={12} /> Save &lt;{selectedInfo.tagName}&gt; Now
                </StudioButton>
              ) : (
                'Click an element on the canvas to capture it here.'
              )
            }
          />
        ) : (
          filtered.map((item) => {
            const isRenaming = editingId === item.id;
            const isEditingHtml = editHtmlId === item.id;

            return (
              <div
                key={item.id}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-2.5 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    {isRenaming ? (
                      <div className="flex items-center gap-1">
                        <StudioInput
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleSaveRename(item.id);
                            if (e.key === 'Escape') setEditingId(null);
                          }}
                          className="h-7 text-xs"
                        />
                        <StudioButton size="xs" variant="primary" onClick={() => handleSaveRename(item.id)}>
                          <Check size={11} />
                        </StudioButton>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-[var(--text-primary)] truncate">
                          {item.name}
                        </span>
                        <StatusBadge tone="cyan">{item.category}</StatusBadge>
                      </div>
                    )}
                    {item.description && (
                      <p className="mt-0.5 text-[10.5px] text-[var(--text-muted)] line-clamp-2">
                        {item.description}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(item.id);
                        setEditName(item.name);
                      }}
                      title="Rename component"
                      aria-label={`Rename ${item.name}`}
                      className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <Pencil size={11} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteComponent(item.id)}
                      title="Delete component"
                      aria-label={`Delete ${item.name}`}
                      className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--accent-coral-soft)] hover:text-[var(--danger)] cursor-pointer"
                    >
                      <Trash2 size={11} />
                    </button>
                  </div>
                </div>

                {/* Live Mini Sandbox Preview */}
                <div className="h-16 w-full overflow-hidden rounded-lg border border-[var(--border)] bg-white relative pointer-events-none">
                  <div
                    className="origin-top-left scale-[0.28] w-[357%] p-3 text-slate-900 text-xs"
                    dangerouslySetInnerHTML={{ __html: item.html }}
                  />
                </div>

                {isEditingHtml ? (
                  <div className="space-y-1.5 pt-1">
                    <FieldLabel>Edit Component HTML</FieldLabel>
                    <StudioTextarea
                      rows={5}
                      value={editHtmlDraft}
                      onChange={(e) => setEditHtmlDraft(e.target.value)}
                      className="font-mono text-[10.5px]"
                    />
                    <div className="flex justify-end gap-1">
                      <StudioButton size="xs" variant="ghost" onClick={() => setEditHtmlId(null)}>
                        Cancel
                      </StudioButton>
                      <StudioButton
                        size="xs"
                        variant="primary"
                        onClick={() => handleSaveAndSyncHtml(item)}
                      >
                        <RefreshCw size={11} />
                        Update Linked
                      </StudioButton>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-1 pt-0.5">
                    <StudioButton
                      size="xs"
                      variant="soft"
                      onClick={() => onInsertComponent(item, true)}
                      title="Insert linked instance (syncs on update)"
                    >
                      <Link2 size={11} />
                      Linked
                    </StudioButton>
                    <StudioButton
                      size="xs"
                      variant="secondary"
                      onClick={() => onInsertComponent(item, false)}
                      title="Insert unlinked independent copy"
                    >
                      <Copy size={11} />
                      Copy
                    </StudioButton>
                    <StudioButton
                      size="xs"
                      variant="secondary"
                      onClick={() => {
                        setEditHtmlId(item.id);
                        setEditHtmlDraft(item.html);
                      }}
                      title="Edit markup & sync all linked instances across pages"
                    >
                      <RefreshCw size={11} />
                      Sync
                    </StudioButton>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
