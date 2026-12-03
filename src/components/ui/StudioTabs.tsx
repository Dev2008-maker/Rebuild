import type { ReactNode } from 'react';

export interface StudioTabItem<T extends string> {
  id: T;
  label: string;
  icon?: ReactNode;
  badgeDot?: boolean;
  ariaLabel?: string;
}

interface StudioTabsProps<T extends string> {
  items: StudioTabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  size?: 'xs' | 'sm';
  className?: string;
}

/** Accessible segmented tab bar styled with the Electric Studio surface tokens. */
export function StudioTabs<T extends string>({
  items,
  value,
  onChange,
  size = 'sm',
  className = '',
}: StudioTabsProps<T>) {
  return (
    <div
      role="tablist"
      className={`flex items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-1 ${className}`}
    >
      {items.map((item) => {
        const active = item.id === value;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            aria-label={item.ariaLabel || item.label}
            onClick={() => onChange(item.id)}
            className={`relative flex-1 min-w-0 inline-flex items-center justify-center gap-1 rounded-lg font-semibold whitespace-nowrap transition-all duration-150 cursor-pointer ${
              size === 'xs' ? 'py-1 px-1.5 text-[10.5px]' : 'py-1.5 px-2.5 text-xs'
            } ${
              active
                ? 'bg-[var(--surface)] text-[var(--accent)] shadow-xs border border-[var(--border)]'
                : 'text-[var(--text-secondary)] border border-transparent hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)]'
            }`}
          >
            {item.icon}
            <span>{item.label}</span>
            {item.badgeDot && (
              <span
                className="h-1.5 w-1.5 rounded-full bg-[var(--accent)] shrink-0"
                aria-hidden="true"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
