import { useEffect, useState } from 'react';
import { Check, Plus, X } from 'lucide-react';
import { Avatar } from '../common/Avatar.jsx';

export function ParticipantSwitcherModal({
  isOpen,
  users,
  activeUserId,
  onSelect,
  onCreateParticipant,
  onClose,
}) {
  const [isCreating, setIsCreating] = useState(false);
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (!isOpen) {
      setIsCreating(false);
      setName('');
      setUsername('');
      setFormError('');
      return;
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleCreateSubmit = async (event) => {
    event.preventDefault();
    setFormError('');
    setIsSubmitting(true);
    try {
      await onCreateParticipant({ name, username });
      onClose();
    } catch (err) {
      setFormError(err.message || 'No se pudo crear el participante.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--color-bg)]/80 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="switcher-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="switcher-modal-title" className="font-display text-base font-semibold text-[var(--color-text-primary)]">
              {isCreating ? 'Nuevo participante' : 'Cambiar participante'}
            </h2>
            <p className="mt-1 text-xs text-[var(--color-text-secondary)]">
              {isCreating
                ? 'Ingresa nombre y apodo único para simular otro participante.'
                : 'Elige desde qué usuario quieres interactuar.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar selector"
            className="rounded-lg p-1.5 text-[var(--color-text-secondary)] hover:bg-[var(--color-elevated)] hover:text-[var(--color-text-primary)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {isCreating ? (
          <form onSubmit={handleCreateSubmit} className="mt-4 space-y-3.5">
            <div>
              <label htmlFor="modal-new-name" className="block text-xs font-medium text-[var(--color-text-primary)]">
                Nombre
              </label>
              <input
                id="modal-new-name"
                type="text"
                required
                autoFocus
                maxLength={50}
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  if (formError) setFormError('');
                }}
                placeholder="Ej. Diego Morales"
                className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-elevated)] px-3 py-2 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-secondary)] focus:border-[var(--color-text-secondary)] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="modal-new-username" className="block text-xs font-medium text-[var(--color-text-primary)]">
                Apodo
              </label>
              <input
                id="modal-new-username"
                type="text"
                required
                maxLength={24}
                value={username}
                onChange={(event) => {
                  setUsername(event.target.value.replace(/^@+/, ''));
                  if (formError) setFormError('');
                }}
                placeholder="diego.morales"
                className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-elevated)] px-3 py-2 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-secondary)] focus:border-[var(--color-text-secondary)] focus:outline-none"
              />
            </div>

            {formError ? (
              <p role="alert" className="text-xs font-medium text-[var(--color-danger)]">
                {formError}
              </p>
            ) : null}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsCreating(false)}
                className="rounded-lg border border-[var(--color-border)] bg-[var(--color-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--color-text-primary)] hover:border-[var(--color-text-secondary)] transition-colors"
              >
                Volver
              </button>
              <button
                type="submit"
                disabled={isSubmitting || !name.trim() || !username.trim()}
                className="rounded-lg bg-[var(--color-text-primary)] px-3.5 py-1.5 text-xs font-medium text-[var(--color-bg)] hover:opacity-90 disabled:opacity-40 transition-opacity"
              >
                {isSubmitting ? 'Creando...' : 'Crear y usar'}
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="mt-4 divide-y divide-[var(--color-border)] max-h-[55dvh] overflow-y-auto">
              {users.map((user) => {
                const isCurrent = user.id === activeUserId;
                return (
                  <button
                    key={user.id}
                    type="button"
                    onClick={() => onSelect(user.id)}
                    className={`flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-text-primary)] ${
                      isCurrent ? 'bg-[var(--color-elevated)]' : 'hover:bg-[var(--color-elevated)]/60'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar user={user} size="sm" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-sm">
                          <span className="font-medium text-[var(--color-text-primary)] truncate">{user.name}</span>
                          <span className="text-[var(--color-text-secondary)]" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-xs text-[var(--color-text-secondary)] truncate">@{user.username}</span>
                        </div>
                        <p className="mt-0.5 font-mono-tabular text-[11px] text-[var(--color-text-secondary)] truncate">
                          {user.id}
                        </p>
                      </div>
                    </div>

                    {isCurrent ? (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-success)] whitespace-nowrap shrink-0">
                        <Check className="h-3.5 w-3.5" />
                        Activo
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>

            <div className="mt-4 border-t border-[var(--color-border)] pt-3">
              <button
                type="button"
                onClick={() => setIsCreating(true)}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-elevated)] px-3 py-2 text-xs font-medium text-[var(--color-text-primary)] hover:border-[var(--color-text-secondary)] transition-colors"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Crear nuevo participante</span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
