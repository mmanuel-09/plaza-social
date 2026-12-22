import { useMemo, useState } from 'react';
import type { Post } from '../types/models';
import { ConfirmModal } from '../components/common/ConfirmModal.js';
import { ErrorBanner } from '../components/common/ErrorBanner.js';
import { PostComposer } from '../components/feed/PostComposer.js';
import { PostList } from '../components/feed/PostList.js';
import { useConfirm } from '../hooks/useConfirm.js';
import { usePosts } from '../hooks/usePosts.js';
import { useUsers } from '../hooks/useUsers.js';

// Si alguien escribe 'own' o 'todas' por error en `setFilterMode` o al comparar,
// TypeScript avisa al compilar en lugar de mostrar siempre todas las publicaciones.
type FeedFilterMode = 'all' | 'mine';

export function FeedPage() {
  const { activeUser, activeUserId, usersById } = useUsers();
  const {
    posts,
    isLoading,
    isSubmitting,
    error,
    clearError,
    reloadPosts,
    createPost,
    updatePost,
    deletePost,
  } = usePosts(activeUserId);

  const [filterMode, setFilterMode] = useState<FeedFilterMode>('all');
  const { dialogState, requestConfirm, closeConfirm, handleConfirm } = useConfirm();

  const visiblePosts = useMemo<Post[]>(() => {
    if (filterMode === 'mine') {
      return posts.filter((post) => post.authorId === activeUserId);
    }
    return posts;
  }, [posts, filterMode, activeUserId]);

  const ownPostsCount = useMemo<number>(
    () => posts.filter((post) => post.authorId === activeUserId).length,
    [posts, activeUserId],
  );

  // Sin tipar `post: Post`, cae en `any` (TS7006) y no detectaría si `post.id` cambia en el modelo
  // o si `PostList` pasara solo un `string` en lugar del objeto completo.
  const handleRequestDeletePost = (post: Post): void => {
    requestConfirm({
      title: 'Eliminar publicación',
      description:
        'Esta acción eliminará la publicación del muro general de forma permanente en el almacenamiento actual.',
      confirmLabel: 'Eliminar',
      tone: 'danger',
      onConfirm: () => deletePost(post.id),
    });
  };

  return (
    <div className="app-page-container space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-[var(--color-text-primary)]">
          Muro general
        </h1>

        <div
          role="group"
          aria-label="Filtrar publicaciones"
          className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-1"
        >
          <button
            type="button"
            onClick={() => setFilterMode('all')}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
              filterMode === 'all'
                ? 'bg-[var(--color-elevated)] text-[var(--color-text-primary)]'
                : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
            }`}
          >
            Todas ({posts.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterMode('mine')}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
              filterMode === 'mine'
                ? 'bg-[var(--color-elevated)] text-[var(--color-text-primary)]'
                : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
            }`}
          >
            Mías ({ownPostsCount})
          </button>
        </div>
      </div>

      {error ? (
        <ErrorBanner message={error} onDismiss={clearError} onRetry={reloadPosts} />
      ) : null}

      <PostComposer
        activeUser={activeUser}
        onSubmit={createPost}
        isSubmitting={isSubmitting}
      />

      <PostList
        posts={visiblePosts}
        usersById={usersById}
        activeUserId={activeUserId}
        isLoading={isLoading}
        onUpdatePost={updatePost}
        onRequestDeletePost={handleRequestDeletePost}
      />

      <ConfirmModal
        isOpen={dialogState.isOpen}
        title={dialogState.title}
        description={dialogState.description}
        confirmLabel={dialogState.confirmLabel}
        tone={dialogState.tone}
        onConfirm={handleConfirm}
        onCancel={closeConfirm}
      />
    </div>
  );
}