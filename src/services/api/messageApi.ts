import type { UnreadSummary } from '../../types/models';
import type { MessagesPayload, SentMessagePayload } from '../../types/api';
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
  async getMessages(conversationId: string): Promise<MessagesPayload> {
    const response = await httpClient.get(
      `/api/conversations/${encodeURIComponent(conversationId)}/messages`,
    );

    return unwrapApiData<MessagesPayload>(response, 'mensajes');
  },

  async sendMessage(
    conversationId: string,
    content: string,
    csrfToken: string,
  ): Promise<SentMessagePayload> {
    const response = await httpClient.post(
      `/api/conversations/${encodeURIComponent(conversationId)}/messages`,
      { content },
      { headers: { 'X-CSRF-Token': csrfToken } },
    );

    return unwrapApiData<SentMessagePayload>(response, 'mensaje');
  },

  // Nota: a diferencia de conversationApi.markConversationAsRead, este método no envía X-CSRF-Token.
  // Se conserva tal cual por ahora para no mezclar cambios funcionales con la migración de tipos.
  async markConversationAsRead(
    conversationId: string,
    userId: string,
  ): Promise<unknown> {
    return httpClient.patch(
      `/api/conversations/${encodeURIComponent(conversationId)}/read`,
      { userId },
    );
  },

  async getUnreadSummary(): Promise<UnreadSummary> {
    const response = await httpClient.get(
      '/api/conversations/unread-summary',
    );

    return unwrapApiData<UnreadSummary>(response, 'resumen de mensajes no leídos');
  },

  async deleteMessage(id: string): Promise<unknown> {
    return httpClient.delete(`/api/messages/${encodeURIComponent(id)}`);
  },
};