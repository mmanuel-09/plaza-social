import { useCallback, useEffect, useRef, useState } from 'react';
import type { Conversation, Message } from '../types/models';
import { conversationService, messageService } from '../services/index.js';
import { useActiveUser } from '../context/ActiveUserContext.jsx';

/**
 * Hook de mensajería privada.
 * Mantiene estrictamente separadas las conversaciones del muro público, evita duplicar
 * conversaciones entre los mismos dos participantes y actualiza el estado de lectura.
 */
function notifyConversationsUpdated(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('plaza:conversations-updated'));
  }
}

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

export function useMessaging(activeUserId?: string | null) {
  const { runWithCsrf } = useActiveUser();

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversation, setActiveConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoadingConversations, setIsLoadingConversations] = useState<boolean>(true);
  const [isLoadingMessages, setIsLoadingMessages] = useState<boolean>(false);
  const [isSending, setIsSending] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Referencias para identificar el contexto vigente de las operaciones asíncronas.
  const activeUserIdRef = useRef<string | null | undefined>(activeUserId);
  const activeConversationIdRef = useRef<string | null>(activeConversation?.id ?? null);

  // Identificadores para descartar respuestas de cargas anteriores.
  const conversationsRequestIdRef = useRef<number>(0);
  const messagesRequestIdRef = useRef<number>(0);

  // Mantiene sincronizada la referencia del usuario.
  useEffect(() => {
    activeUserIdRef.current = activeUserId;
  }, [activeUserId]);

  // Mantiene sincronizada la referencia de la conversación.
  useEffect(() => {
    activeConversationIdRef.current = activeConversation?.id ?? null;
  }, [activeConversation?.id]);

  const isCurrentUser = (userId: string | null | undefined): boolean =>
    activeUserIdRef.current === userId;

  const isCurrentConversation = (conversationId: string | null | undefined): boolean =>
    activeConversationIdRef.current === conversationId;

  const isCurrentContext = (
    userId: string | null | undefined,
    conversationId: string | null | undefined,
  ): boolean => isCurrentUser(userId) && isCurrentConversation(conversationId);

  const loadConversations = useCallback(async (): Promise<void> => {
    const requestId = ++conversationsRequestIdRef.current;
    const userId = activeUserId;

    if (!userId) {
      if (
        requestId !== conversationsRequestIdRef.current ||
        !isCurrentUser(userId)
      ) {
        return;
      }

      setConversations([]);
      setIsLoadingConversations(false);
      return;
    }

    setIsLoadingConversations(true);
    setError(null);

    try {
      const response = await conversationService.getConversations();
      const list = Array.isArray(response)
        ? response
        : response?.conversations;

      if (!Array.isArray(list)) {
        throw new Error('El servidor devolvió un listado de conversaciones inválido.');
      }

      if (
        requestId !== conversationsRequestIdRef.current ||
        !isCurrentUser(userId)
      ) {
        return;
      }

      setConversations(list);
    } catch (err) {
      if (
        requestId !== conversationsRequestIdRef.current ||
        !isCurrentUser(userId)
      ) {
        return;
      }

      setError(getErrorMessage(err, 'No se pudieron cargar las conversaciones privadas.'));
    } finally {
      if (
        requestId === conversationsRequestIdRef.current &&
        isCurrentUser(userId)
      ) {
        setIsLoadingConversations(false);
      }
    }
  }, [activeUserId]);

  useEffect(() => {
    // Invalida cualquier carga de mensajes del contexto anterior.
    messagesRequestIdRef.current += 1;

    activeConversationIdRef.current = null;
    setActiveConversation(null);
    setMessages([]);
    setIsLoadingMessages(false);
    setIsSending(false);
    void loadConversations();
  }, [loadConversations]);

  const loadMessagesForConversation = useCallback(
    async (conversationId?: string | null): Promise<void> => {
      const requestId = ++messagesRequestIdRef.current;
      const userId = activeUserIdRef.current;

      if (!conversationId) {
        if (
          requestId !== messagesRequestIdRef.current ||
          !isCurrentUser(userId) ||
          !isCurrentConversation(conversationId)
        ) {
          return;
        }

        setMessages([]);
        setIsLoadingMessages(false);
        return;
      }

      setIsLoadingMessages(true);
      setError(null);

      try {
        const response = await messageService.getMessages(conversationId);
        const list = Array.isArray(response) ? response : response?.messages;

        if (!Array.isArray(list)) {
          throw new Error('El servidor devolvió un listado de mensajes inválido.');
        }

        if (
          requestId !== messagesRequestIdRef.current ||
          !isCurrentContext(userId, conversationId)
        ) {
          return;
        }

        setMessages(list);
      } catch (err) {
        if (
          requestId !== messagesRequestIdRef.current ||
          !isCurrentContext(userId, conversationId)
        ) {
          return;
        }

        setError(getErrorMessage(err, 'No se pudieron cargar los mensajes de la conversación.'));
      } finally {
        if (
          requestId === messagesRequestIdRef.current &&
          isCurrentContext(userId, conversationId)
        ) {
          setIsLoadingMessages(false);
        }
      }
    },
    [],
  );

  useEffect(() => {
    // `addEventListener` entrega un `Event` genérico: validamos `instanceof CustomEvent`
    // y que `detail.conversationId` sea string antes de leerlo.
    const handleActiveMessagesUpdated = (event: Event): void => {
      if (!(event instanceof CustomEvent)) return;

      const detail: unknown = event.detail;
      const targetId =
        typeof detail === 'object' &&
        detail !== null &&
        'conversationId' in detail &&
        typeof detail.conversationId === 'string'
          ? detail.conversationId
          : null;

      if (targetId && activeConversation?.id === targetId) {
        void loadMessagesForConversation(targetId);
        void loadConversations();
      }
    };

    const handleStorage = (): void => {
      void loadConversations();

      if (activeConversation?.id) {
        void loadMessagesForConversation(activeConversation.id);
      }
    };

    window.addEventListener(
      'plaza:active-conversation-messages-updated',
      handleActiveMessagesUpdated,
    );
    window.addEventListener('storage', handleStorage);

    return () => {
      window.removeEventListener(
        'plaza:active-conversation-messages-updated',
        handleActiveMessagesUpdated,
      );
      window.removeEventListener('storage', handleStorage);
    };
  }, [activeConversation?.id, loadConversations, loadMessagesForConversation]);

  const selectConversation = useCallback(
    async (conversation?: Conversation | null): Promise<void> => {
      const userId = activeUserId;

      if (!conversation) {
        activeConversationIdRef.current = null;
        messagesRequestIdRef.current += 1;
        setActiveConversation(null);
        setMessages([]);
        setIsLoadingMessages(false);
        return;
      }

      const conversationId = conversation.id;

      // Actualización inmediata para evitar referencias desactualizadas.
      activeConversationIdRef.current = conversationId;
      setActiveConversation(conversation);

      await loadMessagesForConversation(conversationId);

      if (!isCurrentContext(userId, conversationId)) return;

      if (userId) {
        try {
          await runWithCsrf((csrfToken) =>
            conversationService.markConversationAsRead(
              conversationId,
              userId,
              csrfToken,
            ),
          );
        } catch (err) {
          if (isCurrentContext(userId, conversationId)) {
            setError(getErrorMessage(err, 'No se pudo marcar la conversación como leída.'));
          }
          return;
        }

        if (!isCurrentContext(userId, conversationId)) return;

        await loadConversations();

        if (!isCurrentContext(userId, conversationId)) return;

        notifyConversationsUpdated();
      }
    },
    [activeUserId, loadConversations, loadMessagesForConversation, runWithCsrf],
  );

  /**
   * Selecciona un participante para chatear:
   * 1. Comprueba primero si ya existe una conversación entre ambos.
   * 2. Si existe, la recupera con su historial y marca los mensajes como leídos.
   * 3. Si no existe, crea una única conversación nueva.
   */
  const openChatWithParticipant = useCallback(
    async (participantId?: string | null): Promise<Conversation | null> => {
      const userId = activeUserId;

      if (!userId || !participantId || userId === participantId) {
        return null;
      }

      // Identifica esta apertura e invalida las solicitudes anteriores.
      const requestId = ++messagesRequestIdRef.current;

      setIsLoadingMessages(true);
      setError(null);

      let conversationId: string | null = null;

      try {
        let conversation = await conversationService.getConversationByParticipants(
          userId,
          participantId,
        );

        if (
          requestId !== messagesRequestIdRef.current ||
          !isCurrentUser(userId)
        ) {
          return null;
        }

        if (!conversation) {
          const response = await runWithCsrf((csrfToken) =>
            conversationService.createConversation(
              participantId,
              csrfToken,
            ),
          );
          // Narrowing sobre `CreatedConversationPayload`: si trae `.conversation`, la extrae.
          const created =
            response && 'conversation' in response
              ? response.conversation
              : response;

          if (!created || typeof created.id !== 'string') {
            throw new Error('El servidor devolvió una conversación inválida.');
          }

          conversation = created;

          if (
            requestId !== messagesRequestIdRef.current ||
            !isCurrentUser(userId)
          ) {
            return null;
          }
        }

        // Guardamos el ID en una `const` (`string`) porque TypeScript no conserva el narrowing
        // de una variable `let` dentro de los callbacks de `runWithCsrf`.
        const resolvedConversationId = conversation.id;
        conversationId = resolvedConversationId;

        // Actualización inmediata de la conversación activa.
        activeConversationIdRef.current = resolvedConversationId;
        setActiveConversation(conversation);

        await runWithCsrf((csrfToken) =>
          conversationService.markConversationAsRead(
            resolvedConversationId,
            userId,
            csrfToken,
          ),
        );

        if (
          requestId !== messagesRequestIdRef.current ||
          !isCurrentContext(userId, resolvedConversationId)
        ) {
          return null;
        }

        const [messagesResponse] = await Promise.all([
          messageService.getMessages(resolvedConversationId),
          loadConversations(),
        ]);

        if (
          requestId !== messagesRequestIdRef.current ||
          !isCurrentContext(userId, resolvedConversationId)
        ) {
          return null;
        }

        const loadedMessages = Array.isArray(messagesResponse)
          ? messagesResponse
          : messagesResponse?.messages;

        if (!Array.isArray(loadedMessages)) {
          throw new Error('El servidor devolvió un listado de mensajes inválido.');
        }

        setMessages(loadedMessages);
        notifyConversationsUpdated();

        return conversation;
      } catch (err) {
        if (
          requestId === messagesRequestIdRef.current &&
          isCurrentUser(userId) &&
          (!conversationId || isCurrentContext(userId, conversationId))
        ) {
          setError(getErrorMessage(err, 'No se pudo iniciar la conversación privada.'));
        }

        return null;
      } finally {
        if (
          requestId === messagesRequestIdRef.current &&
          isCurrentUser(userId) &&
          (!conversationId || isCurrentContext(userId, conversationId))
        ) {
          setIsLoadingMessages(false);
        }
      }
    },
    [activeUserId, loadConversations, runWithCsrf],
  );

  const sendMessage = useCallback(
    async (content: string): Promise<Message> => {
      const userId = activeUserId;
      const conversationId = activeConversation?.id;

      if (!conversationId || !userId) {
        throw new Error('Selecciona una conversación activa para enviar un mensaje.');
      }

      setIsSending(true);
      setError(null);

      try {
        const response = await runWithCsrf((csrfToken) =>
          messageService.sendMessage(conversationId, content, csrfToken),
        );
        const created =
          response && 'message' in response ? response.message : response;

        if (!created || typeof created.id !== 'string') {
          throw new Error('El servidor devolvió un mensaje inválido.');
        }

        if (!isCurrentContext(userId, conversationId)) return created;

        setMessages((prev) => [...prev, created]);

        await loadConversations();

        if (!isCurrentContext(userId, conversationId)) return created;

        notifyConversationsUpdated();
        return created;
      } catch (err) {
        if (isCurrentContext(userId, conversationId)) {
          setError(getErrorMessage(err, 'No se pudo enviar el mensaje privado.'));
        }

        throw err;
      } finally {
        if (isCurrentContext(userId, conversationId)) {
          setIsSending(false);
        }
      }
    },
    [activeConversation, activeUserId, loadConversations, runWithCsrf],
  );

  const deleteMessage = useCallback(
    async (messageId: string): Promise<void> => {
      const userId = activeUserId;
      const conversationId = activeConversation?.id ?? null;

      if (!userId) return;

      setError(null);

      try {
        // Quitamos el segundo argumento (`userId`) porque `messageApi.deleteMessage` solo recibe `id`.
        await messageService.deleteMessage(messageId);

        if (!isCurrentContext(userId, conversationId)) return;

        setMessages((prev) => prev.filter((msg) => msg.id !== messageId));

        await loadConversations();

        if (!isCurrentContext(userId, conversationId)) return;

        notifyConversationsUpdated();
      } catch (err) {
        if (isCurrentContext(userId, conversationId)) {
          setError(getErrorMessage(err, 'No se pudo eliminar el mensaje.'));
        }

        throw err;
      }
    },
    [activeUserId, activeConversation, loadConversations],
  );

  return {
    conversations,
    activeConversation,
    messages,
    isLoadingConversations,
    isLoadingMessages,
    isSending,
    error,
    clearError: (): void => setError(null),
    reloadConversations: loadConversations,
    selectConversation,
    openChatWithParticipant,
    sendMessage,
    deleteMessage,
  };
}