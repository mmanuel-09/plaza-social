import { useEffect, useState } from 'react';
import { LogOut, X } from 'lucide-react';
import type { User } from '../../types/models';
import { Avatar } from '../common/Avatar.js';

export interface ParticipantSwitcherModalProps {
  // Obligatorio: si el padre lo omite, el modal quedaría siempre oculto sin avisar.
  isOpen: boolean;
  // Mismo subconjunto que `AppShellProps['activeUser']`: si cambia `username` o `name`, falla acá.
  // Acepta null/undefined para no romper mientras carga o se cierra la sesión.
  activeUser?: Pick<User, 'id' | 'name' | 'username'> | null;
  // Acepta handlers síncronos y async (`Promise<void>`) para poder usar `await onLogout()`.
  onLogout: () => void | Promise<void>;
  // Sin parámetros: protege que el botón de cerrar o Escape no llamen a una función que espere datos.
  onClose: () => void;
}

export function ParticipantSwitcherModal({
  isOpen,
  activeUser,
  onLogout,
  onClose,
}: ParticipantSwitcherModalProps) {
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    if (!isOpen) {
      setError('');
      return undefined;
    }

    // `window.addEventListener` entrega el `KeyboardEvent` nativo del DOM, no el de React.
    // Si se cambia por error al evento de React, tsc avisa que no coincide la firma del listener.
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleLogout = async (): Promise<void> => {
    setError('');
    setIsSubmitting(true);
    try {
      await onLogout();
      onClose();
    } catch (logoutError) {
      // En `strict`, el error capturado es `unknown`: sin `instanceof Error`, leer `.message` rompe con TS18046.
      setError(
        logoutError instanceof Error && logoutError.message
          ? logoutError.message
          : 'No se pudo cerrar la sesión.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--color-bg)]/80 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="logout-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="logout-modal-title" className="font-display text-base font-semibold text-[var(--color-text-primary)]">
              Cerrar sesión
            </h2>
            <p className="mt-1 text-xs text-[var(--color-text-secondary)]">
              Para usar otra cuenta, cierra esta sesión e inicia sesión con el otro apodo y su credencial.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cancelar cierre de sesión"
            className="rounded-lg p-1.5 text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-elevated)] hover:text-[var(--color-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 flex items-center gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-elevated)] p-3">
          <Avatar user={activeUser} size="sm" />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-[var(--color-text-primary)]">{activeUser?.name}</p>
            <p className="truncate text-xs text-[var(--color-text-secondary)]">@{activeUser?.username}</p>
          </div>
        </div>

        {error ? (
          <p role="alert" className="mt-4 text-xs font-medium text-[var(--color-danger)]">
            {error}
          </p>
        ) : null}

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[var(--color-border)] bg-[var(--color-elevated)] px-3 py-2 text-xs font-medium text-[var(--color-text-primary)] transition-colors hover:border-[var(--color-text-secondary)]"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleLogout}
            disabled={isSubmitting}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-text-primary)] px-3.5 py-2 text-xs font-medium text-[var(--color-bg)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <LogOut className="h-3.5 w-3.5" />
            {isSubmitting ? 'Cerrando...' : 'Cerrar sesión'}
          </button>
        </div>
      </div>
    </div>
  );
}