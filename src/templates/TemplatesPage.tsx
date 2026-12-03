import { useState, useMemo, useEffect, lazy, Suspense } from 'react';
import {
  Search,
  Globe,
  Smartphone,
  Box,
  ArrowRight,
  Eye,
  Check,
  X,
  LayoutTemplate,
  ArrowLeft,
  Monitor,
  Laptop,
  Tablet,
  ExternalLink,
  Compass,
} from 'lucide-react';
import {
  WEBSITE_TEMPLATES,
  MOBILE_TEMPLATES,
  WEB_INSPIRED_TEMPLATES,
  type WebsiteTemplate,
  type MobileTemplate,
} from './starterTemplates';
import type { VFElement, NavItemConfig } from '../types/componentModel';
import StudioPreviewThumbnail from '../components/StudioPreviewThumbnail';
import { buildWebsitePreviewDoc, hasThreeDContent } from '../utils/previewHelpers';

const ThreeMiniPreview = lazy(() => import('../components/ThreeMiniPreview'));

interface TemplatesPageProps {
  onSelectWebsiteTemplate: (template: WebsiteTemplate, projectName: string) => void;
  onSelectMobileTemplate: (template: MobileTemplate, projectName: string) => void;
  onBackToHome: () => void;
  onOpenUrlImport?: (initialUrl?: string) => void;
}

type TabType = 'all' | 'inspired' | 'websites' | 'mobile' | '3d';
type PreviewViewport = 'desktop' | 'laptop' | 'tablet' | 'mobile' | '3d-stage';

function isThreeDTemplate(tpl: WebsiteTemplate): boolean {
  return (
    tpl.id.includes('-3d-') ||
    tpl.badge.toLowerCase().includes('3d') ||
    hasThreeDContent(tpl.html)
  );
}

function renderMobilePreviewNode(el: VFElement) {
  const props = el.properties || {};
  switch (el.type) {
    case 'TopBar':
    case 'Navigation':
      return (
        <div
          key={el.id}
          className="flex items-center justify-between border-b border-[#E4E4E7] bg-white px-3 py-2 shrink-0"
        >
          <span className="text-xs font-semibold text-[#171717]">
            {props.title || props.content || 'Screen'}
          </span>
          {props.showBackButton && (
            <span className="text-[10px] text-[#737373]">Back</span>
          )}
        </div>
      );
    case 'Heading':
      return (
        <div key={el.id} className="text-sm font-semibold text-[#171717]">
          {props.content || props.title || 'Heading'}
        </div>
      );
    case 'Text':
      return (
        <p key={el.id} className="text-xs text-[#525252] leading-relaxed m-0">
          {props.content || ''}
        </p>
      );
    case 'Card':
    case 'ProductCard':
      return (
        <div
          key={el.id}
          className="rounded-lg border border-[#E4E4E7] bg-white p-2.5 space-y-0.5"
        >
          <div className="text-xs font-semibold text-[#171717]">
            {props.title || 'Card'}
          </div>
          {props.subtitle && (
            <div className="text-[11px] text-[#525252]">{props.subtitle}</div>
          )}
          {props.content && (
            <div className="text-[11px] text-[#737373]">{props.content}</div>
          )}
          {props.price && (
            <div className="text-xs font-semibold text-[#6D28D9] pt-0.5">
              {props.price}
            </div>
          )}
        </div>
      );
    case 'Button':
      return (
        <div
          key={el.id}
          className="rounded-lg bg-[#6D28D9] px-3 py-2 text-center text-xs font-medium text-white"
          style={{
            backgroundColor: el.styles?.backgroundColor || '#6D28D9',
            color: el.styles?.color || '#FFFFFF',
          }}
        >
          {props.label || props.content || 'Button'}
        </div>
      );
    case 'SearchBar':
    case 'Input':
    case 'PasswordInput':
    case 'SelectInput':
      return (
        <div
          key={el.id}
          className="rounded-lg border border-[#E4E4E7] bg-white px-2.5 py-1.5 text-[11px] text-[#737373]"
        >
          {props.placeholder || props.label || 'Input'}
        </div>
      );
    case 'List': {
      const items: string[] = Array.isArray(props.listItems)
        ? props.listItems
        : Array.isArray(props.items)
        ? props.items
        : [];
      return (
        <div
          key={el.id}
          className="rounded-lg border border-[#E4E4E7] bg-white divide-y divide-[#E4E4E7]"
        >
          {items.slice(0, 3).map((item: string, i: number) => (
            <div key={i} className="px-2.5 py-1.5 text-[11px] text-[#171717]">
              {String(item)}
            </div>
          ))}
        </div>
      );
    }
    case 'Avatar':
      return (
        <div key={el.id} className="flex items-center gap-2 py-1">
          <div className="h-7 w-7 rounded-full bg-[#F4F4F5] border border-[#E4E4E7] flex items-center justify-center text-[10px] font-semibold text-[#171717]">
            {(props.name || 'U').slice(0, 2).toUpperCase()}
          </div>
          <div>
            <div className="text-xs font-medium text-[#171717]">{props.name || 'User'}</div>
            {props.subtitle && (
              <div className="text-[10px] text-[#737373]">{props.subtitle}</div>
            )}
          </div>
        </div>
      );
    case 'BottomNav':
    case 'TabBar': {
      const navItems: Array<NavItemConfig | string> = Array.isArray(props.navItems)
        ? props.navItems
        : Array.isArray(props.items)
        ? props.items
        : [];
      return (
        <div
          key={el.id}
          className="mt-auto flex items-center justify-around border-t border-[#E4E4E7] bg-[#FAFAFA] py-2 px-2 shrink-0"
        >
          {navItems.slice(0, 4).map((item: NavItemConfig | string, i: number) => (
            <span
              key={i}
              className={`text-[10px] font-medium ${
                i === 0 ? 'text-[#6D28D9]' : 'text-[#737373]'
              }`}
            >
              {typeof item === 'string' ? item : item.label}
            </span>
          ))}
        </div>
      );
    }
    default:
      return null;
  }
}

export default function TemplatesPage({
  onSelectWebsiteTemplate,
  onSelectMobileTemplate,
  onBackToHome,
  onOpenUrlImport,
}: TemplatesPageProps) {
  const [activeTab, setActiveTab] = useState<TabType>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [quickImportUrl, setQuickImportUrl] = useState('');

  // Preview Modal state
  const [previewItem, setPreviewItem] = useState<{
    type: 'website' | 'mobile';
    title: string;
    description: string;
    category: string;
    is3D?: boolean;
    item: WebsiteTemplate | MobileTemplate;
  } | null>(null);
  const [previewViewport, setPreviewViewport] = useState<PreviewViewport>('desktop');
  const [previewScreenIndex, setPreviewScreenIndex] = useState(0);

  // Use Template Confirmation Modal state
  const [confirmItem, setConfirmItem] = useState<{
    type: 'website' | 'mobile';
    template: WebsiteTemplate | MobileTemplate;
    projectName: string;
  } | null>(null);

  // Escape key closes active modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (confirmItem) setConfirmItem(null);
        else if (previewItem) setPreviewItem(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [confirmItem, previewItem]);

  const threeDTemplates = useMemo(
    () => WEBSITE_TEMPLATES.filter(isThreeDTemplate),
    []
  );

  // Derive categories dynamically from actual templates for the active tab
  const categories = useMemo(() => {
    const set = new Set<string>();
    if (activeTab === 'inspired') {
      WEB_INSPIRED_TEMPLATES.forEach((t) => set.add(t.category));
    } else if (activeTab === 'websites') {
      WEBSITE_TEMPLATES.forEach((t) => set.add(t.category));
    } else if (activeTab === '3d') {
      threeDTemplates.forEach((t) => set.add(t.category));
    } else if (activeTab === 'mobile') {
      MOBILE_TEMPLATES.forEach((t) => set.add(t.category));
    } else {
      WEBSITE_TEMPLATES.forEach((t) => set.add(t.category));
      MOBILE_TEMPLATES.forEach((t) => set.add(t.category));
    }
    return ['All', ...Array.from(set)];
  }, [activeTab, threeDTemplates]);

  const webInspiredIds = useMemo(
    () => new Set(WEB_INSPIRED_TEMPLATES.map((t) => t.id)),
    []
  );

  const showInspiredSection =
    (activeTab === 'all' || activeTab === 'inspired') &&
    !searchQuery.trim() &&
    selectedCategory === 'All';

  // Filtered lists
  const filteredWebsites = useMemo(() => {
    if (activeTab === 'mobile') return [];
    const source =
      activeTab === 'inspired'
        ? WEB_INSPIRED_TEMPLATES
        : activeTab === '3d'
          ? threeDTemplates
          : WEBSITE_TEMPLATES;
    return source.filter((tpl) => {
      if (showInspiredSection && activeTab === 'all' && webInspiredIds.has(tpl.id)) {
        return false;
      }
      const q = searchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        tpl.title.toLowerCase().includes(q) ||
        tpl.description.toLowerCase().includes(q) ||
        tpl.category.toLowerCase().includes(q) ||
        tpl.badge.toLowerCase().includes(q) ||
        (tpl.inspiredLabel || '').toLowerCase().includes(q);
      const matchCat = selectedCategory === 'All' || tpl.category === selectedCategory;
      return matchSearch && matchCat;
    });
  }, [activeTab, threeDTemplates, searchQuery, selectedCategory, showInspiredSection, webInspiredIds]);

  const filteredMobile = useMemo(() => {
    if (activeTab === 'websites' || activeTab === '3d' || activeTab === 'inspired') return [];
    return MOBILE_TEMPLATES.filter((tpl) => {
      const q = searchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        tpl.title.toLowerCase().includes(q) ||
        tpl.description.toLowerCase().includes(q) ||
        tpl.category.toLowerCase().includes(q) ||
        tpl.badge.toLowerCase().includes(q);
      const matchCat = selectedCategory === 'All' || tpl.category === selectedCategory;
      return matchSearch && matchCat;
    });
  }, [activeTab, searchQuery, selectedCategory]);

  const totalResults =
    (showInspiredSection ? WEB_INSPIRED_TEMPLATES.length : 0) +
    filteredWebsites.length +
    filteredMobile.length;

  const openPreview = (
    type: 'website' | 'mobile',
    item: WebsiteTemplate | MobileTemplate
  ) => {
    setPreviewViewport(type === 'mobile' ? 'mobile' : 'desktop');
    setPreviewScreenIndex(0);
    setPreviewItem({
      type,
      title: item.title,
      description: item.description,
      category: item.category,
      is3D: type === 'website' && isThreeDTemplate(item as WebsiteTemplate),
      item,
    });
  };

  const handleStartUseTemplate = (
    type: 'website' | 'mobile',
    template: WebsiteTemplate | MobileTemplate
  ) => {
    setConfirmItem({
      type,
      template,
      projectName: template.title,
    });
  };

  const handleConfirmUseTemplate = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!confirmItem) return;
    const name = confirmItem.projectName.trim() || confirmItem.template.title;
    if (confirmItem.type === 'website') {
      onSelectWebsiteTemplate(confirmItem.template as WebsiteTemplate, name);
    } else {
      onSelectMobileTemplate(confirmItem.template as MobileTemplate, name);
    }
    setConfirmItem(null);
  };

  const totalTemplatesCount = WEBSITE_TEMPLATES.length + MOBILE_TEMPLATES.length;

  const previewFrameStyle = () => {
    if (previewViewport === 'mobile') return 'w-[390px] max-w-full h-full';
    if (previewViewport === 'tablet') return 'w-[768px] max-w-full h-full';
    if (previewViewport === 'laptop') return 'w-[1024px] max-w-full h-full';
    return 'w-full h-full';
  };

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--text-primary)] flex flex-col transition-colors duration-200">
      {/* Top Header Bar */}
      <header className="sticky top-0 z-30 w-full border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8 gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBackToHome}
              title="Return to Home"
              className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft size={14} />
              <span className="hidden sm:inline">Back to Home</span>
            </button>
            <div className="h-4 w-px bg-[var(--border)] shrink-0" />
            <div className="flex items-center gap-2 min-w-0">
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[var(--accent)] text-white shrink-0">
                <LayoutTemplate size={14} />
              </div>
              <h1 className="text-sm font-semibold text-[var(--text-primary)] truncate">Template Library</h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div
              className="hidden sm:block text-xs text-[var(--text-secondary)] tabular-nums shrink-0"
              style={{ fontFamily: "'JetBrains Mono', monospace" }}
            >
              {totalResults} {totalResults === 1 ? 'template' : 'templates'}
            </div>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {/* Page Header + URL Import Callout */}
        <div className="mb-8 flex flex-col xl:flex-row xl:items-end justify-between gap-6">
          <div>
            <p
              className="text-xs font-medium uppercase tracking-[0.12em] text-[var(--accent-cyan)]"
              style={{ fontFamily: "'JetBrains Mono', monospace" }}
            >
              Template Intelligence
            </p>
            <h2 className="mt-1 text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
              Templates
            </h2>
            <p className="mt-1.5 text-sm text-[var(--text-secondary)] max-w-2xl leading-relaxed">
              Start from real-world inspired architectures, 3D showcases, and multi-screen mobile apps—or analyze any public URL into editable components.
            </p>
          </div>

          {onOpenUrlImport && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onOpenUrlImport(quickImportUrl.trim());
              }}
              className="w-full xl:w-[460px] rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 shadow-2xs"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                  <Compass size={13} className="text-[var(--accent-cyan)]" />
                  <span>Import Website from URL</span>
                </span>
                <span className="text-[10px] font-mono text-[var(--text-muted)]">SSRF-Protected</span>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={quickImportUrl}
                  onChange={(e) => setQuickImportUrl(e.target.value)}
                  placeholder="Paste any website URL (e.g. https://mmit.edu.in)"
                  aria-label="Website URL to import"
                  className="h-9 flex-1 min-w-0 rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] px-3 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--accent-cyan)] focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent)] px-3.5 h-9 text-xs font-medium text-white hover:bg-[var(--accent-hover)] transition-colors cursor-pointer shrink-0"
                >
                  <span>Import URL</span>
                  <ArrowRight size={13} />
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Filter & Search Controls */}
        <div className="mb-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
          {/* Tab Filter: All, Inspired by Web, Websites, Mobile Apps, 3D Websites */}
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[var(--surface-raised)] p-1 border border-[var(--border)] self-start">
            <button
              type="button"
              onClick={() => {
                setActiveTab('all');
                setSelectedCategory('All');
              }}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                activeTab === 'all'
                  ? 'bg-[var(--surface)] text-[var(--text-primary)] border border-[var(--border)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              All <span className="font-mono tabular-nums text-[var(--text-muted)] ml-1">{totalTemplatesCount}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('inspired');
                setSelectedCategory('All');
              }}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                activeTab === 'inspired'
                  ? 'bg-[var(--surface)] text-[var(--accent-cyan)] border border-[var(--border)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Compass size={13} />
              <span>Inspired by Web</span>
              <span className="font-mono tabular-nums text-[var(--text-muted)]">{WEB_INSPIRED_TEMPLATES.length}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('websites');
                setSelectedCategory('All');
              }}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                activeTab === 'websites'
                  ? 'bg-[var(--surface)] text-[var(--text-primary)] border border-[var(--border)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Globe size={13} />
              <span>Websites</span>
              <span className="font-mono tabular-nums text-[var(--text-muted)]">{WEBSITE_TEMPLATES.length}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('mobile');
                setSelectedCategory('All');
              }}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                activeTab === 'mobile'
                  ? 'bg-[var(--surface)] text-[var(--text-primary)] border border-[var(--border)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Smartphone size={13} />
              <span>Mobile Apps</span>
              <span className="font-mono tabular-nums text-[var(--text-muted)]">{MOBILE_TEMPLATES.length}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('3d');
                setSelectedCategory('All');
              }}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                activeTab === '3d'
                  ? 'bg-[var(--surface)] text-[var(--text-primary)] border border-[var(--border)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Box size={13} />
              <span>3D Websites</span>
              <span className="font-mono tabular-nums text-[var(--text-muted)]">{threeDTemplates.length}</span>
            </button>
          </div>

          {/* Search Bar */}
          <div className="relative w-full lg:w-72">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none"
            />
            <input
              type="text"
              placeholder="Search templates"
              aria-label="Search templates"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] pl-8 pr-8 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)] transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>

        {/* Category Filter Strip */}
        <div className="flex flex-wrap items-center gap-1.5 mb-8">
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer border ${
                  active
                    ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                    : 'bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Lazy-loaded Three.js WebGL Stage when exploring 3D Websites */}
        {activeTab === '3d' && (
          <div className="mb-8 grid grid-cols-1 lg:grid-cols-12 rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
            <div className="lg:col-span-5 p-6 flex flex-col justify-center border-b lg:border-b-0 lg:border-r border-[var(--border)]">
              <span
                className="text-[11px] font-medium text-[var(--accent)]"
                style={{ fontFamily: "'JetBrains Mono', monospace" }}
              >
                WebGL · Three.js &amp; 3D Motion
              </span>
              <h3 className="mt-2 text-lg font-semibold text-[var(--text-primary)]">
                Interactive 3D Website Templates
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                These templates open directly in Website Studio with editable 3D scene blocks, pointer-tracked tilt cards, and standalone 3D runtime export. Drag the stage to inspect live WebGL geometry.
              </p>
            </div>
            <div className="lg:col-span-7 h-52 sm:h-60 bg-[#141417]">
              <Suspense
                fallback={
                  <div className="h-full w-full flex items-center justify-center text-xs font-mono text-[#A1A1AA]">
                    Initializing WebGL stage...
                  </div>
                }
              >
                <ThreeMiniPreview className="h-full w-full" />
              </Suspense>
            </div>
          </div>
        )}

        {/* Curated Section: INSPIRED BY THE WEB */}
        {showInspiredSection && (
          <section className="mb-10" aria-labelledby="inspired-by-web-heading">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-4">
              <div>
                <p
                  className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--accent-cyan)]"
                  style={{ fontFamily: "'JetBrains Mono', monospace" }}
                >
                  INSPIRED BY THE WEB
                </p>
                <h3
                  id="inspired-by-web-heading"
                  className="mt-1 text-lg font-semibold text-[var(--text-primary)]"
                >
                  Real-World Architecture References
                </h3>
              </div>
              <p className="text-xs text-[var(--text-secondary)] max-w-md">
                Original editable layouts structured after recognizable college, marketplace, storefront, and social platforms—with zero proprietary branding.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              {WEB_INSPIRED_TEMPLATES.map((tpl) => {
                const badgeTone =
                  tpl.accentRole === 'cyan'
                    ? 'bg-[var(--accent-cyan-soft)] text-[var(--accent-cyan)]'
                    : tpl.accentRole === 'coral'
                      ? 'bg-[var(--accent-coral-soft)] text-[var(--accent-coral)]'
                      : tpl.accentRole === 'amber'
                        ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                        : 'bg-[var(--success-soft)] text-[var(--success)]';

                return (
                  <article
                    key={tpl.id}
                    className={`group flex flex-col justify-between overflow-hidden rounded-xl border bg-[var(--surface)] shadow-2xs transition-colors hover:border-[var(--accent)] ${
                      tpl.isPriority ? 'border-[var(--accent-cyan)]/60' : 'border-[var(--border)]'
                    }`}
                  >
                    <StudioPreviewThumbnail
                      type="website"
                      title={tpl.title}
                      html={tpl.html}
                      css={tpl.css}
                      heightClass="h-56"
                    />

                    <div className="flex-1 p-5 flex flex-col justify-between">
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                          <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold ${badgeTone}`}>
                            {tpl.badge}
                          </span>
                          {tpl.inspiredBy && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[var(--text-muted)]">
                              <ExternalLink size={10} />
                              <span>{tpl.inspiredBy.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}</span>
                            </span>
                          )}
                        </div>

                        <h4 className="text-base font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors">
                          {tpl.title}
                        </h4>
                        <p className="mt-1.5 text-xs text-[var(--text-secondary)] leading-relaxed">
                          {tpl.description}
                        </p>

                        {tpl.sectionHighlights && (
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {tpl.sectionHighlights.slice(0, 3).map((tag) => (
                              <span
                                key={tag}
                                className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-2 py-0.5 text-[10px] text-[var(--text-secondary)]"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="mt-5 pt-3.5 border-t border-[var(--border)] flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openPreview('website', tpl)}
                          className="flex-1 flex items-center justify-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
                        >
                          <Eye size={13} />
                          <span>Preview</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStartUseTemplate('website', tpl)}
                          className="flex-1 flex items-center justify-center gap-1 rounded-lg bg-[var(--accent)] py-2 text-xs font-medium text-white hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
                        >
                          <span>Use Template</span>
                          <ArrowRight size={13} />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* Template Cards Grid */}
        {(filteredWebsites.length > 0 || filteredMobile.length > 0) && showInspiredSection && activeTab === 'all' && (
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
              All Starter &amp; Mobile Templates
            </h3>
          </div>
        )}

        {totalResults === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-12 text-center my-4">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--surface-raised)] text-[var(--text-secondary)] mb-3">
              <Search size={20} />
            </div>
            <h3 className="text-base font-semibold text-[var(--text-primary)]">No templates found</h3>
            <p className="mt-1 text-xs text-[var(--text-secondary)] max-w-sm mx-auto">
              No templates match &ldquo;{searchQuery}&rdquo; in the selected category.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('All');
                setActiveTab('all');
              }}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {/* Website & 3D Website Templates */}
            {filteredWebsites.map((tpl) => {
              const is3D = isThreeDTemplate(tpl);
              return (
                <article
                  key={tpl.id}
                  className="group flex flex-col justify-between overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] transition-colors hover:border-[var(--accent)]"
                >
                  {/* 1. Large actual website preview */}
                  <StudioPreviewThumbnail
                    type="website"
                    title={tpl.title}
                    html={tpl.html}
                    css={tpl.css}
                  />

                  <div className="flex-1 p-5 flex flex-col justify-between">
                    <div>
                      {/* 2. Template name */}
                      <h3 className="text-base font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors">
                        {tpl.title}
                      </h3>

                      {/* 3. Short description */}
                      <p className="mt-1.5 text-xs text-[var(--text-secondary)] line-clamp-2 leading-relaxed">
                        {tpl.description}
                      </p>

                      {/* 4. Category and supported editor type */}
                      <div className="mt-3 flex items-center gap-2 text-[11px] text-[var(--text-muted)]">
                        <span className="font-medium text-[var(--text-secondary)]">{tpl.category}</span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1 font-mono">
                          {is3D ? <Box size={11} /> : <Globe size={11} />}
                          <span>{is3D ? 'Website Studio · 3D' : 'Website Studio'}</span>
                        </span>
                      </div>
                    </div>

                    {/* 5 & 6. Preview action + Use Template action */}
                    <div className="mt-5 pt-3.5 border-t border-[var(--border)] flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openPreview('website', tpl)}
                        className="flex-1 flex items-center justify-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
                      >
                        <Eye size={13} />
                        <span>Preview</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStartUseTemplate('website', tpl)}
                        className="flex-1 flex items-center justify-center gap-1 rounded-lg bg-[var(--accent)] py-2 text-xs font-medium text-white hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
                      >
                        <span>Use Template</span>
                        <ArrowRight size={13} />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}

            {/* Mobile Templates */}
            {filteredMobile.map((tpl) => (
              <article
                key={tpl.id}
                className="group flex flex-col justify-between overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] transition-colors hover:border-[var(--accent)]"
              >
                {/* 1. Large actual mobile preview */}
                <StudioPreviewThumbnail
                  type="mobile"
                  title={tpl.title}
                  screens={tpl.screens}
                />

                <div className="flex-1 p-5 flex flex-col justify-between">
                  <div>
                    {/* 2. Template name */}
                    <h3 className="text-base font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors">
                      {tpl.title}
                    </h3>

                    {/* 3. Short description */}
                    <p className="mt-1.5 text-xs text-[var(--text-secondary)] line-clamp-2 leading-relaxed">
                      {tpl.description}
                    </p>

                    {/* 4. Category and supported editor type */}
                    <div className="mt-3 flex items-center gap-2 text-[11px] text-[var(--text-muted)]">
                      <span className="font-medium text-[var(--text-secondary)]">{tpl.category}</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                        <Smartphone size={11} />
                        <span>Mobile Studio · {tpl.screens.length} screens</span>
                      </span>
                    </div>
                  </div>

                  {/* 5 & 6. Preview action + Use Template action */}
                  <div className="mt-5 pt-3.5 border-t border-[var(--border)] flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openPreview('mobile', tpl)}
                      className="flex-1 flex items-center justify-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
                    >
                      <Eye size={13} />
                      <span>Preview</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStartUseTemplate('mobile', tpl)}
                      className="flex-1 flex items-center justify-center gap-1 rounded-lg bg-[var(--accent)] py-2 text-xs font-medium text-white hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
                    >
                      <span>Use Template</span>
                      <ArrowRight size={13} />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>

      {/* 1. Interactive Template Preview Modal */}
      {previewItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="preview-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-5"
        >
          <div className="flex h-[90vh] w-full max-w-6xl flex-col rounded-xl bg-[var(--surface)] shadow-2xl overflow-hidden border border-[var(--border)]">
            {/* Modal Header */}
            <div className="flex flex-wrap min-h-14 items-center justify-between border-b border-[var(--border)] px-4 sm:px-5 py-2.5 bg-[var(--surface)] gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3
                    id="preview-dialog-title"
                    className="text-sm font-semibold text-[var(--text-primary)] truncate"
                  >
                    {previewItem.title}
                  </h3>
                  <span className="text-[11px] font-mono text-[var(--text-muted)] hidden sm:inline">
                    · {previewItem.category}
                  </span>
                </div>
                <p className="text-[11px] text-[var(--text-secondary)] truncate max-w-md">
                  {previewItem.description}
                </p>
              </div>

              {/* Viewport Switcher (Website) */}
              {previewItem.type === 'website' && (
                <div className="flex items-center rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-0.5">
                  <button
                    type="button"
                    onClick={() => setPreviewViewport('desktop')}
                    className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                      previewViewport === 'desktop'
                        ? 'bg-[var(--surface)] text-[var(--text-primary)] border border-[var(--border)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Monitor size={12} />
                    <span>Desktop</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewViewport('laptop')}
                    className={`hidden md:flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                      previewViewport === 'laptop'
                        ? 'bg-[var(--surface)] text-[var(--text-primary)] border border-[var(--border)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Laptop size={12} />
                    <span>Laptop</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewViewport('tablet')}
                    className={`hidden sm:flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                      previewViewport === 'tablet'
                        ? 'bg-[var(--surface)] text-[var(--text-primary)] border border-[var(--border)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Tablet size={12} />
                    <span>Tablet</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewViewport('mobile')}
                    className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                      previewViewport === 'mobile'
                        ? 'bg-[var(--surface)] text-[var(--text-primary)] border border-[var(--border)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Smartphone size={12} />
                    <span>Mobile</span>
                  </button>
                  {previewItem.is3D && (
                    <button
                      type="button"
                      onClick={() => setPreviewViewport('3d-stage')}
                      className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                        previewViewport === '3d-stage'
                          ? 'bg-[var(--surface)] text-[var(--text-primary)] border border-[var(--border)]'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <Box size={12} />
                      <span>3D Stage</span>
                    </button>
                  )}
                </div>
              )}

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const item = previewItem;
                    setPreviewItem(null);
                    handleStartUseTemplate(item.type, item.item);
                  }}
                  className="flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
                >
                  <span>Use This Template</span>
                  <ArrowRight size={13} />
                </button>
                <button
                  type="button"
                  aria-label="Close preview"
                  onClick={() => setPreviewItem(null)}
                  className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Modal Body Preview */}
            <div className="flex-1 overflow-auto bg-[var(--background)] p-4 sm:p-6 flex flex-col items-center justify-center">
              {previewItem.type === 'website' ? (
                previewViewport === '3d-stage' ? (
                  <div className="w-full h-full rounded-lg overflow-hidden border border-[var(--border)] bg-[#141417]">
                    <Suspense
                      fallback={
                        <div className="h-full w-full flex items-center justify-center text-xs font-mono text-[#A1A1AA]">
                          Loading Three.js stage...
                        </div>
                      }
                    >
                      <ThreeMiniPreview className="h-full w-full" />
                    </Suspense>
                  </div>
                ) : (
                  <div
                    className={`vf-user-canvas-preserve rounded-lg overflow-hidden border border-[var(--border)] bg-white shadow-sm transition-all ${previewFrameStyle()}`}
                  >
                    <iframe
                      title={previewItem.title}
                      srcDoc={buildWebsitePreviewDoc(
                        (previewItem.item as WebsiteTemplate).html,
                        (previewItem.item as WebsiteTemplate).css,
                        true
                      )}
                      className="h-full w-full border-0"
                      sandbox="allow-scripts"
                    />
                  </div>
                )
              ) : (
                <div className="flex flex-col items-center gap-4 w-full max-w-md my-auto">
                  {/* Screen selector tabs */}
                  {(previewItem.item as MobileTemplate).screens.length > 1 && (
                    <div className="flex flex-wrap items-center justify-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-1">
                      {(previewItem.item as MobileTemplate).screens.map((screen, idx) => (
                        <button
                          key={screen.id}
                          type="button"
                          onClick={() => setPreviewScreenIndex(idx)}
                          className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                            previewScreenIndex === idx
                              ? 'bg-[var(--accent)] text-white'
                              : 'text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {screen.name}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Realistic Mobile Phone Frame (preserved user design) */}
                  {(() => {
                    const screens = (previewItem.item as MobileTemplate).screens;
                    const activeScreen = screens[previewScreenIndex] || screens[0];
                    return (
                      <div
                        className="vf-user-canvas-preserve h-[520px] w-[276px] rounded-[34px] border-[5px] border-[#171717] shadow-lg overflow-hidden flex flex-col"
                        style={{ backgroundColor: activeScreen?.backgroundColor || '#FFFFFF' }}
                      >
                        <div className="h-6 w-full flex items-center justify-between px-5 pt-1.5 shrink-0">
                          <span className="text-[9px] font-semibold text-[#171717] tabular-nums">9:41</span>
                          <div className="h-2.5 w-12 bg-[#171717] rounded-full" />
                          <span className="text-[9px] font-medium text-[#737373]">5G</span>
                        </div>
                        <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-2.5">
                          {activeScreen?.elements.map((el) => renderMobilePreviewNode(el))}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 2. Confirm & Name New Project Modal */}
      {confirmItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="use-template-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
        >
          <div className="w-full max-w-md rounded-xl bg-[var(--surface)] p-6 shadow-xl border border-[var(--border)]">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
                  <Check size={16} />
                </div>
                <h3 id="use-template-dialog-title" className="text-base font-semibold text-[var(--text-primary)]">
                  Create project from template
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close dialog"
                onClick={() => setConfirmItem(null)}
                className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <p className="text-xs text-[var(--text-secondary)] leading-relaxed mb-4">
              Starting from{' '}
              <span className="font-semibold text-[var(--text-primary)]">&ldquo;{confirmItem.template.title}&rdquo;</span>.
              Give your new project a name below.
            </p>

            <form onSubmit={handleConfirmUseTemplate}>
              <div className="space-y-3">
                <div>
                  <label
                    htmlFor="new-template-project-name"
                    className="text-xs font-medium text-[var(--text-secondary)] block mb-1.5"
                  >
                    Project name
                  </label>
                  <input
                    id="new-template-project-name"
                    type="text"
                    value={confirmItem.projectName}
                    onChange={(e) =>
                      setConfirmItem({ ...confirmItem, projectName: e.target.value })
                    }
                    placeholder="Enter project name"
                    autoFocus
                    className="h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] px-3 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
                  />
                </div>

                <div className="rounded-lg bg-[var(--surface-raised)] border border-[var(--border)] px-3 py-2 text-xs text-[var(--text-secondary)] flex items-center justify-between">
                  <span>Target studio</span>
                  <span className="font-medium text-[var(--text-primary)] capitalize">
                    {confirmItem.type === 'website' ? 'Website Studio' : 'Mobile App Studio'}
                  </span>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmItem(null)}
                  className="rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
                >
                  Create & Open Studio
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
