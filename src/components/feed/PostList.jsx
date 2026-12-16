import { Newspaper } from 'lucide-react';
import { EmptyState } from '../common/EmptyState.jsx';
import { LoadingState } from '../common/LoadingState.jsx';
import { PostCard } from './PostCard.jsx';

export function PostList({
  posts,
  usersById,
  activeUserId,
  isLoading,
  onUpdatePost,
  onRequestDeletePost,
}) {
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
