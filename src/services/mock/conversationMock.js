import { generateId } from '../../utils/idGenerator.js';
import { mockDb, simulateLatency } from './mockDb.js';

function hasBothParticipants(participantIds, userA, userB) {
  if (!Array.isArray(participantIds) || participantIds.length !== 2) return false;
  return participantIds.includes(userA) && participantIds.includes(userB);
}

function isMessageUnreadForUser(message, userId) {
  if (!message || !userId) return false;
  if (message.senderId === userId) return false;
  const readBy = Array.isArray(message.readBy) ? message.readBy : [message.senderId];
  return !readBy.includes(userId);
}

export const conversationMock = {
  async getConversations(userId) {
    await simulateLatency();
    if (!userId) return [];

    const conversations = mockDb.getConversations();
    const messages = mockDb.getMessages();

    return conversations
      .filter((conv) => Array.isArray(conv.participantIds) && conv.participantIds.includes(userId))
      .map((conv) => {
        const convMessages = messages
          .filter((msg) => msg.conversationId === conv.id)
          .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
        const lastMessage = convMessages[convMessages.length - 1] || null;
        const unreadCount = convMessages.reduce(
          (count, msg) => (isMessageUnreadForUser(msg, userId) ? count + 1 : count),
          0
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

  async getConversationByParticipants(userId, participantId) {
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

  async createConversation(data) {
    await simulateLatency();
    const participantIds = Array.isArray(data?.participantIds)
      ? [...new Set(data.participantIds.filter(Boolean))]
      : [];

    if (participantIds.length !== 2) {
      throw new Error('Una conversación privada requiere exactamente dos participantes distintos.');
    }

    const [userA, userB] = participantIds;
    const conversations = mockDb.getConversations();
    const existing = conversations.find((conv) =>
      hasBothParticipants(conv.participantIds, userA, userB)
    );

    // Regla fundamental: nunca duplicar conversaciones entre el mismo par de participantes
    if (existing) {
      return existing;
    }

    const now = new Date().toISOString();
    const newConversation = {
      id: generateId('conv'),
      participantIds: [userA, userB],
      createdAt: now,
      updatedAt: now,
    };

    mockDb.saveConversations([newConversation, ...conversations]);
    return newConversation;
  },

  async getConversationById(id) {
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
