import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { Message } from '../types/models';
import { messageService } from '../services/index.js';
import { useUsers } from '../hooks/useUsers.js';

export interface RefreshUnreadOptions {
  allowToast?: boolean;
}

export interface NotificationsContextValue {
  totalUnread: number;
  unreadByConversation: Record<string, number>;
  activeToast: Message | null;
  dismissToast: () => void;
  refreshUnread: (options?: RefreshUnreadOptions) => Promise<void>;
  markConversationAsRead: (conversationId?: string | null) => Promise<void>;
  setActiveOpenConversationId: (conversationId?: string | null) => void;
}

const NotificationsContext = createContext<NotificationsContextValue | null>(null);

const POLL_INTERVAL_MS = 4000;

interface NotificationsProviderProps {
  children: ReactNode;
}

export function NotificationsProvider({ children }: NotificationsProviderProps) {
  const { activeUserId } = useUsers();

  const [totalUnread, setTotalUnread] = useState<number>(0);
  const [unreadByConversation, setUnreadByConversation] = useState<Record<string, number>>({});
  const [activeToast, setActiveToast] = useState<Message | null>(null);

  const openConversationIdRef = useRef<string | null>(null);
  const sessionStartedAtRef = useRef<number>(Date.now());
  const notifiedKeysRef = useRef<Set<string>>(new Set());
  // `ReturnType<typeof setTimeout>` funciona tanto con tipos del DOM (`number`) como con `@types/node`.
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const userSessionVersionRef = useRef<number>(0);
  const refreshRequestIdRef = useRef<number>(0);

  const dismissToast = useCallback((): void => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }

    setActiveToast(null);
  }, []);

  const showToast = useCallback((message: Message | null | undefined): void => {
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
    async ({ allowToast = true }: RefreshUnreadOptions = {}): Promise<void> => {
      const requestedUserId = activeUserId;
      const sessionVersion = userSessionVersionRef.current;
      const requestId = ++refreshRequestIdRef.current;

      const isCurrentRequest = (): boolean =>
        sessionVersion === userSessionVersionRef.current &&
        requestId === refreshRequestIdRef.current;

      if (!requestedUserId) {
        if (isCurrentRequest()) {
          setTotalUnread(0);
          setUnreadByConversation({});
        }
        return;
      }

      try {
        const summary = await messageService.getUnreadSummary();

        if (!isCurrentRequest()) return;

        const byConversation = summary?.byConversation || {};

        const unreadMessages = Array.isArray(summary?.unreadMessages)
          ? summary.unreadMessages
          : [];

        const currentlyOpenId = openConversationIdRef.current;

        if (currentlyOpenId && (byConversation[currentlyOpenId] ?? 0) > 0) {
          // Conservamos la llamada actual (sin CSRF) hasta revisar el contrato con el backend.
          await messageService.markConversationAsRead(
            currentlyOpenId,
            requestedUserId,
          );

          if (!isCurrentRequest()) return;

          window.dispatchEvent(
            new CustomEvent('plaza:conversations-updated'),
          );

          window.dispatchEvent(
            new CustomEvent('plaza:active-conversation-messages-updated', {
              detail: { conversationId: currentlyOpenId },
            }),
          );

          const updatedSummary = await messageService.getUnreadSummary();

          if (!isCurrentRequest()) return;

          setTotalUnread(updatedSummary?.totalUnread || 0);
          setUnreadByConversation(updatedSummary?.byConversation || {});

          return;
        }

        setTotalUnread(summary?.totalUnread || 0);
        setUnreadByConversation(byConversation);

        if (allowToast && unreadMessages.length > 0) {
          const newestIncoming = unreadMessages.find((msg) => {
            if (!msg?.id || msg.senderId === requestedUserId) {
              return false;
            }

            const key = `${requestedUserId}:${msg.id}`;

            if (notifiedKeysRef.current.has(key)) {
              return false;
            }

            const createdMs = new Date(msg.createdAt).getTime();

            return (
              Number.isFinite(createdMs) &&
              createdMs >= sessionStartedAtRef.current
            );
          });

          if (newestIncoming && isCurrentRequest()) {
            for (const msg of unreadMessages) {
              const createdMs = new Date(msg.createdAt).getTime();

              if (
                msg?.id &&
                Number.isFinite(createdMs) &&
                createdMs >= sessionStartedAtRef.current
              ) {
                notifiedKeysRef.current.add(
                  `${requestedUserId}:${msg.id}`,
                );
              }
            }

            showToast(newestIncoming);
          }
        }
      } catch {
        // Silencioso para no interrumpir la navegación si hay un error transitorio.
      }
    },
    [activeUserId, showToast],
  );

  // Reiniciar el estado cuando cambia la cuenta autenticada.
  useEffect(() => {
    userSessionVersionRef.current += 1;
    refreshRequestIdRef.current += 1;

    sessionStartedAtRef.current = Date.now();
    notifiedKeysRef.current.clear();
    openConversationIdRef.current = null;

    setTotalUnread(0);
    setUnreadByConversation({});

    dismissToast();
    void refreshUnread({ allowToast: true });
  }, [activeUserId, dismissToast, refreshUnread]);

  useEffect(() => {
    const handleConversationEvent = (): void => {
      void refreshUnread({ allowToast: true });
    };

    const handleStorageChange = (event: StorageEvent): void => {
      if (!event.key || event.key.startsWith('plaza_mock_')) {
        void refreshUnread({ allowToast: true });
      }
    };

    window.addEventListener(
      'plaza:conversations-updated',
      handleConversationEvent,
    );

    window.addEventListener('storage', handleStorageChange);

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void refreshUnread({ allowToast: true });
      }
    }, POLL_INTERVAL_MS);

    return () => {
      window.removeEventListener(
        'plaza:conversations-updated',
        handleConversationEvent,
      );

      window.removeEventListener('storage', handleStorageChange);

      window.clearInterval(intervalId);
    };
  }, [refreshUnread]);

  const setActiveOpenConversationId = useCallback(
    (conversationId?: string | null): void => {
      openConversationIdRef.current = conversationId || null;
    },
    [],
  );

  const markConversationAsRead = useCallback(
    async (conversationId?: string | null): Promise<void> => {
      if (!conversationId || !activeUserId) return;

      const requestedUserId = activeUserId;
      const sessionVersion = userSessionVersionRef.current;

      await messageService.markConversationAsRead(
        conversationId,
        requestedUserId,
      );

      if (sessionVersion !== userSessionVersionRef.current) return;

      setActiveToast((prev) =>
        prev?.conversationId === conversationId ? null : prev,
      );

      await refreshUnread({ allowToast: false });

      if (sessionVersion !== userSessionVersionRef.current) return;

      window.dispatchEvent(
        new CustomEvent('plaza:conversations-updated'),
      );
    },
    [activeUserId, refreshUnread],
  );

  const value = useMemo<NotificationsContextValue>(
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
    ],
  );

  return (
    <NotificationsContext.Provider value={value}>
      {children}
    </NotificationsContext.Provider>
  );
}

export function useNotifications(): NotificationsContextValue {
  const context = useContext(NotificationsContext);

  if (!context) {
    throw new Error(
      'useNotifications debe utilizarse dentro de NotificationsProvider.',
    );
  }

  return context;
}