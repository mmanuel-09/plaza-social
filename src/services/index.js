import { USE_MOCK_SERVICES, SERVICE_MODE } from './config.js';
import { userMock } from './mock/userMock.js';
import { postMock } from './mock/postMock.js';
import { conversationMock } from './mock/conversationMock.js';
import { messageMock } from './mock/messageMock.js';
import { mockDb } from './mock/mockDb.js';
import { userApi } from './api/userApi.js';
import { postApi } from './api/postApi.js';
import { conversationApi } from './api/conversationApi.js';
import { messageApi } from './api/messageApi.js';

/**
 * Fachada única de servicios para toda la aplicación.
 * Los hooks y contextos consumen únicamente estas interfaces asíncronas,
 * sin conocer si los datos provienen de localStorage (mock) o del backend REST (api).
 */
export const userService = USE_MOCK_SERVICES ? userMock : userApi;
export const postService = USE_MOCK_SERVICES ? postMock : postApi;
export const conversationService = USE_MOCK_SERVICES ? conversationMock : conversationApi;
export const messageService = USE_MOCK_SERVICES ? messageMock : messageApi;

export { SERVICE_MODE, USE_MOCK_SERVICES };

export function resetDemoData() {
  if (!USE_MOCK_SERVICES) return;
  mockDb.resetAll();
}
