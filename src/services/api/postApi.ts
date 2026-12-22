// Importamos el molde `Post` para indicar exactamente qué objeto vuelve en `response.data`
// al crear o editar una publicación.
import type { Post } from '../../types/models';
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
  // Devuelve el envelope completo `{ success, data: { posts, nextCursor? } }`.
  async getPosts(): Promise<ApiResponse<PostsPagePayload>> {
    return httpClient.get<ApiResponse<PostsPagePayload>>('/api/posts');
  },

  // Cambio clave: ahora `data` está tipado como `Post` en lugar de `unknown`,
  // así `usePosts` puede leer `created.id` sin errores ni comprobaciones extra de tipo.
  async createPost(
    content: string,
    csrfToken: string,
  ): Promise<ApiResponse<Post>> {
    return httpClient.post<ApiResponse<Post>>(
      '/api/posts',
      { content },
      { headers: { 'X-CSRF-Token': csrfToken } },
    );
  },

  // Igual que al crear: al editar, el backend devuelve el `Post` actualizado dentro de `data`.
  async updatePost(
    id: string,
    content: string,
    csrfToken: string,
  ): Promise<ApiResponse<Post>> {
    return httpClient.patch<ApiResponse<Post>>(
      `/api/posts/${encodeURIComponent(id)}`,
      { content },
      { headers: { 'X-CSRF-Token': csrfToken } },
    );
  },

  // Queda como `unknown` porque `usePosts` no lee ningún campo de `response.data` al borrar.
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