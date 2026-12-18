import { useCallback, useEffect, useState } from 'react';
import { postService } from '../services/index.js';
import { useActiveUser } from '../context/ActiveUserContext.jsx';

/**
 * Hook de gestión del muro general.
 * Las publicaciones se obtienen y almacenan en el backend.
 * Las operaciones de escritura utilizan el mecanismo CSRF del contexto.
 */
export function usePosts(activeUserId) {
  const { runWithCsrf } = useActiveUser();

  const [posts, setPosts] = useState([]);
  const [nextCursor, setNextCursor] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const loadPosts = useCallback(async () => {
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
        typeof page.nextCursor === 'string' ? page.nextCursor : null
      );
    } catch (err) {
      setError(err.message || 'No se pudieron cargar las publicaciones del muro.');
    } finally {
      setIsLoading(false);
    }
  }, [activeUserId]);

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  const createPost = useCallback(
    async (content) => {
      if (!activeUserId) {
        throw new Error('Inicia sesión antes de publicar.');
      }

      setIsSubmitting(true);
      setError(null);

      try {
        const response = await runWithCsrf((csrfToken) =>
          postService.createPost(content, csrfToken)
        );

        const created = response?.data;

        if (!created || typeof created.id !== 'string') {
          throw new Error('El servidor devolvió una publicación inválida.');
        }

        setPosts((prev) => [created, ...prev]);
        return created;
      } catch (err) {
        setError(err.message || 'No se pudo crear la publicación.');
        throw err;
      } finally {
        setIsSubmitting(false);
      }
    },
    [activeUserId, runWithCsrf]
  );

  const updatePost = useCallback(
    async (postId, content) => {
      setError(null);

      try {
        const response = await runWithCsrf((csrfToken) =>
          postService.updatePost(postId, content, csrfToken)
        );

        const updated = response?.data;

        if (!updated || typeof updated.id !== 'string') {
          throw new Error('El servidor devolvió una publicación inválida.');
        }

        setPosts((prev) =>
          prev.map((post) => (post.id === postId ? updated : post))
        );

        return updated;
      } catch (err) {
        setError(err.message || 'No se pudo actualizar la publicación.');
        throw err;
      }
    },
    [runWithCsrf]
  );

  const deletePost = useCallback(
    async (postId) => {
      setError(null);

      try {
        await runWithCsrf((csrfToken) =>
          postService.deletePost(postId, csrfToken)
        );

        setPosts((prev) =>
          prev.filter((post) => post.id !== postId)
        );
      } catch (err) {
        setError(err.message || 'No se pudo eliminar la publicación.');
        throw err;
      }
    },
    [runWithCsrf]
  );

  return {
    posts,
    nextCursor,
    isLoading,
    isSubmitting,
    error,
    clearError: () => setError(null),
    reloadPosts: loadPosts,
    createPost,
    updatePost,
    deletePost,
  };
}