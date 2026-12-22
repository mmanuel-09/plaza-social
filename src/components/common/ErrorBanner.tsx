import { AlertCircle, X } from 'lucide-react';

export interface ErrorBannerProps {
  // Acepta string, null o undefined porque estados como `error` en los hooks
  // son `string | null` y abajo validamos `if (!message) return null;`.
  message?: string | null;
  // Los paréntesis en `(() => void) | null` son clave:
  // indican "una función sin parámetros o null".
  // Además, `() => void` acepta tanto callbacks síncronos (`clearError`)
  // como asíncronos (`reloadPosts`, que devuelve `Promise<void>`).
  onDismiss?: (() => void) | null;
  onRetry?: (() => void) | null;
}

export function ErrorBanner({
  message,
  onDismiss = null,
  onRetry = null,
}: ErrorBannerProps) {
  if (!message) return null;

  return (
    <div
      role="alert"
      className="flex items-start justify-between gap-3 rounded-xl border border-[var(--color-danger)] bg-[var(--color-surface)] px-4 py-3 text-sm text-[var(--color-text-primary)]"
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-danger)]" />
        <div>
          <p className="font-medium text-[var(--color-danger)]">Ocurrió un problema</p>
          <p className="mt-0.5 text-[var(--color-text-primary)]">{message}</p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {onRetry ? (
          <button
            type="button"
            onClick={onRetry}
            className="rounded-lg border border-[var(--color-danger)] bg-[var(--color-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--color-text-primary)] hover:opacity-90 transition-opacity whitespace-nowrap"
          >
            Reintentar
          </button>
        ) : null}
        {onDismiss ? (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Cerrar alerta"
            className="rounded-lg p-1 text-[var(--color-danger)] hover:bg-[var(--color-elevated)] transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </div>
    </div>
  );
}