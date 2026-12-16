import { useState } from 'react';
import { ArrowRight, ChevronDown, ChevronUp } from 'lucide-react';
import { Avatar } from '../common/Avatar.jsx';
import { ErrorBanner } from '../common/ErrorBanner.jsx';
import { LoadingState } from '../common/LoadingState.jsx';

export function ParticipantSelectorScreen({
  users,
  isLoading,
  error,
  onRetry,
  onSelectUser,
  onCreateParticipant,
}) {
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [showExistingList, setShowExistingList] = useState(false);

  const normalizedPreview = username.trim().replace(/^@+/, '').toLowerCase();

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');
    setIsSubmitting(true);
    try {
      await onCreateParticipant({ name, username });
    } catch (err) {
      setFormError(err.message || 'No se pudo completar el ingreso.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[var(--color-bg)] px-4 py-14 md:py-20">
      <div className="mx-auto max-w-md">
        <div className="mb-8">
          <p className="text-sm font-medium text-[var(--color-text-secondary)]">Plaza</p>
          <h1 className="mt-1.5 font-display text-2xl font-semibold tracking-tight text-[var(--color-text-primary)] md:text-3xl">
            Ingresa a la comunidad
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--color-text-secondary)]">
            Elige cómo quieres aparecer en el muro general y en los mensajes privados. No
            necesitas correo ni contraseña.
          </p>
        </div>

        {error ? (
          <div className="mb-6">
            <ErrorBanner message={error} onRetry={onRetry} />
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex items-center gap-3.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5">
            <Avatar nameOverride={name || 'Plaza'} size="md" />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-[var(--color-text-primary)]">
                {name.trim() || 'Tu nombre'}
              </p>
              <p className="truncate text-xs text-[var(--color-text-secondary)]">
                {normalizedPreview ? `@${normalizedPreview}` : '@apodo'} · Avatar automático por
                iniciales
              </p>
            </div>
          </div>

          <div>
            <label htmlFor="entry-name" className="block text-sm font-medium text-[var(--color-text-primary)]">
              Nombre
            </label>
            <input
              id="entry-name"
              type="text"
              required
              autoFocus
              maxLength={50}
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                if (formError) setFormError('');
              }}
              placeholder="Ej. Ana García"
              className="mt-1.5 w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-2.5 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-secondary)] focus:border-[var(--color-text-secondary)] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="entry-username" className="block text-sm font-medium text-[var(--color-text-primary)]">
              Apodo
            </label>
            <div className="relative mt-1.5">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-[var(--color-text-secondary)]">
                @
              </span>
              <input
                id="entry-username"
                type="text"
                required
                maxLength={24}
                value={username}
                onChange={(event) => {
                  setUsername(event.target.value.replace(/^@+/, ''));
                  if (formError) setFormError('');
                }}
                placeholder="ana.garcia"
                className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] py-2.5 pl-8 pr-3.5 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-secondary)] focus:border-[var(--color-text-secondary)] focus:outline-none"
              />
            </div>
            <p className="mt-1 text-xs text-[var(--color-text-secondary)]">
              Apodo único dentro de Plaza (letras minúsculas, números, ".", "_" o "-").
            </p>
          </div>

          {formError ? (
            <p role="alert" className="text-xs font-medium text-[var(--color-danger)]">
              {formError}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={isSubmitting || !name.trim() || !username.trim()}
            className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--color-text-primary)] px-4 py-2.5 text-sm font-medium text-[var(--color-bg)] hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-text-primary)]"
          >
            <span>{isSubmitting ? 'Ingresando...' : 'Entrar a Plaza'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="mt-8 border-t border-[var(--color-border)] pt-5">
          <button
            type="button"
            onClick={() => setShowExistingList((prev) => !prev)}
            className="flex w-full items-center justify-between text-xs font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors"
          >
            <span>Entrar con un participante de prueba existente</span>
            {showExistingList ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </button>

          {showExistingList ? (
            <div className="mt-3">
              {isLoading ? (
                <LoadingState rows={2} label="Cargando participantes" />
              ) : (
                <div className="divide-y divide-[var(--color-border)] overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]">
                  {users.map((user) => (
                    <button
                      key={user.id}
                      type="button"
                      onClick={() => onSelectUser(user.id)}
                      className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left hover:bg-[var(--color-elevated)] transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar user={user} size="sm" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-[var(--color-text-primary)]">
                            {user.name}
                          </p>
                          <p className="truncate text-xs text-[var(--color-text-secondary)]">@{user.username}</p>
                        </div>
                      </div>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--color-text-secondary)]" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
