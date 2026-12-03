import { useState, useMemo } from 'react';
import { ArrowRight, Eye, Globe, Smartphone } from 'lucide-react';
import {
  WEBSITE_TEMPLATES,
  MOBILE_TEMPLATES,
  type WebsiteTemplate,
  type MobileTemplate,
} from '../templates/starterTemplates';
import StudioPreviewThumbnail from '../components/StudioPreviewThumbnail';
import PreviewModal from '../components/PreviewModal';
import MobilePreviewModal from '../mobile/MobilePreviewModal';
import { useRevealOnScroll } from './useScrollMotion';

interface ProjectGalleryProps {
  onSelectWebsiteTemplate: (template: WebsiteTemplate) => void;
  onSelectMobileTemplate: (template: MobileTemplate) => void;
  onViewAllTemplates?: () => void;
}

interface ShowcaseEntry {
  key: string;
  label: string;
  kind: 'website' | 'mobile';
  template: WebsiteTemplate | MobileTemplate;
}

export default function ProjectGallery({
  onSelectWebsiteTemplate,
  onSelectMobileTemplate,
  onViewAllTemplates,
}: ProjectGalleryProps) {
  const { ref, isVisible } = useRevealOnScroll<HTMLElement>(0.01);

  const showcaseEntries = useMemo<ShowcaseEntry[]>(() => {
    const findWeb = (id: string) =>
      WEBSITE_TEMPLATES.find((t) => t.id === id) || WEBSITE_TEMPLATES[0];
    const findMob = (id: string) =>
      MOBILE_TEMPLATES.find((t) => t.id === id) || MOBILE_TEMPLATES[0];

    return [
      {
        key: 'mmit',
        label: 'Academic Portal',
        kind: 'website',
        template: findWeb('web-inspired-mmit-college'),
      },
      {
        key: 'saas',
        label: 'SaaS Product',
        kind: 'website',
        template: findWeb('web-saas-landing'),
      },
      {
        key: 'web3',
        label: 'AI & Web3',
        kind: 'website',
        template: findWeb('web-3d-web3-chaingpt'),
      },
      {
        key: 'mobile',
        label: 'Mobile App',
        kind: 'mobile',
        template: findMob('mob-fitness-tracker'),
      },
    ];
  }, []);

  const [featuredKey, setFeaturedKey] = useState<string>(showcaseEntries[0]?.key || 'mmit');
  const [previewEntry, setPreviewEntry] = useState<ShowcaseEntry | null>(null);
  const featured =
    showcaseEntries.find((entry) => entry.key === featuredKey) || showcaseEntries[0];

  const handleOpenTemplate = (entry: ShowcaseEntry) => {
    if (entry.kind === 'website') {
      onSelectWebsiteTemplate(entry.template as WebsiteTemplate);
    } else {
      onSelectMobileTemplate(entry.template as MobileTemplate);
    }
  };

  return (
    <section
      id="templates"
      ref={ref}
      className="bg-[var(--background)] py-24 sm:py-28 border-b border-[var(--border)]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div
          className="vf-reveal flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12"
          data-visible={isVisible}
        >
          <div className="max-w-2xl">
            <p
              className="text-xs font-medium tracking-[0.12em] uppercase text-[var(--text-muted)]"
              style={{ fontFamily: "'JetBrains Mono', monospace" }}
            >
              05 / Creation Showcase
            </p>
            <h2 className="mt-3 text-3xl sm:text-5xl font-semibold tracking-[-0.03em] leading-[1.08] text-[var(--text-primary)]">
              Built with Rebuild.
            </h2>
            <p className="mt-4 text-base text-[var(--text-secondary)] leading-relaxed">
              Every showcase below is a live editable template ready to customize in Website Studio or Mobile Studio.
            </p>
          </div>

          {onViewAllTemplates && (
            <button
              type="button"
              onClick={onViewAllTemplates}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--accent)] hover:text-[var(--accent-hover)] transition-colors self-start md:self-auto cursor-pointer"
            >
              <span>View all {WEBSITE_TEMPLATES.length + MOBILE_TEMPLATES.length} templates</span>
              <ArrowRight size={15} />
            </button>
          )}
        </div>

        {/* Interactive Featured Spotlight Switcher */}
        {featured && (
          <div
            className="vf-reveal mb-12 rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden"
            data-visible={isVisible}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-4 py-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {showcaseEntries.map((entry) => {
                  const active = entry.key === featured.key;
                  return (
                    <button
                      key={entry.key}
                      type="button"
                      onClick={() => setFeaturedKey(entry.key)}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? 'bg-[var(--accent)] text-white'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {entry.label}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => handleOpenTemplate(featured)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors cursor-pointer"
              >
                <span>Open in Studio</span>
                <ArrowRight size={13} />
              </button>
            </div>

            <div
              key={featured.key}
              className="vf-hero-fade grid grid-cols-1 lg:grid-cols-12 items-center"
            >
              <div className="lg:col-span-5 p-6 sm:p-8">
                <div
                  className="text-[11px] font-medium text-[var(--accent)]"
                  style={{ fontFamily: "'JetBrains Mono', monospace" }}
                >
                  {featured.label} · {featured.kind === 'mobile' ? 'Mobile Studio' : 'Website Studio'}
                </div>
                <h3 className="mt-2 text-2xl font-semibold text-[var(--text-primary)]">
                  {featured.template.title}
                </h3>
                <p className="mt-3 text-sm text-[var(--text-secondary)] leading-relaxed">
                  {featured.template.description}
                </p>
                <div className="mt-6 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPreviewEntry(featured)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors cursor-pointer"
                  >
                    <Eye size={13} />
                    <span>Preview</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenTemplate(featured)}
                    className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
                  >
                    <span>Use Template</span>
                    <ArrowRight size={13} />
                  </button>
                </div>
              </div>

              <div className="lg:col-span-7 p-4 sm:p-6 bg-[var(--surface-raised)] border-t lg:border-t-0 lg:border-l border-[var(--border)]">
                <div className="rounded-xl overflow-hidden border border-[var(--border)]">
                  <StudioPreviewThumbnail
                    type={featured.kind}
                    title={featured.template.title}
                    html={
                      featured.kind === 'website'
                        ? (featured.template as WebsiteTemplate).html
                        : undefined
                    }
                    css={
                      featured.kind === 'website'
                        ? (featured.template as WebsiteTemplate).css
                        : undefined
                    }
                    screens={
                      featured.kind === 'mobile'
                        ? (featured.template as MobileTemplate).screens
                        : undefined
                    }
                    heightClass="h-64 sm:h-72"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 4-Template Featured Showcase Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {showcaseEntries.map((entry, idx) => (
            <article
              key={entry.key}
              className="vf-reveal group flex flex-col justify-between overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--accent)] transition-colors"
              data-visible={isVisible}
              style={{ transitionDelay: `${idx * 50}ms` }}
            >
              <StudioPreviewThumbnail
                type={entry.kind}
                title={entry.template.title}
                html={
                  entry.kind === 'website'
                    ? (entry.template as WebsiteTemplate).html
                    : undefined
                }
                css={
                  entry.kind === 'website'
                    ? (entry.template as WebsiteTemplate).css
                    : undefined
                }
                screens={
                  entry.kind === 'mobile'
                    ? (entry.template as MobileTemplate).screens
                    : undefined
                }
                heightClass="h-44"
              />

              <div className="p-4 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
                    <span className="rounded bg-[var(--surface-raised)] border border-[var(--border)] px-1.5 py-0.5 font-medium text-[var(--text-secondary)]">
                      {entry.template.category}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono">
                      {entry.kind === 'mobile' ? (
                        <Smartphone size={11} />
                      ) : (
                        <Globe size={11} />
                      )}
                      <span>{entry.kind === 'mobile' ? 'Mobile' : 'Website'}</span>
                    </span>
                  </div>
                  <h3 className="mt-2.5 text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors">
                    {entry.template.title}
                  </h3>
                  <p className="mt-1 text-xs text-[var(--text-secondary)] line-clamp-2 leading-relaxed">
                    {entry.template.description}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-[var(--border)] flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewEntry(entry)}
                    className="inline-flex items-center justify-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors cursor-pointer"
                  >
                    <Eye size={12} />
                    <span>Preview</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenTemplate(entry)}
                    className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-medium text-white hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
                  >
                    <span>Use Template</span>
                    <ArrowRight size={12} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Live Website Template Preview Modal */}
      <PreviewModal
        isOpen={Boolean(previewEntry && previewEntry.kind === 'website')}
        onClose={() => setPreviewEntry(null)}
        html={
          previewEntry?.kind === 'website'
            ? (previewEntry.template as WebsiteTemplate).html
            : ''
        }
        css={
          previewEntry?.kind === 'website'
            ? (previewEntry.template as WebsiteTemplate).css
            : ''
        }
        projectName={previewEntry?.template.title || 'Template Preview'}
      />

      {/* Live Mobile Template Preview Modal */}
      <MobilePreviewModal
        isOpen={Boolean(previewEntry && previewEntry.kind === 'mobile')}
        onClose={() => setPreviewEntry(null)}
        screens={
          previewEntry?.kind === 'mobile'
            ? (previewEntry.template as MobileTemplate).screens
            : []
        }
        projectName={previewEntry?.template.title || 'Mobile Template Preview'}
      />
    </section>
  );
}
