import {
  MousePointerClick,
  MonitorSmartphone,
  Smartphone,
  Layers,
  Save,
  Download,
  Box,
  Zap,
} from 'lucide-react';

const FEATURES = [
  {
    icon: MousePointerClick,
    title: 'Visual drag-and-drop editor',
    description: 'Design without code. Drag components directly into desktop and mobile viewports with immediate layout feedback.',
  },
  {
    icon: MonitorSmartphone,
    title: 'Responsive viewports',
    description: 'Switch between desktop, tablet, and mobile frames in Website Studio with sandboxed iframe live previews.',
  },
  {
    icon: Smartphone,
    title: 'Native mobile screen design',
    description: 'Realistic phone mockup with status bar, dynamic island, multi-screen navigation, and button transitions.',
  },
  {
    icon: Layers,
    title: 'Reusable component palette',
    description: 'Buttons, cards, inputs, images, lists, navigation headers, and bottom nav bars with structured property inspectors.',
  },
  {
    icon: Download,
    title: 'Exportable source bundles',
    description: 'Download clean production HTML/CSS ZIPs or standalone, runnable Expo SDK 52 React Native projects.',
  },
  {
    icon: Save,
    title: 'Local save and restore',
    description: 'Continuous local storage persistence protecting your work across sessions with full multi-step undo/redo.',
  },
  {
    icon: Box,
    title: 'Interactive 3D scenes',
    description: 'Add Three.js objects, meshes, and scene presets to websites with real-time cursor tracking and physics.',
  },
  {
    icon: Zap,
    title: 'Client-side and private',
    description: 'All core visual editing, validation, and project generation runs directly in your browser with zero subscription fees.',
  },
];

export default function FeaturesSection() {
  return (
    <section className="py-16 bg-[#FAFAFB] border-t border-[#E4E4E7]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-10">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#71717A]">
            Studio Capabilities
          </p>
          <h2 className="mt-2 text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#18181B]">
            Built for visual creation
          </h2>
          <p className="mt-2 text-sm text-[#52525B] leading-relaxed">
            Structured layout, mobile prototyping, 3D composition, and source export running directly in your browser.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {FEATURES.map((feature, i) => {
            const Icon = feature.icon;
            return (
              <div
                key={i}
                className="rounded-xl border border-[#E4E4E7] bg-white p-5"
              >
                <Icon size={17} className="text-[#52525B] mb-3" />
                <h3 className="text-sm font-semibold text-[#18181B]">{feature.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#52525B]">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
