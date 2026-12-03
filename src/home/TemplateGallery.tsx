import { useState, useMemo } from 'react';
import {
  Search,
  Globe,
  Smartphone,
  ArrowRight,
  Eye,
  Check,
} from 'lucide-react';
import {
  WEBSITE_TEMPLATES,
  MOBILE_TEMPLATES,
  type WebsiteTemplate,
  type MobileTemplate,
} from '../templates/starterTemplates';

interface TemplateGalleryProps {
  onSelectWebsiteTemplate: (template: WebsiteTemplate) => void;
  onSelectMobileTemplate: (template: MobileTemplate) => void;
  onViewAllTemplates?: () => void;
}

type TabType = 'all' | 'websites' | 'mobile';

export default function TemplateGallery({
  onSelectWebsiteTemplate,
  onSelectMobileTemplate,
  onViewAllTemplates,
}: TemplateGalleryProps) {
  const [activeTab, setActiveTab] = useState<TabType>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [previewTemplate, setPreviewTemplate] = useState<{
    type: 'website' | 'mobile';
    title: string;
    description: string;
    item: WebsiteTemplate | MobileTemplate;
  } | null>(null);

  // Available categories based on tab
  const categories = useMemo(() => {
    if (activeTab === 'websites') {
      return ['All', 'Portfolio', 'Landing Page', 'Agency', 'Business', 'Blog', 'Product Page'];
    }
    if (activeTab === 'mobile') {
      return ['All', 'Health and Fitness', 'E-commerce', 'Productivity', 'Education'];
    }
    return [
      'All',
      'Portfolio',
      'Landing Page',
      'Agency',
      'Business',
      'Blog',
      'Product Page',
      'Health and Fitness',
      'E-commerce',
    ];
  }, [activeTab]);

  // Filter templates
  const filteredWebsites = useMemo(() => {
    if (activeTab === 'mobile') return [];
    return WEBSITE_TEMPLATES.filter((tpl) => {
      const matchSearch =
        tpl.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tpl.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tpl.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (tpl.badge && tpl.badge.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchCat = selectedCategory === 'All' || tpl.category === selectedCategory;
      return matchSearch && matchCat;
    });
  }, [activeTab, searchQuery, selectedCategory]);

  const filteredMobile = useMemo(() => {
    if (activeTab === 'websites') return [];
    return MOBILE_TEMPLATES.filter((tpl) => {
      const matchSearch =
        tpl.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tpl.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tpl.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (tpl.badge && tpl.badge.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchCat = selectedCategory === 'All' || tpl.category === selectedCategory;
      return matchSearch && matchCat;
    });
  }, [activeTab, searchQuery, selectedCategory]);

  return (
    <section id="templates" className="py-16 bg-[#FAFAFB]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#71717A]">
              Starter Library
            </p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#18181B]">
              Ready-made templates
            </h2>
            <p className="mt-1.5 text-sm text-[#52525B]">
              Load starter designs directly into Website Studio or Mobile Studio.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
            {onViewAllTemplates && (
              <button
                onClick={onViewAllTemplates}
                className="flex items-center gap-1.5 text-xs font-semibold text-[#6D28D9] hover:text-[#5B21B6] transition-colors cursor-pointer"
              >
                <span>Full Template Library</span>
                <ArrowRight size={13} />
              </button>
            )}

            {/* Search Input */}
            <div className="relative w-full sm:w-64">
              <Search
                size={15}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search templates..."
                className="w-full rounded-xl border border-[#E4E4E7] bg-white pl-9 pr-4 py-2 text-xs text-[#18181B] placeholder:text-zinc-400 focus:border-[#6D28D9] focus:outline-none focus:ring-1 focus:ring-[#6D28D9] shadow-2xs transition-all"
              />
            </div>
          </div>
        </div>

        {/* Tab Filter & Category Pills */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 border-b border-[#E4E4E7] pb-4">
          {/* Main Tabs: All / Websites / Mobile */}
          <div className="flex items-center gap-1 rounded-xl bg-zinc-100 p-1">
            <button
              onClick={() => {
                setActiveTab('all');
                setSelectedCategory('All');
              }}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${
                activeTab === 'all'
                  ? 'bg-white text-[#6D28D9] shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              All Designs
            </button>
            <button
              onClick={() => {
                setActiveTab('websites');
                setSelectedCategory('All');
              }}
              className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${
                activeTab === 'websites'
                  ? 'bg-white text-[#6D28D9] shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              <Globe size={13} />
              <span>Websites ({WEBSITE_TEMPLATES.length})</span>
            </button>
            <button
              onClick={() => {
                setActiveTab('mobile');
                setSelectedCategory('All');
              }}
              className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${
                activeTab === 'mobile'
                  ? 'bg-white text-[#6D28D9] shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              <Smartphone size={13} />
              <span>Mobile Apps ({MOBILE_TEMPLATES.length})</span>
            </button>
          </div>

          {/* Subcategory Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors shrink-0 ${
                  selectedCategory === cat
                    ? 'bg-[#6D28D9] text-white'
                    : 'bg-white border border-[#E4E4E7] text-zinc-600 hover:bg-zinc-50'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Templates Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Website Templates */}
          {filteredWebsites.map((template) => (
            <div
              key={template.id}
              className="group flex flex-col rounded-2xl border border-[#E4E4E7] bg-white overflow-hidden shadow-xs hover:shadow-xl hover:border-purple-300 transition-all duration-200"
            >
              {/* Card Banner / Color Mock */}
              <div
                className={`h-40 bg-gradient-to-tr ${template.previewColor} p-4 flex flex-col justify-between text-white relative overflow-hidden`}
              >
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1 rounded-full bg-black/25 backdrop-blur-sm px-2.5 py-0.5 text-[10px] font-semibold text-white">
                    <Globe size={11} />
                    <span>Website</span>
                  </span>
                  <span className="rounded-full bg-white/20 backdrop-blur-sm px-2 py-0.5 text-[10px] font-bold">
                    {template.badge}
                  </span>
                </div>

                <div className="space-y-1">
                  <div className="text-xs font-bold uppercase tracking-wider text-white/80">
                    {template.category}
                  </div>
                  <div className="text-base font-bold text-white tracking-tight drop-shadow-xs">
                    {template.title}
                  </div>
                </div>
              </div>

              {/* Card Body */}
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <p className="text-xs leading-relaxed text-zinc-600">
                    {template.description}
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-zinc-100 flex items-center justify-between gap-2">
                  <button
                    onClick={() =>
                      setPreviewTemplate({
                        type: 'website',
                        title: template.title,
                        description: template.description,
                        item: template,
                      })
                    }
                    className="flex items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 transition-colors"
                  >
                    <Eye size={13} />
                    <span>Quick Preview</span>
                  </button>

                  <button
                    onClick={() => onSelectWebsiteTemplate(template)}
                    className="flex items-center gap-1.5 rounded-lg bg-[#6D28D9] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#5B21B6] transition-colors shadow-2xs cursor-pointer"
                  >
                    <span>Use Template</span>
                    <ArrowRight size={13} />
                  </button>
                </div>
              </div>
            </div>
          ))}

          {/* Mobile Templates */}
          {filteredMobile.map((template) => (
            <div
              key={template.id}
              className="group flex flex-col rounded-2xl border border-[#E4E4E7] bg-white overflow-hidden shadow-xs hover:shadow-xl hover:border-purple-300 transition-all duration-200"
            >
              {/* Card Banner / Color Mock */}
              <div
                className={`h-40 bg-gradient-to-tr ${template.previewColor} p-4 flex flex-col justify-between text-white relative overflow-hidden`}
              >
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1 rounded-full bg-black/25 backdrop-blur-sm px-2.5 py-0.5 text-[10px] font-semibold text-white">
                    <Smartphone size={11} />
                    <span>Mobile App ({template.screens.length} screens)</span>
                  </span>
                  <span className="rounded-full bg-white/20 backdrop-blur-sm px-2 py-0.5 text-[10px] font-bold">
                    {template.badge}
                  </span>
                </div>

                <div className="space-y-1">
                  <div className="text-xs font-bold uppercase tracking-wider text-white/80">
                    {template.category}
                  </div>
                  <div className="text-base font-bold text-white tracking-tight drop-shadow-xs">
                    {template.title}
                  </div>
                </div>
              </div>

              {/* Card Body */}
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <p className="text-xs leading-relaxed text-zinc-600">
                    {template.description}
                  </p>
                  <div className="mt-2.5 flex items-center gap-1.5 text-[11px] text-purple-700 font-medium">
                    <span>Screens:</span>
                    {template.screens.map((s) => (
                      <span key={s.id} className="rounded bg-purple-50 px-1.5 py-0.5 border border-purple-100">
                        {s.name}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-zinc-100 flex items-center justify-between gap-2">
                  <button
                    onClick={() =>
                      setPreviewTemplate({
                        type: 'mobile',
                        title: template.title,
                        description: template.description,
                        item: template,
                      })
                    }
                    className="flex items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 transition-colors"
                  >
                    <Eye size={13} />
                    <span>Quick Preview</span>
                  </button>

                  <button
                    onClick={() => onSelectMobileTemplate(template)}
                    className="flex items-center gap-1.5 rounded-lg bg-[#6D28D9] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#5B21B6] transition-colors shadow-2xs cursor-pointer"
                  >
                    <span>Use Template</span>
                    <ArrowRight size={13} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Empty state if search finds nothing */}
        {filteredWebsites.length === 0 && filteredMobile.length === 0 && (
          <div className="rounded-2xl border border-dashed border-zinc-300 p-12 text-center bg-white my-6">
            <Search size={28} className="mx-auto text-zinc-400 mb-2" />
            <h3 className="text-sm font-bold text-zinc-800">No templates found</h3>
            <p className="text-xs text-zinc-500 mt-1">
              Try adjusting your search query or reset category filter.
            </p>
            <button
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('All');
                setActiveTab('all');
              }}
              className="mt-3 text-xs font-semibold text-[#6D28D9] hover:underline"
            >
              Reset filters
            </button>
          </div>
        )}
      </div>

      {/* Quick Preview Modal */}
      {previewTemplate && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150"
          onClick={() => setPreviewTemplate(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-zinc-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
              <span className="rounded-full bg-purple-50 px-2.5 py-0.5 text-xs font-bold text-[#6D28D9] border border-purple-100 uppercase">
                {previewTemplate.type === 'website' ? 'Website Template' : 'Mobile Template'}
              </span>
              <button
                onClick={() => setPreviewTemplate(null)}
                className="text-xs font-bold text-zinc-400 hover:text-zinc-800"
              >
                ✕ Close
              </button>
            </div>

            <div className="my-4">
              <h3 className="text-lg font-bold text-zinc-900">{previewTemplate.title}</h3>
              <p className="text-xs text-zinc-600 mt-1 leading-relaxed">
                {previewTemplate.description}
              </p>
            </div>

            <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-xs text-zinc-700 space-y-2">
              <div className="flex items-center gap-2 font-medium">
                <Check size={14} className="text-emerald-600" />
                <span>Ready to load into visual canvas</span>
              </div>
              <div className="flex items-center gap-2 font-medium">
                <Check size={14} className="text-emerald-600" />
                <span>Fully editable text, colors, layouts & components</span>
              </div>
              <div className="flex items-center gap-2 font-medium">
                <Check size={14} className="text-emerald-600" />
                <span>Exportable to clean code (ZIP / Expo Native)</span>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                onClick={() => setPreviewTemplate(null)}
                className="rounded-xl border border-zinc-200 px-4 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
              >
                Back
              </button>
              <button
                onClick={() => {
                  if (previewTemplate.type === 'website') {
                    onSelectWebsiteTemplate(previewTemplate.item as WebsiteTemplate);
                  } else {
                    onSelectMobileTemplate(previewTemplate.item as MobileTemplate);
                  }
                  setPreviewTemplate(null);
                }}
                className="rounded-xl bg-[#6D28D9] px-4 py-2 text-xs font-semibold text-white hover:bg-[#5B21B6] shadow-sm"
              >
                Load This Template Now
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
