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
export const authService = userApi;

export const userService = {
  ...userMock,
  getUsers: userApi.getUsers,
};

export const postService = postApi;
export const conversationService = conversationApi;
export const messageService = messageApi;

export { SERVICE_MODE, USE_MOCK_SERVICES };

export function resetDemoData() {
  if (!USE_MOCK_SERVICES) return;

  mockDb.resetAll();
}