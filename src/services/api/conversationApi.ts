import type { Conversation } from '../../types/models';
// Importamos el tipo nuevo que ya agregaste en src/types/api.ts
import type {
  ConversationsPayload,
  CreatedConversationPayload,
} from '../../types/api';
import { httpClient, unwrapApiData } from './httpClient.js';

/**
 * Contrato HTTP para Conversaciones Privadas:
 * - GET   /api/conversations
 * - GET   /api/conversations/:id
 * - POST  /api/conversations
 * - PATCH /api/conversations/:id/read
 */
export const conversationApi = {
  async getConversations(): Promise<ConversationsPayload> {
    const response = await httpClient.get('/api/conversations');
    return unwrapApiData<ConversationsPayload>(response, 'conversaciones');
  },

  async getConversationByParticipants(
    userId: string,
    participantId: string,
  ): Promise<Conversation | null> {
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
          conv.participantIds.includes(participantId),
      ) || null
    );
  },

  // Cambio clave: ahora devuelve CreatedConversationPayload porque la respuesta
  // puede venir como la conversación directa o como { conversation: ... }.
  async createConversation(
    participantId: string,
    csrfToken: string,
  ): Promise<CreatedConversationPayload> {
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
      },
    );
    return unwrapApiData<CreatedConversationPayload>(response, 'conversación');
  },

  async getConversationById(id: string): Promise<Conversation> {
    const response = await httpClient.get(
      `/api/conversations/${encodeURIComponent(id)}`,
    );
    return unwrapApiData<Conversation>(response, 'conversación');
  },

  async markConversationAsRead(
    conversationId: string,
    userId: string,
    csrfToken: string,
  ): Promise<unknown> {
    return httpClient.patch(
      `/api/conversations/${encodeURIComponent(conversationId)}/read`,
      { userId },
      {
        headers: { 'X-CSRF-Token': csrfToken },
      },
    );
  },
};