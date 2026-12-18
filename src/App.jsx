import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell.jsx';
import { ParticipantSelectorScreen } from './components/users/ParticipantSelectorScreen.jsx';
import { ActiveUserProvider, useActiveUser } from './context/ActiveUserContext.jsx';
import { NotificationsProvider } from './context/NotificationsContext.jsx';
import { LoadingState } from './components/common/LoadingState.jsx';
import { FeedPage } from './pages/FeedPage.jsx';
import { MessagesPage } from './pages/MessagesPage.jsx';
import { ParticipantsPage } from './pages/ParticipantsPage.jsx';

function AppRoutes() {
  const {
    activeUser,
    isRestoringSession,
    authError,
    credentialToDisplay,
    loginParticipant,
    registerParticipant,
    dismissCredential,
    logout,
    retrySession,
  } = useActiveUser();

  if (isRestoringSession) {
    return <LoadingState rows={2} label="Verificando sesión" />;
  }

  if (!activeUser || credentialToDisplay) {
    return (
      <ParticipantSelectorScreen
        credentialToDisplay={credentialToDisplay}
        error={authError}
        onRetry={retrySession}
        onLogin={loginParticipant}
        onRegister={registerParticipant}
        onContinue={dismissCredential}
      />
    );
  }

  return (
    <AppShell activeUser={activeUser} onLogout={logout}>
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
