import { useState } from 'react';
import { Avatar } from '../common/Avatar.jsx';
import { formatDateTime } from '../../utils/dateFormat.js';

export function PostCard({ post, author, isOwner, onUpdate, onRequestDelete }) {
  const [isEditing, setIsEditing] = useState(false);
  const [draftContent, setDraftContent] = useState(post.content);
  const [isSaving, setIsSaving] = useState(false);
  const [editError, setEditError] = useState('');

  const handleStartEdit = () => {
    setDraftContent(post.content);
    setEditError('');
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setDraftContent(post.content);
    setEditError('');
    setIsEditing(false);
  };

  const handleSaveEdit = async (event) => {
    event.preventDefault();
    if (!draftContent.trim()) {
      setEditError('La publicación no puede quedar vacía.');
      return;
    }

    setIsSaving(true);
    setEditError('');
    try {
      await onUpdate(post.id, draftContent);
      setIsEditing(false);
    } catch (err) {
      setEditError(err.message || 'No se pudo guardar la edición.');
    } finally {
      setIsSaving(false);
    }
  };

  const authorName = author?.name || post.authorName || `Usuario (${post.authorId})`;

  return (
    <article className="feed-stream-item group">
      <div className="flex items-start gap-3.5">
        <Avatar
          user={author}
          nameOverride={authorName}
          size="sm"
          className="mt-0.5"
        />

        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-3">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 min-w-0">
              <span className="text-sm font-semibold text-[var(--color-text-primary)] truncate">
                {authorName}
              </span>
              <time
                dateTime={post.createdAt}
                className="font-mono-tabular text-xs text-[var(--color-text-secondary)]"
              >
                {formatDateTime(post.createdAt)}
              </time>
              {post.updatedAt ? (
                <span className="text-xs text-[var(--color-text-secondary)]">· editado</span>
              ) : null}
            </div>

            {isOwner && !isEditing ? (
              <div className="flex items-center gap-3 shrink-0 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 transition-opacity">
                <button
                  type="button"
                  onClick={handleStartEdit}
                  className="text-xs text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors focus-visible:outline-none focus-visible:underline"
                >
                  Editar
                </button>
                <button
                  type="button"
                  onClick={() => onRequestDelete(post)}
                  className="text-xs text-[var(--color-text-secondary)] hover:text-[var(--color-danger)] transition-colors focus-visible:outline-none focus-visible:underline"
                >
                  Eliminar
                </button>
              </div>
            ) : null}
          </div>

          {isEditing ? (
            <form onSubmit={handleSaveEdit} className="mt-2.5">
              <textarea
                rows={3}
                maxLength={500}
                value={draftContent}
                onChange={(event) => {
                  setDraftContent(event.target.value);
                  if (editError) setEditError('');
                }}
                className="feed-edit-textarea"
              />
              {editError ? (
                <p className="mt-1.5 text-xs font-medium text-[var(--color-danger)]">{editError}</p>
              ) : null}
              <div className="mt-2.5 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  disabled={isSaving}
                  className="rounded-lg border border-[var(--color-border)] bg-[var(--color-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--color-text-primary)] hover:border-[var(--color-text-secondary)] transition-colors whitespace-nowrap"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSaving || !draftContent.trim()}
                  className="rounded-lg bg-[var(--color-text-primary)] px-3 py-1.5 text-xs font-medium text-[var(--color-bg)] hover:opacity-90 disabled:opacity-40 transition-opacity whitespace-nowrap"
                >
                  {isSaving ? 'Guardando...' : 'Guardar'}
                </button>
              </div>
            </form>
          ) : (
            <p className="mt-1.5 whitespace-pre-wrap text-[15px] leading-relaxed text-[var(--color-text-primary)]">
              {post.content}
            </p>
          )}
        </div>
      </div>
    </article>
  );
}
