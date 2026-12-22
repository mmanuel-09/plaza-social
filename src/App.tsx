import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell.js';
import { ParticipantSelectorScreen } from './components/users/ParticipantSelectorScreen.js';
import { ActiveUserProvider, useActiveUser } from './context/ActiveUserContext.js';
import { NotificationsProvider } from './context/NotificationsContext.js';
import { LoadingState } from './components/common/LoadingState.js';
import { FeedPage } from './pages/FeedPage.js';
import { MessagesPage } from './pages/MessagesPage.js';
import { ParticipantsPage } from './pages/ParticipantsPage.js';

function AppRoutes() {
  // Si cambia el retorno de `useActiveUser()` (ej. nombre o firma de `loginParticipant` o `logout`),
  // tsc frena acá antes de pasar props rotas a `ParticipantSelectorScreen` o `AppShell`.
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

  // TypeScript estrecha `activeUser` tras este guard: debajo sabe que ya no es `null`.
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
        {/* Evita pantallas en blanco si alguien entra a una ruta inexistente o vieja. */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  );
}

export default function App() {
  // El orden de los providers es crítico: si `NotificationsProvider` o `AppRoutes` quedan
  // fuera de `ActiveUserProvider`, sus hooks lanzan error en tiempo de ejecución.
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