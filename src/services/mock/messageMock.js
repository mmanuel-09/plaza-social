import { generateId } from '../../utils/idGenerator.js';
import { mockDb, simulateLatency } from './mockDb.js';

function isMessageUnreadForUser(message, userId) {
  if (!message || !userId) return false;
  if (message.senderId === userId) return false;
  const readBy = Array.isArray(message.readBy) ? message.readBy : [message.senderId];
  return !readBy.includes(userId);
}

export const messageMock = {
  async getMessages(conversationId) {
    await simulateLatency();
    if (!conversationId) return [];

    const messages = mockDb.getMessages();
    return messages
      .filter((msg) => msg.conversationId === conversationId)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  },

  async sendMessage(conversationId, data) {
    await simulateLatency(90);
    const senderId = data?.senderId;
    const content = data?.content?.trim();

    if (!conversationId) {
      throw new Error('Se requiere una conversación activa para enviar el mensaje.');
    }
    if (!senderId) {
      throw new Error('Se requiere identificar al remitente.');
    }
    if (!content) {
      throw new Error('Escribe un mensaje antes de enviar.');
    }

    const conversations = mockDb.getConversations();
    const convIndex = conversations.findIndex((conv) => conv.id === conversationId);
    if (convIndex === -1) {
      throw new Error('La conversación seleccionada no existe.');
    }

    const conversation = conversations[convIndex];
    if (!conversation.participantIds.includes(senderId)) {
      throw new Error('El remitente no forma parte de esta conversación privada.');
    }

    const now = new Date().toISOString();
    const newMessage = {
      id: generateId('msg'),
      conversationId,
      senderId,
      content,
      createdAt: now,
      // El propio remitente ya leyó su mensaje: nunca genera notificación para sí mismo
      readBy: [senderId],
    };

    const messages = mockDb.getMessages();
    mockDb.saveMessages([...messages, newMessage]);

    const nextConversations = [...conversations];
    nextConversations[convIndex] = {
      ...conversation,
      updatedAt: now,
    };
    mockDb.saveConversations(nextConversations);

    return newMessage;
  },

  async markConversationAsRead(conversationId, userId) {
    await simulateLatency(40);
    if (!conversationId || !userId) {
      return { conversationId, userId, markedCount: 0 };
    }

    const messages = mockDb.getMessages();
    let markedCount = 0;

    const nextMessages = messages.map((msg) => {
      if (msg.conversationId !== conversationId) return msg;
      const currentReadBy = Array.isArray(msg.readBy) ? msg.readBy : [msg.senderId];
      if (currentReadBy.includes(userId)) {
        return msg;
      }
      markedCount += 1;
      return {
        ...msg,
        readBy: [...new Set([...currentReadBy, userId])],
      };
    });

    if (markedCount > 0) {
      mockDb.saveMessages(nextMessages);
    }

    return { conversationId, userId, markedCount };
  },

  async getUnreadSummary(userId) {
    await simulateLatency(50);
    if (!userId) {
      return { totalUnread: 0, byConversation: {}, unreadMessages: [] };
    }

    const conversations = mockDb.getConversations();
    const userConversationIds = new Set(
      conversations
        .filter((conv) => Array.isArray(conv.participantIds) && conv.participantIds.includes(userId))
        .map((conv) => conv.id)
    );

    const messages = mockDb.getMessages();
    const seenMessageIds = new Set();
    const byConversation = {};
    const unreadMessages = [];

    for (const msg of messages) {
      if (!msg?.id || seenMessageIds.has(msg.id)) continue;
      if (!userConversationIds.has(msg.conversationId)) continue;
      if (!isMessageUnreadForUser(msg, userId)) continue;

      seenMessageIds.add(msg.id);
      byConversation[msg.conversationId] = (byConversation[msg.conversationId] || 0) + 1;
      unreadMessages.push(msg);
    }

    unreadMessages.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    return {
      totalUnread: unreadMessages.length,
      byConversation,
      unreadMessages,
    };
  },

  async deleteMessage(id, requesterId) {
    await simulateLatency(80);
    const messages = mockDb.getMessages();
    const target = messages.find((msg) => msg.id === id);

    if (!target) {
      throw new Error('El mensaje no existe.');
    }

    if (requesterId && target.senderId !== requesterId) {
      throw new Error('Solo el remitente puede eliminar su propio mensaje.');
    }

    const nextMessages = messages.filter((msg) => msg.id !== id);
    mockDb.saveMessages(nextMessages);
    return { deleted: true, id };
  },
};
