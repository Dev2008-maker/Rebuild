import { useState, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { ChevronDown, Search, X, AlertTriangle } from 'lucide-react';

export type AccentTone = 'violet' | 'cyan' | 'lime' | 'amber' | 'coral' | 'neutral';

const TONE_DOT_CLASSES: Record<AccentTone, string> = {
  violet: 'bg-[var(--accent)]',
  cyan: 'bg-[var(--accent-cyan)]',
  lime: 'bg-[var(--accent-lime-dot)]',
  amber: 'bg-[var(--accent-amber-dot)]',
  coral: 'bg-[var(--accent-coral)]',
  neutral: 'bg-[var(--text-muted)]',
};

const TONE_BADGE_CLASSES: Record<AccentTone, string> = {
  violet: 'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--border)]',
  cyan: 'bg-[var(--accent-cyan-soft)] text-[var(--accent-cyan)] border-[var(--border)]',
  lime: 'bg-[var(--accent-lime-soft)] text-[var(--accent-lime)] border-[var(--border)]',
  amber: 'bg-[var(--accent-amber-soft)] text-[var(--accent-amber)] border-[var(--border)]',
  coral: 'bg-[var(--accent-coral-soft)] text-[var(--accent-coral)] border-[var(--border)]',
  neutral: 'bg-[var(--surface-raised)] text-[var(--text-secondary)] border-[var(--border)]',
};

/** Small semantic pill badge for component types, categories, and statuses. */
export function StatusBadge({
  tone = 'neutral',
  dot = false,
  className = '',
  children,
}: {
  tone?: AccentTone;
  dot?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-semibold tracking-tight whitespace-nowrap ${TONE_BADGE_CLASSES[tone]} ${className}`}
    >
      {dot && <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${TONE_DOT_CLASSES[tone]}`} />}
      {children}
    </span>
  );
}

/** Consistent top header for sidebar drawers and workspace panes. */
export function PanelHeader({
  title,
  subtitle,
  count,
  tone = 'violet',
  action,
  className = '',
}: {
  title: string;
  subtitle?: string;
  count?: number;
  tone?: AccentTone;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`flex items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 shrink-0 ${className}`}
    >
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className={`h-2 w-2 rounded-full shrink-0 ${TONE_DOT_CLASSES[tone]}`} />
          <h2 className="text-xs font-bold tracking-tight text-[var(--text-primary)] truncate">
            {title}
          </h2>
          {typeof count === 'number' && (
            <span className="rounded-md bg-[var(--surface-raised)] border border-[var(--border)] px-1.5 py-0.2 text-[10px] font-semibold text-[var(--text-secondary)] tabular-nums">
              {count}
            </span>
          )}
        </div>
        {subtitle && (
          <p className="mt-0.5 pl-4 text-[10.5px] text-[var(--text-muted)] truncate">
            {subtitle}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

/** Collapsible structured section used across Left Sidebar & Right Inspector. */
export function InspectorSection({
  title,
  icon,
  tone = 'violet',
  badge,
  defaultOpen = true,
  highlighted = false,
  children,
}: {
  title: string;
  icon?: ReactNode;
  tone?: AccentTone;
  badge?: ReactNode;
  defaultOpen?: boolean;
  highlighted?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <section
      className={`rounded-xl border transition-colors ${
        highlighted
          ? 'border-[var(--accent)]/40 bg-[var(--accent-soft)]'
          : 'border-[var(--border)] bg-[var(--surface)]'
      }`}
    >
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 text-left cursor-pointer transition-colors rounded-t-xl ${
          open ? '' : 'rounded-b-xl'
        } hover:bg-[var(--surface-hover)]`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${TONE_DOT_CLASSES[tone]}`} />
          {icon && <span className="text-[var(--text-secondary)] shrink-0">{icon}</span>}
          <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-primary)] truncate">
            {title}
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {badge}
          <ChevronDown
            size={13}
            className={`text-[var(--text-muted)] transition-transform duration-150 ${
              open ? 'rotate-0' : '-rotate-90'
            }`}
          />
        </div>
      </button>

      {open && (
        <div className="border-t border-[var(--border)] p-3 space-y-2.5">
          {children}
        </div>
      )}
    </section>
  );
}

/** Standard small uppercase-friendly field label for inspector controls. */
export function FieldLabel({
  children,
  hint,
  className = '',
}: {
  children: ReactNode;
  hint?: string;
  className?: string;
}) {
  return (
    <div className={`flex items-center justify-between mb-1 ${className}`}>
      <label className="text-[11px] font-semibold text-[var(--text-secondary)] flex items-center gap-1">
        {children}
      </label>
      {hint && <span className="text-[10px] font-mono text-[var(--text-muted)]">{hint}</span>}
    </div>
  );
}

/** Unified compact input box for Electric Studio forms and inspectors. */
export function StudioInput({
  className = '',
  mono = false,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { mono?: boolean }) {
  return (
    <input
      className={`h-8 w-full rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] px-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none disabled:opacity-45 disabled:cursor-not-allowed ${
        mono ? 'font-mono text-[11px]' : ''
      } ${className}`}
      {...props}
    />
  );
}

/** Unified compact select control for Electric Studio panels. */
export function StudioSelect({
  className = '',
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={`h-8 w-full rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] px-2.5 text-xs text-[var(--text-primary)] transition-colors focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer ${className}`}
      {...props}
    >
      {children}
    </select>
  );
}

/** Unified textarea for inspector text & multiline descriptions. */
export function StudioTextarea({
  className = '',
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={`w-full rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none ${className}`}
      {...props}
    />
  );
}

/** Unified color swatch + editable hex/CSS string field. */
export function StudioColorField({
  value,
  fallbackColor = '#7047FF',
  placeholder = '#000000',
  onChange,
}: {
  value: string;
  fallbackColor?: string;
  placeholder?: string;
  onChange: (nextColor: string) => void;
}) {
  const safePickerColor = /^#[0-9A-Fa-f]{6}$/.test(value.trim()) ? value.trim() : fallbackColor;

  return (
    <div className="flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] px-1.5 transition-colors focus-within:border-[var(--accent)] focus-within:bg-[var(--surface)]">
      <input
        type="color"
        value={safePickerColor}
        onChange={(e) => onChange(e.target.value)}
        aria-label="Pick color"
        className="h-5 w-5 shrink-0 rounded border border-[var(--border)] cursor-pointer bg-transparent p-0"
      />
      <input
        type="text"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="min-w-0 flex-1 bg-transparent text-[11px] font-mono text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
      />
    </div>
  );
}

/** Clean studio search input with clear button. */
export function StudioSearchInput({
  value,
  onChange,
  placeholder = 'Search...',
  className = '',
}: {
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <div className={`relative ${className}`}>
      <Search
        size={13}
        className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
      />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="h-8 w-full rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] pl-8 pr-7 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          <X size={12} />
        </button>
      )}
    </div>
  );
}

/** Polished empty-state card used in blank canvases and unselected inspectors. */
export function EmptyState({
  icon,
  title,
  description,
  tip,
  tone = 'violet',
  children,
  className = '',
}: {
  icon: ReactNode;
  title: string;
  description: string;
  tip?: ReactNode;
  tone?: AccentTone;
  children?: ReactNode;
  className?: string;
}) {
  const iconToneClass =
    tone === 'cyan'
      ? 'bg-[var(--accent-cyan-soft)] text-[var(--accent-cyan)]'
      : 'bg-[var(--accent-soft)] text-[var(--accent)]';

  return (
    <div className={`flex flex-col items-center justify-center p-6 text-center select-none ${className}`}>
      <div className={`mb-3 flex h-11 w-11 items-center justify-center rounded-2xl border border-[var(--border)] ${iconToneClass}`}>
        {icon}
      </div>
      <h4 className="text-sm font-bold text-[var(--text-primary)] tracking-tight">{title}</h4>
      <p className="mt-1.5 max-w-[230px] text-xs leading-relaxed text-[var(--text-secondary)]">
        {description}
      </p>
      {tip && (
        <div className="mt-4 w-full max-w-[240px] rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 text-[11px] leading-relaxed text-[var(--text-secondary)]">
          {tip}
        </div>
      )}
      {children}
    </div>
  );
}

/** Shared destructive confirmation dialog for Website pages and Mobile screens. */
export function ConfirmModal({
  isOpen,
  title,
  subtitle = 'This action cannot be undone.',
  message,
  confirmLabel = 'Delete',
  onCancel,
  onConfirm,
}: {
  isOpen: boolean;
  title: string;
  subtitle?: string;
  message: ReactNode;
  confirmLabel?: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
      onClick={onCancel}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="vf-themed-modal w-full max-w-sm rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-coral-soft)] text-[var(--danger)]">
            <AlertTriangle size={20} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[var(--text-primary)]">{title}</h3>
            <p className="text-xs text-[var(--text-secondary)]">{subtitle}</p>
          </div>
        </div>

        <p className="mb-5 text-xs leading-relaxed text-[var(--text-secondary)]">{message}</p>

        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="h-8 rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] px-3 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-hover)] cursor-pointer transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="h-8 rounded-lg bg-rose-600 px-3.5 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer transition-colors shadow-xs"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
