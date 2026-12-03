import { useState } from 'react';
import {
  Sliders,
  Type,
  Palette,
  Layout,
  Trash2,
  Copy,
  Plus,
  X,
  AlignLeft,
  AlignCenter,
  AlignRight,
  ChevronDown,
  Zap,
} from 'lucide-react';
import type {
  VFElement,
  VFScreen,
  ComponentProperties,
  ComponentStyles,
} from '../types/componentModel';
import {
  EmptyState,
  FieldLabel,
  InspectorSection,
  StatusBadge,
  StudioColorField,
  StudioIconButton,
  StudioInput,
  StudioSelect,
  StudioTabs,
  StudioTextarea,
  type StudioTabItem,
} from '../components/ui';

interface MobileRightSidebarProps {
  selectedElement: VFElement | null;
  onUpdateProperties: (id: string, props: Partial<ComponentProperties>) => void;
  onUpdateStyles: (id: string, styles: Partial<ComponentStyles>) => void;
  onDuplicateElement: (id: string) => void;
  onRemoveElement: (id: string) => void;
  screens?: VFScreen[];
}

export default function MobileRightSidebar({
  selectedElement,
  onUpdateProperties,
  onUpdateStyles,
  onDuplicateElement,
  onRemoveElement,
  screens = [],
}: MobileRightSidebarProps) {
  const [activeSection, setActiveSection] = useState<'props' | 'styles'>('props');

  if (!selectedElement) {
    return (
      <aside className="flex h-full w-full md:w-[276px] xl:w-[304px] shrink-0 flex-col items-center justify-center border-l border-[var(--border)] bg-[var(--surface)] select-none overflow-hidden">
        <EmptyState
          icon={<Sliders size={22} />}
          title="No Element Selected"
          description="Tap any component inside the phone preview frame to customize its content, navigation action, and styling."
          tip="Use screen navigation actions on buttons and tabs to prototype real multi-screen flows."
        />
      </aside>
    );
  }

  const { id, type, name, properties, styles } = selectedElement;

  const tabItems: StudioTabItem<'props' | 'styles'>[] = [
    { id: 'props', label: 'Content', icon: <Type size={12} /> },
    { id: 'styles', label: 'Styles', icon: <Palette size={12} /> },
  ];

  // Shared helper for text alignment selector (Text & Heading)
  const renderTextAlignmentPicker = () => (
    <div>
      <FieldLabel>Text Alignment</FieldLabel>
      <div className="flex rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-0.5 gap-0.5">
        {(['left', 'center', 'right'] as const).map((align) => (
          <button
            key={align}
            type="button"
            aria-label={`Align ${align}`}
            onClick={() => onUpdateStyles(id, { textAlign: align })}
            className={`flex flex-1 items-center justify-center py-1.5 rounded-md transition-all cursor-pointer ${
              styles.textAlign === align
                ? 'bg-[var(--surface)] text-[var(--accent)] shadow-2xs border border-[var(--border)] font-bold'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            {align === 'left' && <AlignLeft size={13} />}
            {align === 'center' && <AlignCenter size={13} />}
            {align === 'right' && <AlignRight size={13} />}
          </button>
        ))}
      </div>
    </div>
  );

  // Shared helper for navigation items list (Navigation, BottomNav, TabBar)
  const renderNavItemsEditor = (title: string, addLabel = 'Add') => (
    <div>
      <div className="flex items-center justify-between mb-2">
        <FieldLabel className="mb-0">{title}</FieldLabel>
        <button
          type="button"
          onClick={() => {
            const items = [...(properties.navItems || [])];
            items.push({ label: `Tab ${items.length + 1}` });
            onUpdateProperties(id, { navItems: items });
          }}
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent)] hover:underline cursor-pointer"
        >
          <Plus size={12} />
          <span>{addLabel}</span>
        </button>
      </div>
      <div className="space-y-2">
        {(properties.navItems || []).map((item, i) => (
          <div
            key={i}
            className="rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-2 space-y-1.5"
          >
            <div className="flex items-center gap-1.5">
              <StudioInput
                type="text"
                value={item.label}
                onChange={(e) => {
                  const items = [...(properties.navItems || [])];
                  items[i] = { ...items[i], label: e.target.value };
                  onUpdateProperties(id, { navItems: items });
                }}
                placeholder="Tab Label"
                className="h-7 bg-[var(--surface)]"
              />
              <StudioIconButton
                size="xs"
                tone="danger"
                title="Remove tab"
                onClick={() => {
                  const items = (properties.navItems || []).filter((_, idx) => idx !== i);
                  onUpdateProperties(id, { navItems: items });
                }}
              >
                <X size={12} />
              </StudioIconButton>
            </div>
            {screens.length > 0 && (
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-medium text-[var(--text-muted)] w-11 shrink-0">
                  Target:
                </span>
                <StudioSelect
                  value={item.targetScreenId || ''}
                  onChange={(e) => {
                    const items = [...(properties.navItems || [])];
                    items[i] = {
                      ...items[i],
                      targetScreenId: e.target.value || undefined,
                    };
                    onUpdateProperties(id, { navItems: items });
                  }}
                  className="h-7 text-[11px] bg-[var(--surface)]"
                >
                  <option value="">None (Alert)</option>
                  {screens.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </StudioSelect>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );

  // Reusable interaction action panel helper (Button, BackButton)
  const renderActionPanel = () => (
    <div className="space-y-2.5 pt-2 border-t border-[var(--border)]">
      <div>
        <FieldLabel>
          <Zap size={11} className="text-[var(--accent-cyan)]" /> On Press Action
        </FieldLabel>
        <StudioSelect
          value={properties.action?.type || (properties.url ? 'link' : 'navigate')}
          onChange={(e) => {
            const newType = e.target.value as 'navigate' | 'back' | 'submit' | 'alert' | 'link' | 'none';
            const defaultTarget = screens[0]?.id;
            if (newType === 'none') {
              onUpdateProperties(id, { action: undefined });
              return;
            }
            onUpdateProperties(id, {
              action: {
                type: newType,
                targetScreenId:
                  newType === 'navigate'
                    ? properties.action?.targetScreenId || defaultTarget
                    : undefined,
                alertMessage:
                  newType === 'alert'
                    ? properties.action?.alertMessage || 'Action triggered!'
                    : undefined,
                submitMessage:
                  newType === 'submit'
                    ? properties.action?.submitMessage || 'Submitted successfully!'
                    : undefined,
                url:
                  newType === 'link'
                    ? properties.action?.url || properties.url || 'https://'
                    : undefined,
              },
            });
          }}
        >
          <option value="navigate">Navigate to Screen</option>
          <option value="back">Navigate Back</option>
          <option value="submit">Submit Form &amp; Show Feedback</option>
          <option value="alert">Show Popup Alert</option>
          <option value="link">Open Web Link</option>
          <option value="none">No Action</option>
        </StudioSelect>
      </div>

      {(!properties.action || properties.action.type === 'navigate') && (
        <div>
          <FieldLabel>Target Screen</FieldLabel>
          <StudioSelect
            value={properties.action?.targetScreenId || screens[0]?.id || ''}
            onChange={(e) =>
              onUpdateProperties(id, {
                action: {
                  type: 'navigate',
                  targetScreenId: e.target.value,
                },
              })
            }
          >
            {screens.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </StudioSelect>
        </div>
      )}

      {properties.action?.type === 'submit' && (
        <div>
          <FieldLabel>Submission Confirmation Message</FieldLabel>
          <StudioInput
            type="text"
            value={properties.action.submitMessage || ''}
            onChange={(e) =>
              onUpdateProperties(id, {
                action: {
                  ...properties.action,
                  type: 'submit',
                  submitMessage: e.target.value,
                },
              })
            }
            placeholder="Submitted successfully!"
          />
        </div>
      )}

      {properties.action?.type === 'alert' && (
        <div>
          <FieldLabel>Alert Message</FieldLabel>
          <StudioInput
            type="text"
            value={properties.action.alertMessage || ''}
            onChange={(e) =>
              onUpdateProperties(id, {
                action: {
                  ...properties.action,
                  type: 'alert',
                  alertMessage: e.target.value,
                },
              })
            }
            placeholder="Message to display..."
          />
        </div>
      )}

      {properties.action?.type === 'link' && (
        <div>
          <FieldLabel>Web URL</FieldLabel>
          <StudioInput
            type="text"
            value={properties.action.url || properties.url || ''}
            onChange={(e) =>
              onUpdateProperties(id, {
                action: {
                  ...properties.action,
                  type: 'link',
                  url: e.target.value,
                },
                url: e.target.value,
              })
            }
            placeholder="https://example.com"
          />
        </div>
      )}
    </div>
  );

  return (
    <aside className="flex h-full w-full md:w-[276px] xl:w-[304px] shrink-0 flex-col border-l border-[var(--border)] bg-[var(--surface)] select-none overflow-hidden">
      {/* Segmented Inspector Tabs */}
      <div className="border-b border-[var(--border)] bg-[var(--surface)] p-2 shrink-0">
        <StudioTabs items={tabItems} value={activeSection} onChange={setActiveSection} size="xs" />
      </div>

      {/* Scrollable Inspector Body */}
      <div className="sidebar-scroll flex-1 overflow-y-auto p-3 space-y-3 bg-[var(--surface)] text-xs text-[var(--text-primary)]">
        {/* Selected Element Identity Card */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-2.5 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <StatusBadge tone="violet" className="mb-1">
              {type}
            </StatusBadge>
            <h3 className="text-xs font-bold text-[var(--text-primary)] truncate">
              {name}
            </h3>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <StudioIconButton
              size="sm"
              title="Duplicate component"
              aria-label="Duplicate component"
              onClick={() => onDuplicateElement(id)}
            >
              <Copy size={13} />
            </StudioIconButton>
            <StudioIconButton
              size="sm"
              tone="danger"
              title="Delete component"
              aria-label="Delete component"
              onClick={() => onRemoveElement(id)}
            >
              <Trash2 size={13} />
            </StudioIconButton>
          </div>
        </div>

        {activeSection === 'props' ? (
          <InspectorSection title="Component Properties" icon={<Type size={12} />} tone="cyan">
            {type === 'Text' && (
              <div className="space-y-3">
                <div>
                  <FieldLabel>Text Content</FieldLabel>
                  <StudioTextarea
                    rows={3}
                    value={properties.content || ''}
                    onChange={(e) => onUpdateProperties(id, { content: e.target.value })}
                  />
                </div>
                {renderTextAlignmentPicker()}
              </div>
            )}

            {type === 'Button' && (
              <div className="space-y-3">
                <div>
                  <FieldLabel>Button Label</FieldLabel>
                  <StudioInput
                    type="text"
                    value={properties.label || ''}
                    onChange={(e) => onUpdateProperties(id, { label: e.target.value })}
                  />
                </div>
                {renderActionPanel()}
              </div>
            )}

            {type === 'Input' && (
              <div>
                <FieldLabel>Placeholder Text</FieldLabel>
                <StudioInput
                  type="text"
                  value={properties.placeholder || ''}
                  onChange={(e) => onUpdateProperties(id, { placeholder: e.target.value })}
                />
              </div>
            )}

            {type === 'Card' && (
              <div className="space-y-3">
                <div>
                  <FieldLabel>Card Title</FieldLabel>
                  <StudioInput
                    type="text"
                    value={properties.title || ''}
                    onChange={(e) => onUpdateProperties(id, { title: e.target.value })}
                  />
                </div>
                <div>
                  <FieldLabel>Description</FieldLabel>
                  <StudioTextarea
                    rows={3}
                    value={properties.description || ''}
                    onChange={(e) => onUpdateProperties(id, { description: e.target.value })}
                  />
                </div>
              </div>
            )}

            {type === 'Image' && (
              <div className="space-y-3">
                <div>
                  <FieldLabel>Image URL</FieldLabel>
                  <StudioInput
                    type="text"
                    value={properties.src || ''}
                    onChange={(e) => onUpdateProperties(id, { src: e.target.value })}
                  />
                </div>
                <div>
                  <FieldLabel>Alt Text</FieldLabel>
                  <StudioInput
                    type="text"
                    value={properties.alt || ''}
                    onChange={(e) => onUpdateProperties(id, { alt: e.target.value })}
                  />
                </div>
              </div>
            )}

            {type === 'List' && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <FieldLabel className="mb-0">List Items</FieldLabel>
                  <button
                    type="button"
                    onClick={() => {
                      const items = [...(properties.listItems || [])];
                      items.push(`Item ${items.length + 1}`);
                      onUpdateProperties(id, { listItems: items });
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent)] hover:underline cursor-pointer"
                  >
                    <Plus size={12} />
                    <span>Add</span>
                  </button>
                </div>
                <div className="space-y-1.5">
                  {(properties.listItems || []).map((item, i) => (
                    <div key={i} className="flex items-center gap-1.5">
                      <StudioInput
                        type="text"
                        value={item}
                        onChange={(e) => {
                          const items = [...(properties.listItems || [])];
                          items[i] = e.target.value;
                          onUpdateProperties(id, { listItems: items });
                        }}
                        className="h-7"
                      />
                      <StudioIconButton
                        size="xs"
                        tone="danger"
                        title="Remove item"
                        onClick={() => {
                          const items = (properties.listItems || []).filter((_, idx) => idx !== i);
                          onUpdateProperties(id, { listItems: items });
                        }}
                      >
                        <X size={12} />
                      </StudioIconButton>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {type === 'Navigation' && (
              <div className="space-y-3">
                <div>
                  <FieldLabel>Header Title</FieldLabel>
                  <StudioInput
                    type="text"
                    value={properties.label || ''}
                    onChange={(e) => onUpdateProperties(id, { label: e.target.value })}
                  />
                </div>
                {renderNavItemsEditor('Navigation Tabs')}
              </div>
            )}

            {type === 'Container' && (
              <div className="space-y-3">
                <div>
                  <FieldLabel>Container Text / Label</FieldLabel>
                  <StudioInput
                    type="text"
                    value={properties.content || ''}
                    onChange={(e) => onUpdateProperties(id, { content: e.target.value })}
                    placeholder="Optional inner text..."
                  />
                </div>
                <div>
                  <FieldLabel>Minimum Height</FieldLabel>
                  <StudioInput
                    mono
                    type="text"
                    value={styles.minHeight || '60px'}
                    onChange={(e) => onUpdateStyles(id, { minHeight: e.target.value })}
                    placeholder="e.g. 80px or 120px"
                  />
                </div>
              </div>
            )}

            {type === 'Divider' && (
              <div>
                <FieldLabel>Line Thickness</FieldLabel>
                <StudioSelect
                  value={styles.borderWidth || '1px'}
                  onChange={(e) => onUpdateStyles(id, { borderWidth: e.target.value })}
                >
                  <option value="1px">Thin (1px)</option>
                  <option value="2px">Medium (2px)</option>
                  <option value="4px">Thick (4px)</option>
                </StudioSelect>
              </div>
            )}

            {type === 'BottomNav' && renderNavItemsEditor('Bottom Nav Tabs')}

            {type === 'Heading' && (
              <div className="space-y-3">
                <div>
                  <FieldLabel>Text Content</FieldLabel>
                  <StudioTextarea
                    rows={3}
                    value={properties.content || ''}
                    onChange={(e) => onUpdateProperties(id, { content: e.target.value })}
                  />
                </div>
                <div>
                  <FieldLabel>Heading Level</FieldLabel>
                  <StudioSelect
                    value={properties.level ?? 1}
                    onChange={(e) =>
                      onUpdateProperties(id, { level: Number(e.target.value) as 1 | 2 | 3 | 4 })
                    }
                  >
                    <option value={1}>H1</option>
                    <option value={2}>H2</option>
                    <option value={3}>H3</option>
                    <option value={4}>H4</option>
                  </StudioSelect>
                </div>
                {renderTextAlignmentPicker()}
              </div>
            )}

            {type === 'Badge' && (
              <div className="space-y-3">
                <div>
                  <FieldLabel>Label</FieldLabel>
                  <StudioInput
                    type="text"
                    value={properties.label || ''}
                    onChange={(e) => onUpdateProperties(id, { label: e.target.value })}
                  />
                </div>
                <div>
                  <FieldLabel>Badge Text</FieldLabel>
                  <StudioInput
                    type="text"
                    value={properties.badge || ''}
                    onChange={(e) => onUpdateProperties(id, { badge: e.target.value })}
                  />
                </div>
              </div>
            )}

            {type === 'Avatar' && (
              <div className="space-y-3">
                <div>
                  <FieldLabel>Display Name</FieldLabel>
                  <StudioInput
                    type="text"
                    value={properties.label || ''}
                    onChange={(e) => onUpdateProperties(id, { label: e.target.value })}
                  />
                </div>
                <div>
                  <FieldLabel>Subtitle</FieldLabel>
                  <StudioInput
                    type="text"
                    value={properties.subtitle || ''}
                    onChange={(e) => onUpdateProperties(id, { subtitle: e.target.value })}
                  />
                </div>
                <div>
                  <FieldLabel>Image URL</FieldLabel>
                  <StudioInput
                    type="text"
                    value={properties.src || ''}
                    onChange={(e) => onUpdateProperties(id, { src: e.target.value })}
                    placeholder="https://..."
                  />
                </div>
              </div>
            )}

            {type === 'SearchBar' && (
              <div>
                <FieldLabel>Placeholder</FieldLabel>
                <StudioInput
                  type="text"
                  value={properties.placeholder || ''}
                  onChange={(e) => onUpdateProperties(id, { placeholder: e.target.value })}
                  placeholder="Search..."
                />
              </div>
            )}

            {type === 'TopBar' && (
              <div className="space-y-3">
                <div>
                  <FieldLabel>Title</FieldLabel>
                  <StudioInput
                    type="text"
                    value={properties.label || ''}
                    onChange={(e) => onUpdateProperties(id, { label: e.target.value })}
                  />
                </div>
                <div>
                  <FieldLabel>Subtitle</FieldLabel>
                  <StudioInput
                    type="text"
                    value={properties.subtitle || ''}
                    onChange={(e) => onUpdateProperties(id, { subtitle: e.target.value })}
                  />
                </div>
              </div>
            )}

            {type === 'BackButton' && (
              <div className="space-y-3">
                <div>
                  <FieldLabel>Button Label</FieldLabel>
                  <StudioInput
                    type="text"
                    value={properties.label || ''}
                    onChange={(e) => onUpdateProperties(id, { label: e.target.value })}
                  />
                </div>
                {renderActionPanel()}
              </div>
            )}

            {type === 'TabBar' && (
              <div className="space-y-3">
                <div>
                  <FieldLabel>Active Tab</FieldLabel>
                  <StudioSelect
                    value={properties.selected || ''}
                    onChange={(e) => onUpdateProperties(id, { selected: e.target.value })}
                  >
                    {(properties.navItems || []).map((item, i) => (
                      <option key={i} value={String(i)}>
                        {item.label}
                      </option>
                    ))}
                  </StudioSelect>
                </div>

                <div className="border-t border-[var(--border)] pt-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-primary)] mb-2">
                    <ChevronDown size={13} className="text-[var(--accent)]" />
                    <span>Tab Configuration</span>
                  </div>
                  {renderNavItemsEditor('Tab Items', 'Add Tab')}
                </div>
              </div>
            )}

            {type === 'Checkbox' && (
              <div className="space-y-3">
                <div>
                  <FieldLabel>Label</FieldLabel>
                  <StudioInput
                    type="text"
                    value={properties.label || ''}
                    onChange={(e) => onUpdateProperties(id, { label: e.target.value })}
                  />
                </div>
                <label
                  htmlFor={`checkbox-default-${id}`}
                  className="flex items-center gap-2 text-xs font-medium text-[var(--text-primary)] cursor-pointer"
                >
                  <input
                    type="checkbox"
                    id={`checkbox-default-${id}`}
                    checked={properties.checked ?? false}
                    onChange={(e) => onUpdateProperties(id, { checked: e.target.checked })}
                    className="h-3.5 w-3.5 accent-[var(--accent)] cursor-pointer"
                  />
                  <span>Default Checked</span>
                </label>
              </div>
            )}

            {type === 'Switch' && (
              <div className="space-y-3">
                <div>
                  <FieldLabel>Label</FieldLabel>
                  <StudioInput
                    type="text"
                    value={properties.label || ''}
                    onChange={(e) => onUpdateProperties(id, { label: e.target.value })}
                  />
                </div>
                <label
                  htmlFor={`switch-default-${id}`}
                  className="flex items-center gap-2 text-xs font-medium text-[var(--text-primary)] cursor-pointer"
                >
                  <input
                    type="checkbox"
                    id={`switch-default-${id}`}
                    checked={properties.enabled ?? false}
                    onChange={(e) => onUpdateProperties(id, { enabled: e.target.checked })}
                    className="h-3.5 w-3.5 accent-[var(--accent)] cursor-pointer"
                  />
                  <span>Default Enabled</span>
                </label>
              </div>
            )}

            {type === 'SelectInput' && (
              <div className="space-y-3">
                <div>
                  <FieldLabel>Label</FieldLabel>
                  <StudioInput
                    type="text"
                    value={properties.label || ''}
                    onChange={(e) => onUpdateProperties(id, { label: e.target.value })}
                  />
                </div>
                <div>
                  <FieldLabel>Placeholder</FieldLabel>
                  <StudioInput
                    type="text"
                    value={properties.placeholder || ''}
                    onChange={(e) => onUpdateProperties(id, { placeholder: e.target.value })}
                  />
                </div>

                <div className="border-t border-[var(--border)] pt-3">
                  <div className="flex items-center justify-between mb-2">
                    <FieldLabel className="mb-0">
                      <ChevronDown size={12} className="text-[var(--accent)]" /> Options
                    </FieldLabel>
                    <button
                      type="button"
                      onClick={() => {
                        const opts = [...(properties.options || [])];
                        opts.push({
                          label: `Option ${opts.length + 1}`,
                          value: `option_${opts.length + 1}`,
                        });
                        onUpdateProperties(id, { options: opts });
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent)] hover:underline cursor-pointer"
                    >
                      <Plus size={12} />
                      <span>Add Option</span>
                    </button>
                  </div>
                  <div className="space-y-2">
                    {(properties.options || []).map((opt, i) => (
                      <div
                        key={i}
                        className="rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-2"
                      >
                        <div className="flex items-start gap-1.5">
                          <div className="flex-1 space-y-1">
                            <StudioInput
                              type="text"
                              value={opt.label}
                              onChange={(e) => {
                                const opts = [...(properties.options || [])];
                                opts[i] = { ...opts[i], label: e.target.value };
                                onUpdateProperties(id, { options: opts });
                              }}
                              placeholder="Label"
                              className="h-7 bg-[var(--surface)]"
                            />
                            <StudioInput
                              type="text"
                              value={opt.value}
                              onChange={(e) => {
                                const opts = [...(properties.options || [])];
                                opts[i] = { ...opts[i], value: e.target.value };
                                onUpdateProperties(id, { options: opts });
                              }}
                              placeholder="Value"
                              className="h-7 bg-[var(--surface)]"
                            />
                          </div>
                          <StudioIconButton
                            size="xs"
                            tone="danger"
                            title="Remove option"
                            onClick={() => {
                              const opts = (properties.options || []).filter((_, idx) => idx !== i);
                              onUpdateProperties(id, { options: opts });
                            }}
                          >
                            <X size={12} />
                          </StudioIconButton>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {type === 'ProductCard' && (
              <div className="space-y-3">
                <div>
                  <FieldLabel>Product Title</FieldLabel>
                  <StudioInput
                    type="text"
                    value={properties.title || ''}
                    onChange={(e) => onUpdateProperties(id, { title: e.target.value })}
                  />
                </div>
                <div>
                  <FieldLabel>Description</FieldLabel>
                  <StudioTextarea
                    rows={3}
                    value={properties.description || ''}
                    onChange={(e) => onUpdateProperties(id, { description: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <FieldLabel>Price</FieldLabel>
                    <StudioInput
                      type="text"
                      value={properties.price || ''}
                      onChange={(e) => onUpdateProperties(id, { price: e.target.value })}
                      placeholder="$29.99"
                    />
                  </div>
                  <div>
                    <FieldLabel>Original Price</FieldLabel>
                    <StudioInput
                      type="text"
                      value={properties.originalPrice || ''}
                      onChange={(e) => onUpdateProperties(id, { originalPrice: e.target.value })}
                      placeholder="$49.99"
                    />
                  </div>
                </div>
                <div>
                  <FieldLabel>Rating (0–5)</FieldLabel>
                  <StudioInput
                    type="number"
                    min={0}
                    max={5}
                    step={0.5}
                    value={properties.rating ?? ''}
                    onChange={(e) => onUpdateProperties(id, { rating: Number(e.target.value) })}
                    placeholder="4.5"
                  />
                </div>
                <div>
                  <FieldLabel>Image URL</FieldLabel>
                  <StudioInput
                    type="text"
                    value={properties.src || ''}
                    onChange={(e) => onUpdateProperties(id, { src: e.target.value })}
                    placeholder="https://..."
                  />
                </div>
              </div>
            )}

            {type === 'Spacer' && (
              <div className="space-y-2.5">
                <div>
                  <FieldLabel>Height</FieldLabel>
                  <StudioInput
                    mono
                    type="text"
                    value={styles.height || ''}
                    onChange={(e) => onUpdateStyles(id, { height: e.target.value })}
                    placeholder="32px"
                  />
                </div>
                <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                  Use the Styles tab to fine-tune spacer dimensions, padding, and margins.
                </p>
              </div>
            )}

            {type === 'PasswordInput' && (
              <div className="space-y-3">
                <div>
                  <FieldLabel>Label</FieldLabel>
                  <StudioInput
                    type="text"
                    value={properties.label || ''}
                    onChange={(e) => onUpdateProperties(id, { label: e.target.value })}
                  />
                </div>
                <div>
                  <FieldLabel>Placeholder</FieldLabel>
                  <StudioInput
                    type="text"
                    value={properties.placeholder || ''}
                    onChange={(e) => onUpdateProperties(id, { placeholder: e.target.value })}
                    placeholder="Enter password..."
                  />
                </div>
              </div>
            )}

            {type === 'Icon' && (
              <div className="space-y-3">
                <div>
                  <FieldLabel>Label</FieldLabel>
                  <StudioInput
                    value={properties.label || ''}
                    onChange={(e) => onUpdateProperties(id, { label: e.target.value })}
                  />
                </div>
                <div>
                  <FieldLabel>Icon Size (px)</FieldLabel>
                  <StudioInput
                    type="number"
                    min={12}
                    max={48}
                    value={properties.iconSize ?? 20}
                    onChange={(e) => onUpdateProperties(id, { iconSize: Number(e.target.value) })}
                  />
                </div>
                <div>
                  <FieldLabel>Icon Color</FieldLabel>
                  <StudioColorField
                    value={properties.iconColor || '#6D28D9'}
                    onChange={(val) => onUpdateProperties(id, { iconColor: val })}
                  />
                </div>
              </div>
            )}

            {type === 'Grid' && (
              <div className="space-y-3">
                <div>
                  <FieldLabel>Columns</FieldLabel>
                  <StudioSelect
                    value={String(properties.columns || 2)}
                    onChange={(e) => onUpdateProperties(id, { columns: Number(e.target.value) })}
                  >
                    <option value="2">2 Columns</option>
                    <option value="3">3 Columns</option>
                  </StudioSelect>
                </div>
                <div>
                  <FieldLabel>Tiles (comma-separated)</FieldLabel>
                  <StudioTextarea
                    rows={2}
                    value={(properties.listItems || []).join(', ')}
                    onChange={(e) =>
                      onUpdateProperties(id, {
                        listItems: e.target.value
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                  />
                </div>
              </div>
            )}

            {type === 'ScrollView' && (
              <div>
                <FieldLabel>Horizontal Card Labels (comma-separated)</FieldLabel>
                <StudioTextarea
                  rows={2}
                  value={(properties.listItems || []).join(', ')}
                  onChange={(e) =>
                    onUpdateProperties(id, {
                      listItems: e.target.value
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                />
              </div>
            )}

            {type === 'SafeArea' && (
              <div className="space-y-3">
                <div>
                  <FieldLabel>Title</FieldLabel>
                  <StudioInput
                    value={properties.title || ''}
                    onChange={(e) => onUpdateProperties(id, { title: e.target.value })}
                  />
                </div>
                <div>
                  <FieldLabel>Subtitle</FieldLabel>
                  <StudioInput
                    value={properties.subtitle || ''}
                    onChange={(e) => onUpdateProperties(id, { subtitle: e.target.value })}
                  />
                </div>
              </div>
            )}

            {(type === 'Row' || type === 'Column') && (
              <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                {type} layout container arranges nested blocks cleanly in Expo Flexbox ({type === 'Row' ? 'flexDirection: row' : 'flexDirection: column'}).
              </p>
            )}

            {type === 'Radio' && (
              <div className="space-y-3">
                <div>
                  <FieldLabel>Group Label</FieldLabel>
                  <StudioInput
                    value={properties.label || ''}
                    onChange={(e) => onUpdateProperties(id, { label: e.target.value })}
                  />
                </div>
                <div>
                  <FieldLabel>Options (comma-separated)</FieldLabel>
                  <StudioTextarea
                    rows={2}
                    value={(properties.options || []).map((o) => o.label).join(', ')}
                    onChange={(e) => {
                      const opts = e.target.value
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean)
                        .map((label, i) => ({
                          label,
                          value: label.toLowerCase().replace(/[^a-z0-9]+/g, '_') || `opt_${i}`,
                        }));
                      onUpdateProperties(id, { options: opts, selected: opts[0]?.value || '' });
                    }}
                  />
                </div>
              </div>
            )}

            {type === 'DatePicker' && (
              <div className="space-y-3">
                <div>
                  <FieldLabel>Field Label</FieldLabel>
                  <StudioInput
                    value={properties.label || ''}
                    onChange={(e) => onUpdateProperties(id, { label: e.target.value })}
                  />
                </div>
                <div>
                  <FieldLabel>Default Date</FieldLabel>
                  <StudioInput
                    type="date"
                    value={properties.dateValue || '2026-12-15'}
                    onChange={(e) => onUpdateProperties(id, { dateValue: e.target.value })}
                  />
                </div>
              </div>
            )}

            {type === 'Drawer' && (
              <div className="space-y-3">
                <div>
                  <FieldLabel>Drawer Title</FieldLabel>
                  <StudioInput
                    value={properties.label || ''}
                    onChange={(e) => onUpdateProperties(id, { label: e.target.value })}
                  />
                </div>
                {renderNavItemsEditor('Drawer Menu Links', 'Add Link')}
              </div>
            )}

            {type === 'ProfileCard' && (
              <div className="space-y-2.5">
                <div>
                  <FieldLabel>Name</FieldLabel>
                  <StudioInput
                    value={properties.title || ''}
                    onChange={(e) => onUpdateProperties(id, { title: e.target.value })}
                  />
                </div>
                <div>
                  <FieldLabel>Role / Subtitle</FieldLabel>
                  <StudioInput
                    value={properties.subtitle || ''}
                    onChange={(e) => onUpdateProperties(id, { subtitle: e.target.value })}
                  />
                </div>
                <div>
                  <FieldLabel>Email</FieldLabel>
                  <StudioInput
                    value={properties.email || ''}
                    onChange={(e) => onUpdateProperties(id, { email: e.target.value })}
                  />
                </div>
                <div>
                  <FieldLabel>Badge</FieldLabel>
                  <StudioInput
                    value={properties.badge || ''}
                    onChange={(e) => onUpdateProperties(id, { badge: e.target.value })}
                  />
                </div>
                <div>
                  <FieldLabel>Avatar Image URL</FieldLabel>
                  <StudioInput
                    value={properties.src || ''}
                    onChange={(e) => onUpdateProperties(id, { src: e.target.value })}
                  />
                </div>
              </div>
            )}

            {type === 'Notification' && (
              <div className="space-y-2.5">
                <div>
                  <FieldLabel>Severity</FieldLabel>
                  <StudioSelect
                    value={properties.severity || 'info'}
                    onChange={(e) =>
                      onUpdateProperties(id, {
                        severity: e.target.value as 'info' | 'success' | 'warning',
                      })
                    }
                  >
                    <option value="info">Info</option>
                    <option value="success">Success</option>
                    <option value="warning">Warning</option>
                  </StudioSelect>
                </div>
                <div>
                  <FieldLabel>Title</FieldLabel>
                  <StudioInput
                    value={properties.title || ''}
                    onChange={(e) => onUpdateProperties(id, { title: e.target.value })}
                  />
                </div>
                <div>
                  <FieldLabel>Message</FieldLabel>
                  <StudioTextarea
                    rows={2}
                    value={properties.description || ''}
                    onChange={(e) => onUpdateProperties(id, { description: e.target.value })}
                  />
                </div>
              </div>
            )}

            {type === 'ProgressBar' && (
              <div className="space-y-3">
                <div>
                  <FieldLabel>Label</FieldLabel>
                  <StudioInput
                    value={properties.label || ''}
                    onChange={(e) => onUpdateProperties(id, { label: e.target.value })}
                  />
                </div>
                <div>
                  <FieldLabel>Percent Complete (0–100)</FieldLabel>
                  <StudioInput
                    type="number"
                    min={0}
                    max={100}
                    value={properties.progress ?? 65}
                    onChange={(e) =>
                      onUpdateProperties(id, {
                        progress: Math.min(100, Math.max(0, Number(e.target.value) || 0)),
                      })
                    }
                  />
                </div>
              </div>
            )}

            {type === 'Chart' && (
              <div className="space-y-3">
                <div>
                  <FieldLabel>Chart Title</FieldLabel>
                  <StudioInput
                    value={properties.title || ''}
                    onChange={(e) => onUpdateProperties(id, { title: e.target.value })}
                  />
                </div>
                <div>
                  <FieldLabel>Data Values (comma-separated numbers)</FieldLabel>
                  <StudioInput
                    mono
                    value={(properties.chartValues || []).join(', ')}
                    onChange={(e) =>
                      onUpdateProperties(id, {
                        chartValues: e.target.value
                          .split(',')
                          .map((n) => Number(n.trim()))
                          .filter((n) => !Number.isNaN(n)),
                      })
                    }
                  />
                </div>
                <div>
                  <FieldLabel>Bar Labels (comma-separated)</FieldLabel>
                  <StudioInput
                    value={(properties.chartLabels || []).join(', ')}
                    onChange={(e) =>
                      onUpdateProperties(id, {
                        chartLabels: e.target.value.split(',').map((s) => s.trim()),
                      })
                    }
                  />
                </div>
              </div>
            )}

            {type === 'MediaCard' && (
              <div className="space-y-2.5">
                <div>
                  <FieldLabel>Title</FieldLabel>
                  <StudioInput
                    value={properties.title || ''}
                    onChange={(e) => onUpdateProperties(id, { title: e.target.value })}
                  />
                </div>
                <div>
                  <FieldLabel>Subtitle</FieldLabel>
                  <StudioInput
                    value={properties.subtitle || ''}
                    onChange={(e) => onUpdateProperties(id, { subtitle: e.target.value })}
                  />
                </div>
                <div>
                  <FieldLabel>Duration Badge</FieldLabel>
                  <StudioInput
                    mono
                    value={properties.duration || ''}
                    onChange={(e) => onUpdateProperties(id, { duration: e.target.value })}
                    placeholder="12:40"
                  />
                </div>
                <div>
                  <FieldLabel>Cover Image URL</FieldLabel>
                  <StudioInput
                    value={properties.src || ''}
                    onChange={(e) => onUpdateProperties(id, { src: e.target.value })}
                  />
                </div>
              </div>
            )}
          </InspectorSection>
        ) : (
          <div className="space-y-3">
            <InspectorSection title="Colors" icon={<Palette size={12} />} tone="coral">
              <div>
                <FieldLabel>Background</FieldLabel>
                <StudioColorField
                  value={styles.backgroundColor || '#FFFFFF'}
                  fallbackColor="#FFFFFF"
                  onChange={(val) => onUpdateStyles(id, { backgroundColor: val })}
                />
              </div>
              <div>
                <FieldLabel>Text Color</FieldLabel>
                <StudioColorField
                  value={styles.color || '#18181B'}
                  fallbackColor="#18181B"
                  onChange={(val) => onUpdateStyles(id, { color: val })}
                />
              </div>
              <div>
                <FieldLabel>Border Color</FieldLabel>
                <StudioColorField
                  value={styles.borderColor || '#DFE1EB'}
                  fallbackColor="#DFE1EB"
                  onChange={(val) => onUpdateStyles(id, { borderColor: val })}
                />
              </div>
            </InspectorSection>

            <InspectorSection title="Typography" icon={<Type size={12} />} tone="violet">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <FieldLabel>Font Size</FieldLabel>
                  <StudioInput
                    mono
                    type="text"
                    value={styles.fontSize || '14px'}
                    onChange={(e) => onUpdateStyles(id, { fontSize: e.target.value })}
                    placeholder="14px"
                  />
                </div>
                <div>
                  <FieldLabel>Weight</FieldLabel>
                  <StudioSelect
                    value={styles.fontWeight || '400'}
                    onChange={(e) => onUpdateStyles(id, { fontWeight: e.target.value })}
                  >
                    <option value="400">Regular (400)</option>
                    <option value="500">Medium (500)</option>
                    <option value="600">Semibold (600)</option>
                    <option value="700">Bold (700)</option>
                  </StudioSelect>
                </div>
              </div>
            </InspectorSection>

            <InspectorSection title="Spacing & Layout" icon={<Layout size={12} />} tone="amber">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <FieldLabel>Border Radius</FieldLabel>
                  <StudioInput
                    mono
                    type="text"
                    value={styles.borderRadius || '8px'}
                    onChange={(e) => onUpdateStyles(id, { borderRadius: e.target.value })}
                    placeholder="8px"
                  />
                </div>
                <div>
                  <FieldLabel>Padding</FieldLabel>
                  <StudioInput
                    mono
                    type="text"
                    value={styles.padding || '12px 16px'}
                    onChange={(e) => onUpdateStyles(id, { padding: e.target.value })}
                    placeholder="12px 16px"
                  />
                </div>
              </div>
              <div>
                <FieldLabel>Margin</FieldLabel>
                <StudioInput
                  mono
                  type="text"
                  value={styles.margin || '0 16px 12px 16px'}
                  onChange={(e) => onUpdateStyles(id, { margin: e.target.value })}
                  placeholder="0 16px 12px 16px"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <FieldLabel>Width</FieldLabel>
                  <StudioInput
                    mono
                    type="text"
                    value={styles.width || ''}
                    onChange={(e) => onUpdateStyles(id, { width: e.target.value })}
                    placeholder="100% / 300px"
                  />
                </div>
                <div>
                  <FieldLabel>Height</FieldLabel>
                  <StudioInput
                    mono
                    type="text"
                    value={styles.height || ''}
                    onChange={(e) => onUpdateStyles(id, { height: e.target.value })}
                    placeholder="auto / 160px"
                  />
                </div>
              </div>
            </InspectorSection>
          </div>
        )}
      </div>
    </aside>
  );
}
