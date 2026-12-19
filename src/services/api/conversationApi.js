import { httpClient, unwrapApiData } from './httpClient.js';

/**
 * Contrato HTTP para Conversaciones Privadas:
 * - GET  /api/conversations
 * - GET  /api/conversations/:id
 * - POST /api/conversations
 * - PATCH /api/conversations/:id/read
 */
export const conversationApi = {
  async getConversations() {
    const response = await httpClient.get('/api/conversations');
    return unwrapApiData(response, 'conversaciones');
  },

  async getConversationByParticipants(userId, participantId) {
    const response = await this.getConversations();
    const conversations = Array.isArray(response)
      ? response
      : response?.conversations;

    if (!Array.isArray(conversations)) {
      throw new Error('El servidor devolvió un listado de conversaciones inválido.');
    }

    return (
      conversations.find(
        (conv) =>
          Array.isArray(conv.participantIds) &&
          conv.participantIds.includes(userId) &&
          conv.participantIds.includes(participantId)
      ) || null
    );
  },

  async createConversation(participantId, csrfToken) {
    if (
      typeof participantId !== 'string' ||
      !/^[\da-f]{24}$/i.test(participantId)
    ) {
      throw new Error('El destinatario debe tener un ObjectId válido.');
    }

    const response = await httpClient.post(
      '/api/conversations',
      { participantId },
      {
        headers: { 'X-CSRF-Token': csrfToken },
      }
    );
    return unwrapApiData(response, 'conversación');
  },

  async getConversationById(id) {
    const response = await httpClient.get(
      `/api/conversations/${encodeURIComponent(id)}`
    );
    return unwrapApiData(response, 'conversación');
  },

  async markConversationAsRead(conversationId, userId, csrfToken) {
    return httpClient.patch(
      `/api/conversations/${encodeURIComponent(conversationId)}/read`,
      { userId },
      {
        headers: { 'X-CSRF-Token': csrfToken },
      }
    );
  },
};
