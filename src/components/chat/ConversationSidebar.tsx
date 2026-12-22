import { useMemo, useState } from 'react';
import { MessageSquare, Search } from 'lucide-react';
import type { Conversation, User } from '../../types/models';
import { Avatar } from '../common/Avatar.js';
import { formatRelativeTime } from '../../utils/dateFormat.js';

// Garantiza que, tras el filtro, `peer` no sea `undefined` al leer `peer.name` o pasar `<Avatar user={peer} />`.
interface ConversationEntry {
  conv: Conversation;
  peer: User;
}

export interface ConversationSidebarProps {
  // Puede ser null/undefined si todavía no hay sesión; evita indexar o comparar contra un tipo inesperado.
  activeUserId?: string | null;
  // Si un padre omite `otherUsers` o `conversations`, falla al compilar en vez de romper el `.map`/`.filter`.
  otherUsers: User[];
  usersById: Record<string, User>;
  conversations: Conversation[];
  activeConversationId?: string | null;
  isLoading: boolean;
  // `void | Promise<...>` acepta tanto callbacks síncronos como las funciones async de `useMessaging`.
  onSelectConversation: (conversation: Conversation) => void | Promise<void>;
  onSelectParticipant: (participantId: string) => void | Promise<unknown>;
}

export function ConversationSidebar({
  activeUserId,
  otherUsers,
  usersById,
  conversations,
  activeConversationId,
  isLoading,
  onSelectConversation,
  onSelectParticipant,
}: ConversationSidebarProps) {
  const [searchTerm, setSearchTerm] = useState<string>('');
  const normalizedQuery = searchTerm.trim().toLowerCase();

  const existingConversations = useMemo<ConversationEntry[]>(() => {
    return conversations
      .map((conv): { conv: Conversation; peer: User | undefined } => {
        const peerId = conv.participantIds.find((id) => id !== activeUserId);
        // En `strict`, `peerId` es `string | undefined` y no se puede usar directo como índice de `usersById` (TS2538).
        const peer = peerId ? usersById[peerId] : undefined;
        return { conv, peer };
      })
      // Predicado de tipo: evita que `peer` siga siendo `User | undefined` en el `.map()` de abajo (TS18048).
      .filter((entry): entry is ConversationEntry => {
        if (!entry.peer) return false;
        if (!normalizedQuery) return true;
        return (
          entry.peer.name.toLowerCase().includes(normalizedQuery) ||
          entry.peer.username.toLowerCase().includes(normalizedQuery)
        );
      });
  }, [conversations, activeUserId, usersById, normalizedQuery]);

  const participantsWithChatIds = useMemo<Set<string>>(() => {
    // Sin `<string>`, `new Set()` se infiere como `Set<unknown>` y no coincide al consultar `.has(user.id)`.
    const ids = new Set<string>();
    for (const conv of conversations) {
      for (const id of conv.participantIds) {
        if (id !== activeUserId) ids.add(id);
      }
    }
    return ids;
  }, [conversations, activeUserId]);

  const availableParticipants = useMemo<User[]>(() => {
    return otherUsers.filter((user) => {
      if (participantsWithChatIds.has(user.id)) return false;
      if (!normalizedQuery) return true;
      return (
        user.name.toLowerCase().includes(normalizedQuery) ||
        user.username.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [otherUsers, participantsWithChatIds, normalizedQuery]);

  return (
    <aside className="chat-sidebar" aria-label="Conversaciones privadas">
      <div className="border-b border-[var(--color-border)] p-4">
        <h1 className="font-display text-base font-semibold text-[var(--color-text-primary)]">
          Mensajes privados
        </h1>

        <div className="relative mt-3">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--color-text-secondary)]" />
          <input
            type="search"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Buscar participante..."
            aria-label="Buscar participante"
            className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-elevated)] py-1.5 pl-8 pr-3 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-secondary)] focus:border-[var(--color-text-secondary)] focus:outline-none"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-5">
        {isLoading ? (
          <div className="space-y-2 p-2">
            {[1, 2, 3].map((item) => (
              <div key={item} className="flex items-center gap-3 p-2 animate-pulse">
                <div className="h-9 w-9 rounded-full bg-[var(--color-elevated)]" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-3.5 w-24 rounded bg-[var(--color-elevated)]" />
                  <div className="h-3 w-36 rounded bg-[var(--color-border)]" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <>
            <div>
              <p className="px-2.5 pb-1.5 text-xs font-medium text-[var(--color-text-secondary)]">
                Conversaciones ({existingConversations.length})
              </p>

              {existingConversations.length === 0 ? (
                <p className="px-2.5 py-2 text-xs text-[var(--color-text-secondary)]">
                  {normalizedQuery
                    ? 'Sin coincidencias.'
                    : 'No hay conversaciones activas.'}
                </p>
              ) : (
                <div className="space-y-0.5">
                  {existingConversations.map(({ conv, peer }) => {
                    const isSelected = conv.id === activeConversationId;
                    const unreadCount = isSelected ? 0 : conv.unreadCount || 0;
                    const hasUnread = unreadCount > 0;

                    // Si `lastMessage` no está declarado aún en `Conversation` (models.ts), tsc avisará aquí.
                    const preview = conv.lastMessage
                      ? `${
                          conv.lastMessage.senderId === activeUserId ? 'Tú: ' : ''
                        }${conv.lastMessage.content}`
                      : 'Sin mensajes todavía';

                    return (
                      <button
                        key={conv.id}
                        type="button"
                        onClick={() => onSelectConversation(conv)}
                        className={`flex w-full items-start gap-3 rounded-lg px-2.5 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-text-primary)] ${
                          isSelected ? 'bg-[var(--color-elevated)]' : 'hover:bg-[var(--color-elevated)]/60'
                        }`}
                      >
                        <Avatar user={peer} size="sm" className="mt-0.5" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline justify-between gap-2">
                            <span
                              className={`truncate text-sm ${
                                hasUnread
                                  ? 'font-semibold text-[var(--color-text-primary)]'
                                  : 'font-medium text-[var(--color-text-primary)]'
                              }`}
                            >
                              {peer.name}
                            </span>
                            {conv.lastMessage?.createdAt ? (
                              <span className="font-mono-tabular shrink-0 text-[11px] text-[var(--color-text-secondary)]">
                                {formatRelativeTime(conv.lastMessage.createdAt)}
                              </span>
                            ) : null}
                          </div>

                          <div className="mt-0.5 flex items-center justify-between gap-2">
                            <p
                              className={`truncate text-xs ${
                                hasUnread
                                  ? 'font-medium text-[var(--color-text-primary)]'
                                  : 'text-[var(--color-text-secondary)]'
                              }`}
                            >
                              {preview}
                            </p>

                            {hasUnread ? (
                              <span
                                aria-label={`${unreadCount} mensajes sin leer`}
                                className="font-mono-tabular shrink-0 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--color-warning)] px-1 text-[10px] font-bold text-[var(--color-bg)]"
                              >
                                {unreadCount}
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {availableParticipants.length > 0 ? (
              <div>
                <p className="px-2.5 pb-1.5 text-xs font-medium text-[var(--color-text-secondary)]">
                  Nuevo chat ({availableParticipants.length})
                </p>
                <div className="space-y-0.5">
                  {availableParticipants.map((user) => (
                    <button
                      key={user.id}
                      type="button"
                      onClick={() => onSelectParticipant(user.id)}
                      className="flex w-full items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-[var(--color-elevated)]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-text-primary)]"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Avatar user={user} size="sm" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-[var(--color-text-primary)]">
                            {user.name}
                          </p>
                          <p className="truncate text-xs text-[var(--color-text-secondary)]">@{user.username}</p>
                        </div>
                      </div>
                      <MessageSquare className="h-3.5 w-3.5 shrink-0 text-[var(--color-text-secondary)]" />
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </>
        )}
      </div>
    </aside>
  );
}