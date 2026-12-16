export function LoadingState({ rows = 3, label = 'Cargando información...' }) {
  return (
    <div className="space-y-4" aria-busy="true" aria-label={label}>
      {Array.from({ length: rows }).map((_, index) => (
        <div
          key={index}
          className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 animate-pulse"
        >
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-[var(--color-elevated)]" />
            <div className="space-y-2 flex-1">
              <div className="h-3.5 w-36 rounded bg-[var(--color-elevated)]" />
              <div className="h-3 w-24 rounded bg-[var(--color-border)]" />
            </div>
          </div>
          <div className="mt-4 space-y-2">
            <div className="h-3.5 w-full rounded bg-[var(--color-elevated)]" />
            <div className="h-3.5 w-4/5 rounded bg-[var(--color-border)]" />
          </div>
        </div>
      ))}
    </div>
  );
}
