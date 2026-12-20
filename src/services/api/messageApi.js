import { httpClient, unwrapApiData } from './httpClient.js';

/**
 * Contrato HTTP para Mensajes Privados y Estado de Lectura:
 * - GET    /api/conversations/:id/messages
 * - GET    /api/conversations/unread-summary
 * - POST   /api/conversations/:id/messages
 * - PATCH  /api/conversations/:id/read
 * - DELETE /api/messages/:id
 */
export const messageApi = {
  async getMessages(conversationId) {
    const response = await httpClient.get(
      `/api/conversations/${encodeURIComponent(conversationId)}/messages`
    );

    return unwrapApiData(response, 'mensajes');
  },

  async sendMessage(conversationId, content, csrfToken) {
    const response = await httpClient.post(
      `/api/conversations/${encodeURIComponent(conversationId)}/messages`,
      { content },
      { headers: { 'X-CSRF-Token': csrfToken } }
    );

    return unwrapApiData(response, 'mensaje');
  },

  async markConversationAsRead(conversationId, userId) {
    return httpClient.patch(
      `/api/conversations/${encodeURIComponent(conversationId)}/read`,
      { userId }
    );
  },

  async getUnreadSummary() {
    const response = await httpClient.get(
      '/api/conversations/unread-summary'
    );

    return unwrapApiData(response, 'resumen de mensajes no leídos');
  },

  async deleteMessage(id) {
    return httpClient.delete(`/api/messages/${encodeURIComponent(id)}`);
  },
};