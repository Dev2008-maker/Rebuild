import { useState } from 'react';
import {
  Search,
  ChevronLeft,
  Star,
  ShoppingBag,
  Sparkles,
  Calendar,
  Bell,
  Play,
  Mail,
} from 'lucide-react';
import type { VFElement } from '../types/componentModel';

interface RenderOptions {
  isInteractive?: boolean;
  onButtonClick?: (label: string) => void;
  onNavigate?: (screenId: string) => void;
  onGoBack?: () => void;
  onFormSubmit?: (message: string) => void;
}

export function RenderMobileElement({
  element,
  options: userOptions = {},
  onNavigate,
}: {
  element: VFElement;
  options?: RenderOptions;
  onNavigate?: (screenId: string) => void;
}) {
  const options: RenderOptions = {
    ...userOptions,
    onNavigate: onNavigate || userOptions.onNavigate,
  };
  const { type, properties, styles, children } = element;

  const handleButtonAction = (e: React.MouseEvent) => {
    if (!options.isInteractive) return;
    e.stopPropagation();
    if (properties.action?.type === 'back' && options.onGoBack) {
      options.onGoBack();
    } else if (properties.action?.type === 'submit') {
      const msg = properties.action.submitMessage || 'Form submitted successfully!';
      if (options.onFormSubmit) options.onFormSubmit(msg);
      else alert(msg);
    } else if (properties.action?.type === 'navigate' && properties.action.targetScreenId && options.onNavigate) {
      options.onNavigate(properties.action.targetScreenId);
    } else if (properties.action?.type === 'alert') {
      alert(properties.action.alertMessage || properties.label || 'Action pressed');
    } else if (properties.action?.type === 'link' && properties.action.url) {
      window.open(properties.action.url, '_blank');
    } else if (type === 'BackButton' && options.onGoBack) {
      options.onGoBack();
    } else if (options.onButtonClick) {
      options.onButtonClick(properties.label || 'Button');
    }
  };

  switch (type) {
    // ─── NAVIGATION ─────────────────────────────────────────────────────────
    case 'Navigation':
      return (
        <div
          style={{
            backgroundColor: styles.backgroundColor || '#FFFFFF',
            padding: styles.padding || '12px 16px',
            borderBottom: styles.borderBottom || `1px solid ${styles.borderColor || '#E4E4E7'}`,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            color: styles.color || '#18181B',
          }}
        >
          <span className="font-bold text-sm tracking-tight">
            {properties.label || 'App Header'}
          </span>
          <div className="flex items-center gap-3">
            {properties.navItems && properties.navItems.length > 0 ? (
              properties.navItems.map((item, i) => (
                <span
                  key={i}
                  onClick={(e) => {
                    if (options.isInteractive && item.targetScreenId && options.onNavigate) {
                      e.stopPropagation();
                      options.onNavigate(item.targetScreenId);
                    }
                  }}
                  className="text-xs font-medium opacity-75 hover:opacity-100 transition-opacity cursor-pointer"
                >
                  {item.label}
                </span>
              ))
            ) : (
              <span className="text-xs opacity-50">Menu</span>
            )}
          </div>
        </div>
      );

    case 'TopBar':
      return (
        <div
          style={{
            backgroundColor: styles.backgroundColor || '#FFFFFF',
            padding: styles.padding || '14px 16px',
            borderBottom: `1px solid ${styles.borderColor || '#E4E4E7'}`,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            color: styles.color || '#18181B',
          }}
        >
          <div className="flex flex-col">
            <span className="font-bold text-sm leading-tight">{properties.label || 'Screen Title'}</span>
            {properties.subtitle && (
              <span className="text-[10px] text-zinc-400 mt-0.5">{properties.subtitle}</span>
            )}
          </div>
          <div className="flex items-center gap-2 text-zinc-400">
            <span className="text-xl">☰</span>
          </div>
        </div>
      );

    case 'BackButton':
      return (
        <button
          type="button"
          onClick={handleButtonAction}
          style={{
            margin: styles.margin || '8px 16px',
            color: styles.color || '#6D28D9',
            fontSize: styles.fontSize || '14px',
            fontWeight: styles.fontWeight || '600',
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            background: 'none',
            border: 'none',
            cursor: options.isInteractive ? 'pointer' : 'default',
            padding: '4px 0',
          }}
        >
          <ChevronLeft size={16} />
          {properties.label || 'Back'}
        </button>
      );

    case 'BottomNav':
      return (
        <div
          style={{
            backgroundColor: styles.backgroundColor || '#FFFFFF',
            borderTop: `1px solid ${styles.borderColor || '#E4E4E7'}`,
            padding: styles.padding || '10px 16px',
            margin: styles.margin || '16px 0 0 0',
            display: 'flex',
            justifyContent: 'space-around',
            alignItems: 'center',
          }}
        >
          {properties.navItems && properties.navItems.length > 0 ? (
            properties.navItems.map((item, i) => (
              <div
                key={i}
                onClick={(e) => {
                  if (options.isInteractive && item.targetScreenId && options.onNavigate) {
                    e.stopPropagation();
                    options.onNavigate(item.targetScreenId);
                  }
                }}
                className={`flex flex-col items-center gap-1 cursor-pointer transition-colors ${
                  i === 0 ? 'text-[#6D28D9] font-semibold' : 'text-[#71717A] hover:text-[#18181B]'
                }`}
              >
                <div className={`h-2 w-2 rounded-full ${i === 0 ? 'bg-[#6D28D9]' : 'bg-[#D4D4D8]'}`} />
                <span className="text-[11px]">{item.label}</span>
              </div>
            ))
          ) : (
            <div className="text-xs text-[#71717A]">Bottom Navigation</div>
          )}
        </div>
      );

    case 'TabBar':
      return (
        <div
          style={{
            backgroundColor: styles.backgroundColor || '#FFFFFF',
            borderBottom: `1px solid ${styles.borderColor || '#E4E4E7'}`,
            display: 'flex',
            padding: '0 16px',
            overflowX: 'auto',
          }}
        >
          {properties.navItems && properties.navItems.length > 0 ? (
            properties.navItems.map((item, i) => {
              const isActive = properties.selected === item.label || (i === 0 && !properties.selected);
              return (
                <div
                  key={i}
                  onClick={(e) => {
                    if (options.isInteractive && item.targetScreenId && options.onNavigate) {
                      e.stopPropagation();
                      options.onNavigate(item.targetScreenId);
                    }
                  }}
                  className="flex flex-col items-center px-4 py-2.5 cursor-pointer"
                  style={{ borderBottom: isActive ? '2px solid #6D28D9' : '2px solid transparent' }}
                >
                  <span
                    className="text-xs font-semibold whitespace-nowrap"
                    style={{ color: isActive ? '#6D28D9' : '#71717A' }}
                  >
                    {item.label}
                  </span>
                </div>
              );
            })
          ) : (
            <div className="py-2 text-xs text-zinc-400 px-4">Tab bar</div>
          )}
        </div>
      );

    // ─── TEXT ────────────────────────────────────────────────────────────────
    case 'Heading':
      return (
        <div
          style={{
            fontSize: styles.fontSize || (properties.level === 2 ? '20px' : properties.level === 3 ? '17px' : '24px'),
            fontWeight: styles.fontWeight || '800',
            color: styles.color || '#18181B',
            textAlign: styles.textAlign || 'left',
            margin: styles.margin || '16px 16px 4px 16px',
            letterSpacing: styles.letterSpacing || '-0.5px',
            lineHeight: styles.lineHeight || '1.2',
          }}
        >
          {properties.content || 'Screen Title'}
        </div>
      );

    case 'Text':
      return (
        <div
          style={{
            fontSize: styles.fontSize || '14px',
            fontWeight: styles.fontWeight || '400',
            color: styles.color || '#52525B',
            textAlign: styles.textAlign || 'left',
            margin: styles.margin || '0 16px 12px 16px',
            lineHeight: styles.lineHeight || '1.6',
            padding: styles.padding || '0',
          }}
        >
          {properties.content || 'Text content'}
        </div>
      );

    case 'Badge':
      return (
        <div
          style={{
            backgroundColor: styles.backgroundColor || '#FAF5FF',
            color: styles.color || '#6D28D9',
            borderRadius: styles.borderRadius || '999px',
            padding: styles.padding || '4px 12px',
            fontSize: styles.fontSize || '11px',
            fontWeight: styles.fontWeight || '700',
            display: 'inline-block',
            margin: styles.margin || '0 16px 8px 16px',
            letterSpacing: '0.3px',
            border: styles.borderColor ? `1px solid ${styles.borderColor}` : '1px solid #EDE9FE',
          }}
        >
          {properties.label || properties.badge || 'Badge'}
        </div>
      );

    case 'Avatar':
      return (
        <div
          style={{
            margin: styles.margin || '12px 16px',
            backgroundColor: styles.backgroundColor || '#FAF5FF',
            borderRadius: styles.borderRadius || '12px',
            padding: styles.padding || '12px 14px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          {/* Avatar Circle */}
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '50%',
              backgroundColor: '#6D28D9',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#FFFFFF',
              fontWeight: '700',
              fontSize: '16px',
              flexShrink: 0,
              overflow: 'hidden',
            }}
          >
            {properties.src ? (
              <img
                src={properties.src}
                alt={properties.alt || ''}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : (
              (properties.label?.charAt(0) || 'U').toUpperCase()
            )}
          </div>
          <div>
            <div style={{ fontSize: '14px', fontWeight: '600', color: styles.color || '#18181B' }}>
              {properties.label || 'User Name'}
            </div>
            {properties.subtitle && (
              <div style={{ fontSize: '12px', color: '#71717A', marginTop: '2px' }}>
                {properties.subtitle}
              </div>
            )}
          </div>
        </div>
      );

    // ─── LAYOUT ──────────────────────────────────────────────────────────────
    case 'Button':
      return (
        <div style={{ margin: styles.margin || '0 16px 12px 16px' }}>
          <button
            type="button"
            onClick={handleButtonAction}
            style={{
              backgroundColor: styles.backgroundColor || '#6D28D9',
              color: styles.color || '#FFFFFF',
              borderRadius: styles.borderRadius || '10px',
              padding: styles.padding || '13px 16px',
              fontSize: styles.fontSize || '14px',
              fontWeight: styles.fontWeight || '600',
              textAlign: styles.textAlign || 'center',
              width: styles.width || '100%',
              display: 'block',
              cursor: options.isInteractive ? 'pointer' : 'default',
              border: styles.borderColor ? `${styles.borderWidth || '1px'} solid ${styles.borderColor}` : 'none',
              opacity: options.isInteractive ? 1 : 0.95,
            }}
          >
            {properties.label || 'Button'}
          </button>
        </div>
      );

    case 'Container':
      return (
        <div
          style={{
            backgroundColor: styles.backgroundColor || '#F4F4F5',
            borderColor: styles.borderColor || '#E4E4E7',
            borderWidth: styles.borderWidth || '1px',
            borderStyle: 'solid',
            borderRadius: styles.borderRadius || '12px',
            padding: styles.padding || '16px',
            margin: styles.margin || '0 16px 16px 16px',
            minHeight: styles.minHeight || '60px',
            display: 'flex',
            flexDirection: 'column',
            gap: styles.gap || '8px',
          }}
        >
          {children && children.length > 0 ? (
            children.map((child) => (
              <RenderMobileElement key={child.id} element={child} options={options} />
            ))
          ) : (
            <div className="text-xs text-[#71717A] leading-relaxed">
              {properties.content || 'Container area'}
            </div>
          )}
        </div>
      );

    case 'Card':
      return (
        <div
          style={{
            backgroundColor: styles.backgroundColor || '#FFFFFF',
            borderColor: styles.borderColor || '#E4E4E7',
            borderWidth: styles.borderWidth || '1px',
            borderStyle: 'solid',
            borderRadius: styles.borderRadius || '14px',
            padding: styles.padding || '16px',
            margin: styles.margin || '0 16px 16px 16px',
            display: 'flex',
            flexDirection: 'column',
            gap: styles.gap || '6px',
          }}
        >
          {properties.title && (
            <h4 className="text-sm font-semibold" style={{ color: styles.color || '#18181B' }}>
              {properties.title}
            </h4>
          )}
          {properties.description && (
            <p className="text-xs text-[#71717A] leading-relaxed">{properties.description}</p>
          )}
          {children && children.length > 0 && (
            <div className="mt-2 space-y-2">
              {children.map((child) => (
                <RenderMobileElement key={child.id} element={child} options={options} />
              ))}
            </div>
          )}
        </div>
      );

    case 'ProductCard':
      return (
        <div
          style={{
            backgroundColor: styles.backgroundColor || '#FFFFFF',
            borderColor: styles.borderColor || '#E4E4E7',
            borderWidth: styles.borderWidth || '1px',
            borderStyle: 'solid',
            borderRadius: styles.borderRadius || '14px',
            margin: styles.margin || '0 16px 16px 16px',
            overflow: 'hidden',
          }}
        >
          {/* Product Image */}
          <div
            style={{
              width: '100%',
              height: '160px',
              backgroundColor: '#F4F4F5',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
            }}
          >
            {properties.src ? (
              <img
                src={properties.src}
                alt={properties.title || 'Product'}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : (
              <ShoppingBag size={32} className="text-zinc-300" />
            )}
          </div>

          {/* Product Info */}
          <div style={{ padding: '12px 14px' }}>
            <div style={{ fontSize: '14px', fontWeight: '700', color: '#18181B', marginBottom: '4px' }}>
              {properties.title || 'Product Name'}
            </div>
            {properties.description && (
              <div style={{ fontSize: '12px', color: '#71717A', marginBottom: '8px', lineHeight: '1.4' }}>
                {properties.description}
              </div>
            )}

            {/* Rating */}
            {properties.rating !== undefined && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '8px' }}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    size={11}
                    fill={(properties.rating ?? 0) >= star ? '#F59E0B' : 'transparent'}
                    color={(properties.rating ?? 0) >= star ? '#F59E0B' : '#D4D4D8'}
                  />
                ))}
                <span style={{ fontSize: '11px', color: '#71717A', marginLeft: '2px' }}>
                  {properties.rating}
                </span>
              </div>
            )}

            {/* Price */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
                <span style={{ fontSize: '16px', fontWeight: '800', color: '#6D28D9' }}>
                  {properties.price || '$0.00'}
                </span>
                {properties.originalPrice && (
                  <span style={{ fontSize: '12px', color: '#A1A1AA', textDecoration: 'line-through' }}>
                    {properties.originalPrice}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={handleButtonAction}
                style={{
                  backgroundColor: '#6D28D9',
                  color: '#FFFFFF',
                  borderRadius: '8px',
                  padding: '7px 14px',
                  fontSize: '12px',
                  fontWeight: '600',
                  border: 'none',
                  cursor: options.isInteractive ? 'pointer' : 'default',
                }}
              >
                Add
              </button>
            </div>
          </div>
        </div>
      );

    // ─── FORMS ───────────────────────────────────────────────────────────────
    case 'Input':
      return (
        <div style={{ margin: styles.margin || '0 16px 12px 16px' }}>
          {properties.label && (
            <label
              style={{
                display: 'block',
                fontSize: '11px',
                fontWeight: '600',
                color: '#52525B',
                marginBottom: '5px',
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
              }}
            >
              {properties.label}
            </label>
          )}
          <input
            type="text"
            readOnly={!options.isInteractive}
            placeholder={properties.placeholder || 'Enter value...'}
            style={{
              backgroundColor: styles.backgroundColor || '#FFFFFF',
              borderColor: styles.borderColor || '#E4E4E7',
              borderWidth: styles.borderWidth || '1px',
              borderStyle: 'solid',
              borderRadius: styles.borderRadius || '10px',
              padding: styles.padding || '11px 14px',
              fontSize: styles.fontSize || '13px',
              color: styles.color || '#18181B',
              width: '100%',
              outline: 'none',
              boxSizing: 'border-box',
            }}
          />
        </div>
      );

    case 'PasswordInput':
      return (
        <div style={{ margin: styles.margin || '0 16px 12px 16px' }}>
          {properties.label && (
            <label
              style={{
                display: 'block',
                fontSize: '11px',
                fontWeight: '600',
                color: '#52525B',
                marginBottom: '5px',
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
              }}
            >
              {properties.label}
            </label>
          )}
          <input
            type="password"
            readOnly={!options.isInteractive}
            placeholder={properties.placeholder || '••••••••'}
            style={{
              backgroundColor: styles.backgroundColor || '#FFFFFF',
              borderColor: styles.borderColor || '#E4E4E7',
              borderWidth: styles.borderWidth || '1px',
              borderStyle: 'solid',
              borderRadius: styles.borderRadius || '10px',
              padding: styles.padding || '11px 14px',
              fontSize: styles.fontSize || '13px',
              color: styles.color || '#18181B',
              width: '100%',
              outline: 'none',
              boxSizing: 'border-box',
            }}
          />
        </div>
      );

    case 'Checkbox':
      return (
        <CheckboxElement element={element} options={options} />
      );

    case 'Switch':
      return (
        <SwitchElement element={element} options={options} />
      );

    case 'SelectInput':
      return (
        <div style={{ margin: styles.margin || '0 16px 12px 16px' }}>
          {properties.label && (
            <label
              style={{
                display: 'block',
                fontSize: '11px',
                fontWeight: '600',
                color: '#52525B',
                marginBottom: '5px',
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
              }}
            >
              {properties.label}
            </label>
          )}
          <select
            disabled={!options.isInteractive}
            defaultValue={properties.selected || ''}
            style={{
              backgroundColor: styles.backgroundColor || '#FFFFFF',
              borderColor: styles.borderColor || '#E4E4E7',
              borderWidth: styles.borderWidth || '1px',
              borderStyle: 'solid',
              borderRadius: styles.borderRadius || '10px',
              padding: styles.padding || '11px 14px',
              fontSize: styles.fontSize || '13px',
              color: styles.color || '#18181B',
              width: '100%',
              outline: 'none',
              appearance: 'auto',
            }}
          >
            <option value="" disabled>{properties.placeholder || 'Select...'}</option>
            {(properties.options || []).map((opt, i) => (
              <option key={i} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>
      );

    // ─── APP ELEMENTS ─────────────────────────────────────────────────────────
    case 'Image':
      return (
        <div style={{ margin: styles.margin || '0 16px 16px 16px' }}>
          {properties.src ? (
            <img
              src={properties.src}
              alt={properties.alt || 'Image'}
              style={{
                width: '100%',
                height: styles.height || '180px',
                objectFit: 'cover',
                borderRadius: styles.borderRadius || '12px',
                display: 'block',
              }}
            />
          ) : (
            <div
              style={{
                width: '100%',
                height: styles.height || '180px',
                borderRadius: styles.borderRadius || '12px',
                backgroundColor: '#F4F4F5',
                border: '2px dashed #E4E4E7',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#A1A1AA',
              }}
            >
              <span style={{ fontSize: '28px' }}>🖼️</span>
              <span style={{ fontSize: '11px', marginTop: '8px', fontWeight: '500' }}>
                {properties.alt || 'No image set'}
              </span>
              <span style={{ fontSize: '10px', color: '#D4D4D8', marginTop: '3px' }}>
                Set URL in properties panel
              </span>
            </div>
          )}
        </div>
      );

    case 'List':
      return (
        <div
          style={{
            backgroundColor: styles.backgroundColor || '#FFFFFF',
            borderColor: styles.borderColor || '#E4E4E7',
            borderWidth: styles.borderWidth || '1px',
            borderStyle: 'solid',
            borderRadius: styles.borderRadius || '12px',
            padding: styles.padding || '4px 16px',
            margin: styles.margin || '0 16px 16px 16px',
          }}
        >
          {properties.listItems && properties.listItems.length > 0 ? (
            properties.listItems.map((item, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between py-2.5 text-xs text-[#18181B] border-b border-[#F4F4F5] last:border-0"
              >
                <span>{item}</span>
                <span className="text-[#A1A1AA] text-xs font-semibold">›</span>
              </div>
            ))
          ) : (
            <div className="py-2 text-xs text-[#71717A]">No list items</div>
          )}
        </div>
      );

    case 'SearchBar':
      return (
        <div
          style={{
            margin: styles.margin || '8px 16px 12px 16px',
            backgroundColor: styles.backgroundColor || '#F4F4F5',
            borderRadius: styles.borderRadius || '12px',
            padding: styles.padding || '10px 14px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            color: '#A1A1AA',
          }}
        >
          <Search size={14} color="#A1A1AA" />
          <span
            style={{
              fontSize: styles.fontSize || '13px',
              color: '#A1A1AA',
            }}
          >
            {properties.placeholder || 'Search...'}
          </span>
        </div>
      );

    case 'Divider':
      return (
        <div
          style={{
            margin: styles.margin || '8px 16px',
            borderTop: `${styles.borderWidth || '1px'} solid ${styles.borderColor || '#E4E4E7'}`,
          }}
        />
      );

    case 'Spacer':
      return (
        <div
          style={{
            height: styles.height || '24px',
            display: 'block',
          }}
        />
      );

    case 'Icon':
      return (
        <div
          style={{
            margin: styles.margin || '8px 16px',
            padding: styles.padding || '10px 14px',
            backgroundColor: styles.backgroundColor || '#F5F3FF',
            borderRadius: styles.borderRadius || '12px',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
          }}
        >
          <Sparkles
            size={properties.iconSize || 20}
            color={properties.iconColor || '#6D28D9'}
          />
          {properties.label && (
            <span style={{ fontSize: '13px', fontWeight: 600, color: '#18181B' }}>
              {properties.label}
            </span>
          )}
        </div>
      );

    case 'Row':
    case 'Column':
      return (
        <div
          style={{
            margin: styles.margin || '8px 16px',
            padding: styles.padding || '12px',
            backgroundColor: styles.backgroundColor || '#FAFAFA',
            borderRadius: styles.borderRadius || '12px',
            border: `${styles.borderWidth || '1px'} solid ${styles.borderColor || '#E4E4E7'}`,
            display: 'flex',
            flexDirection: type === 'Row' ? 'row' : 'column',
            flexWrap: type === 'Row' ? 'wrap' : 'nowrap',
            gap: styles.gap || '10px',
          }}
        >
          {children && children.length > 0 ? (
            children.map((c) => <RenderMobileElement key={c.id} element={c} options={options} />)
          ) : (
            <span className="text-[11px] text-[#71717A]">{type} container</span>
          )}
        </div>
      );

    case 'Grid': {
      const cols = Math.min(3, Math.max(2, Number(properties.columns || 2)));
      const gridItems = properties.listItems || ['Item 1', 'Item 2', 'Item 3', 'Item 4'];
      return (
        <div
          style={{
            margin: styles.margin || '8px 16px',
            display: 'grid',
            gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
            gap: styles.gap || '10px',
          }}
        >
          {gridItems.map((label, i) => (
            <div
              key={i}
              style={{
                backgroundColor: '#FFFFFF',
                border: '1px solid #E4E4E7',
                borderRadius: '12px',
                padding: '12px',
                fontSize: '12px',
                fontWeight: 600,
                color: '#18181B',
                textAlign: 'center',
              }}
            >
              {label}
            </div>
          ))}
        </div>
      );
    }

    case 'ScrollView': {
      const shelfItems = properties.listItems || ['Card 1', 'Card 2', 'Card 3'];
      return (
        <div
          style={{
            margin: styles.margin || '8px 16px',
            display: 'flex',
            overflowX: 'auto',
            gap: '10px',
            paddingBottom: '4px',
          }}
        >
          {shelfItems.map((title, idx) => (
            <div
              key={idx}
              style={{
                minWidth: '126px',
                backgroundColor: '#FFFFFF',
                border: '1px solid #E4E4E7',
                borderRadius: '12px',
                padding: '12px',
                flexShrink: 0,
              }}
            >
              <div className="text-[10px] font-bold uppercase text-[#6D28D9] mb-1">
                #{idx + 1}
              </div>
              <div className="text-xs font-semibold text-[#18181B]">{title}</div>
            </div>
          ))}
        </div>
      );
    }

    case 'SafeArea':
      return (
        <div
          style={{
            margin: styles.margin || '6px 16px',
            padding: styles.padding || '14px',
            backgroundColor: styles.backgroundColor || '#F8FAFC',
            borderRadius: styles.borderRadius || '14px',
            border: `${styles.borderWidth || '1px'} solid ${styles.borderColor || '#E2E8F0'}`,
          }}
        >
          <div className="text-xs font-bold text-[#0F172A]">
            {properties.title || 'Safe Area Region'}
          </div>
          {properties.subtitle && (
            <div className="text-[11px] text-[#64748B] mt-0.5">{properties.subtitle}</div>
          )}
        </div>
      );

    case 'Radio':
      return <RadioGroupElement element={element} options={options} />;

    case 'DatePicker':
      return <DatePickerElement element={element} options={options} />;

    case 'Drawer':
      return (
        <div
          style={{
            margin: styles.margin || '8px 16px',
            padding: styles.padding || '12px',
            backgroundColor: styles.backgroundColor || '#FFFFFF',
            borderRadius: styles.borderRadius || '12px',
            border: `${styles.borderWidth || '1px'} solid ${styles.borderColor || '#E4E4E7'}`,
          }}
        >
          <div className="text-xs font-bold text-[#18181B] mb-2">
            {properties.label || 'Drawer Menu'}
          </div>
          <div className="space-y-1">
            {(properties.navItems || [{ label: 'Overview' }, { label: 'Settings' }]).map((item, idx) => (
              <button
                key={idx}
                type="button"
                onClick={(e) => {
                  if (options.isInteractive && item.targetScreenId && options.onNavigate) {
                    e.stopPropagation();
                    options.onNavigate(item.targetScreenId);
                  }
                }}
                className="w-full flex items-center justify-between rounded-lg bg-[#FAFAFA] px-3 py-2 text-left text-xs font-medium text-[#18181B] hover:bg-[#F4F4F5]"
              >
                <span>{item.label}</span>
                <span className="text-[#A1A1AA]">&rsaquo;</span>
              </button>
            ))}
          </div>
        </div>
      );

    case 'ProfileCard':
      return (
        <div
          style={{
            margin: styles.margin || '8px 16px',
            padding: styles.padding || '14px',
            backgroundColor: styles.backgroundColor || '#FFFFFF',
            borderRadius: styles.borderRadius || '14px',
            border: '1px solid #E4E4E7',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          <img
            src={properties.src || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=160&q=80'}
            alt={properties.title || 'Avatar'}
            style={{ width: '48px', height: '48px', borderRadius: '999px', objectFit: 'cover' }}
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-[#18181B] truncate">
                {properties.title || 'Avery Patel'}
              </span>
              {properties.badge && (
                <span className="rounded-full bg-[#EDE9FE] px-2 py-0.5 text-[9px] font-bold text-[#6D28D9]">
                  {properties.badge}
                </span>
              )}
            </div>
            {properties.subtitle && (
              <div className="text-[11px] text-[#52525B] truncate">{properties.subtitle}</div>
            )}
            {properties.email && (
              <div className="mt-0.5 flex items-center gap-1 text-[10px] text-[#71717A]">
                <Mail size={10} />
                <span className="truncate">{properties.email}</span>
              </div>
            )}
          </div>
        </div>
      );

    case 'Notification': {
      const sev = properties.severity || 'info';
      const bg = sev === 'success' ? '#ECFDF5' : sev === 'warning' ? '#FFFBEB' : '#EEF2FF';
      const fg = sev === 'success' ? '#047857' : sev === 'warning' ? '#B45309' : '#4338CA';
      return (
        <div
          style={{
            margin: styles.margin || '8px 16px',
            padding: '12px 14px',
            borderRadius: '12px',
            backgroundColor: bg,
            border: `1px solid ${fg}30`,
            display: 'flex',
            alignItems: 'flex-start',
            gap: '10px',
          }}
        >
          <Bell size={15} color={fg} className="shrink-0 mt-0.5" />
          <div className="min-w-0">
            <div style={{ fontSize: '12px', fontWeight: 700, color: '#18181B' }}>
              {properties.title || 'Update Available'}
            </div>
            {properties.description && (
              <div style={{ fontSize: '11px', color: '#52525B', marginTop: '2px' }}>
                {properties.description}
              </div>
            )}
          </div>
        </div>
      );
    }

    case 'ProgressBar': {
      const pct = Math.min(100, Math.max(0, Number(properties.progress ?? 65)));
      return (
        <div style={{ margin: styles.margin || '8px 16px' }}>
          <div className="flex items-center justify-between text-[11px] font-semibold text-[#18181B] mb-1.5">
            <span>{properties.label || 'Progress'}</span>
            <span className="font-mono text-[#6D28D9]">{pct}%</span>
          </div>
          <div style={{ height: '8px', borderRadius: '999px', backgroundColor: '#E4E4E7', overflow: 'hidden' }}>
            <div
              style={{
                width: `${pct}%`,
                height: '100%',
                borderRadius: '999px',
                backgroundColor: styles.color || '#6D28D9',
              }}
            />
          </div>
        </div>
      );
    }

    case 'Chart': {
      const vals = Array.isArray(properties.chartValues) && properties.chartValues.length > 0
        ? properties.chartValues
        : [35, 62, 48, 84, 70, 92, 78];
      const labels = Array.isArray(properties.chartLabels) && properties.chartLabels.length > 0
        ? properties.chartLabels
        : ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
      const maxVal = Math.max(1, ...vals);
      return (
        <div
          style={{
            margin: styles.margin || '8px 16px',
            padding: '14px',
            backgroundColor: '#FFFFFF',
            borderRadius: '14px',
            border: '1px solid #E4E4E7',
          }}
        >
          <div className="text-xs font-bold text-[#18181B] mb-3">
            {properties.title || 'Weekly Activity'}
          </div>
          <div className="flex items-end justify-between gap-2 h-24">
            {vals.map((v, i) => (
              <div key={i} className="flex flex-1 flex-col items-center gap-1 h-full justify-end">
                <div
                  style={{
                    width: '100%',
                    height: `${Math.max(10, Math.round((v / maxVal) * 100))}%`,
                    borderRadius: '6px 6px 2px 2px',
                    backgroundColor: i === vals.length - 1 ? styles.color || '#6D28D9' : '#DDD6FE',
                  }}
                />
                <span className="text-[10px] font-medium text-[#71717A]">{labels[i] || i + 1}</span>
              </div>
            ))}
          </div>
        </div>
      );
    }

    case 'MediaCard':
      return (
        <div
          style={{
            margin: styles.margin || '8px 16px',
            backgroundColor: '#FFFFFF',
            borderRadius: '14px',
            border: '1px solid #E4E4E7',
            overflow: 'hidden',
          }}
        >
          <div className="relative h-28 bg-[#0F172A]">
            {properties.src && (
              <img
                src={properties.src}
                alt={properties.title || 'Media cover'}
                style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.85 }}
              />
            )}
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="h-9 w-9 rounded-full bg-white/90 flex items-center justify-center shadow-sm">
                <Play size={14} className="text-[#18181B] ml-0.5" />
              </div>
            </div>
            {properties.duration && (
              <span className="absolute bottom-2 right-2 rounded bg-black/75 px-1.5 py-0.5 text-[10px] font-mono text-white">
                {properties.duration}
              </span>
            )}
          </div>
          <div className="p-3">
            <div className="text-xs font-bold text-[#18181B]">
              {properties.title || 'Featured Episode'}
            </div>
            {properties.subtitle && (
              <div className="text-[11px] text-[#71717A] mt-0.5">{properties.subtitle}</div>
            )}
          </div>
        </div>
      );

    default:
      return (
        <div className="p-4 m-4 border border-dashed border-[#E4E4E7] text-xs text-center text-[#71717A]">
          {element.name}
        </div>
      );
  }
}

// Checkbox with internal state for interactive preview
function CheckboxElement({ element, options }: { element: VFElement; options: RenderOptions }) {
  const { properties, styles } = element;
  const [checked, setChecked] = useState(!!properties.checked);

  return (
    <label
      style={{
        margin: styles.margin || '0 16px 10px 16px',
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        cursor: options.isInteractive ? 'pointer' : 'default',
        fontSize: styles.fontSize || '13px',
        color: styles.color || '#18181B',
        userSelect: 'none',
      }}
    >
      <div
        onClick={() => options.isInteractive && setChecked(!checked)}
        style={{
          width: '18px',
          height: '18px',
          borderRadius: '5px',
          border: `2px solid ${checked ? '#6D28D9' : '#D4D4D8'}`,
          backgroundColor: checked ? '#6D28D9' : '#FFFFFF',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          transition: 'all 0.15s',
        }}
      >
        {checked && (
          <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
            <path d="M1 4L3.5 6.5L9 1" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </div>
      {properties.label || 'Checkbox'}
    </label>
  );
}

// Switch/Toggle with internal state for interactive preview
function SwitchElement({ element, options }: { element: VFElement; options: RenderOptions }) {
  const { properties, styles } = element;
  const [enabled, setEnabled] = useState(!!properties.enabled);

  return (
    <div
      style={{
        margin: styles.margin || '0 16px 10px 16px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        fontSize: styles.fontSize || '13px',
        color: styles.color || '#18181B',
      }}
    >
      <span>{properties.label || 'Toggle'}</span>
      <button
        type="button"
        onClick={() => options.isInteractive && setEnabled(!enabled)}
        style={{
          width: '42px',
          height: '24px',
          borderRadius: '12px',
          backgroundColor: enabled ? '#6D28D9' : '#D4D4D8',
          border: 'none',
          cursor: options.isInteractive ? 'pointer' : 'default',
          position: 'relative',
          transition: 'background-color 0.2s',
          flexShrink: 0,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: '3px',
            left: enabled ? '21px' : '3px',
            width: '18px',
            height: '18px',
            borderRadius: '50%',
            backgroundColor: '#FFFFFF',
            transition: 'left 0.2s',
            boxShadow: '0 1px 3px rgba(0,0,0,0.15)',
          }}
        />
      </button>
    </div>
  );
}

function RadioGroupElement({ element, options }: { element: VFElement; options: RenderOptions }) {
  const { properties, styles } = element;
  const items = properties.options || [
    { label: 'Option A', value: 'a' },
    { label: 'Option B', value: 'b' },
  ];
  const [selected, setSelected] = useState(properties.selected || items[0]?.value || '');

  return (
    <div style={{ margin: styles.margin || '8px 16px' }}>
      {properties.label && (
        <div className="text-xs font-semibold text-[#18181B] mb-2">{properties.label}</div>
      )}
      <div className="space-y-1.5">
        {items.map((opt) => {
          const active = selected === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={(e) => {
                if (!options.isInteractive) return;
                e.stopPropagation();
                setSelected(opt.value);
              }}
              className="w-full flex items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-xs transition-colors"
              style={{
                borderColor: active ? '#6D28D9' : '#E4E4E7',
                backgroundColor: active ? '#F5F3FF' : '#FFFFFF',
                color: '#18181B',
              }}
            >
              <span
                style={{
                  width: '14px',
                  height: '14px',
                  borderRadius: '999px',
                  border: `2px solid ${active ? '#6D28D9' : '#D4D4D8'}`,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                {active && (
                  <span
                    style={{
                      width: '6px',
                      height: '6px',
                      borderRadius: '999px',
                      backgroundColor: '#6D28D9',
                    }}
                  />
                )}
              </span>
              <span className="font-medium">{opt.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function DatePickerElement({ element, options }: { element: VFElement; options: RenderOptions }) {
  const { properties, styles } = element;
  const [dateVal, setDateVal] = useState(properties.dateValue || '2026-12-15');

  return (
    <div style={{ margin: styles.margin || '8px 16px' }}>
      {properties.label && (
        <div className="text-xs font-semibold text-[#18181B] mb-1.5">{properties.label}</div>
      )}
      <div
        className="flex items-center justify-between gap-2 rounded-xl border border-[#E4E4E7] bg-white px-3 py-2"
        onClick={(e) => e.stopPropagation()}
      >
        <Calendar size={14} className="text-[#6D28D9] shrink-0" />
        <input
          type="date"
          disabled={!options.isInteractive}
          value={dateVal}
          onChange={(e) => setDateVal(e.target.value)}
          className="flex-1 bg-transparent text-xs text-[#18181B] focus:outline-none"
        />
      </div>
    </div>
  );
}
