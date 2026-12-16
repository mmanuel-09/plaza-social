import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { Avatar } from '../common/Avatar.jsx';
import { MessageToast } from '../common/MessageToast.jsx';
import { ParticipantSwitcherModal } from '../users/ParticipantSwitcherModal.jsx';
import { useNotifications } from '../../context/NotificationsContext.jsx';
import { useUsers } from '../../hooks/useUsers.js';
import { Sidebar } from './Sidebar.jsx';

export function AppShell({
  children,
  activeUser,
  users,
  onSelectUser,
  onCreateParticipant,
}) {
  const navigate = useNavigate();
  const { usersById } = useUsers();
  const { totalUnread, activeToast, dismissToast } = useNotifications();

  const [isSwitcherOpen, setIsSwitcherOpen] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  const handleOpenToastConversation = (senderId) => {
    dismissToast();
    if (senderId) {
      navigate(`/mensajes?participant=${encodeURIComponent(senderId)}`);
    } else {
      navigate('/mensajes');
    }
  };

  return (
    <div className="app-shell">
      <header className="app-mobile-header md:hidden">
        <button
          type="button"
          onClick={() => setIsMobileSidebarOpen(true)}
          aria-label="Abrir menú lateral"
          className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg text-[var(--color-text-primary)] hover:bg-[var(--color-surface)]"
        >
          <Menu className="h-5 w-5" />
          {totalUnread > 0 ? (
            <span
              aria-label={`${totalUnread} mensajes sin leer`}
              className="font-mono-tabular absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--color-warning)] px-1 text-[10px] font-bold text-[var(--color-bg)]"
            >
              {totalUnread > 99 ? '99+' : totalUnread}
            </span>
          ) : null}
        </button>

        <span className="font-display text-base font-bold text-[var(--color-text-primary)]">Plaza</span>

        <button
          type="button"
          onClick={() => setIsSwitcherOpen(true)}
          aria-label="Cambiar participante activo"
          className="inline-flex items-center rounded-full p-0.5 hover:bg-[var(--color-surface)]"
        >
          <Avatar user={activeUser} size="sm" />
        </button>
      </header>

      <Sidebar
        activeUser={activeUser}
        onOpenSwitcher={() => setIsSwitcherOpen(true)}
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
      />

      <main className="app-main">{children}</main>

      <MessageToast
        message={activeToast}
        sender={activeToast ? usersById[activeToast.senderId] : null}
        onOpen={handleOpenToastConversation}
        onDismiss={dismissToast}
      />

      <ParticipantSwitcherModal
        isOpen={isSwitcherOpen}
        users={users}
        activeUserId={activeUser?.id}
        onSelect={(userId) => {
          onSelectUser(userId);
          setIsSwitcherOpen(false);
        }}
        onCreateParticipant={onCreateParticipant}
        onClose={() => setIsSwitcherOpen(false)}
      />
    </div>
  );
}
