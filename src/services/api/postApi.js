import { httpClient } from './httpClient.js';

/**
 * Contrato HTTP para Publicaciones del Muro General:
 * - GET    /api/posts
 * - POST   /api/posts
 * - PATCH  /api/posts/:id
 * - DELETE /api/posts/:id
 */
export const postApi = {
  async getPosts() {
    return httpClient.get('/api/posts');
  },

  async createPost(data) {
    return httpClient.post('/api/posts', data);
  },

  async updatePost(id, data) {
    return httpClient.patch(`/api/posts/${encodeURIComponent(id)}`, data);
  },

  async deletePost(id, requesterId) {
    return httpClient.delete(`/api/posts/${encodeURIComponent(id)}`, {
      headers: requesterId ? { 'X-Active-User-Id': requesterId } : {},
    });
  },
};
