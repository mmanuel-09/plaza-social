import { userMock } from './mock/userMock.js';
import { conversationMock } from './mock/conversationMock.js';
import { messageMock } from './mock/messageMock.js';
import { mockDb } from './mock/mockDb.js';
import { userApi } from './api/userApi.js';
import { postApi } from './api/postApi.js';
import { SERVICE_MODE, USE_MOCK_SERVICES } from './config.js';

/**
 * La autenticación y las publicaciones utilizan el backend.
 * Los usuarios, las conversaciones y los mensajes continúan usando datos simulados.
 */
export const authService = userApi;
export const userService = userMock;
export const postService = postApi;
export const conversationService = conversationMock;
export const messageService = messageMock;

export { SERVICE_MODE, USE_MOCK_SERVICES };

export function resetDemoData() {
  if (!USE_MOCK_SERVICES) return;
  mockDb.resetAll();
}