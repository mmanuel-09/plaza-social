import { Bell, X } from 'lucide-react';
import { Avatar } from './Avatar.jsx';

/**
 * Notificación visual discreta para mensajes privados entrantes.
 */
export function MessageToast({ message, sender, onOpen, onDismiss }) {
  if (!message) return null;

  const senderName = sender?.name || 'Nuevo mensaje privado';

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 w-[calc(100vw-2rem)] max-w-sm rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5 shadow-2xl"
    >
      <div className="flex items-start gap-3">
        <Avatar user={sender} size="sm" className="mt-0.5" />

        <button
          type="button"
          onClick={() => onOpen(message.senderId)}
          className="min-w-0 flex-1 text-left focus-visible:outline-none focus-visible:underline"
        >
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-warning)]">
            <Bell className="h-3 w-3 shrink-0" />
            <span>Nuevo mensaje privado</span>
          </p>
          <p className="mt-0.5 truncate text-sm font-semibold text-[var(--color-text-primary)]">
            {senderName}
          </p>
          <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-[var(--color-text-secondary)]">
            {message.content}
          </p>
        </button>

        <button
          type="button"
          onClick={onDismiss}
          aria-label="Cerrar notificación"
          className="rounded-md p-1 text-[var(--color-text-secondary)] hover:bg-[var(--color-elevated)] hover:text-[var(--color-text-primary)] transition-colors shrink-0"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
