import type { ApiResponse, PostsPagePayload } from '../../types/api';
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
  // Este servicio devuelve el envelope completo ({ success, data }), por eso usa ApiResponse<T>
  // en lugar de pasar por unwrapApiData.
  async getPosts(): Promise<ApiResponse<PostsPagePayload>> {
    return httpClient.get<ApiResponse<PostsPagePayload>>('/api/posts');
  },

  // Dejamos `data` como `unknown` hasta leer `usePosts.js` en la Fase 4 y confirmar
  // si el backend devuelve el Post directo o un objeto envoltorio.
  async createPost(
    content: string,
    csrfToken: string,
  ): Promise<ApiResponse<unknown>> {
    return httpClient.post<ApiResponse<unknown>>(
      '/api/posts',
      { content },
      { headers: { 'X-CSRF-Token': csrfToken } },
    );
  },

  async updatePost(
    id: string,
    content: string,
    csrfToken: string,
  ): Promise<ApiResponse<unknown>> {
    return httpClient.patch<ApiResponse<unknown>>(
      `/api/posts/${encodeURIComponent(id)}`,
      { content },
      { headers: { 'X-CSRF-Token': csrfToken } },
    );
  },

  async deletePost(
    id: string,
    csrfToken: string,
  ): Promise<ApiResponse<unknown>> {
    return httpClient.delete<ApiResponse<unknown>>(
      `/api/posts/${encodeURIComponent(id)}`,
      { headers: { 'X-CSRF-Token': csrfToken } },
    );
  },
};