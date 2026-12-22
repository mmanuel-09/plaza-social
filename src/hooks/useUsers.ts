import { useMemo } from 'react';
import type { User } from '../types/models';
import { useActiveUser } from '../context/ActiveUserContext.jsx';

/**
 * Hook para consultar la cuenta autenticada y resolver autores/remitentes de datos simulados.
 */
export function useUsers() {
  // Como ActiveUserContext.tsx ya está tipado, todas estas variables y funciones
  // heredan automáticamente sus tipos reales sin volver a declararlos acá.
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

  // Anotamos <User[]> para dejar explícito el tipo del arreglo memorizado.
  const otherUsers = useMemo<User[]>(
    () => users.filter((user) => user.id !== activeUserId),
    [users, activeUserId],
  );

  // Acá estaba el único error (TS7006): `userId` no tenía tipo.
  // Usar `userId?: string | null` acepta texto, null o undefined,
  // y el operador ternario evita indexar `usersById` cuando no hay un ID válido.
  const getUserLabel = (userId?: string | null): User | null =>
    userId ? usersById[userId] || null : null;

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