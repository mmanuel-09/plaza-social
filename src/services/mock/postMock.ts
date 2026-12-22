import type { DeleteResult, Post } from '../../types/models';
import { generateId } from '../../utils/idGenerator.js';
import { mockDb, simulateLatency } from './mockDb.js';

export interface PostInput {
  authorId?: string;
  content?: string;
}

export const postMock = {
  async getPosts(): Promise<Post[]> {
    await simulateLatency();
    const posts = mockDb.getPosts();
    return [...posts].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  },

  async createPost(data?: PostInput): Promise<Post> {
    await simulateLatency();
    const authorId = data?.authorId;
    const content = data?.content?.trim();

    if (!authorId) {
      throw new Error('Debes seleccionar un participante activo antes de publicar.');
    }
    if (!content) {
      throw new Error('El contenido de la publicación no puede estar vacío.');
    }

    const newPost: Post = {
      id: generateId('post'),
      authorId,
      content,
      createdAt: new Date().toISOString(),
      updatedAt: null,
    };

    const posts = mockDb.getPosts();
    mockDb.savePosts([newPost, ...posts]);
    return newPost;
  },

  async updatePost(id?: string | null, data?: PostInput): Promise<Post> {
    await simulateLatency();
    const content = data?.content?.trim();
    const authorId = data?.authorId;

    if (!id) {
      throw new Error('ID de publicación inválido.');
    }
    if (!content) {
      throw new Error('El contenido editado no puede estar vacío.');
    }

    const posts = mockDb.getPosts();
    const index = posts.findIndex((post) => post.id === id);
    if (index === -1) {
      throw new Error('La publicación solicitada ya no existe.');
    }

    const target = posts[index];
    if (authorId && target.authorId !== authorId) {
      throw new Error('Solo el autor original puede editar esta publicación.');
    }

    const updatedPost: Post = {
      ...target,
      content,
      updatedAt: new Date().toISOString(),
    };

    const nextPosts = [...posts];
    nextPosts[index] = updatedPost;
    mockDb.savePosts(nextPosts);
    return updatedPost;
  },

  async deletePost(id: string, requesterId?: string | null): Promise<DeleteResult> {
    await simulateLatency();
    const posts = mockDb.getPosts();
    const target = posts.find((post) => post.id === id);

    if (!target) {
      throw new Error('La publicación que intentas eliminar no existe.');
    }

    if (requesterId && target.authorId !== requesterId) {
      throw new Error('Solo el autor original puede eliminar esta publicación.');
    }

    const nextPosts = posts.filter((post) => post.id !== id);
    mockDb.savePosts(nextPosts);
    return { deleted: true, id };
  },
};