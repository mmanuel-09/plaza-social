import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { Conversation, Message, User } from '../types/models';
import { ChatWindow } from '../components/chat/ChatWindow.js';
import { ConversationSidebar } from '../components/chat/ConversationSidebar.js';
import { ConfirmModal } from '../components/common/ConfirmModal.js';
import { ErrorBanner } from '../components/common/ErrorBanner.js';
import { useConfirm } from '../hooks/useConfirm.js';
import { useMessaging } from '../hooks/useMessaging.js';
import { useUsers } from '../hooks/useUsers.js';
import { useNotifications } from '../context/NotificationsContext.js';

// Si alguien escribe 'sidebar' o 'thread' por error en móvil, tsc avisa acá en lugar de ocultar ambos paneles.
type MobilePanel = 'list' | 'chat';

export function MessagesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { activeUserId, otherUsers, usersById } = useUsers();
  const { setActiveOpenConversationId } = useNotifications();
  const {
    conversations,
    activeConversation,
    messages,
    isLoadingConversations,
    isLoadingMessages,
    isSending,
    error,
    clearError,
    reloadConversations,
    selectConversation,
    openChatWithParticipant,
    sendMessage,
    deleteMessage,
  } = useMessaging(activeUserId);

  const [mobilePanel, setMobilePanel] = useState<MobilePanel>('list');
  const { dialogState, requestConfirm, closeConfirm, handleConfirm } = useConfirm();

  // `searchParams.get` devuelve `string | null`: si falta `?participant=`, el guard de abajo corta el efecto.
  const targetParticipantId = searchParams.get('participant');

  useEffect(() => {
    setActiveOpenConversationId(activeConversation?.id || null);
    return () => {
      setActiveOpenConversationId(null);
    };
  }, [activeConversation?.id, setActiveOpenConversationId]);

  useEffect(() => {
    if (!targetParticipantId || !activeUserId) return;
    if (targetParticipantId === activeUserId) {
      setSearchParams({}, { replace: true });
      return;
    }

    let cancelled = false;
    // `void` explicita que la promesa se gestiona con `.then()` (y `openChatWithParticipant` captura sus propios errores).
    void openChatWithParticipant(targetParticipantId).then((conv) => {
      if (!cancelled && conv) {
        setMobilePanel('chat');
      }
      if (!cancelled) {
        setSearchParams({}, { replace: true });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [targetParticipantId, activeUserId, openChatWithParticipant, setSearchParams]);

  useEffect(() => {
    setMobilePanel('list');
  }, [activeUserId]);

  // Sin `User | null`, el retorno podría inferirse con `undefined` y romper la expectativa de `ChatWindow`.
  const peerUser = useMemo<User | null>(() => {
    if (!activeConversation || !activeUserId) return null;
    const peerId = activeConversation.participantIds.find((id) => id !== activeUserId);
    return peerId ? usersById[peerId] || null : null;
  }, [activeConversation, activeUserId, usersById]);

  // Sin `conversation: Conversation`, cae en `any` (TS7006) y no detectaría si cambia la firma en `ConversationSidebar`.
  const handleSelectConversation = async (
    conversation: Conversation,
  ): Promise<void> => {
    await selectConversation(conversation);
    setMobilePanel('chat');
  };

  // Protege que `ConversationSidebar` pase el `id` (string) y no el objeto `User` completo.
  const handleSelectParticipant = async (
    participantId: string,
  ): Promise<void> => {
    const conv = await openChatWithParticipant(participantId);
    if (conv) {
      setMobilePanel('chat');
    }
  };

  // Garantiza que `ChatWindow` y `MessageBubble` envíen el `Message` completo antes de leer `message.id`.
  const handleRequestDeleteMessage = (message: Message): void => {
    requestConfirm({
      title: 'Eliminar mensaje privado',
      description:
        '¿Deseas eliminar este mensaje de la conversación privada? Esta acción no afecta al muro general.',
      confirmLabel: 'Eliminar',
      tone: 'danger',
      onConfirm: () => deleteMessage(message.id),
    });
  };

  return (
    <div className="relative h-full">
      {error ? (
        <div className="p-3 border-b border-[var(--color-border)] bg-[var(--color-bg)]">
          <ErrorBanner message={error} onDismiss={clearError} onRetry={reloadConversations} />
        </div>
      ) : null}

      <div className="chat-workspace">
        <div className={mobilePanel === 'chat' ? 'hidden md:flex md:min-h-0' : 'flex min-h-0'}>
          <div className="w-full min-h-0 flex">
            <ConversationSidebar
              activeUserId={activeUserId}
              otherUsers={otherUsers}
              usersById={usersById}
              conversations={conversations}
              activeConversationId={activeConversation?.id || null}
              isLoading={isLoadingConversations}
              onSelectConversation={handleSelectConversation}
              onSelectParticipant={handleSelectParticipant}
            />
          </div>
        </div>

        <div className={mobilePanel === 'list' ? 'hidden md:flex md:min-h-0' : 'flex min-h-0'}>
          <div className="w-full min-h-0 flex">
            <ChatWindow
              conversation={activeConversation}
              peerUser={peerUser}
              activeUserId={activeUserId}
              usersById={usersById}
              messages={messages}
              isLoadingMessages={isLoadingMessages}
              isSending={isSending}
              onSendMessage={sendMessage}
              onRequestDeleteMessage={handleRequestDeleteMessage}
              onBackToList={() => setMobilePanel('list')}
            />
          </div>
        </div>
      </div>

      <ConfirmModal
        isOpen={dialogState.isOpen}
        title={dialogState.title}
        description={dialogState.description}
        confirmLabel={dialogState.confirmLabel}
        tone={dialogState.tone}
        onConfirm={handleConfirm}
        onCancel={closeConfirm}
      />
    </div>
  );
}