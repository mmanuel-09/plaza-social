import { useCallback, useEffect, useState } from 'react';
import { postService } from '../services/index.js';

/**
 * Hook de gestión del muro general (Feed).
 * Encapsula lectura, creación, edición y eliminación de publicaciones públicas.
 */
export function usePosts(activeUserId) {
  const [posts, setPosts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const loadPosts = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await postService.getPosts();
      const sorted = Array.isArray(data)
        ? [...data].sort(
            (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          )
        : [];
      setPosts(sorted);
    } catch (err) {
      setError(err.message || 'No se pudieron cargar las publicaciones del muro.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  const createPost = useCallback(
    async (content) => {
      if (!activeUserId) {
        throw new Error('Selecciona un participante antes de publicar.');
      }
      setIsSubmitting(true);
      setError(null);
      try {
        const created = await postService.createPost({
          authorId: activeUserId,
          content,
        });
        setPosts((prev) => [created, ...prev]);
        return created;
      } catch (err) {
        setError(err.message || 'No se pudo crear la publicación.');
        throw err;
      } finally {
        setIsSubmitting(false);
      }
    },
    [activeUserId]
  );

  const updatePost = useCallback(
    async (postId, content) => {
      setError(null);
      try {
        const updated = await postService.updatePost(postId, {
          authorId: activeUserId,
          content,
        });
        setPosts((prev) => prev.map((post) => (post.id === postId ? updated : post)));
        return updated;
      } catch (err) {
        setError(err.message || 'No se pudo actualizar la publicación.');
        throw err;
      }
    },
    [activeUserId]
  );

  const deletePost = useCallback(
    async (postId) => {
      setError(null);
      try {
        await postService.deletePost(postId, activeUserId);
        setPosts((prev) => prev.filter((post) => post.id !== postId));
      } catch (err) {
        setError(err.message || 'No se pudo eliminar la publicación.');
        throw err;
      }
    },
    [activeUserId]
  );

  return {
    posts,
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
