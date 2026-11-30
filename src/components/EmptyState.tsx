import type { ReactNode } from 'react';
import { Icon, Logo } from './Icon';

interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
  compact?: boolean;
}

export function EmptyState({ title, description, action, compact = false }: EmptyStateProps) {
  return (
    <div
      className={`flex flex-col items-center rounded-3xl border border-dashed border-outline-variant bg-surface-container-low/60 px-6 text-center ${compact ? 'py-10' : 'py-16'}`}
    >
      <div className="mb-5 grid size-16 place-items-center rounded-2xl bg-primary-fixed text-on-primary-fixed">
        <Logo size={40} />
      </div>
      <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
      <p className="mt-2 max-w-sm text-sm leading-6 text-on-surface-variant">{description}</p>
      {action && <div className="mt-6">{action}</div>}
      <div className="mt-6 flex items-center gap-2 text-xs font-medium text-on-surface-variant">
        <Icon name="shield" size={15} />
        Data hanya tersimpan di perangkat ini
      </div>
    </div>
  );
}
