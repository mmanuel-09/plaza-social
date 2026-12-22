import { useCallback, useEffect, useState } from 'react';
import type { Post } from '../types/models';
import { postService } from '../services/index.js';
import { useActiveUser } from '../context/ActiveUserContext.jsx';

// En modo `strict`, el valor de un `catch` siempre es `unknown`.
// `instanceof Error` comprueba en ejecución que exista `.message` antes de leerlo
// (sirve tanto para `Error` común como para `ApiError`, porque hereda de `Error`).
function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

/**
 * Hook de gestión del muro general.
 * Las publicaciones se obtienen y almacenan en el backend.
 * Las operaciones de escritura utilizan el mecanismo CSRF del contexto.
 */
export function usePosts(activeUserId?: string | null) {
  const { runWithCsrf } = useActiveUser();

  // Indicar los tipos genéricos evita que TypeScript infiera `never[]` o `null` fijo.
  const [posts, setPosts] = useState<Post[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const loadPosts = useCallback(async (): Promise<void> => {
    if (!activeUserId) {
      setPosts([]);
      setNextCursor(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await postService.getPosts();
      const page = response?.data;

      if (!page || !Array.isArray(page.posts)) {
        throw new Error('El servidor devolvió un formato de publicaciones inválido.');
      }

      setPosts(page.posts);
      setNextCursor(
        typeof page.nextCursor === 'string' ? page.nextCursor : null,
      );
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudieron cargar las publicaciones del muro.'));
    } finally {
      setIsLoading(false);
    }
  }, [activeUserId]);

  useEffect(() => {
    void loadPosts();
  }, [loadPosts]);

  const createPost = useCallback(
    async (content: string): Promise<Post> => {
      if (!activeUserId) {
        throw new Error('Inicia sesión antes de publicar.');
      }

      setIsSubmitting(true);
      setError(null);

      try {
        // Como `postApi.createPost` devuelve `ApiResponse<Post>` y `runWithCsrf` es genérico,
        // `created` queda inferido como `Post | undefined`.
        const response = await runWithCsrf((csrfToken) =>
          postService.createPost(content, csrfToken),
        );

        const created = response?.data;

        if (!created || typeof created.id !== 'string') {
          throw new Error('El servidor devolvió una publicación inválida.');
        }

        // Tras el `if`, TypeScript ya sabe que `created` es `Post` (sin `undefined`).
        setPosts((prev) => [created, ...prev]);
        return created;
      } catch (err) {
        setError(getErrorMessage(err, 'No se pudo crear la publicación.'));
        throw err;
      } finally {
        setIsSubmitting(false);
      }
    },
    [activeUserId, runWithCsrf],
  );

  const updatePost = useCallback(
    async (postId: string, content: string): Promise<Post> => {
      setError(null);

      try {
        const response = await runWithCsrf((csrfToken) =>
          postService.updatePost(postId, content, csrfToken),
        );

        const updated = response?.data;

        if (!updated || typeof updated.id !== 'string') {
          throw new Error('El servidor devolvió una publicación inválida.');
        }

        setPosts((prev) =>
          prev.map((post) => (post.id === postId ? updated : post)),
        );

        return updated;
      } catch (err) {
        setError(getErrorMessage(err, 'No se pudo actualizar la publicación.'));
        throw err;
      }
    },
    [runWithCsrf],
  );

  const deletePost = useCallback(
    async (postId: string): Promise<void> => {
      setError(null);

      try {
        await runWithCsrf((csrfToken) =>
          postService.deletePost(postId, csrfToken),
        );

        setPosts((prev) => prev.filter((post) => post.id !== postId));
      } catch (err) {
        setError(getErrorMessage(err, 'No se pudo eliminar la publicación.'));
        throw err;
      }
    },
    [runWithCsrf],
  );

  return {
    posts,
    nextCursor,
    isLoading,
    isSubmitting,
    error,
    clearError: (): void => setError(null),
    reloadPosts: loadPosts,
    createPost,
    updatePost,
    deletePost,
  };
}