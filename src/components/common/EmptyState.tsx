import type { ComponentType, ReactNode } from 'react';

export interface EmptyStateProps {
  // Recibe la referencia al componente (por ejemplo, un ícono de lucide-react),
  // no JSX ya renderizado, porque abajo lo usamos como <Icon className="h-5 w-5" />.
  // `{ className?: string }` le confirma a TypeScript que acepta la prop `className`.
  icon?: ComponentType<{ className?: string }>;
  title: string;
  description: string;
  // Recibe cualquier valor renderizable (un <button>, texto, null o undefined).
  action?: ReactNode;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action = null,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-6 py-12 text-center">
      {Icon ? (
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-elevated)] text-[var(--color-text-secondary)]">
          <Icon className="h-5 w-5" />
        </div>
      ) : null}
      <h3 className="text-base font-semibold text-[var(--color-text-primary)]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-[var(--color-text-secondary)]">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}