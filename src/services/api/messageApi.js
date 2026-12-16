import { httpClient } from './httpClient.js';

/**
 * Contrato HTTP para Mensajes Privados y Estado de Lectura:
 * - GET    /api/conversations/:id/messages
 * - POST   /api/conversations/:id/messages
 * - PATCH  /api/conversations/:id/read
 * - GET    /api/messages/unread?userId=:userId
 * - DELETE /api/messages/:id
 */
export const messageApi = {
  async getMessages(conversationId) {
    return httpClient.get(`/api/conversations/${encodeURIComponent(conversationId)}/messages`);
  },

  async sendMessage(conversationId, data) {
    return httpClient.post(`/api/conversations/${encodeURIComponent(conversationId)}/messages`, data);
  },

  async markConversationAsRead(conversationId, userId) {
    return httpClient.patch(
      `/api/conversations/${encodeURIComponent(conversationId)}/read`,
      { userId },
      {
        headers: userId ? { 'X-Active-User-Id': userId } : {},
      }
    );
  },

  async getUnreadSummary(userId) {
    const query = userId ? `?userId=${encodeURIComponent(userId)}` : '';
    return httpClient.get(`/api/messages/unread${query}`, {
      headers: userId ? { 'X-Active-User-Id': userId } : {},
    });
  },

  async deleteMessage(id, requesterId) {
    return httpClient.delete(`/api/messages/${encodeURIComponent(id)}`, {
      headers: requesterId ? { 'X-Active-User-Id': requesterId } : {},
    });
  },
};
