import { useState, useMemo } from 'react';
import {
  FolderClock,
  Globe,
  Smartphone,
  ExternalLink,
  Trash2,
  Copy,
  Clock,
  ArrowRight,
} from 'lucide-react';
import type { StudioMode } from '../types/componentModel';
import type { VFProjectMetadata } from '../types/project';
import {
  getAllProjectMetadata,
  duplicateProject,
  deleteProject,
} from '../utils/projectStorage';

interface RecentProjectsProps {
  onOpenProject: (mode: StudioMode) => void;
  onOpenProjectById?: (id: string, type: StudioMode) => void;
  onViewAllProjects?: () => void;
}

export default function RecentProjects({
  onOpenProject,
  onOpenProjectById,
  onViewAllProjects,
}: RecentProjectsProps) {
  const [refreshKey, setRefreshKey] = useState(0);

  // Scan localStorage for actual saved VisualForge projects
  const projects = useMemo(() => {
    void refreshKey;
    return getAllProjectMetadata().slice(0, 6);
  }, [refreshKey]);

  const handleDelete = (item: VFProjectMetadata) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${item.name}" from local storage? This cannot be undone.`
    );
    if (!confirmed) return;

    deleteProject(item.id);
    setRefreshKey((k) => k + 1);
  };

  const handleDuplicate = (item: VFProjectMetadata) => {
    duplicateProject(item.id);
    setRefreshKey((k) => k + 1);
  };

  return (
    <section id="recent-projects" className="py-16 bg-white border-t border-[#E4E4E7]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#71717A]">
              Workspace Files
            </p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#18181B]">
              Recent projects
            </h2>
            <p className="mt-1.5 text-sm text-[#52525B]">
              Locally saved projects from your current browser storage.
            </p>
          </div>

          {projects.length > 0 && onViewAllProjects && (
            <button
              onClick={onViewAllProjects}
              className="flex items-center gap-1.5 text-xs font-medium text-[#6D28D9] hover:text-[#5B21B6] transition-colors self-start cursor-pointer"
            >
              <span>View all projects</span>
              <ArrowRight size={14} />
            </button>
          )}
        </div>

        {projects.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {projects.map((project) => (
              <div
                key={project.id}
                className="group flex flex-col justify-between rounded-xl border border-[#E4E4E7] bg-white p-5 transition-colors hover:border-[#6D28D9]"
              >
                <div>
                  {/* Top Bar with Type Label */}
                  <div className="flex items-center justify-between mb-3">
                    <span className="inline-flex items-center gap-1.5 rounded-md border border-[#E4E4E7] bg-[#FAFAFB] px-2 py-0.5 text-[11px] font-medium text-[#52525B]">
                      {project.type === 'website' ? <Globe size={11} /> : <Smartphone size={11} />}
                      <span>{project.type === 'website' ? 'Website' : 'Mobile App'}</span>
                    </span>

                    {project.updatedAt && (
                      <span className="flex items-center gap-1 text-[11px] font-mono text-[#71717A] tabular-nums">
                        <Clock size={11} />
                        <span>{new Date(project.updatedAt).toLocaleDateString()}</span>
                      </span>
                    )}
                  </div>

                  {/* Title & summary */}
                  <h3 className="text-base font-semibold text-[#18181B] group-hover:text-[#6D28D9] transition-colors truncate">
                    {project.name}
                  </h3>
                  <p className="mt-1 text-xs text-[#52525B] leading-relaxed line-clamp-2">
                    {project.summary || (project.type === 'website' ? 'Responsive web design' : 'Mobile app design')}
                  </p>
                </div>

                {/* Actions footer */}
                <div className="mt-5 pt-3 border-t border-zinc-100 flex items-center justify-between">
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleDuplicate(project)}
                      title="Duplicate project"
                      className="rounded-lg p-1.5 text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 transition-colors cursor-pointer"
                    >
                      <Copy size={13} />
                    </button>
                    <button
                      onClick={() => handleDelete(project)}
                      title="Delete saved project"
                      className="rounded-lg p-1.5 text-zinc-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>

                  <button
                    onClick={() => {
                      if (onOpenProjectById) {
                        onOpenProjectById(project.id, project.type);
                      } else {
                        onOpenProject(project.type);
                      }
                    }}
                    className="flex items-center gap-1.5 rounded-lg bg-[#6D28D9] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#5B21B6] transition-colors shadow-2xs cursor-pointer"
                  >
                    <span>Open in Studio</span>
                    <ExternalLink size={12} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          /* Clean Empty State */
          <div className="rounded-xl border border-dashed border-[#D4D4D8] p-10 text-center bg-[#FAFAFB]">
            <FolderClock size={28} className="mx-auto text-[#A1A1AA] mb-3" />
            <h3 className="text-sm font-semibold text-[#18181B]">No saved projects yet</h3>
            <p className="text-xs text-[#52525B] mt-1 max-w-sm mx-auto leading-relaxed">
              When you design in Website Studio or Mobile App Studio and click &ldquo;Save&rdquo;, your work appears here for quick reopening.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                onClick={() => onOpenProject('website')}
                className="rounded-lg border border-[#E4E4E7] bg-white px-4 py-2 text-xs font-medium text-[#18181B] hover:bg-[#F4F4F5] transition-colors cursor-pointer"
              >
                Open Website Studio
              </button>
              <button
                onClick={() => onOpenProject('mobile')}
                className="rounded-lg bg-[#6D28D9] px-4 py-2 text-xs font-medium text-white hover:bg-[#5B21B6] transition-colors cursor-pointer"
              >
                Open Mobile Studio
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
