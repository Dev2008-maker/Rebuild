import { useMemo, useRef, useState } from 'react';
import {
  Type,
  Video,
  Upload,
  Plus,
  RefreshCw,
  Trash2,
  Eye,
  X,
  Check,
  ShieldCheck,
} from 'lucide-react';
import type { AssetKind, ProjectAssetItem } from '../types/designSystem';
import type { SelectedComponentInfo } from '../editor/useGrapesEditor';
import { optimizeUploadedImage } from '../utils/designSystemStorage';
import {
  EmptyState,
  FieldLabel,
  PanelHeader,
  StatusBadge,
  StudioButton,
  StudioInput,
  StudioSearchInput,
} from './ui';

interface AssetLibraryPanelProps {
  assets: ProjectAssetItem[];
  selectedInfo: SelectedComponentInfo | null;
  onAddAsset: (item: ProjectAssetItem) => void;
  onUpdateAsset: (id: string, patch: Partial<ProjectAssetItem>) => void;
  onDeleteAsset: (id: string) => void;
  onInsertHtml: (html: string) => void;
  onReplaceSelectedImage: (url: string, alt?: string) => boolean;
}

type AssetFilterTab = 'all' | AssetKind | 'uploaded';

function formatBytes(bytes?: number): string {
  if (!bytes) return 'Vector';
  if (bytes < 1024) return `${bytes} B`;
  return `${Math.round(bytes / 1024)} KB`;
}

function buildAssetInsertMarkup(asset: ProjectAssetItem): string {
  const safeAlt = (asset.alt || asset.name || 'Visual asset').replace(/"/g, '&quot;');
  if (asset.kind === 'icon' && asset.url.trim().startsWith('<svg')) {
    return `<div style="display:inline-flex;align-items:center;justify-content:center;width:48px;height:48px;border-radius:var(--vf-radius, 12px);background:var(--vf-surface, #F7F7FC);color:var(--vf-primary, #7047FF);border:1px solid var(--vf-border, #DFE1EB);">${asset.url}</div>`;
  }
  if (asset.kind === 'video') {
    return `<div style="position:relative;width:100%;max-width:720px;aspect-ratio:16/9;border-radius:var(--vf-radius-card, 14px);overflow:hidden;border:1px solid var(--vf-border, #DFE1EB);background:#0f172a;"><iframe src="${asset.url}" title="${safeAlt}" style="width:100%;height:100%;border:0;" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>`;
  }
  return `<img src="${asset.url}" alt="${safeAlt}" style="width:100%;max-width:640px;height:auto;border-radius:var(--vf-radius-card, 14px);display:block;object-fit:cover;" />`;
}

export default function AssetLibraryPanel({
  assets,
  selectedInfo,
  onAddAsset,
  onUpdateAsset,
  onDeleteAsset,
  onInsertHtml,
  onReplaceSelectedImage,
}: AssetLibraryPanelProps) {
  const [filterTab, setFilterTab] = useState<AssetFilterTab>('all');
  const [search, setSearch] = useState('');
  const [uploading, setUploading] = useState(false);
  const [previewAsset, setPreviewAsset] = useState<ProjectAssetItem | null>(null);
  const [altDraft, setAltDraft] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filteredAssets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return assets.filter((item) => {
      const matchesTab =
        filterTab === 'all'
          ? true
          : filterTab === 'uploaded'
          ? item.source === 'uploaded'
          : item.kind === filterTab;
      const matchesQ =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.alt.toLowerCase().includes(q);
      return matchesTab && matchesQ;
    });
  }, [assets, filterTab, search]);

  const showNotice = (msg: string) => {
    setStatusMsg(msg);
    window.setTimeout(() => setStatusMsg((cur) => (cur === msg ? null : cur)), 2800);
  };

  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        const isImage = file.type.startsWith('image/');
        if (isImage) {
          const opt = await optimizeUploadedImage(file, 1440, 0.85);
          const asset: ProjectAssetItem = {
            id: `asset-up-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            name: file.name.replace(/\.[^.]+$/, ''),
            kind: 'image',
            category: 'Uploaded',
            url: opt.dataUrl,
            mimeType: opt.mimeType,
            sizeBytes: opt.sizeBytes,
            width: opt.width,
            height: opt.height,
            alt: file.name.replace(/[-_]+/g, ' ').replace(/\.[^.]+$/, ''),
            licenseNote: 'User uploaded asset (Client optimized)',
            source: 'uploaded',
            createdAt: new Date().toISOString(),
          };
          onAddAsset(asset);
        } else {
          const dataUrl = await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result || ''));
            reader.readAsDataURL(file);
          });
          onAddAsset({
            id: `asset-file-${Date.now()}`,
            name: file.name,
            kind: file.type.startsWith('video/') ? 'video' : 'file',
            category: 'Uploaded',
            url: dataUrl,
            mimeType: file.type,
            sizeBytes: file.size,
            alt: file.name,
            licenseNote: 'User uploaded file',
            source: 'uploaded',
            createdAt: new Date().toISOString(),
          });
        }
      }
      showNotice(`Added ${files.length} optimized asset${files.length === 1 ? '' : 's'}.`);
    } catch (err) {
      console.error('Asset upload failed:', err);
      showNotice('Upload failed for one or more files.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="flex flex-col h-full bg-[var(--surface)] relative">
      <PanelHeader
        title="Assets"
        subtitle="Optimized media, icons & embeds"
        count={assets.length}
        tone="lime"
        action={
          <>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,video/*"
              multiple
              className="hidden"
              onChange={(e) => handleFilesSelected(e.target.files)}
            />
            <StudioButton
              size="xs"
              variant="primary"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
            >
              <Upload size={11} />
              {uploading ? 'Optimizing...' : 'Upload'}
            </StudioButton>
          </>
        }
      />

      {statusMsg && (
        <div className="border-b border-[var(--border)] bg-[var(--accent-lime-soft)] px-3 py-1.5 text-[11px] font-semibold text-[var(--accent-lime)]">
          {statusMsg}
        </div>
      )}

      {/* Search & Category Filter Pills */}
      <div className="border-b border-[var(--border)] p-2.5 space-y-2 bg-[var(--surface)]">
        <StudioSearchInput value={search} onChange={setSearch} placeholder="Search images, icons, alt..." />
        <div role="tablist" className="flex flex-wrap gap-1">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'image', label: 'Images' },
              { id: 'icon', label: 'Icons' },
              { id: 'video', label: 'Video' },
              { id: 'uploaded', label: 'Uploads' },
            ] as const
          ).map((item) => {
            const active = filterTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilterTab(item.id)}
                className={`rounded-lg border px-2 py-1 text-[10.5px] font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--border)] bg-[var(--surface-raised)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Asset Detail Drawer */}
      {previewAsset && (
        <div className="border-b border-[var(--border)] bg-[var(--surface-raised)] p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[var(--text-primary)] truncate">
              {previewAsset.name}
            </span>
            <button
              type="button"
              onClick={() => setPreviewAsset(null)}
              aria-label="Close asset preview"
              className="p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X size={13} />
            </button>
          </div>
          {previewAsset.kind === 'image' && (
            <img
              src={previewAsset.url}
              alt={previewAsset.alt}
              className="w-full max-h-32 rounded-lg border border-[var(--border)] object-contain bg-black/5"
            />
          )}
          <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-[var(--text-muted)]">
            <StatusBadge tone="neutral">{formatBytes(previewAsset.sizeBytes)}</StatusBadge>
            {previewAsset.width && previewAsset.height && (
              <StatusBadge tone="neutral">
                {previewAsset.width}×{previewAsset.height}px
              </StatusBadge>
            )}
            <StatusBadge tone="lime" dot>
              <ShieldCheck size={10} /> Safe URI
            </StatusBadge>
          </div>
          <p className="text-[10px] text-[var(--text-muted)]">{previewAsset.licenseNote}</p>
          <div>
            <FieldLabel>Alt Description</FieldLabel>
            <div className="flex gap-1">
              <StudioInput
                value={altDraft}
                onChange={(e) => setAltDraft(e.target.value)}
                placeholder="Describe image for accessibility"
                aria-label="Edit asset alt text"
              />
              <StudioButton
                size="xs"
                variant="primary"
                onClick={() => {
                  onUpdateAsset(previewAsset.id, { alt: altDraft });
                  setPreviewAsset({ ...previewAsset, alt: altDraft });
                  showNotice('Updated alt description.');
                }}
              >
                <Check size={11} />
              </StudioButton>
            </div>
          </div>
        </div>
      )}

      {/* Asset Cards Grid */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-2 custom-scrollbar">
        {filteredAssets.length === 0 ? (
          <EmptyState
            icon={<Type size={20} />}
            title="No Matching Assets"
            description="Upload images or switch filter tabs to view curated studio media and stroke icons."
            tone="lime"
          />
        ) : (
          filteredAssets.map((asset) => (
            <div
              key={asset.id}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-2 space-y-2 hover:border-[var(--border-strong)] transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <div className="h-12 w-14 shrink-0 rounded-lg border border-[var(--border)] bg-[var(--surface)] overflow-hidden flex items-center justify-center">
                  {asset.kind === 'image' ? (
                    <img
                      src={asset.url}
                      alt={asset.alt}
                      className="h-full w-full object-cover"
                    />
                  ) : asset.kind === 'icon' && asset.url.trim().startsWith('<svg') ? (
                    <div
                      className="text-[var(--accent)]"
                      dangerouslySetInnerHTML={{ __html: asset.url }}
                    />
                  ) : (
                    <Video size={18} className="text-[var(--accent-cyan)]" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-[var(--text-primary)] truncate">
                    {asset.name}
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-[var(--text-muted)]">
                    <span>{asset.category}</span>
                    <span>·</span>
                    <span>{formatBytes(asset.sizeBytes)}</span>
                  </div>
                </div>

                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewAsset(asset);
                      setAltDraft(asset.alt);
                    }}
                    title="Inspect details & edit alt text"
                    aria-label={`Inspect ${asset.name}`}
                    className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <Eye size={12} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (previewAsset?.id === asset.id) setPreviewAsset(null);
                      onDeleteAsset(asset.id);
                    }}
                    title="Remove from project library"
                    aria-label={`Delete ${asset.name}`}
                    className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--accent-coral-soft)] hover:text-[var(--danger)] cursor-pointer"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <StudioButton
                  size="xs"
                  variant="soft"
                  className="flex-1"
                  onClick={() => onInsertHtml(buildAssetInsertMarkup(asset))}
                >
                  <Plus size={11} />
                  Insert
                </StudioButton>
                {asset.kind === 'image' && (
                  <StudioButton
                    size="xs"
                    variant="secondary"
                    className="flex-1"
                    disabled={!selectedInfo}
                    title={
                      selectedInfo
                        ? 'Replace image inside selected canvas element'
                        : 'Select an image or container on the canvas to replace'
                    }
                    onClick={() => {
                      const ok = onReplaceSelectedImage(asset.url, asset.alt);
                      showNotice(
                        ok
                          ? `Replaced visual with "${asset.name}".`
                          : 'Select an element on the canvas first.'
                      );
                    }}
                  >
                    <RefreshCw size={11} />
                    Replace
                  </StudioButton>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
