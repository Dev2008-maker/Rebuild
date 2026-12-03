import { useState } from 'react';
import {
  Palette,
  Type,
  Sliders,
  Box,
  MonitorSmartphone,
  RotateCcw,
  BookmarkPlus,
  Trash2,
  Check,
} from 'lucide-react';
import type {
  BreakpointTokenOverride,
  DesignTokenPalette,
  DesignTokenShape,
  DesignTokenSpacing,
  DesignTokenTypography,
  ElevationPreset,
  ProjectDesignSystem,
  ThemePreset,
} from '../types/designSystem';
import { BUILT_IN_THEME_PRESETS, presetToProjectDesignSystem } from '../data/themePresets';
import { FONT_CATALOG, findFontByFamily } from '../data/fontCatalog';
import {
  deleteCustomPreset,
  loadCustomPresets,
  saveCustomPreset,
} from '../utils/designSystemStorage';
import {
  FieldLabel,
  InspectorSection,
  PanelHeader,
  StatusBadge,
  StudioButton,
  StudioColorField,
  StudioInput,
  StudioSelect,
  StudioTabs,
} from './ui';

interface DesignSystemPanelProps {
  designSystem: ProjectDesignSystem;
  hasPrevious: boolean;
  onChangeDesignSystem: (next: ProjectDesignSystem, recordPrevious?: boolean) => void;
  onResetPrevious: () => void;
}

type DesignTab = 'presets' | 'colors' | 'type' | 'space' | 'shape' | 'screen';

const ELEVATION_SHADOWS: Record<
  ElevationPreset,
  { shadowSm: string; shadowMd: string; label: string }
> = {
  flat: {
    label: 'Flat',
    shadowSm: 'none',
    shadowMd: '0 1px 3px rgba(0, 0, 0, 0.06)',
  },
  soft: {
    label: 'Soft Lift',
    shadowSm: '0 2px 8px rgba(32, 34, 54, 0.06)',
    shadowMd: '0 10px 28px rgba(32, 34, 54, 0.09)',
  },
  elevated: {
    label: 'Elevated',
    shadowSm: '0 4px 16px rgba(0, 0, 0, 0.14)',
    shadowMd: '0 18px 40px rgba(0, 0, 0, 0.24)',
  },
  brutal: {
    label: 'Hard Offset',
    shadowSm: '3px 3px 0px currentColor',
    shadowMd: '6px 6px 0px currentColor',
  },
};

const COLOR_LABELS: Array<{ key: keyof DesignTokenPalette; label: string }> = [
  { key: 'primary', label: 'Primary Accent' },
  { key: 'secondary', label: 'Secondary Ink' },
  { key: 'accent', label: 'Highlight Accent' },
  { key: 'background', label: 'Page Background' },
  { key: 'surface', label: 'Card Surface' },
  { key: 'text', label: 'Body Text' },
  { key: 'textMuted', label: 'Muted Text' },
  { key: 'border', label: 'Border Line' },
  { key: 'success', label: 'Success State' },
  { key: 'warning', label: 'Warning State' },
  { key: 'error', label: 'Error State' },
];

export default function DesignSystemPanel({
  designSystem,
  hasPrevious,
  onChangeDesignSystem,
  onResetPrevious,
}: DesignSystemPanelProps) {
  const [activeTab, setActiveTab] = useState<DesignTab>('presets');
  const [customPresets, setCustomPresets] = useState<ThemePreset[]>(() => loadCustomPresets());
  const [showSaveForm, setShowSaveForm] = useState(false);
  const [presetNameInput, setPresetNameInput] = useState('');
  const [presetCategoryInput, setPresetCategoryInput] = useState('Custom Brand');
  const [screenDevice, setScreenDevice] = useState<'tablet' | 'mobile'>('tablet');

  const updateColors = (patch: Partial<DesignTokenPalette>) => {
    onChangeDesignSystem(
      {
        ...designSystem,
        presetId: 'custom-edited',
        presetName: `${designSystem.presetName.replace(/ \(Custom\)$/, '')} (Custom)`,
        colors: { ...designSystem.colors, ...patch },
      },
      !hasPrevious
    );
  };

  const updateTypography = (patch: Partial<DesignTokenTypography>) => {
    onChangeDesignSystem(
      {
        ...designSystem,
        presetId: 'custom-edited',
        typography: { ...designSystem.typography, ...patch },
      },
      !hasPrevious
    );
  };

  const updateSpacing = (patch: Partial<DesignTokenSpacing>) => {
    onChangeDesignSystem(
      {
        ...designSystem,
        spacing: { ...designSystem.spacing, ...patch },
      },
      !hasPrevious
    );
  };

  const updateShape = (patch: Partial<DesignTokenShape>) => {
    onChangeDesignSystem(
      {
        ...designSystem,
        shape: { ...designSystem.shape, ...patch },
      },
      !hasPrevious
    );
  };

  const updateResponsive = (
    bp: 'tablet' | 'mobile',
    patch: Partial<BreakpointTokenOverride>
  ) => {
    onChangeDesignSystem(
      {
        ...designSystem,
        responsiveOverrides: {
          ...designSystem.responsiveOverrides,
          [bp]: { ...designSystem.responsiveOverrides[bp], ...patch },
        },
      },
      !hasPrevious
    );
  };

  const handleSelectPreset = (preset: ThemePreset) => {
    onChangeDesignSystem(presetToProjectDesignSystem(preset), true);
  };

  const handleSaveCustomPreset = () => {
    const cleanName = presetNameInput.trim();
    if (!cleanName) return;
    const { presetId: _pid, presetName: _pname, ...tokens } = designSystem;
    const newPreset: ThemePreset = {
      id: `custom-${Date.now()}`,
      name: cleanName,
      category: presetCategoryInput.trim() || 'Custom',
      description: 'Saved project design tokens & typography scale.',
      isCustom: true,
      designSystem: JSON.parse(JSON.stringify(tokens)),
    };
    const updated = saveCustomPreset(newPreset);
    setCustomPresets(updated);
    onChangeDesignSystem(presetToProjectDesignSystem(newPreset), false);
    setPresetNameInput('');
    setShowSaveForm(false);
  };

  const handleDeleteCustomPreset = (id: string) => {
    setCustomPresets(deleteCustomPreset(id));
  };

  const headingFontMatch = findFontByFamily(designSystem.typography.headingFont);
  const bodyFontMatch = findFontByFamily(designSystem.typography.bodyFont);

  return (
    <div className="flex flex-col h-full bg-[var(--surface)]">
      <PanelHeader
        title="Design System"
        subtitle={designSystem.presetName}
        tone="violet"
        action={
          <div className="flex items-center gap-1">
            {hasPrevious && (
              <StudioButton
                size="xs"
                variant="secondary"
                onClick={onResetPrevious}
                title="Restore previous design system state"
              >
                <RotateCcw size={11} />
                Reset
              </StudioButton>
            )}
            <StudioButton
              size="xs"
              variant="soft"
              onClick={() => setShowSaveForm((v) => !v)}
              title="Save current tokens as reusable preset"
            >
              <BookmarkPlus size={11} />
              Save
            </StudioButton>
          </div>
        }
      />

      {showSaveForm && (
        <div className="border-b border-[var(--border)] bg-[var(--surface-raised)] p-3 space-y-2">
          <FieldLabel>Save Custom Preset</FieldLabel>
          <StudioInput
            placeholder="Preset name (e.g. Brand Spring)"
            value={presetNameInput}
            onChange={(e) => setPresetNameInput(e.target.value)}
            aria-label="Custom preset name"
          />
          <StudioInput
            placeholder="Category (e.g. Agency)"
            value={presetCategoryInput}
            onChange={(e) => setPresetCategoryInput(e.target.value)}
            aria-label="Custom preset category"
          />
          <div className="flex justify-end gap-1.5 pt-1">
            <StudioButton size="xs" variant="ghost" onClick={() => setShowSaveForm(false)}>
              Cancel
            </StudioButton>
            <StudioButton
              size="xs"
              variant="primary"
              onClick={handleSaveCustomPreset}
              disabled={!presetNameInput.trim()}
            >
              Save Preset
            </StudioButton>
          </div>
        </div>
      )}

      {/* Compact Two-Row Tab Switcher */}
      <div className="border-b border-[var(--border)] p-2 bg-[var(--surface)]">
        <StudioTabs<DesignTab>
          size="xs"
          value={activeTab}
          onChange={setActiveTab}
          items={[
            { id: 'presets', label: 'Themes', icon: <Palette size={11} /> },
            { id: 'colors', label: 'Colors', icon: <Box size={11} /> },
            { id: 'type', label: 'Fonts', icon: <Type size={11} /> },
            { id: 'space', label: 'Space', icon: <Sliders size={11} /> },
            { id: 'shape', label: 'Shape', icon: <Box size={11} /> },
            { id: 'screen', label: 'Sizes', icon: <MonitorSmartphone size={11} /> },
          ]}
          className="grid grid-cols-3 gap-1"
        />
      </div>

      {/* Active Token Inspector Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 custom-scrollbar">
        {activeTab === 'presets' && (
          <>
            {customPresets.length > 0 && (
              <InspectorSection title="Saved Custom Presets" tone="cyan" badge={<StatusBadge tone="cyan">{customPresets.length}</StatusBadge>}>
                <div className="space-y-2">
                  {customPresets.map((preset) => {
                    const active = designSystem.presetId === preset.id;
                    return (
                      <div
                        key={preset.id}
                        className={`flex items-center justify-between gap-2 rounded-xl border p-2 transition-colors ${
                          active
                            ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                            : 'border-[var(--border)] bg-[var(--surface-raised)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleSelectPreset(preset)}
                          className="flex-1 text-left min-w-0 cursor-pointer"
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className="h-3.5 w-3.5 rounded-full border border-[var(--border)] shrink-0"
                              style={{ background: preset.designSystem.colors.primary }}
                            />
                            <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                              {preset.name}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[10px] text-[var(--text-muted)] truncate pl-5">
                            {preset.category}
                          </p>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCustomPreset(preset.id)}
                          aria-label={`Delete ${preset.name}`}
                          className="p-1 text-[var(--text-muted)] hover:text-[var(--danger)] cursor-pointer"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </InspectorSection>
            )}

            <InspectorSection
              title="Theme Presets"
              tone="violet"
              badge={<StatusBadge tone="violet">{BUILT_IN_THEME_PRESETS.length}</StatusBadge>}
            >
              <p className="text-[11px] leading-relaxed text-[var(--text-muted)]">
                Switch global colors, font pairings, radii, and spacing live without altering page content.
              </p>
              <div className="space-y-2 pt-1">
                {BUILT_IN_THEME_PRESETS.map((preset) => {
                  const active = designSystem.presetId === preset.id;
                  const c = preset.designSystem.colors;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSelectPreset(preset)}
                      className={`w-full rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                        active
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] shadow-xs'
                          : 'border-[var(--border)] bg-[var(--surface-raised)] hover:bg-[var(--surface-hover)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[var(--text-primary)] truncate">
                          {preset.name}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          {[c.background, c.primary, c.accent].map((hex, i) => (
                            <span
                              key={i}
                              className="h-3.5 w-3.5 rounded-full border border-black/15"
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                          {active && <Check size={12} className="ml-0.5 text-[var(--accent)]" />}
                        </div>
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-2">
                        <span className="text-[10px] font-medium text-[var(--text-muted)]">
                          {preset.category}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </InspectorSection>
          </>
        )}

        {activeTab === 'colors' && (
          <InspectorSection title="Palette Tokens" tone="violet">
            <div className="space-y-2.5">
              {COLOR_LABELS.map(({ key, label }) => (
                <div key={key}>
                  <FieldLabel hint={`--vf-${key.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}`}>
                    {label}
                  </FieldLabel>
                  <StudioColorField
                    value={designSystem.colors[key]}
                    fallbackColor={designSystem.colors.primary}
                    onChange={(nextVal) => updateColors({ [key]: nextVal })}
                  />
                </div>
              ))}
            </div>
          </InspectorSection>
        )}

        {activeTab === 'type' && (
          <InspectorSection title="Typography & Google Fonts" tone="cyan">
            <div className="space-y-2.5">
              <div>
                <FieldLabel>Heading Font</FieldLabel>
                <StudioSelect
                  value={headingFontMatch?.cssFamily || designSystem.typography.headingFont}
                  onChange={(e) => updateTypography({ headingFont: e.target.value })}
                  aria-label="Heading font family"
                >
                  {FONT_CATALOG.map((font) => (
                    <option key={font.id} value={font.cssFamily}>
                      {font.label} ({font.category})
                    </option>
                  ))}
                </StudioSelect>
              </div>

              <div>
                <FieldLabel>Body Font</FieldLabel>
                <StudioSelect
                  value={bodyFontMatch?.cssFamily || designSystem.typography.bodyFont}
                  onChange={(e) => updateTypography({ bodyFont: e.target.value })}
                  aria-label="Body font family"
                >
                  {FONT_CATALOG.map((font) => (
                    <option key={font.id} value={font.cssFamily}>
                      {font.label} ({font.category})
                    </option>
                  ))}
                </StudioSelect>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <FieldLabel>Base Size</FieldLabel>
                  <StudioInput
                    mono
                    value={designSystem.typography.baseFontSize}
                    onChange={(e) => updateTypography({ baseFontSize: e.target.value })}
                    aria-label="Base font size"
                  />
                </div>
                <div>
                  <FieldLabel>H1 Size</FieldLabel>
                  <StudioInput
                    mono
                    value={designSystem.typography.h1Size}
                    onChange={(e) => updateTypography({ h1Size: e.target.value })}
                    aria-label="H1 font size"
                  />
                </div>
                <div>
                  <FieldLabel>H2 Size</FieldLabel>
                  <StudioInput
                    mono
                    value={designSystem.typography.h2Size}
                    onChange={(e) => updateTypography({ h2Size: e.target.value })}
                    aria-label="H2 font size"
                  />
                </div>
                <div>
                  <FieldLabel>Heading Wt</FieldLabel>
                  <StudioSelect
                    value={designSystem.typography.headingWeight}
                    onChange={(e) => updateTypography({ headingWeight: e.target.value })}
                    aria-label="Heading weight"
                  >
                    {['500', '600', '700', '800'].map((w) => (
                      <option key={w} value={w}>
                        {w}
                      </option>
                    ))}
                  </StudioSelect>
                </div>
                <div>
                  <FieldLabel>Line Height</FieldLabel>
                  <StudioInput
                    mono
                    value={designSystem.typography.lineHeight}
                    onChange={(e) => updateTypography({ lineHeight: e.target.value })}
                    aria-label="Line height"
                  />
                </div>
                <div>
                  <FieldLabel>Tracking</FieldLabel>
                  <StudioInput
                    mono
                    value={designSystem.typography.letterSpacing}
                    onChange={(e) => updateTypography({ letterSpacing: e.target.value })}
                    aria-label="Letter spacing"
                  />
                </div>
              </div>

              <div
                className="rounded-xl border border-[var(--border)] p-3 space-y-1"
                style={{
                  backgroundColor: designSystem.colors.background,
                  color: designSystem.colors.text,
                }}
              >
                <div
                  className="text-sm font-bold leading-snug"
                  style={{ fontFamily: designSystem.typography.headingFont }}
                >
                  Specimen Heading Aa
                </div>
                <p
                  className="text-[11px] opacity-80"
                  style={{ fontFamily: designSystem.typography.bodyFont }}
                >
                  Body text paired with {headingFontMatch?.label || 'custom'} headings.
                </p>
              </div>
            </div>
          </InspectorSection>
        )}

        {activeTab === 'space' && (
          <InspectorSection title="Layout & Spacing Scale" tone="lime">
            <div className="space-y-2.5">
              <div>
                <FieldLabel hint="--vf-container">Container Max Width</FieldLabel>
                <StudioInput
                  mono
                  value={designSystem.spacing.containerMaxWidth}
                  onChange={(e) => updateSpacing({ containerMaxWidth: e.target.value })}
                  aria-label="Container max width"
                />
              </div>
              <div>
                <FieldLabel hint="--vf-section-py">Section Vertical Padding</FieldLabel>
                <StudioInput
                  mono
                  value={designSystem.spacing.sectionPaddingY}
                  onChange={(e) => updateSpacing({ sectionPaddingY: e.target.value })}
                  aria-label="Section vertical padding"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <FieldLabel>SM</FieldLabel>
                  <StudioInput
                    mono
                    value={designSystem.spacing.sm}
                    onChange={(e) => updateSpacing({ sm: e.target.value })}
                    aria-label="Small space"
                  />
                </div>
                <div>
                  <FieldLabel>MD</FieldLabel>
                  <StudioInput
                    mono
                    value={designSystem.spacing.md}
                    onChange={(e) => updateSpacing({ md: e.target.value })}
                    aria-label="Medium space"
                  />
                </div>
                <div>
                  <FieldLabel>LG</FieldLabel>
                  <StudioInput
                    mono
                    value={designSystem.spacing.lg}
                    onChange={(e) => updateSpacing({ lg: e.target.value })}
                    aria-label="Large space"
                  />
                </div>
              </div>
            </div>
          </InspectorSection>
        )}

        {activeTab === 'shape' && (
          <InspectorSection title="Corners, Borders & Elevation" tone="amber">
            <div className="space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <FieldLabel>Base Radius</FieldLabel>
                  <StudioInput
                    mono
                    value={designSystem.shape.borderRadius}
                    onChange={(e) => updateShape({ borderRadius: e.target.value })}
                    aria-label="Base border radius"
                  />
                </div>
                <div>
                  <FieldLabel>Card Radius</FieldLabel>
                  <StudioInput
                    mono
                    value={designSystem.shape.cardRadius}
                    onChange={(e) => updateShape({ cardRadius: e.target.value })}
                    aria-label="Card radius"
                  />
                </div>
                <div>
                  <FieldLabel>Button Radius</FieldLabel>
                  <StudioInput
                    mono
                    value={designSystem.shape.buttonRadius}
                    onChange={(e) => updateShape({ buttonRadius: e.target.value })}
                    aria-label="Button radius"
                  />
                </div>
                <div>
                  <FieldLabel>Border Width</FieldLabel>
                  <StudioInput
                    mono
                    value={designSystem.shape.borderWidth}
                    onChange={(e) => updateShape({ borderWidth: e.target.value })}
                    aria-label="Border width"
                  />
                </div>
              </div>

              <div>
                <FieldLabel>Surface Elevation</FieldLabel>
                <div className="grid grid-cols-2 gap-1.5">
                  {(Object.keys(ELEVATION_SHADOWS) as ElevationPreset[]).map((key) => {
                    const active = designSystem.shape.elevation === key;
                    return (
                      <StudioButton
                        key={key}
                        size="xs"
                        active={active}
                        variant={active ? 'soft' : 'secondary'}
                        onClick={() =>
                          updateShape({
                            elevation: key,
                            shadowSm: ELEVATION_SHADOWS[key].shadowSm,
                            shadowMd: ELEVATION_SHADOWS[key].shadowMd,
                          })
                        }
                      >
                        {ELEVATION_SHADOWS[key].label}
                      </StudioButton>
                    );
                  })}
                </div>
              </div>
            </div>
          </InspectorSection>
        )}

        {activeTab === 'screen' && (
          <InspectorSection title="Responsive Breakpoint Tokens" tone="cyan">
            <p className="text-[11px] leading-relaxed text-[var(--text-muted)]">
              Override typography and container rhythm cleanly at Tablet (&le;992px) and Mobile (&le;480px).
            </p>
            <StudioTabs<'tablet' | 'mobile'>
              size="xs"
              value={screenDevice}
              onChange={setScreenDevice}
              items={[
                { id: 'tablet', label: 'Tablet (<=992px)' },
                { id: 'mobile', label: 'Mobile (<=480px)' },
              ]}
            />
            <div className="space-y-2.5 pt-1">
              <div>
                <FieldLabel>Container Max Width</FieldLabel>
                <StudioInput
                  mono
                  value={designSystem.responsiveOverrides[screenDevice].containerMaxWidth || ''}
                  placeholder="720px"
                  onChange={(e) =>
                    updateResponsive(screenDevice, { containerMaxWidth: e.target.value })
                  }
                />
              </div>
              <div>
                <FieldLabel>Section Padding Y</FieldLabel>
                <StudioInput
                  mono
                  value={designSystem.responsiveOverrides[screenDevice].sectionPaddingY || ''}
                  placeholder="56px"
                  onChange={(e) =>
                    updateResponsive(screenDevice, { sectionPaddingY: e.target.value })
                  }
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <FieldLabel>H1 Size</FieldLabel>
                  <StudioInput
                    mono
                    value={designSystem.responsiveOverrides[screenDevice].h1Size || ''}
                    placeholder="36px"
                    onChange={(e) => updateResponsive(screenDevice, { h1Size: e.target.value })}
                  />
                </div>
                <div>
                  <FieldLabel>Base Font Size</FieldLabel>
                  <StudioInput
                    mono
                    value={designSystem.responsiveOverrides[screenDevice].baseFontSize || ''}
                    placeholder="15px"
                    onChange={(e) =>
                      updateResponsive(screenDevice, { baseFontSize: e.target.value })
                    }
                  />
                </div>
              </div>
            </div>
          </InspectorSection>
        )}
      </div>
    </div>
  );
}
