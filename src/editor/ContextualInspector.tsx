import { useState } from 'react';
import {
  Type,
  Palette,
  Layout,
  Trash2,
  Copy,
  ArrowUp,
  MousePointerClick,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Link as LinkIcon,
  Image as ImageIcon,
  Square,
  Box,
  Maximize2,
  Sparkles,
  Unlink,
  Wand2,
} from 'lucide-react';
import type { SelectedComponentInfo } from './useGrapesEditor';
import {
  EmptyState,
  FieldLabel,
  InspectorSection,
  StatusBadge,
  StudioButton,
  StudioColorField,
  StudioIconButton,
  StudioInput,
  StudioSelect,
  StudioTextarea,
} from '../components/ui';

interface ContextualInspectorProps {
  selectedInfo: SelectedComponentInfo | null;
  pages?: Array<{ id: string; name: string; slug?: string }>;
  onUpdateStyle: (style: Record<string, string>) => void;
  onUpdateAttributes: (attrs: Record<string, string>) => void;
  onUpdateContent: (content: string) => void;
  onDelete: () => void;
  onDuplicate: () => void;
  onSelectParent: () => void;
  onDetachReusable?: () => void;
  onEditWithAI?: () => void;
}

export default function ContextualInspector(props: ContextualInspectorProps) {
  if (!props.selectedInfo) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center bg-[var(--surface)]">
        <EmptyState
          icon={<MousePointerClick size={22} />}
          title="No Element Selected"
          description="Click any component on the website canvas to customize its content, typography, layout, and 3D motion."
          tip={
            <>
              <span className="font-semibold text-[var(--text-primary)]">Tip:</span> Double-click text
              directly on the canvas for instant inline editing.
            </>
          }
        />
      </div>
    );
  }

  // Key on component id + image attributes ensures clean sync on asset replacement without breaking typing
  const inspectorKey = `${props.selectedInfo.id}|${props.selectedInfo.attributes?.src || ''}|${props.selectedInfo.attributes?.alt || ''}`;
  return (
    <ContextualInspectorPanel
      key={inspectorKey}
      {...props}
      selectedInfo={props.selectedInfo}
    />
  );
}

interface PanelProps extends ContextualInspectorProps {
  selectedInfo: SelectedComponentInfo;
}

const SHADOW_PRESETS = [
  { label: 'None', value: 'none' },
  { label: 'Subtle', value: '0 1px 3px rgba(0,0,0,0.08)' },
  { label: 'Card', value: '0 4px 6px -1px rgba(0,0,0,0.08), 0 2px 4px -2px rgba(0,0,0,0.04)' },
  { label: 'Elevated', value: '0 10px 15px -3px rgba(0,0,0,0.1), 0 4px 6px -4px rgba(0,0,0,0.08)' },
  { label: 'Glow', value: '0 0 16px rgba(112,71,255,0.35)' },
];

function ContextualInspectorPanel({
  selectedInfo,
  pages = [],
  onUpdateStyle,
  onUpdateAttributes,
  onUpdateContent,
  onDelete,
  onDuplicate,
  onSelectParent,
  onDetachReusable,
  onEditWithAI,
}: PanelProps) {
  const [content, setContent] = useState(selectedInfo.content || '');
  const [src, setSrc] = useState(selectedInfo.attributes.src || '');
  const [alt, setAlt] = useState(selectedInfo.attributes.alt || '');
  const [href, setHref] = useState(selectedInfo.attributes.href || '');
  const [target, setTarget] = useState(selectedInfo.attributes.target || '_self');

  const s = selectedInfo.style || {};
  const [fontFamily, setFontFamily] = useState(s['font-family'] || 'Inter, sans-serif');
  const [fontSize, setFontSize] = useState(s['font-size'] || '16px');
  const [fontWeight, setFontWeight] = useState(s['font-weight'] || '400');
  const [textColor, setTextColor] = useState(s['color'] || '#18181B');
  const [textAlign, setTextAlign] = useState(s['text-align'] || 'left');
  const [lineHeight, setLineHeight] = useState(s['line-height'] || '1.5');

  const [bgColor, setBgColor] = useState(s['background-color'] || '');
  const [opacity, setOpacity] = useState(
    s['opacity'] ? String(Math.round(parseFloat(s['opacity']) * 100)) : '100'
  );
  const [padding, setPadding] = useState(s['padding'] || '0px');
  const [margin, setMargin] = useState(s['margin'] || '0px');
  const [width, setWidth] = useState(s['width'] || '');
  const [height, setHeight] = useState(s['height'] || '');
  const [maxWidth, setMaxWidth] = useState(s['max-width'] || '');

  const [borderRadius, setBorderRadius] = useState(s['border-radius'] || '0px');
  const [borderWidth, setBorderWidth] = useState(s['border-width'] || '0px');
  const [borderColor, setBorderColor] = useState(s['border-color'] || '#DFE1EB');
  const [borderStyle, setBorderStyle] = useState(s['border-style'] || 'solid');
  const [boxShadow, setBoxShadow] = useState(s['box-shadow'] || 'none');

  const [display, setDisplay] = useState(s['display'] || 'block');
  const [flexDirection, setFlexDirection] = useState(s['flex-direction'] || 'row');
  const [justifyContent, setJustifyContent] = useState(s['justify-content'] || 'flex-start');
  const [alignItems, setAlignItems] = useState(s['align-items'] || 'stretch');
  const [gap, setGap] = useState(s['gap'] || '0px');

  const [objectFit, setObjectFit] = useState(s['object-fit'] || 'cover');
  const [aspectRatio, setAspectRatio] = useState(s['aspect-ratio'] || 'auto');

  // 3D & Motion Inspector State
  const [motionMode, setMotionMode] = useState(
    selectedInfo.attributes['data-vf-motion'] || 'mouse-follow'
  );
  const [sensitivity, setSensitivity] = useState(
    selectedInfo.attributes['data-vf-sensitivity'] || '25'
  );
  const [scale3D, setScale3D] = useState(selectedInfo.attributes['data-vf-scale'] || '1');
  const [primary3DColor, setPrimary3DColor] = useState(
    selectedInfo.attributes['data-vf-color'] || '#7047FF'
  );
  const [accent3DColor, setAccent3DColor] = useState(
    selectedInfo.attributes['data-vf-accent'] || '#20B8CF'
  );
  const [perspectiveVal, setPerspectiveVal] = useState(s['perspective'] || '1200px');

  const tag = selectedInfo.tagName.toLowerCase();
  const isTextElement = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'span', 'text'].includes(tag);
  const isImage = tag === 'img';
  const isLinkOrButton = tag === 'a' || tag === 'button';
  const isContainer = [
    'div',
    'section',
    'header',
    'footer',
    'main',
    'article',
    'aside',
    'nav',
    'form',
  ].includes(tag);

  const is3DElement = !!(
    selectedInfo.is3D ||
    selectedInfo.attributes['data-vf-3d'] ||
    selectedInfo.attributes['data-vf-mesh'] ||
    selectedInfo.attributes['data-vf-motion'] ||
    String(selectedInfo.attributes.class || '').includes('vf-3d-') ||
    String(selectedInfo.attributes.class || '').includes('vf-cube') ||
    String(selectedInfo.attributes.class || '').includes('vf-sphere') ||
    String(selectedInfo.attributes.class || '').includes('vf-gem') ||
    String(selectedInfo.attributes.class || '').includes('vf-tilt')
  );

  const handleStyleChange = (prop: string, value: string) => {
    onUpdateStyle({ [prop]: value });
  };

  const handleAttrChange = (prop: string, value: string) => {
    onUpdateAttributes({ [prop]: value });
  };

  const renderHeader = () => (
    <div className="space-y-2">
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="flex h-7 min-w-7 px-1.5 items-center justify-center rounded-lg bg-[var(--accent)] text-white font-mono font-bold text-[10px] uppercase shrink-0">
            {tag}
          </span>
          <div className="min-w-0">
            <div className="font-bold text-xs text-[var(--text-primary)] capitalize truncate">
              {selectedInfo.name || tag}
            </div>
            <div className="text-[10px] text-[var(--text-muted)] font-mono">
              #{selectedInfo.id.slice(-6)}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {selectedInfo.hasParent && (
            <StudioIconButton
              size="sm"
              onClick={onSelectParent}
              title="Select Parent Container"
              aria-label="Select Parent Container"
            >
              <ArrowUp size={13} />
            </StudioIconButton>
          )}
          <StudioIconButton
            size="sm"
            onClick={onDuplicate}
            title="Duplicate Component"
            aria-label="Duplicate Component"
          >
            <Copy size={13} />
          </StudioIconButton>
          <StudioIconButton
            size="sm"
            tone="danger"
            onClick={onDelete}
            title="Delete Component"
            aria-label="Delete Component"
          >
            <Trash2 size={13} />
          </StudioIconButton>
        </div>
      </div>

      {(selectedInfo.reusableComponentId || onEditWithAI) && (
        <div className="flex flex-wrap items-center gap-1.5">
          {selectedInfo.reusableComponentId && onDetachReusable && (
            <StudioButton
              size="xs"
              variant="cyan"
              onClick={onDetachReusable}
              title="Detach from linked reusable component updates"
              className="flex-1"
            >
              <Unlink size={11} />
              Detach Linked
            </StudioButton>
          )}
          {onEditWithAI && (
            <StudioButton
              size="xs"
              variant="soft"
              onClick={onEditWithAI}
              title="Open In-Studio AI Editor for this element"
              className="flex-1"
            >
              <Wand2 size={11} />
              Edit with AI
            </StudioButton>
          )}
        </div>
      )}
    </div>
  );

  const renderContentSection = () => {
    if (!isTextElement && !isLinkOrButton && !isImage) return null;

    return (
      <InspectorSection title="Content & Attributes" icon={<Type size={12} />} tone="cyan">
        {(isTextElement || isLinkOrButton) && (
          <div>
            <FieldLabel>Text Content</FieldLabel>
            <StudioTextarea
              rows={2}
              value={content}
              onChange={(e) => {
                setContent(e.target.value);
                onUpdateContent(e.target.value);
              }}
              placeholder="Enter text..."
            />
          </div>
        )}

        {isLinkOrButton && (
          <div className="space-y-2.5">
            {pages.length > 0 && (
              <div>
                <FieldLabel>Quick Page Target</FieldLabel>
                <StudioSelect
                  value={pages.some((p) => (p.slug || 'index.html') === href) ? href : ''}
                  onChange={(e) => {
                    if (e.target.value) {
                      setHref(e.target.value);
                      handleAttrChange('href', e.target.value);
                    }
                  }}
                >
                  <option value="">Custom URL or #section...</option>
                  {pages.map((pg, idx) => {
                    const slugVal = pg.slug || (idx === 0 ? 'index.html' : `${pg.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.html`);
                    return (
                      <option key={pg.id} value={slugVal}>
                        Page: {pg.name} ({slugVal})
                      </option>
                    );
                  })}
                </StudioSelect>
              </div>
            )}
            <div>
              <FieldLabel>
                <LinkIcon size={11} /> Link URL (href)
              </FieldLabel>
              <StudioInput
                type="text"
                value={href}
                onChange={(e) => {
                  setHref(e.target.value);
                  handleAttrChange('href', e.target.value);
                }}
                placeholder="https://example.com, about.html or #section"
              />
            </div>
            <div>
              <FieldLabel>Target Window</FieldLabel>
              <StudioSelect
                value={target}
                onChange={(e) => {
                  setTarget(e.target.value);
                  handleAttrChange('target', e.target.value);
                }}
              >
                <option value="_self">Same tab (_self)</option>
                <option value="_blank">New tab (_blank)</option>
              </StudioSelect>
            </div>
          </div>
        )}

        {isImage && (
          <div className="space-y-2.5">
            <div>
              <FieldLabel>
                <ImageIcon size={11} /> Image Source URL
              </FieldLabel>
              <StudioInput
                type="text"
                value={src}
                onChange={(e) => {
                  setSrc(e.target.value);
                  handleAttrChange('src', e.target.value);
                }}
                placeholder="https://images.unsplash.com/..."
              />
            </div>
            <div>
              <FieldLabel>Alt Text (Accessibility)</FieldLabel>
              <StudioInput
                type="text"
                value={alt}
                onChange={(e) => {
                  setAlt(e.target.value);
                  handleAttrChange('alt', e.target.value);
                }}
                placeholder="Describe image..."
              />
            </div>
          </div>
        )}
      </InspectorSection>
    );
  };

  const renderTypographySection = () => {
    if (!isTextElement && !isLinkOrButton) return null;

    return (
      <InspectorSection title="Typography" icon={<Type size={12} />} tone="violet">
        <div>
          <FieldLabel>Font Family</FieldLabel>
          <StudioSelect
            value={fontFamily}
            onChange={(e) => {
              setFontFamily(e.target.value);
              handleStyleChange('font-family', e.target.value);
            }}
          >
            <option value="Inter, sans-serif">Inter</option>
            <option value="Montserrat, sans-serif">Montserrat</option>
            <option value="Roboto, sans-serif">Roboto</option>
            <option value="'Playfair Display', Georgia, serif">Playfair Display (Serif)</option>
            <option value="system-ui, sans-serif">System Sans-Serif</option>
            <option value="monospace">Monospace</option>
          </StudioSelect>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <FieldLabel>Size</FieldLabel>
            <StudioInput
              mono
              type="text"
              value={fontSize}
              onChange={(e) => {
                setFontSize(e.target.value);
                handleStyleChange('font-size', e.target.value);
              }}
              placeholder="16px"
            />
          </div>

          <div>
            <FieldLabel>Weight</FieldLabel>
            <StudioSelect
              value={fontWeight}
              onChange={(e) => {
                setFontWeight(e.target.value);
                handleStyleChange('font-weight', e.target.value);
              }}
            >
              <option value="300">300 Light</option>
              <option value="400">400 Regular</option>
              <option value="500">500 Medium</option>
              <option value="600">600 Semi-Bold</option>
              <option value="700">700 Bold</option>
              <option value="800">800 Extra Bold</option>
            </StudioSelect>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <FieldLabel>Text Color</FieldLabel>
            <StudioColorField
              value={textColor}
              fallbackColor="#18181B"
              onChange={(val) => {
                setTextColor(val);
                handleStyleChange('color', val);
              }}
            />
          </div>

          <div>
            <FieldLabel>Line Height</FieldLabel>
            <StudioInput
              mono
              type="text"
              value={lineHeight}
              onChange={(e) => {
                setLineHeight(e.target.value);
                handleStyleChange('line-height', e.target.value);
              }}
              placeholder="1.5"
            />
          </div>
        </div>

        <div>
          <FieldLabel>Alignment</FieldLabel>
          <div className="flex rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-0.5 gap-0.5">
            {[
              { id: 'left', label: 'Align left', icon: AlignLeft },
              { id: 'center', label: 'Align center', icon: AlignCenter },
              { id: 'right', label: 'Align right', icon: AlignRight },
              { id: 'justify', label: 'Justify text', icon: AlignJustify },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                aria-label={label}
                onClick={() => {
                  setTextAlign(id);
                  handleStyleChange('text-align', id);
                }}
                className={`flex-1 flex items-center justify-center py-1.5 rounded-md transition-all cursor-pointer ${
                  textAlign === id
                    ? 'bg-[var(--surface)] text-[var(--accent)] shadow-2xs border border-[var(--border)] font-bold'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon size={13} />
              </button>
            ))}
          </div>
        </div>
      </InspectorSection>
    );
  };

  const renderLayoutSection = () => {
    if (!isContainer) return null;

    return (
      <InspectorSection title="Layout & Flexbox" icon={<Layout size={12} />} tone="lime">
        <div className="grid grid-cols-2 gap-2">
          <div>
            <FieldLabel>Display</FieldLabel>
            <StudioSelect
              value={display}
              onChange={(e) => {
                setDisplay(e.target.value);
                handleStyleChange('display', e.target.value);
              }}
            >
              <option value="block">Block</option>
              <option value="flex">Flexbox</option>
              <option value="grid">Grid</option>
              <option value="inline-block">Inline Block</option>
            </StudioSelect>
          </div>

          <div>
            <FieldLabel>Direction</FieldLabel>
            <StudioSelect
              value={flexDirection}
              disabled={display !== 'flex'}
              onChange={(e) => {
                setFlexDirection(e.target.value);
                handleStyleChange('flex-direction', e.target.value);
              }}
            >
              <option value="row">Row</option>
              <option value="column">Column</option>
            </StudioSelect>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <FieldLabel>Justify</FieldLabel>
            <StudioSelect
              value={justifyContent}
              disabled={display !== 'flex'}
              onChange={(e) => {
                setJustifyContent(e.target.value);
                handleStyleChange('justify-content', e.target.value);
              }}
            >
              <option value="flex-start">Start</option>
              <option value="center">Center</option>
              <option value="flex-end">End</option>
              <option value="space-between">Space Between</option>
              <option value="space-around">Space Around</option>
            </StudioSelect>
          </div>

          <div>
            <FieldLabel>Align</FieldLabel>
            <StudioSelect
              value={alignItems}
              disabled={display !== 'flex'}
              onChange={(e) => {
                setAlignItems(e.target.value);
                handleStyleChange('align-items', e.target.value);
              }}
            >
              <option value="stretch">Stretch</option>
              <option value="center">Center</option>
              <option value="flex-start">Start</option>
              <option value="flex-end">End</option>
            </StudioSelect>
          </div>
        </div>

        <div>
          <FieldLabel hint="px / rem">Gap</FieldLabel>
          <StudioInput
            mono
            type="text"
            value={gap}
            onChange={(e) => {
              setGap(e.target.value);
              handleStyleChange('gap', e.target.value);
            }}
            placeholder="16px"
          />
        </div>
      </InspectorSection>
    );
  };

  const renderDimensionsSection = () => (
    <InspectorSection title="Dimensions & Sizing" icon={<Maximize2 size={12} />} tone="amber">
      <div className="grid grid-cols-2 gap-2">
        <div>
          <FieldLabel>Width</FieldLabel>
          <StudioInput
            mono
            type="text"
            value={width}
            onChange={(e) => {
              setWidth(e.target.value);
              handleStyleChange('width', e.target.value);
            }}
            placeholder="auto / 100%"
          />
          <div className="flex flex-wrap gap-1 mt-1.5">
            {['auto', '100%', 'fit-content'].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setWidth(preset);
                  handleStyleChange('width', preset);
                }}
                className="rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-1.5 py-0.5 text-[9.5px] font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors cursor-pointer"
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        <div>
          <FieldLabel>Height</FieldLabel>
          <StudioInput
            mono
            type="text"
            value={height}
            onChange={(e) => {
              setHeight(e.target.value);
              handleStyleChange('height', e.target.value);
            }}
            placeholder="auto / 240px"
          />
          <div className="flex flex-wrap gap-1 mt-1.5">
            {['auto', '100%'].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setHeight(preset);
                  handleStyleChange('height', preset);
                }}
                className="rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-1.5 py-0.5 text-[9.5px] font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors cursor-pointer"
              >
                {preset}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div>
        <FieldLabel>Max Width</FieldLabel>
        <StudioInput
          mono
          type="text"
          value={maxWidth}
          onChange={(e) => {
            setMaxWidth(e.target.value);
            handleStyleChange('max-width', e.target.value);
          }}
          placeholder="none / 1200px"
        />
      </div>

      {isImage && (
        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[var(--border)]">
          <div>
            <FieldLabel>Object Fit</FieldLabel>
            <StudioSelect
              value={objectFit}
              onChange={(e) => {
                setObjectFit(e.target.value);
                handleStyleChange('object-fit', e.target.value);
              }}
            >
              <option value="cover">Cover</option>
              <option value="contain">Contain</option>
              <option value="fill">Fill</option>
              <option value="none">None</option>
            </StudioSelect>
          </div>

          <div>
            <FieldLabel>Aspect Ratio</FieldLabel>
            <StudioSelect
              value={aspectRatio}
              onChange={(e) => {
                setAspectRatio(e.target.value);
                handleStyleChange('aspect-ratio', e.target.value);
              }}
            >
              <option value="auto">Auto</option>
              <option value="16 / 9">16:9 Landscape</option>
              <option value="4 / 3">4:3 Standard</option>
              <option value="1 / 1">1:1 Square</option>
              <option value="9 / 16">9:16 Portrait</option>
            </StudioSelect>
          </div>
        </div>
      )}
    </InspectorSection>
  );

  const renderAppearanceSection = () => (
    <InspectorSection title="Appearance & Borders" icon={<Palette size={12} />} tone="coral">
      <div className="grid grid-cols-2 gap-2">
        <div>
          <FieldLabel>Background</FieldLabel>
          <StudioColorField
            value={bgColor}
            fallbackColor="#FFFFFF"
            placeholder="transparent"
            onChange={(val) => {
              setBgColor(val);
              handleStyleChange('background-color', val);
            }}
          />
        </div>

        <div>
          <FieldLabel hint={`${opacity}%`}>Opacity</FieldLabel>
          <div className="flex h-8 items-center rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] px-2">
            <input
              type="range"
              min="0"
              max="100"
              value={opacity}
              onChange={(e) => {
                setOpacity(e.target.value);
                handleStyleChange('opacity', String(Number(e.target.value) / 100));
              }}
              className="w-full accent-[var(--accent)] cursor-pointer"
            />
          </div>
        </div>
      </div>

      {/* Spacing */}
      <div className="grid grid-cols-2 gap-2">
        <div>
          <FieldLabel>
            <Box size={11} /> Padding
          </FieldLabel>
          <StudioInput
            mono
            type="text"
            value={padding}
            onChange={(e) => {
              setPadding(e.target.value);
              handleStyleChange('padding', e.target.value);
            }}
            placeholder="16px or 8px 16px"
          />
        </div>

        <div>
          <FieldLabel>
            <Square size={11} /> Margin
          </FieldLabel>
          <StudioInput
            mono
            type="text"
            value={margin}
            onChange={(e) => {
              setMargin(e.target.value);
              handleStyleChange('margin', e.target.value);
            }}
            placeholder="0px or 0 auto"
          />
        </div>
      </div>

      {/* Border & Radius */}
      <div className="grid grid-cols-2 gap-2">
        <div>
          <FieldLabel>Radius</FieldLabel>
          <StudioInput
            mono
            type="text"
            value={borderRadius}
            onChange={(e) => {
              setBorderRadius(e.target.value);
              handleStyleChange('border-radius', e.target.value);
            }}
            placeholder="8px or 999px"
          />
        </div>

        <div>
          <FieldLabel>Border Width</FieldLabel>
          <StudioInput
            mono
            type="text"
            value={borderWidth}
            onChange={(e) => {
              setBorderWidth(e.target.value);
              handleStyleChange('border-width', e.target.value);
            }}
            placeholder="1px"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <FieldLabel>Border Color</FieldLabel>
          <StudioColorField
            value={borderColor}
            fallbackColor="#DFE1EB"
            onChange={(val) => {
              setBorderColor(val);
              handleStyleChange('border-color', val);
            }}
          />
        </div>

        <div>
          <FieldLabel>Border Style</FieldLabel>
          <StudioSelect
            value={borderStyle}
            onChange={(e) => {
              setBorderStyle(e.target.value);
              handleStyleChange('border-style', e.target.value);
            }}
          >
            <option value="none">None</option>
            <option value="solid">Solid</option>
            <option value="dashed">Dashed</option>
            <option value="dotted">Dotted</option>
          </StudioSelect>
        </div>
      </div>

      <div>
        <FieldLabel>
          <span className="inline-flex items-center gap-1">
            <Sparkles size={11} className="text-[var(--accent)]" /> Elevation &amp; Shadow
          </span>
        </FieldLabel>
        <StudioSelect
          value={boxShadow}
          onChange={(e) => {
            setBoxShadow(e.target.value);
            handleStyleChange('box-shadow', e.target.value);
          }}
        >
          {SHADOW_PRESETS.map((p) => (
            <option key={p.value} value={p.value}>
              {p.label}
            </option>
          ))}
        </StudioSelect>
      </div>
    </InspectorSection>
  );

  const render3DSection = () => {
    if (!is3DElement && !isContainer) return null;

    return (
      <InspectorSection
        title="3D & Motion"
        icon={<Box size={12} />}
        tone="cyan"
        highlighted={is3DElement}
        defaultOpen={is3DElement}
        badge={
          <StatusBadge tone="cyan">{selectedInfo.threeDType || '3D FX'}</StatusBadge>
        }
      >
        <div>
          <FieldLabel>Motion &amp; Kinetic Behavior</FieldLabel>
          <StudioSelect
            value={motionMode}
            onChange={(e) => {
              const val = e.target.value;
              setMotionMode(val);
              handleAttrChange('data-vf-motion', val);

              const curClass = selectedInfo.attributes.class || '';
              const cleanedClass = curClass
                .replace(/\bvf-motion-[a-z0-9-]+\b/g, '')
                .trim();
              const motionClass =
                val === 'float'
                  ? 'vf-motion-float'
                  : val === 'spin'
                  ? 'vf-motion-spin'
                  : val === 'pulse'
                  ? 'vf-motion-pulse'
                  : '';
              const newClass = `${cleanedClass} ${motionClass}`.trim();
              if (newClass !== curClass) {
                handleAttrChange('class', newClass);
              }
            }}
          >
            <option value="mouse-follow">Interactive Mouse Tracking</option>
            <option value="float">Gentle Floating Bob</option>
            <option value="spin">Continuous 360° Spin</option>
            <option value="scroll-trigger">Scroll-Triggered Spin</option>
            <option value="pulse">Cyber Neon Pulse</option>
            <option value="none">Static (No Animation)</option>
          </StudioSelect>
        </div>

        {motionMode === 'mouse-follow' && (
          <div>
            <FieldLabel hint={sensitivity}>Mouse Sensitivity</FieldLabel>
            <input
              type="range"
              min="10"
              max="60"
              value={sensitivity}
              onChange={(e) => {
                setSensitivity(e.target.value);
                handleAttrChange('data-vf-sensitivity', e.target.value);
              }}
              className="w-full accent-[var(--accent)] cursor-pointer"
            />
          </div>
        )}

        <div>
          <FieldLabel hint={`${scale3D}x`}>3D Object Scale</FieldLabel>
          <input
            type="range"
            min="0.5"
            max="2.5"
            step="0.1"
            value={scale3D}
            onChange={(e) => {
              setScale3D(e.target.value);
              handleAttrChange('data-vf-scale', e.target.value);
              handleStyleChange('transform', `scale(${e.target.value})`);
            }}
            className="w-full accent-[var(--accent)] cursor-pointer"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <FieldLabel>Primary Color</FieldLabel>
            <StudioColorField
              value={primary3DColor}
              fallbackColor="#7047FF"
              onChange={(val) => {
                setPrimary3DColor(val);
                handleAttrChange('data-vf-color', val);
              }}
            />
          </div>

          <div>
            <FieldLabel>Accent / Glow</FieldLabel>
            <StudioColorField
              value={accent3DColor}
              fallbackColor="#20B8CF"
              onChange={(val) => {
                setAccent3DColor(val);
                handleAttrChange('data-vf-accent', val);
              }}
            />
          </div>
        </div>

        <div>
          <FieldLabel>Camera Perspective</FieldLabel>
          <div className="grid grid-cols-3 gap-1">
            {['800px', '1200px', '1800px'].map((depth) => (
              <button
                key={depth}
                type="button"
                onClick={() => {
                  setPerspectiveVal(depth);
                  handleStyleChange('perspective', depth);
                }}
                className={`py-1.5 rounded-lg text-[10px] font-semibold transition-all cursor-pointer border ${
                  perspectiveVal === depth
                    ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                    : 'bg-[var(--surface-raised)] text-[var(--text-secondary)] border-[var(--border)] hover:border-[var(--accent)]'
                }`}
              >
                {depth}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-[var(--border)] pt-2 text-[10px] font-medium text-[var(--text-muted)]">
          <span>Live 60 FPS Preview</span>
          <span>Offline Ready</span>
        </div>
      </InspectorSection>
    );
  };

  return (
    <div className="sidebar-scroll flex-1 overflow-y-auto p-3 space-y-3 bg-[var(--surface)] text-xs text-[var(--text-primary)]">
      {renderHeader()}

      {is3DElement && render3DSection()}

      {isTextElement && (
        <>
          {renderTypographySection()}
          {renderContentSection()}
          {renderDimensionsSection()}
          {renderAppearanceSection()}
        </>
      )}

      {isContainer && (
        <>
          {!is3DElement && render3DSection()}
          {renderLayoutSection()}
          {renderDimensionsSection()}
          {renderAppearanceSection()}
          {renderContentSection()}
        </>
      )}

      {isImage && (
        <>
          {renderContentSection()}
          {renderDimensionsSection()}
          {renderAppearanceSection()}
        </>
      )}

      {isLinkOrButton && (
        <>
          {renderContentSection()}
          {renderTypographySection()}
          {renderDimensionsSection()}
          {renderAppearanceSection()}
        </>
      )}

      {!isTextElement && !isContainer && !isImage && !isLinkOrButton && (
        <>
          {!is3DElement && render3DSection()}
          {renderContentSection()}
          {renderDimensionsSection()}
          {renderAppearanceSection()}
        </>
      )}
    </div>
  );
}
