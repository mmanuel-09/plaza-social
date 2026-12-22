import type { Conversation, ConversationSummary, Message } from '../../types/models';
import { generateId } from '../../utils/idGenerator.js';
import { mockDb, simulateLatency } from './mockDb.js';

// Permite que el array reciba opcionalmente valores nulos o undefined
// y deja que la función los filtre en tiempo de ejecución igual que en el JS original.
export interface CreateConversationInput {
  participantIds?: Array<string | null | undefined>;
}

function hasBothParticipants(
  participantIds: string[],
  userA: string,
  userB: string,
): boolean {
  if (!Array.isArray(participantIds) || participantIds.length !== 2) return false;
  return participantIds.includes(userA) && participantIds.includes(userB);
}

function isMessageUnreadForUser(
  message: Message | null | undefined,
  userId?: string | null,
): boolean {
  if (!message || !userId) return false;
  if (message.senderId === userId) return false;
  const readBy = Array.isArray(message.readBy) ? message.readBy : [message.senderId];
  return !readBy.includes(userId);
}

export const conversationMock = {
  // Devuelve `ConversationSummary[]`: cada conversación ya incluye último mensaje y conteo.
  async getConversations(userId?: string | null): Promise<ConversationSummary[]> {
    await simulateLatency();
    if (!userId) return [];

    const conversations = mockDb.getConversations();
    const messages = mockDb.getMessages();

    return conversations
      .filter((conv) => Array.isArray(conv.participantIds) && conv.participantIds.includes(userId))
      .map((conv): ConversationSummary => {
        const convMessages = messages
          .filter((msg) => msg.conversationId === conv.id)
          .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
        const lastMessage = convMessages[convMessages.length - 1] || null;
        const unreadCount = convMessages.reduce(
          (count, msg) => (isMessageUnreadForUser(msg, userId) ? count + 1 : count),
          0,
        );

        return {
          ...conv,
          lastMessage,
          messageCount: convMessages.length,
          unreadCount,
          hasUnread: unreadCount > 0,
        };
      })
      .sort((a, b) => {
        const timeA = new Date(a.lastMessage?.createdAt || a.updatedAt || a.createdAt).getTime();
        const timeB = new Date(b.lastMessage?.createdAt || b.updatedAt || b.createdAt).getTime();
        return timeB - timeA;
      });
  },

  async getConversationByParticipants(
    userId?: string | null,
    participantId?: string | null,
  ): Promise<Conversation | null> {
    await simulateLatency(60);
    if (!userId || !participantId || userId === participantId) {
      return null;
    }

    const conversations = mockDb.getConversations();
    return (
      conversations.find((conv) => hasBothParticipants(conv.participantIds, userId, participantId)) ||
      null
    );
  },

  async createConversation(data?: CreateConversationInput): Promise<Conversation> {
    await simulateLatency();
    // Predicado de tipo `(id): id is string`: además de filtrar valores vacíos en ejecución,
    // le asegura al compilador que el resultado es `string[]` (sin null ni undefined).
    const participantIds = Array.isArray(data?.participantIds)
      ? [...new Set(data.participantIds.filter((id): id is string => Boolean(id)))]
      : [];

    if (participantIds.length !== 2) {
      throw new Error('Una conversación privada requiere exactamente dos participantes distintos.');
    }

    const [userA, userB] = participantIds;
    const conversations = mockDb.getConversations();
    const existing = conversations.find((conv) =>
      hasBothParticipants(conv.participantIds, userA, userB),
    );

    // Regla fundamental: nunca duplicar conversaciones entre el mismo par de participantes
    if (existing) {
      return existing;
    }

    const now = new Date().toISOString();
    const newConversation: Conversation = {
      id: generateId('conv'),
      participantIds: [userA, userB],
      createdAt: now,
      updatedAt: now,
    };

    mockDb.saveConversations([newConversation, ...conversations]);
    return newConversation;
  },

  async getConversationById(id?: string | null): Promise<Conversation> {
    await simulateLatency(60);
    if (!id) {
      throw new Error('Se requiere un ID de conversación válido.');
    }

    const conversations = mockDb.getConversations();
    const found = conversations.find((conv) => conv.id === id);
    if (!found) {
      throw new Error(`Conversación no encontrada (${id}).`);
    }
    return found;
  },
};