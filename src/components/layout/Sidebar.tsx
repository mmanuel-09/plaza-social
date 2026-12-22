import type { ComponentType } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { LogOut, MessageSquare, Newspaper, Users, X } from 'lucide-react';
import type { User } from '../../types/models';
import { Avatar } from '../common/Avatar.js';
import { useNotifications } from '../../context/NotificationsContext.js';
import { useRecentConversations } from '../../hooks/useRecentConversations.js';
import { useUsers } from '../../hooks/useUsers.js';

// Si se agrega otro tipo de contador en el futuro o se escribe mal un nombre (ej. 'unreads'),
// TypeScript avisa acá en lugar de ocultar el badge en silencio.
type NavBadgeType = 'unread' | 'participants' | null;

interface NavLinkItem {
  to: string;
  label: string;
  // Protege que cada ícono acepte `className` antes de renderizar `<Icon className="..." />`.
  icon: ComponentType<{ className?: string }>;
  end: boolean;
  badgeType: NavBadgeType;
}

const NAV_LINKS: readonly NavLinkItem[] = [
  { to: '/', label: 'Muro general', icon: Newspaper, end: true, badgeType: null },
  {
    to: '/mensajes',
    label: 'Mensajes privados',
    icon: MessageSquare,
    end: false,
    badgeType: 'unread',
  },
  {
    to: '/participantes',
    label: 'Participantes',
    icon: Users,
    end: false,
    badgeType: 'participants',
  },
];

export interface SidebarProps {
  // Si el usuario aún no cargó o la sesión se cerró, el `?` y `| null` obligan a usar `activeUser?.`.
  // `Pick` deja explícito qué campos necesita este menú: si cambia `username` o `name`, falla acá.
  activeUser?: Pick<User, 'id' | 'name' | 'username'> | null;
  onOpenSwitcher: () => void;
  // Si el padre olvida pasar el estado del cajón móvil, falla al compilar en vez de quedar trabado.
  isMobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  activeUser,
  onOpenSwitcher,
  isMobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const navigate = useNavigate();
  const { usersById, availableParticipantsCount, isLoadingUsers } = useUsers();
  const { recentConversations } = useRecentConversations(activeUser?.id);
  const { totalUnread, unreadByConversation } = useNotifications();

  // Garantiza que no se pase un `undefined` o un objeto a `encodeURIComponent` en la URL.
  const handleOpenConversation = (peerId: string): void => {
    navigate(`/mensajes?participant=${encodeURIComponent(peerId)}`);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between">
      <div className="flex-1 overflow-y-auto px-3 py-4">
        <div className="mb-5 flex items-center justify-between px-2">
          <Link
            to="/"
            onClick={onCloseMobile}
            className="font-display text-lg font-bold tracking-tight text-[var(--color-text-primary)] whitespace-nowrap"
          >
            Plaza
          </Link>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Cerrar menú lateral"
            className="md:hidden rounded-lg p-1.5 text-[var(--color-text-secondary)] hover:bg-[var(--color-elevated)] hover:text-[var(--color-text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav aria-label="Navegación principal" className="space-y-1">
          {NAV_LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onCloseMobile}
                className={({ isActive }) =>
                  `flex items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-[var(--color-elevated)] font-medium text-[var(--color-text-primary)]'
                      : 'text-[var(--color-text-primary)]/80 hover:bg-[var(--color-elevated)] hover:text-[var(--color-text-primary)]'
                  }`
                }
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="h-4 w-4 shrink-0 text-[var(--color-text-secondary)]" />
                  <span>{item.label}</span>
                </span>

                {item.badgeType === 'unread' && totalUnread > 0 ? (
                  <span
                    aria-label={`${totalUnread} mensajes privados sin leer`}
                    className="font-mono-tabular inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[var(--color-warning)] px-1.5 text-[11px] font-bold text-[var(--color-bg)]"
                  >
                    {totalUnread > 99 ? '99+' : totalUnread}
                  </span>
                ) : null}

                {item.badgeType === 'participants' && !isLoadingUsers ? (
                  <span className="font-mono-tabular text-xs font-medium text-[var(--color-text-secondary)]">
                    {availableParticipantsCount}
                  </span>
                ) : null}
              </NavLink>
            );
          })}
        </nav>

        <div className="mt-7">
          <p className="px-2.5 pb-2 text-xs font-medium text-[var(--color-text-secondary)]">
            Conversaciones recientes
          </p>

          {recentConversations.length === 0 ? (
            <p className="px-2.5 py-1.5 text-xs text-[var(--color-text-secondary)]">
              Sin conversaciones todavía.
            </p>
          ) : (
            <div className="space-y-0.5">
              {recentConversations.slice(0, 6).map((conv) => {
                const peerId = conv.participantIds.find((id) => id !== activeUser?.id);
                const peer = peerId ? usersById[peerId] : null;
                if (!peer) return null;

                // Nota: si `unreadCount` no figura aún como opcional en `Conversation`,
                // tsc lo va a marcar acá y lo agregamos en `src/types/models.ts`.
                const unreadCount = unreadByConversation[conv.id] ?? conv.unreadCount ?? 0;
                const hasUnread = unreadCount > 0;

                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => handleOpenConversation(peer.id)}
                    className="flex w-full items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm text-[var(--color-text-primary)]/85 hover:bg-[var(--color-elevated)] hover:text-[var(--color-text-primary)] transition-colors"
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Avatar user={peer} size="sm" className="h-6 w-6 text-[10px]" />
                      <span
                        className={`truncate ${
                          hasUnread ? 'font-semibold text-[var(--color-text-primary)]' : ''
                        }`}
                      >
                        {peer.name}
                      </span>
                    </span>

                    {hasUnread ? (
                      <span
                        aria-label={`${unreadCount} sin leer`}
                        className="font-mono-tabular shrink-0 rounded-full bg-[var(--color-warning)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--color-bg)] leading-none"
                      >
                        {unreadCount}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="border-t border-[var(--color-border)] p-3">
        <button
          type="button"
          onClick={() => {
            onCloseMobile();
            onOpenSwitcher();
          }}
          className="flex w-full items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 text-left hover:bg-[var(--color-elevated)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-text-primary)]"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Avatar user={activeUser} size="sm" />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-[var(--color-text-primary)]">{activeUser?.name}</p>
              <p className="truncate text-xs text-[var(--color-text-secondary)]">@{activeUser?.username}</p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-text-secondary)] shrink-0">
            <LogOut className="h-3.5 w-3.5" />
            <span>Salir</span>
          </span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="app-sidebar hidden md:flex" aria-label="Barra lateral">
        {sidebarContent}
      </aside>

      {isMobileOpen ? (
        <div className="fixed inset-0 z-40 flex md:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-[var(--color-bg)]/80 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <aside className="app-sidebar relative z-50 h-full shadow-2xl">{sidebarContent}</aside>
        </div>
      ) : null}
    </>
  );
}