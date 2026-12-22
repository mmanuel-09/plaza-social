import { Newspaper } from 'lucide-react';
import type { Post, User } from '../../types/models';
import { EmptyState } from '../common/EmptyState.js';
import { LoadingState } from '../common/LoadingState.js';
import { PostCard } from './PostCard.js';

export interface PostListProps {
  // Permite null/undefined porque abajo valida `if (!posts || posts.length === 0)`.
  // Si falta algún campo que usa PostCard, falla al compilar acá y no al renderizar el muro.
  posts?: Post[] | null;
  // Mismo mapa que expone ActiveUserContext; si cambia el molde de User, evita leer propiedades viejas.
  usersById: Record<string, User>;
  // Puede ser null cuando no hay sesión iniciada; evita que `isOwner` se calcule contra undefined por descuido.
  activeUserId?: string | null;
  // Obligatorio: si el padre lo omite, no mostraría el esqueleto de carga ni distinguiría lista vacía de cargando.
  isLoading: boolean;
  // Misma firma que `PostCardProps['onUpdate']`: frena en compilación si cambian el orden de argumentos.
  onUpdatePost: (postId: string, content: string) => void | Promise<unknown>;
  // Misma firma que `PostCardProps['onRequestDelete']`: asegura que el modal de borrado reciba el Post completo.
  onRequestDeletePost: (post: Post) => void;
}

export function PostList({
  posts,
  usersById,
  activeUserId,
  isLoading,
  onUpdatePost,
  onRequestDeletePost,
}: PostListProps) {
  if (isLoading) {
    return <LoadingState rows={3} label="Cargando publicaciones del muro" />;
  }

  if (!posts || posts.length === 0) {
    return (
      <EmptyState
        icon={Newspaper}
        title="Todavía no hay publicaciones en el muro"
        description="Escribe el primer mensaje arriba para compartirlo con los demás participantes."
      />
    );
  }

  return (
    <div className="space-y-3">
      {posts.map((post) => (
        <PostCard
          key={post.id}
          post={post}
          author={usersById[post.authorId]}
          isOwner={post.authorId === activeUserId}
          onUpdate={onUpdatePost}
          onRequestDelete={onRequestDeletePost}
        />
      ))}
    </div>
  );
}