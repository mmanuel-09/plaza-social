import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell.jsx';
import { ParticipantSelectorScreen } from './components/users/ParticipantSelectorScreen.jsx';
import { ActiveUserProvider, useActiveUser } from './context/ActiveUserContext.jsx';
import { NotificationsProvider } from './context/NotificationsContext.jsx';
import { FeedPage } from './pages/FeedPage.jsx';
import { MessagesPage } from './pages/MessagesPage.jsx';
import { ParticipantsPage } from './pages/ParticipantsPage.jsx';

function AppRoutes() {
  const {
    users,
    activeUser,
    isLoadingUsers,
    usersError,
    selectActiveUser,
    createParticipant,
    reloadUsers,
  } = useActiveUser();

  if (!activeUser) {
    return (
      <ParticipantSelectorScreen
        users={users}
        isLoading={isLoadingUsers}
        error={usersError}
        onRetry={reloadUsers}
        onSelectUser={selectActiveUser}
        onCreateParticipant={createParticipant}
      />
    );
  }

  return (
    <AppShell
      activeUser={activeUser}
      users={users}
      onSelectUser={selectActiveUser}
      onCreateParticipant={createParticipant}
    >
      <Routes>
        <Route path="/" element={<FeedPage />} />
        <Route path="/mensajes" element={<MessagesPage />} />
        <Route path="/participantes" element={<ParticipantsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ActiveUserProvider>
        <NotificationsProvider>
          <AppRoutes />
        </NotificationsProvider>
      </ActiveUserProvider>
    </BrowserRouter>
  );
}
