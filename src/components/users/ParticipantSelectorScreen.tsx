import { useState, type FormEvent } from 'react';
import { ArrowRight, KeyRound } from 'lucide-react';
import { Avatar } from '../common/Avatar.js';
import { ErrorBanner } from '../common/ErrorBanner.js';

const USERNAME_PATTERN = /^[a-z0-9._-]{3,24}$/;
const CREDENTIAL_PATTERN = /^[A-Za-z0-9_-]{43}$/;

// Evita errores silenciosos de tipeo al comparar `mode === 'login'` o `mode === 'register'`.
export type AuthMode = 'register' | 'login';

// Sin este tipo, `[ ['register', ...], ['login', ...] ]` se infiere como `string[][]`
// y `setMode(value)` falla al compilar.
const AUTH_MODES: readonly { value: AuthMode; label: string }[] = [
  { value: 'register', label: 'Crear cuenta' },
  { value: 'login', label: 'Iniciar sesión' },
];

export interface RegisterFormPayload {
  name: string;
  username: string;
}

export interface LoginFormPayload {
  username: string;
  credential: string;
}

export interface ParticipantSelectorScreenProps {
  // Puede llegar null/undefined mientras no se emita una credencial nueva.
  credentialToDisplay?: string | null;
  // Error global del contexto (`string | null`) que se pasa directo a `ErrorBanner`.
  error?: string | null;
  // Misma firma que `ErrorBannerProps['onRetry']`: acepta handlers síncronos y async (`retrySession`).
  onRetry?: (() => void) | null;
  // Contratos exactos: evita invertir `username`/`credential` o enviar campos faltantes.
  onLogin: (payload: LoginFormPayload) => void | Promise<unknown>;
  onRegister: (payload: RegisterFormPayload) => void | Promise<unknown>;
  // Sin parámetros: se ejecuta solo al confirmar que el usuario guardó la credencial.
  onContinue: () => void;
}

// En `strict`, el `catch` recibe `unknown`: sin `typeof` + `'status' in error`, leer `.status` da TS18046.
function getSubmitErrorStatus(error: unknown): number | undefined {
  if (typeof error === 'object' && error !== null && 'status' in error) {
    return typeof error.status === 'number' ? error.status : undefined;
  }
  return undefined;
}

// Cubre tanto instancias de `Error` como objetos planos devueltos por la capa HTTP.
function getSubmitErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  if (typeof error === 'object' && error !== null && 'message' in error) {
    return typeof error.message === 'string' && error.message
      ? error.message
      : fallback;
  }
  return fallback;
}

export function ParticipantSelectorScreen({
  credentialToDisplay,
  error,
  onRetry,
  onLogin,
  onRegister,
  onContinue,
}: ParticipantSelectorScreenProps) {
  const [mode, setMode] = useState<AuthMode>('register');
  const [name, setName] = useState<string>('');
  const [username, setUsername] = useState<string>('');
  const [credential, setCredential] = useState<string>('');
  const [formError, setFormError] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const normalizedUsername = username
    .trim()
    .replace(/^@+/, '')
    .toLowerCase();

  const normalizedPreview = normalizedUsername;

  const validateForm = (): string => {
    if (!USERNAME_PATTERN.test(normalizedUsername)) {
      return 'El apodo debe tener entre 3 y 24 caracteres y solo puede contener letras, números, puntos, guiones y guiones bajos.';
    }

    if (mode === 'register') {
      const normalizedName = name.trim();

      if (normalizedName.length < 2 || normalizedName.length > 50) {
        return 'El nombre debe tener entre 2 y 50 caracteres.';
      }
    }

    if (mode === 'login' && !CREDENTIAL_PATTERN.test(credential)) {
      return 'La credencial privada debe tener el formato válido de 43 caracteres.';
    }

    return '';
  };

  // Sin `FormEvent<HTMLFormElement>`, `event` cae en `any` (TS7006) y no protege `preventDefault()`.
  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> => {
    event.preventDefault();

    if (isSubmitting) return;

    const validationError = validateForm();

    if (validationError) {
      setFormError(validationError);
      return;
    }

    setFormError('');
    setIsSubmitting(true);

    try {
      if (mode === 'register') {
        await onRegister({
          name: name.trim(),
          username: normalizedUsername,
        });
      } else {
        await onLogin({
          username: normalizedUsername,
          credential,
        });
      }
    } catch (submitError) {
      const status = getSubmitErrorStatus(submitError);

      if (status === 401) {
        setFormError('El apodo o la credencial privada no son válidos.');
      } else if (status === 403) {
        setFormError(
          'El servidor rechazó la solicitud. Verifica la sesión e inténtalo nuevamente.',
        );
      } else if (status === 0) {
        setFormError(
          'No se pudo conectar con el servidor. Verifica la conexión y la configuración CORS.',
        );
      } else {
        setFormError(
          getSubmitErrorMessage(submitError, 'No se pudo completar la solicitud.'),
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[var(--color-bg)] px-4 py-14 md:py-20">
      <div className="mx-auto max-w-md">
        <div className="mb-8">
          <p className="text-sm font-medium text-[var(--color-text-secondary)]">
            Plaza
          </p>
          <h1 className="mt-1.5 font-display text-2xl font-semibold tracking-tight text-[var(--color-text-primary)] md:text-3xl">
            {credentialToDisplay
              ? 'Guarda tu credencial privada'
              : 'Ingresa a la comunidad'}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--color-text-secondary)]">
            {credentialToDisplay
              ? 'Esta credencial se muestra una sola vez. Guardala ahora: no podremos recuperarla.'
              : 'Crea una cuenta o inicia sesión para continuar en Plaza.'}
          </p>
        </div>

        {error ? (
          <div className="mb-6">
            <ErrorBanner message={error} onRetry={onRetry} />
          </div>
        ) : null}

        {credentialToDisplay ? (
          <div className="space-y-5">
            <div className="flex items-start gap-3 rounded-xl border border-[var(--color-warning)]/50 bg-[var(--color-surface)] p-4">
              <KeyRound className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-warning)]" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[var(--color-text-primary)]">
                  No cierres esta pantalla sin guardar la credencial
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--color-text-secondary)]">
                  Plaza no almacena una copia recuperable. Si la pierdes, no podrás volver a iniciar
                  sesión con esta cuenta.
                </p>
              </div>
            </div>

            <div>
              <label
                htmlFor="issued-credential"
                className="block text-sm font-medium text-[var(--color-text-primary)]"
              >
                Credencial privada
              </label>
              <textarea
                id="issued-credential"
                readOnly
                rows={3}
                value={credentialToDisplay}
                className="mt-1.5 w-full resize-y select-all rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-3 font-mono text-sm text-[var(--color-text-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-text-primary)]"
              />
            </div>

            <button
              type="button"
              onClick={onContinue}
              className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--color-text-primary)] px-4 py-2.5 text-sm font-medium text-[var(--color-bg)] transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-text-primary)]"
            >
              <span>Ya la guardé, continuar a Plaza</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <>
            <div className="mb-5 grid grid-cols-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-1">
              {AUTH_MODES.map(({ value, label }) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={mode === value}
                  disabled={isSubmitting}
                  onClick={() => {
                    setMode(value);
                    setFormError('');
                  }}
                  className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    mode === value
                      ? 'bg-[var(--color-elevated)] text-[var(--color-text-primary)]'
                      : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {mode === 'register' ? (
              <div className="mb-4 flex items-center gap-3.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5">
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
            ) : null}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' ? (
                <div>
                  <label
                    htmlFor="entry-name"
                    className="block text-sm font-medium text-[var(--color-text-primary)]"
                  >
                    Nombre
                  </label>
                  <input
                    id="entry-name"
                    type="text"
                    required
                    autoFocus
                    minLength={2}
                    maxLength={50}
                    value={name}
                    onChange={(event) => {
                      setName(event.target.value);
                      setFormError('');
                    }}
                    placeholder="Ej. Ana García"
                    className="mt-1.5 w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-2.5 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-secondary)] focus:border-[var(--color-text-secondary)] focus:outline-none"
                  />
                </div>
              ) : null}

              <div>
                <label
                  htmlFor="entry-username"
                  className="block text-sm font-medium text-[var(--color-text-primary)]"
                >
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
                    minLength={3}
                    maxLength={24}
                    autoComplete="username"
                    value={username}
                    onChange={(event) => {
                      setUsername(event.target.value.replace(/^@+/, ''));
                      setFormError('');
                    }}
                    placeholder="ana.garcia"
                    className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] py-2.5 pl-8 pr-3.5 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-secondary)] focus:border-[var(--color-text-secondary)] focus:outline-none"
                  />
                </div>
                {mode === 'register' ? (
                  <p className="mt-1 text-xs text-[var(--color-text-secondary)]">
                    Apodo único (letras minúsculas, números, ".", "_" o "-").
                  </p>
                ) : null}
              </div>

              {mode === 'login' ? (
                <div>
                  <label
                    htmlFor="entry-credential"
                    className="block text-sm font-medium text-[var(--color-text-primary)]"
                  >
                    Credencial privada
                  </label>
                  <input
                    id="entry-credential"
                    type="password"
                    required
                    autoComplete="current-password"
                    value={credential}
                    onChange={(event) => {
                      setCredential(event.target.value);
                      setFormError('');
                    }}
                    className="mt-1.5 w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-2.5 text-sm text-[var(--color-text-primary)] focus:border-[var(--color-text-secondary)] focus:outline-none"
                  />
                  <p className="mt-1 text-xs text-[var(--color-text-secondary)]">
                    No se guarda en este dispositivo.
                  </p>
                </div>
              ) : null}

              {formError ? (
                <p role="alert" className="text-xs font-medium text-[var(--color-danger)]">
                  {formError}
                </p>
              ) : null}

              <button
                type="submit"
                disabled={
                  isSubmitting ||
                  !username.trim() ||
                  (mode === 'register' && !name.trim()) ||
                  (mode === 'login' && !credential)
                }
                className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--color-text-primary)] px-4 py-2.5 text-sm font-medium text-[var(--color-bg)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-text-primary)]"
              >
                <span>
                  {isSubmitting
                    ? mode === 'register'
                      ? 'Creando cuenta...'
                      : 'Iniciando sesión...'
                    : mode === 'register'
                      ? 'Crear cuenta'
                      : 'Iniciar sesión'}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}