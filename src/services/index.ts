// Mantenemos `.js`: con `moduleResolution: "bundler"` y Vite, resuelve sin problemas
// hacia tus archivos `.ts` ya migrados.
import { userMock } from './mock/userMock.js';
import { mockDb } from './mock/mockDb.js';

import { userApi } from './api/userApi.js';
import { postApi } from './api/postApi.js';
import { conversationApi } from './api/conversationApi.js';
import { messageApi } from './api/messageApi.js';

import { SERVICE_MODE, USE_MOCK_SERVICES } from './config.js';

/**
 * La autenticación, participantes, publicaciones y mensajería privada utilizan
 * el backend real.
 *
 * Los servicios de usuarios auxiliares permanecen simulados.
 */

// TypeScript infiere la firma completa de `userApi` (métodos, parámetros y retornos)
// sin necesidad de repetir una interfaz acá.
export const authService = userApi;

// Combina los métodos de `userMock` y reemplaza únicamente `getUsers` por la versión real.
// Como ambos devuelven `Promise<User[]>`, el contrato queda consistente.
export const userService = {
  ...userMock,
  getUsers: userApi.getUsers,
};

export const postService = postApi;
export const conversationService = conversationApi;
export const messageService = messageApi;

// Reexporta ambas constantes manteniendo sus tipos (`ServiceMode` y `boolean`).
export { SERVICE_MODE, USE_MOCK_SERVICES };

// `: void` indica que esta función no retorna ningún valor, solo ejecuta `mockDb.resetAll()`.
export function resetDemoData(): void {
  if (!USE_MOCK_SERVICES) return;

  mockDb.resetAll();
}