import { useMemo } from 'react';
import { useActiveUser } from '../context/ActiveUserContext.jsx';

/**
 * Hook para consultar, crear o eliminar participantes y resolver autores/remitentes por ID.
 */
export function useUsers() {
  const {
    users,
    usersById,
    activeUser,
    activeUserId,
    availableParticipantsCount,
    isLoadingUsers,
    usersError,
    selectActiveUser,
    createParticipant,
    deleteParticipant,
    clearActiveUser,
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
    usersError,
    selectActiveUser,
    createParticipant,
    deleteParticipant,
    clearActiveUser,
    reloadUsers,
    resetAllDemoData,
    getUserLabel,
  };
}
