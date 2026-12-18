import { useEffect, useState } from 'react';
import { LogOut, X } from 'lucide-react';
import { Avatar } from '../common/Avatar.jsx';

export function ParticipantSwitcherModal({ isOpen, activeUser, onLogout, onClose }) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) {
      setError('');
      return undefined;
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleLogout = async () => {
    setError('');
    setIsSubmitting(true);
    try {
      await onLogout();
      onClose();
    } catch (logoutError) {
      setError(logoutError.message || 'No se pudo cerrar la sesión.');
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
