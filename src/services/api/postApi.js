import { httpClient } from './httpClient.js';

/**
 * Contrato HTTP para Publicaciones del Muro General:
 * - GET    /api/posts
 * - POST   /api/posts
 * - PATCH  /api/posts/:id
 * - DELETE /api/posts/:id
 *
 * La identidad del participante se obtiene desde la sesión del backend.
 * Las operaciones de escritura requieren token CSRF.
 */
export const postApi = {
  async getPosts() {
    return httpClient.get('/api/posts');
  },

  async createPost(content, csrfToken) {
    return httpClient.post(
      '/api/posts',
      { content },
      { headers: { 'X-CSRF-Token': csrfToken } }
    );
  },

  async updatePost(id, content, csrfToken) {
    return httpClient.patch(
      `/api/posts/${encodeURIComponent(id)}`,
      { content },
      { headers: { 'X-CSRF-Token': csrfToken } }
    );
  },

  async deletePost(id, csrfToken) {
    return httpClient.delete(
      `/api/posts/${encodeURIComponent(id)}`,
      { headers: { 'X-CSRF-Token': csrfToken } }
    );
  },
};