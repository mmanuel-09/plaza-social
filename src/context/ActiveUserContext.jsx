
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { authService, resetDemoData, userService } from '../services/index.js';
import { ApiError } from '../services/api/httpClient.js';

const ActiveUserContext = createContext(null);

function assertParticipant(participant) {
  if (
    !participant ||
    typeof participant.id !== 'string' ||
    typeof participant.name !== 'string' ||
    typeof participant.username !== 'string'
  ) {
    throw new ApiError('El servidor devolvió un participante con formato inválido.', 502);
  }

  return participant;
}

function readCsrfToken(data) {
  if (!data || typeof data.csrfToken !== 'string' || !data.csrfToken) {
    throw new ApiError('El servidor no devolvió un token CSRF válido.', 502);
  }

  return data.csrfToken;
}

function getErrorMessage(error) {
  if (error?.status === 401) {
    return 'La sesión ya no es válida. Inicia sesión nuevamente.';
  }

  if (error?.status === 403) {
    return 'La solicitud fue rechazada. Verifica la sesión y el token CSRF.';
  }

  return error?.message || 'No se pudo completar la solicitud.';
}

export function ActiveUserProvider({ children }) {
  const [demoUsers, setDemoUsers] = useState([]);
  const [activeUser, setActiveUser] = useState(null);
  const [csrfToken, setCsrfToken] = useState(null);
  const [credentialToDisplay, setCredentialToDisplay] = useState(null);
  const [isLoadingUsers, setIsLoadingUsers] = useState(true);
  const [isRestoringSession, setIsRestoringSession] = useState(true);
  const [usersError, setUsersError] = useState(null);
  const [authError, setAuthError] = useState(null);

  const lastActivityAt = useRef(0);

  // Identifica la generación vigente de autenticación.
  const sessionVersionRef = useRef(0);

  // Permite comprobar el usuario actual sin depender de cierres antiguos.
  const activeUserIdRef = useRef(activeUser?.id ?? null);
  activeUserIdRef.current = activeUser?.id ?? null;

  const isCurrentVersion = useCallback(
    (version) => sessionVersionRef.current === version,
    []
  );

  const loadUsers = useCallback(async () => {
    setIsLoadingUsers(true);
    setUsersError(null);

    try {
      const users = await userService.getUsers();
      setDemoUsers(Array.isArray(users) ? users : []);
    } catch (error) {
      setUsersError(
        error.message || 'No se pudieron cargar los participantes de prueba.'
      );
    } finally {
      setIsLoadingUsers(false);
    }
  }, []);

  const restoreSession = useCallback(async () => {
    const version = ++sessionVersionRef.current;

    setIsRestoringSession(true);
    setAuthError(null);

    try {
      const participantResponse = await authService.getCurrentParticipant();

      if (!isCurrentVersion(version)) return;

      const participant = assertParticipant(
        participantResponse?.data?.participant
      );

      const csrfResponse = await authService.getCsrfToken();

      if (!isCurrentVersion(version)) return;

      const token = readCsrfToken(csrfResponse?.data);

      if (!isCurrentVersion(version)) return;

      setActiveUser(participant);
      setCsrfToken(token);
      setCredentialToDisplay(null);
      lastActivityAt.current = 0;
    } catch (error) {
      if (!isCurrentVersion(version)) return;

      // No conservar una sesión incompleta si falla su restauración.
      setActiveUser(null);
      setCsrfToken(null);
      setCredentialToDisplay(null);
      lastActivityAt.current = 0;

      if (error?.status === 401) {
        setAuthError(null);
      } else {
        setAuthError(getErrorMessage(error));
      }
    } finally {
      if (isCurrentVersion(version)) {
        setIsRestoringSession(false);
      }
    }
  }, [isCurrentVersion]);

  useEffect(() => {
    loadUsers();
    restoreSession();
  }, [loadUsers, restoreSession]);

  const loginParticipant = useCallback(
    async ({ username, credential }) => {
      const version = ++sessionVersionRef.current;

      setAuthError(null);

      try {
        const response = await authService.loginParticipant({
          username: username.trim().replace(/^@+/, '').toLowerCase(),
          credential,
        });

        if (!isCurrentVersion(version)) return;

        const participant = assertParticipant(response?.data?.participant);
        const token = readCsrfToken(response?.data);

        if (!isCurrentVersion(version)) return;

        setActiveUser(participant);
        setCsrfToken(token);
        setCredentialToDisplay(null);
        lastActivityAt.current = 0;
      } catch (error) {
        if (isCurrentVersion(version)) {
          setAuthError(getErrorMessage(error));
        }

        throw error;
      }
    },
    [isCurrentVersion]
  );

  const registerParticipant = useCallback(
    async ({ name, username }) => {
      const version = ++sessionVersionRef.current;

      setAuthError(null);

      try {
        const response = await authService.registerParticipant({
          name: name.trim(),
          username: username.trim().replace(/^@+/, '').toLowerCase(),
        });

        if (!isCurrentVersion(version)) return;

        if (!response?.data || typeof response.data !== 'object') {
          throw new ApiError(
            'El servidor devolvió una respuesta de registro inválida.',
            502
          );
        }

        const participant = assertParticipant(response.data.participant);

        if (
          typeof response.data.credential !== 'string' ||
          !response.data.credential
        ) {
          throw new ApiError(
            'El servidor no devolvió la credencial privada.',
            502
          );
        }

        const token = readCsrfToken(response.data);

        if (!isCurrentVersion(version)) return;

        setActiveUser(participant);
        setCsrfToken(token);
        setCredentialToDisplay(response.data.credential);
        lastActivityAt.current = 0;
      } catch (error) {
        if (isCurrentVersion(version)) {
          setAuthError(getErrorMessage(error));
        }

        throw error;
      }
    },
    [isCurrentVersion]
  );

  const requestWithCsrf = useCallback(
    async (request, expectedVersion = sessionVersionRef.current) => {
      if (!isCurrentVersion(expectedVersion)) return null;

      let token = csrfToken;

      if (!token) {
        const csrfResponse = await authService.getCsrfToken();

        if (!isCurrentVersion(expectedVersion)) return null;

        token = readCsrfToken(csrfResponse?.data);
      }

      if (!isCurrentVersion(expectedVersion)) return null;

      try {
        const result = await request(token);

        if (!isCurrentVersion(expectedVersion)) return null;

        setCsrfToken(token);
        setAuthError(null);

        return result;
      } catch (error) {
        if (!isCurrentVersion(expectedVersion)) return null;

        if (error?.status !== 403) {
          throw error;
        }

        const csrfResponse = await authService.getCsrfToken();

        if (!isCurrentVersion(expectedVersion)) return null;

        token = readCsrfToken(csrfResponse?.data);

        if (!isCurrentVersion(expectedVersion)) return null;

        const result = await request(token);

        if (!isCurrentVersion(expectedVersion)) return null;

        setCsrfToken(token);
        setAuthError(null);

        return result;
      }
    },
    [csrfToken, isCurrentVersion]
  );

  const logout = useCallback(async () => {
    // Invalidar inmediatamente las operaciones anteriores.
    const version = ++sessionVersionRef.current;

    setAuthError(null);

    try {
      await requestWithCsrf(authService.logout, version);
    } catch (error) {
      if (!isCurrentVersion(version)) return;

      if (error?.status !== 401) {
        throw error;
      }
    }

    if (!isCurrentVersion(version)) return;

    setActiveUser(null);
    setCsrfToken(null);
    setCredentialToDisplay(null);
    setAuthError(null);
    lastActivityAt.current = 0;
  }, [requestWithCsrf, isCurrentVersion]);

  useEffect(() => {
    if (!activeUser) return undefined;

    const participantId = activeUser.id;

    const handleActivity = (event) => {
      if (!event.isTrusted) return;

      // No renovar una sesión si el usuario activo ya cambió.
      if (activeUserIdRef.current !== participantId) return;

      const now = Date.now();

      if (now - lastActivityAt.current < 60000) return;

      lastActivityAt.current = now;

      const version = sessionVersionRef.current;

      requestWithCsrf(authService.recordActivity, version)
        .then((response) => {
          if (!isCurrentVersion(version)) return;

          if (activeUserIdRef.current !== participantId) return;

          if (!response) return;

          const expiresAt = response?.data?.expiresAt;

          if (
            typeof expiresAt !== 'string' ||
            Number.isNaN(Date.parse(expiresAt))
          ) {
            throw new ApiError(
              'El servidor devolvió una respuesta de actividad inválida.',
              502
            );
          }
        })
        .catch((error) => {
          if (!isCurrentVersion(version)) return;

          if (activeUserIdRef.current !== participantId) return;

          if (error?.status === 401) {
            setActiveUser(null);
            setCsrfToken(null);
            setCredentialToDisplay(null);
            lastActivityAt.current = 0;
          }

          setAuthError(getErrorMessage(error));
        });
    };

    window.addEventListener('pointerdown', handleActivity);
    window.addEventListener('keydown', handleActivity);
    window.addEventListener('wheel', handleActivity, { passive: true });
    window.addEventListener('touchmove', handleActivity, { passive: true });

    return () => {
      window.removeEventListener('pointerdown', handleActivity);
      window.removeEventListener('keydown', handleActivity);
      window.removeEventListener('wheel', handleActivity);
      window.removeEventListener('touchmove', handleActivity);
    };
  }, [activeUser, requestWithCsrf, isCurrentVersion]);

  const users = useMemo(() => {
    if (!activeUser) return demoUsers;

    return [
      activeUser,
      ...demoUsers.filter((user) => user.id !== activeUser.id),
    ];
  }, [activeUser, demoUsers]);

  const usersById = useMemo(() => {
    const map = {};

    for (const user of users) {
      map[user.id] = user;
    }

    return map;
  }, [users]);

  const availableParticipantsCount = Math.max(
    0,
    users.length - (activeUser ? 1 : 0)
  );

  const resetAllDemoData = useCallback(async () => {
    resetDemoData();
    await loadUsers();

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('plaza:conversations-updated'));
    }
  }, [loadUsers]);

  const dismissCredential = useCallback(
    () => setCredentialToDisplay(null),
    []
  );

  const value = useMemo(
    () => ({
      users,
      usersById,
      activeUser,
      activeUserId: activeUser?.id || null,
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
      runWithCsrf: requestWithCsrf,
      retrySession: restoreSession,
      reloadUsers: loadUsers,
      resetAllDemoData,
    }),
    [
      users,
      usersById,
      activeUser,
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
      requestWithCsrf,
      restoreSession,
      loadUsers,
      resetAllDemoData,
    ]
  );

  return (
    <ActiveUserContext.Provider value={value}>
      {children}
    </ActiveUserContext.Provider>
  );
}

export function useActiveUser() {
  const context = useContext(ActiveUserContext);

  if (!context) {
    throw new Error(
      'useActiveUser debe utilizarse dentro de ActiveUserProvider.'
    );
  }

  return context;
}
