import { useState, type FormEvent } from 'react';
import { ArrowUp } from 'lucide-react';
import type { User } from '../../types/models';

const MAX_POST_LENGTH = 500;

export interface PostComposerProps {
  // Si el usuario todavía no cargó o se cerró sesión, `?` y `| null` obligan a usar `activeUser?.name`.
  // `Pick` deja claro que acá solo importa `name`: si ese campo cambia en `User`, tsc avisa en este archivo.
  activeUser?: Pick<User, 'name'> | null;
  // Si `createPost` devuelve `Promise<Post>`, `void | Promise<unknown>` lo acepta sin quejarse del retorno.
  // Si un padre olvida pasar `onSubmit`, falla al compilar en vez de romper al apretar Publicar.
  onSubmit: (content: string) => void | Promise<unknown>;
  // Obligatorio: si el padre lo omite, el botón quedaría habilitado mientras envía y duplicaría publicaciones.
  isSubmitting: boolean;
}

export function PostComposer({
  activeUser,
  onSubmit,
  isSubmitting,
}: PostComposerProps) {
  const [content, setContent] = useState<string>('');
  const [validationError, setValidationError] = useState<string>('');

  const trimmedLength = content.trim().length;
  const remaining = MAX_POST_LENGTH - content.length;

  // Sin `FormEvent<HTMLFormElement>`, `event` cae en `any` (TS7006) y no protege `preventDefault()`.
  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> => {
    event.preventDefault();
    if (trimmedLength === 0) {
      setValidationError('Escribe un mensaje antes de publicar.');
      return;
    }

    setValidationError('');
    try {
      await onSubmit(content);
      setContent('');
    } catch {
      // El error de servicio se gestiona desde el hook usePosts
    }
  };

  return (
    <section aria-label="Escribir publicación">
      <form onSubmit={handleSubmit} className="feed-composer-box">
        <label htmlFor="post-composer-input" className="sr-only">
          Escribe una publicación para el muro general
        </label>
        <textarea
          id="post-composer-input"
          rows={2}
          maxLength={MAX_POST_LENGTH}
          value={content}
          // Al escribir `onChange` inline en <textarea>, TypeScript infiere `HTMLTextAreaElement`
          // y valida que `event.target.value` sea string.
          onChange={(event) => {
            setContent(event.target.value);
            if (validationError) setValidationError('');
          }}
          placeholder={`Escribe algo en el muro como ${activeUser?.name || 'participante'}...`}
          className="feed-textarea"
        />

        {validationError ? (
          <p className="mt-1.5 text-xs font-medium text-[var(--color-danger)]">{validationError}</p>
        ) : null}

        <div className="mt-2.5 flex items-center justify-between gap-3 pt-2 border-t border-[var(--color-border)]">
          <span
            className={`font-mono-tabular text-xs ${
              remaining < 40 ? 'text-[var(--color-warning)] font-medium' : 'text-[var(--color-text-secondary)]'
            }`}
          >
            {content.length}/{MAX_POST_LENGTH}
          </span>

          <button
            type="submit"
            disabled={isSubmitting || trimmedLength === 0}
            className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[var(--color-text-primary)] px-3.5 text-xs font-medium text-[var(--color-bg)] hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-35 transition-opacity whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-text-primary)]"
          >
            <ArrowUp className="h-3.5 w-3.5" />
            <span>{isSubmitting ? 'Publicando...' : 'Publicar'}</span>
          </button>
        </div>
      </form>
    </section>
  );
}