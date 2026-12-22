import type { Post } from '../types/models';

/**
 * Publicaciones iniciales del muro general.
 * Completamente separadas de la mensajería privada.
 */
export const MOCK_POSTS: Post[] = [
  {
    id: 'post_104',
    authorId: 'usr_04',
    content:
      'Acabamos de organizar la capa de servicios para que el cambio entre datos simulados y la futura API REST en Express dependa únicamente de la configuración de entorno.',
    createdAt: '2026-12-16T10:45:00.000Z',
    updatedAt: null,
  },
  {
    id: 'post_103',
    authorId: 'usr_02',
    content:
      'Cuando conectemos el backend vamos a respetar exactamente estos contratos: GET /api/posts, POST /api/conversations y GET /api/conversations/:id/messages. ¿Algún campo extra que necesiten en los DTO?',
    createdAt: '2026-12-16T09:30:00.000Z',
    updatedAt: '2026-12-16T09:42:00.000Z',
  },
  {
    id: 'post_102',
    authorId: 'usr_03',
    content:
      'Recordatorio de prueba: intenten publicar un mensaje con Sofía, cambiar al perfil de Mateo desde la barra superior y verificar que la edición o eliminación solo aparece en las publicaciones propias.',
    createdAt: '2026-12-16T08:15:00.000Z',
    updatedAt: null,
  },
  {
    id: 'post_101',
    authorId: 'usr_01',
    content:
      '¡Bienvenidos a Plaza! Este es el muro general público. Todo lo que compartimos acá es visible para todos los participantes, mientras que los chats privados quedan aislados en su propia sección.',
    createdAt: '2026-12-15T18:20:00.000Z',
    updatedAt: null,
  },
];