import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type StudioButtonVariant = 'primary' | 'secondary' | 'soft' | 'ghost' | 'cyan' | 'danger';
export type StudioButtonSize = 'xs' | 'sm' | 'md';

interface StudioButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: StudioButtonVariant;
  size?: StudioButtonSize;
  active?: boolean;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<StudioButtonVariant, string> = {
  primary:
    'bg-[var(--accent)] text-white border border-transparent hover:bg-[var(--accent-hover)] shadow-xs',
  secondary:
    'bg-[var(--surface-raised)] text-[var(--text-primary)] border border-[var(--border)] hover:bg-[var(--surface-hover)] hover:border-[var(--border-strong)]',
  soft:
    'bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--border)] hover:border-[var(--accent)]',
  ghost:
    'bg-transparent text-[var(--text-secondary)] border border-transparent hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]',
  cyan:
    'bg-[var(--accent-cyan-soft)] text-[var(--accent-cyan)] border border-[var(--border)] hover:border-[var(--accent-cyan)]',
  danger:
    'bg-rose-600 text-white border border-transparent hover:bg-rose-700 shadow-xs',
};

const SIZE_CLASSES: Record<StudioButtonSize, string> = {
  xs: 'h-7 px-2 text-[11px] rounded-lg gap-1',
  sm: 'h-8 px-2.5 text-xs rounded-lg gap-1.5',
  md: 'h-9 px-3.5 text-xs rounded-xl gap-2',
};

/** Consistent tactile action button for studio toolbars, sidebars, and dialogs. */
export function StudioButton({
  variant = 'secondary',
  size = 'sm',
  active = false,
  type = 'button',
  className = '',
  disabled,
  children,
  ...props
}: StudioButtonProps) {
  const activeOverride = active
    ? 'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent)]'
    : VARIANT_CLASSES[variant];

  return (
    <button
      type={type}
      disabled={disabled}
      className={`inline-flex items-center justify-center font-semibold whitespace-nowrap transition-all duration-150 cursor-pointer active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100 ${SIZE_CLASSES[size]} ${activeOverride} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

interface StudioIconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  size?: 'xs' | 'sm' | 'md';
  active?: boolean;
  tone?: 'default' | 'accent' | 'danger';
  indicatorDot?: boolean;
  children: ReactNode;
}

const ICON_SIZE_CLASSES: Record<'xs' | 'sm' | 'md', string> = {
  xs: 'h-6 w-6 rounded-md',
  sm: 'h-7 w-7 rounded-lg',
  md: 'h-8 w-8 rounded-lg',
};

/** Square icon control with crisp active/hover surfaces and optional status dot. */
export function StudioIconButton({
  size = 'md',
  active = false,
  tone = 'default',
  indicatorDot = false,
  type = 'button',
  className = '',
  disabled,
  children,
  ...props
}: StudioIconButtonProps) {
  let stateClass =
    'border-transparent bg-transparent text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]';

  if (tone === 'danger') {
    stateClass =
      'border-transparent bg-transparent text-[var(--danger)] hover:bg-[var(--accent-coral-soft)]';
  } else if (active) {
    stateClass =
      'border-[var(--border)] bg-[var(--accent-soft)] text-[var(--accent)] shadow-2xs';
  } else if (tone === 'accent') {
    stateClass =
      'border-[var(--border)] bg-[var(--surface-raised)] text-[var(--accent)] hover:border-[var(--accent)]';
  }

  return (
    <button
      type={type}
      disabled={disabled}
      className={`relative inline-flex items-center justify-center border transition-all duration-150 cursor-pointer active:scale-[0.96] disabled:opacity-35 disabled:cursor-not-allowed disabled:active:scale-100 shrink-0 ${ICON_SIZE_CLASSES[size]} ${stateClass} ${className}`}
      {...props}
    >
      {children}
      {indicatorDot && (
        <span className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-[var(--accent-cyan)]" />
      )}
    </button>
  );
}
