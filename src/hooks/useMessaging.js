import { useCallback, useEffect, useState } from 'react';
import { conversationService, messageService } from '../services/index.js';

/**
 * Hook de mensajería privada.
 * Mantiene estrictamente separadas las conversaciones del muro público, evita duplicar
 * conversaciones entre los mismos dos participantes y actualiza el estado de lectura.
 */
function notifyConversationsUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('plaza:conversations-updated'));
  }
}

export function useMessaging(activeUserId) {
  const [conversations, setConversations] = useState([]);
  const [activeConversation, setActiveConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [isLoadingConversations, setIsLoadingConversations] = useState(true);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState(null);

  const loadConversations = useCallback(async () => {
    if (!activeUserId) {
      setConversations([]);
      setIsLoadingConversations(false);
      return;
    }

    setIsLoadingConversations(true);
    setError(null);
    try {
      const list = await conversationService.getConversations(activeUserId);
      setConversations(Array.isArray(list) ? list : []);
    } catch (err) {
      setError(err.message || 'No se pudieron cargar las conversaciones privadas.');
    } finally {
      setIsLoadingConversations(false);
    }
  }, [activeUserId]);

  useEffect(() => {
    setActiveConversation(null);
    setMessages([]);
    loadConversations();
  }, [loadConversations]);

  const loadMessagesForConversation = useCallback(async (conversationId) => {
    if (!conversationId) {
      setMessages([]);
      return;
    }
    setIsLoadingMessages(true);
    setError(null);
    try {
      const list = await messageService.getMessages(conversationId);
      setMessages(Array.isArray(list) ? list : []);
    } catch (err) {
      setError(err.message || 'No se pudieron cargar los mensajes de la conversación.');
    } finally {
      setIsLoadingMessages(false);
    }
  }, []);

  useEffect(() => {
    const handleActiveMessagesUpdated = (event) => {
      const targetId = event?.detail?.conversationId;
      if (targetId && activeConversation?.id === targetId) {
        loadMessagesForConversation(targetId);
        loadConversations();
      }
    };

    const handleStorage = () => {
      loadConversations();
      if (activeConversation?.id) {
        loadMessagesForConversation(activeConversation.id);
      }
    };

    window.addEventListener(
      'plaza:active-conversation-messages-updated',
      handleActiveMessagesUpdated
    );
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(
        'plaza:active-conversation-messages-updated',
        handleActiveMessagesUpdated
      );
      window.removeEventListener('storage', handleStorage);
    };
  }, [activeConversation?.id, loadConversations, loadMessagesForConversation]);

  const selectConversation = useCallback(
    async (conversation) => {
      if (!conversation) {
        setActiveConversation(null);
        setMessages([]);
        return;
      }
      setActiveConversation(conversation);
      await loadMessagesForConversation(conversation.id);
      if (activeUserId) {
        await messageService.markConversationAsRead(conversation.id, activeUserId);
        await loadConversations();
        notifyConversationsUpdated();
      }
    },
    [activeUserId, loadConversations, loadMessagesForConversation]
  );

  /**
   * Selecciona un participante para chatear:
   * 1. Comprueba primero si ya existe una conversación entre ambos.
   * 2. Si existe, la recupera con su historial y marca los mensajes como leídos.
   * 3. Si no existe, crea una única conversación nueva.
   */
  const openChatWithParticipant = useCallback(
    async (participantId) => {
      if (!activeUserId || !participantId || activeUserId === participantId) {
        return null;
      }

      setIsLoadingMessages(true);
      setError(null);
      try {
        let conversation = await conversationService.getConversationByParticipants(
          activeUserId,
          participantId
        );

        if (!conversation) {
          conversation = await conversationService.createConversation({
            participantIds: [activeUserId, participantId],
          });
        }

        setActiveConversation(conversation);
        await messageService.markConversationAsRead(conversation.id, activeUserId);
        const [loadedMessages] = await Promise.all([
          messageService.getMessages(conversation.id),
          loadConversations(),
        ]);

        setMessages(Array.isArray(loadedMessages) ? loadedMessages : []);
        notifyConversationsUpdated();
        return conversation;
      } catch (err) {
        setError(err.message || 'No se pudo iniciar la conversación privada.');
        return null;
      } finally {
        setIsLoadingMessages(false);
      }
    },
    [activeUserId, loadConversations]
  );

  const sendMessage = useCallback(
    async (content) => {
      if (!activeConversation || !activeUserId) {
        throw new Error('Selecciona una conversación activa para enviar un mensaje.');
      }

      setIsSending(true);
      setError(null);
      try {
        const created = await messageService.sendMessage(activeConversation.id, {
          senderId: activeUserId,
          content,
        });
        setMessages((prev) => [...prev, created]);
        await loadConversations();
        notifyConversationsUpdated();
        return created;
      } catch (err) {
        setError(err.message || 'No se pudo enviar el mensaje privado.');
        throw err;
      } finally {
        setIsSending(false);
      }
    },
    [activeConversation, activeUserId, loadConversations]
  );

  const deleteMessage = useCallback(
    async (messageId) => {
      if (!activeUserId) return;
      setError(null);
      try {
        await messageService.deleteMessage(messageId, activeUserId);
        setMessages((prev) => prev.filter((msg) => msg.id !== messageId));
        await loadConversations();
        notifyConversationsUpdated();
      } catch (err) {
        setError(err.message || 'No se pudo eliminar el mensaje.');
        throw err;
      }
    },
    [activeUserId, loadConversations]
  );

  return {
    conversations,
    activeConversation,
    messages,
    isLoadingConversations,
    isLoadingMessages,
    isSending,
    error,
    clearError: () => setError(null),
    reloadConversations: loadConversations,
    selectConversation,
    openChatWithParticipant,
    sendMessage,
    deleteMessage,
  };
}
