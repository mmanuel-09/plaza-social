import { useMemo } from 'react';
import { useActiveUser } from '../context/ActiveUserContext.jsx';

/**
 * Hook para consultar la cuenta autenticada y resolver autores/remitentes de datos simulados.
 */
export function useUsers() {
  const {
    users,
    usersById,
    activeUser,
    activeUserId,
    availableParticipantsCount,
    isLoadingUsers,
    isRestoringSession,
    usersError,
    authError,
    credentialToDisplay,
    loginParticipant,
    registerParticipant,
    dismissCredential,
    logout,
    retrySession,
    reloadUsers,
    resetAllDemoData,
  } = useActiveUser();

  const otherUsers = useMemo(
    () => users.filter((user) => user.id !== activeUserId),
    [users, activeUserId]
  );

  const getUserLabel = (userId) => usersById[userId] || null;

  return {
    users,
    otherUsers,
    usersById,
    activeUser,
    activeUserId,
    availableParticipantsCount,
    isLoadingUsers,
    isRestoringSession,
    usersError,
    authError,
    credentialToDisplay,
    loginParticipant,
    registerParticipant,
    dismissCredential,
    logout,
    retrySession,
    reloadUsers,
    resetAllDemoData,
    getUserLabel,
  };
}
