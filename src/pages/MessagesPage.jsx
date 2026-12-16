import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChatWindow } from '../components/chat/ChatWindow.jsx';
import { ConversationSidebar } from '../components/chat/ConversationSidebar.jsx';
import { ConfirmModal } from '../components/common/ConfirmModal.jsx';
import { ErrorBanner } from '../components/common/ErrorBanner.jsx';
import { useConfirm } from '../hooks/useConfirm.js';
import { useMessaging } from '../hooks/useMessaging.js';
import { useUsers } from '../hooks/useUsers.js';
import { useNotifications } from '../context/NotificationsContext.jsx';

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

  const [mobilePanel, setMobilePanel] = useState('list');
  const { dialogState, requestConfirm, closeConfirm, handleConfirm } = useConfirm();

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
    openChatWithParticipant(targetParticipantId).then((conv) => {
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

  const peerUser = useMemo(() => {
    if (!activeConversation || !activeUserId) return null;
    const peerId = activeConversation.participantIds.find((id) => id !== activeUserId);
    return peerId ? usersById[peerId] || null : null;
  }, [activeConversation, activeUserId, usersById]);

  const handleSelectConversation = async (conversation) => {
    await selectConversation(conversation);
    setMobilePanel('chat');
  };

  const handleSelectParticipant = async (participantId) => {
    const conv = await openChatWithParticipant(participantId);
    if (conv) {
      setMobilePanel('chat');
    }
  };

  const handleRequestDeleteMessage = (message) => {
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
