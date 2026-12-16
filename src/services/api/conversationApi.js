import { httpClient } from './httpClient.js';

/**
 * Contrato HTTP para Conversaciones Privadas:
 * - GET  /api/conversations?userId=:userId
 * - GET  /api/conversations/:id
 * - POST /api/conversations
 */
export const conversationApi = {
  async getConversations(userId) {
    const query = userId ? `?userId=${encodeURIComponent(userId)}` : '';
    return httpClient.get(`/api/conversations${query}`);
  },

  async getConversationByParticipants(userId, participantId) {
    const conversations = await this.getConversations(userId);
    return (
      conversations.find(
        (conv) =>
          Array.isArray(conv.participantIds) &&
          conv.participantIds.includes(userId) &&
          conv.participantIds.includes(participantId)
      ) || null
    );
  },

  async createConversation(data) {
    return httpClient.post('/api/conversations', data);
  },

  async getConversationById(id) {
    return httpClient.get(`/api/conversations/${encodeURIComponent(id)}`);
  },
};
