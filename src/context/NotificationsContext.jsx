import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { messageService } from '../services/index.js';
import { useUsers } from '../hooks/useUsers.js';

const NotificationsContext = createContext(null);

const POLL_INTERVAL_MS = 4000;

export function NotificationsProvider({ children }) {
  const { activeUserId } = useUsers();
  const [totalUnread, setTotalUnread] = useState(0);
  const [unreadByConversation, setUnreadByConversation] = useState({});
  const [activeToast, setActiveToast] = useState(null);

  const openConversationIdRef = useRef(null);
  const sessionStartedAtRef = useRef(Date.now());
  const notifiedKeysRef = useRef(new Set());
  const toastTimerRef = useRef(null);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setActiveToast(null);
  }, []);

  const showToast = useCallback((message) => {
    if (!message) return;
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setActiveToast(message);
    toastTimerRef.current = setTimeout(() => {
      setActiveToast(null);
      toastTimerRef.current = null;
    }, 5500);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const refreshUnread = useCallback(
    async ({ allowToast = true } = {}) => {
      if (!activeUserId) {
        setTotalUnread(0);
        setUnreadByConversation({});
        return;
      }

      try {
        const summary = await messageService.getUnreadSummary(activeUserId);
        const byConversation = summary?.byConversation || {};
        const unreadMessages = Array.isArray(summary?.unreadMessages)
          ? summary.unreadMessages
          : [];

        // Si el participante tiene abierta en pantalla esa conversación, marcarla como leída automáticamente
        const currentlyOpenId = openConversationIdRef.current;
        if (currentlyOpenId && byConversation[currentlyOpenId] > 0) {
          await messageService.markConversationAsRead(currentlyOpenId, activeUserId);
          window.dispatchEvent(new CustomEvent('plaza:conversations-updated'));
          window.dispatchEvent(
            new CustomEvent('plaza:active-conversation-messages-updated', {
              detail: { conversationId: currentlyOpenId },
            })
          );
          const updatedSummary = await messageService.getUnreadSummary(activeUserId);
          setTotalUnread(updatedSummary?.totalUnread || 0);
          setUnreadByConversation(updatedSummary?.byConversation || {});
          return;
        }

        setTotalUnread(summary?.totalUnread || 0);
        setUnreadByConversation(byConversation);

        if (allowToast && unreadMessages.length > 0) {
          const newestIncoming = unreadMessages.find((msg) => {
            if (!msg?.id || msg.senderId === activeUserId) return false;
            const key = `${activeUserId}:${msg.id}`;
            if (notifiedKeysRef.current.has(key)) return false;
            const createdMs = new Date(msg.createdAt).getTime();
            return createdMs >= sessionStartedAtRef.current;
          });

          if (newestIncoming) {
            for (const msg of unreadMessages) {
              const createdMs = new Date(msg.createdAt).getTime();
              if (createdMs >= sessionStartedAtRef.current) {
                notifiedKeysRef.current.add(`${activeUserId}:${msg.id}`);
              }
            }
            showToast(newestIncoming);
          }
        }
      } catch {
        // Silencioso para no interrumpir la navegación si hay un error transitorio
      }
    },
    [activeUserId, showToast]
  );

  useEffect(() => {
    dismissToast();
    refreshUnread({ allowToast: true });
  }, [activeUserId, dismissToast, refreshUnread]);

  useEffect(() => {
    const handleConversationEvent = () => {
      refreshUnread({ allowToast: true });
    };

    const handleStorageChange = (event) => {
      if (!event.key || event.key.startsWith('plaza_mock_')) {
        refreshUnread({ allowToast: true });
      }
    };

    window.addEventListener('plaza:conversations-updated', handleConversationEvent);
    window.addEventListener('storage', handleStorageChange);

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        refreshUnread({ allowToast: true });
      }
    }, POLL_INTERVAL_MS);

    return () => {
      window.removeEventListener('plaza:conversations-updated', handleConversationEvent);
      window.removeEventListener('storage', handleStorageChange);
      window.clearInterval(intervalId);
    };
  }, [refreshUnread]);

  const setActiveOpenConversationId = useCallback((conversationId) => {
    openConversationIdRef.current = conversationId || null;
  }, []);

  const markConversationAsRead = useCallback(
    async (conversationId) => {
      if (!conversationId || !activeUserId) return;
      await messageService.markConversationAsRead(conversationId, activeUserId);
      setActiveToast((prev) => (prev?.conversationId === conversationId ? null : prev));
      await refreshUnread({ allowToast: false });
      window.dispatchEvent(new CustomEvent('plaza:conversations-updated'));
    },
    [activeUserId, refreshUnread]
  );

  const value = useMemo(
    () => ({
      totalUnread,
      unreadByConversation,
      activeToast,
      dismissToast,
      refreshUnread,
      markConversationAsRead,
      setActiveOpenConversationId,
    }),
    [
      totalUnread,
      unreadByConversation,
      activeToast,
      dismissToast,
      refreshUnread,
      markConversationAsRead,
      setActiveOpenConversationId,
    ]
  );

  return (
    <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationsContext);
  if (!context) {
    throw new Error('useNotifications debe utilizarse dentro de NotificationsProvider.');
  }
  return context;
}
