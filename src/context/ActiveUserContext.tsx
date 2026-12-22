import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { User } from '../types/models';
import { authService, resetDemoData, userService } from '../services/index.js';
import { ApiError } from '../services/api/httpClient.js';

export interface LoginCredentials {
  username: string;
  credential: string;
}

export interface RegisterCredentials {
  name: string;
  username: string;
}

export interface ActiveUserContextValue {
  users: User[];
  usersById: Record<string, User>;
  activeUser: User | null;
  activeUserId: string | null;
  availableParticipantsCount: number;
  isLoadingUsers: boolean;
  isRestoringSession: boolean;
  usersError: string | null;
  authError: string | null;
  credentialToDisplay: string | null;
  loginParticipant: (credentials: LoginCredentials) => Promise<void>;
  registerParticipant: (data: RegisterCredentials) => Promise<void>;
  dismissCredential: () => void;
  logout: () => Promise<void>;
  // Genérico: conserva el tipo exacto que devuelva la función pasada a `runWithCsrf`
  // (por ejemplo, `ApiResponse<Post> | null` cuando lo llame `usePosts`).
  runWithCsrf: <T>(
    request: (csrfToken: string) => Promise<T>,
    expectedVersion?: number,
  ) => Promise<T | null>;
  retrySession: () => Promise<void>;
  reloadUsers: () => Promise<void>;
  resetAllDemoData: () => Promise<void>;
}

const ActiveUserContext = createContext<ActiveUserContextValue | null>(null);

// Type guard reutilizado para estrechar `unknown` (respuestas de red y errores en `catch`) sin usar `as`.
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function getErrorStatus(error: unknown): number | undefined {
  if (error instanceof ApiError) return error.status;
  if (isRecord(error) && typeof error.status === 'number') return error.status;
  return undefined;
}

function assertParticipant(participant: unknown): User {
  if (
    !isRecord(participant) ||
    typeof participant.id !== 'string' ||
    typeof participant.name !== 'string' ||
    typeof participant.username !== 'string'
  ) {
    throw new ApiError('El servidor devolvió un participante con formato inválido.', 502);
  }

  return {
    id: participant.id,
    name: participant.name,
    username: participant.username,
    ...(typeof participant.createdAt === 'string'
      ? { createdAt: participant.createdAt }
      : {}),
  };
}

function readCsrfToken(data: unknown): string {
  if (!isRecord(data) || typeof data.csrfToken !== 'string' || !data.csrfToken) {
    throw new ApiError('El servidor no devolvió un token CSRF válido.', 502);
  }

  return data.csrfToken;
}

function getErrorMessage(error: unknown): string {
  const status = getErrorStatus(error);

  if (status === 401) {
    return 'La sesión ya no es válida. Inicia sesión nuevamente.';
  }

  if (status === 403) {
    return 'La solicitud fue rechazada. Verifica la sesión y el token CSRF.';
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  if (isRecord(error) && typeof error.message === 'string' && error.message) {
    return error.message;
  }

  return 'No se pudo completar la solicitud.';
}

interface ActiveUserProviderProps {
  children: ReactNode;
}

export function ActiveUserProvider({ children }: ActiveUserProviderProps) {
  const [demoUsers, setDemoUsers] = useState<User[]>([]);
  const [activeUser, setActiveUser] = useState<User | null>(null);
  const [csrfToken, setCsrfToken] = useState<string | null>(null);
  const [credentialToDisplay, setCredentialToDisplay] = useState<string | null>(null);
  const [isLoadingUsers, setIsLoadingUsers] = useState<boolean>(true);
  const [isRestoringSession, setIsRestoringSession] = useState<boolean>(true);
  const [usersError, setUsersError] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const lastActivityAt = useRef<number>(0);

  // Identifica la generación vigente de autenticación.
  const sessionVersionRef = useRef<number>(0);

  // Permite comprobar el usuario actual sin depender de cierres antiguos.
  const activeUserIdRef = useRef<string | null>(activeUser?.id ?? null);
  activeUserIdRef.current = activeUser?.id ?? null;

  const isCurrentVersion = useCallback(
    (version: number): boolean => sessionVersionRef.current === version,
    [],
  );

  const loadUsers = useCallback(async (): Promise<void> => {
    setIsLoadingUsers(true);
    setUsersError(null);

    try {
      const users = await userService.getUsers();
      setDemoUsers(Array.isArray(users) ? users : []);
    } catch (error) {
      setUsersError(
        error instanceof Error && error.message
          ? error.message
          : 'No se pudieron cargar los participantes de prueba.',
      );
    } finally {
      setIsLoadingUsers(false);
    }
  }, []);

  const restoreSession = useCallback(async (): Promise<void> => {
    const version = ++sessionVersionRef.current;

    setIsRestoringSession(true);
    setAuthError(null);

    try {
      const participantResponse = await authService.getCurrentParticipant();

      if (!isCurrentVersion(version)) return;

      const participant = assertParticipant(
        isRecord(participantResponse?.data)
          ? participantResponse.data.participant
          : undefined,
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

      if (getErrorStatus(error) === 401) {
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
    void loadUsers();
    void restoreSession();
  }, [loadUsers, restoreSession]);

  const loginParticipant = useCallback(
    async ({ username, credential }: LoginCredentials): Promise<void> => {
      const version = ++sessionVersionRef.current;

      setAuthError(null);

      try {
        const response = await authService.loginParticipant({
          username: username.trim().replace(/^@+/, '').toLowerCase(),
          credential,
        });

        if (!isCurrentVersion(version)) return;

        const data = response?.data;
        const participant = assertParticipant(
          isRecord(data) ? data.participant : undefined,
        );
        const token = readCsrfToken(data);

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
    [isCurrentVersion],
  );

  const registerParticipant = useCallback(
    async ({ name, username }: RegisterCredentials): Promise<void> => {
      const version = ++sessionVersionRef.current;

      setAuthError(null);

      try {
        const response = await authService.registerParticipant({
          name: name.trim(),
          username: username.trim().replace(/^@+/, '').toLowerCase(),
        });

        if (!isCurrentVersion(version)) return;

        const data = response?.data;
        if (!isRecord(data)) {
          throw new ApiError(
            'El servidor devolvió una respuesta de registro inválida.',
            502,
          );
        }

        const participant = assertParticipant(data.participant);

        if (typeof data.credential !== 'string' || !data.credential) {
          throw new ApiError(
            'El servidor no devolvió la credencial privada.',
            502,
          );
        }

        const token = readCsrfToken(data);

        if (!isCurrentVersion(version)) return;

        setActiveUser(participant);
        setCsrfToken(token);
        setCredentialToDisplay(data.credential);
        lastActivityAt.current = 0;
      } catch (error) {
        if (isCurrentVersion(version)) {
          setAuthError(getErrorMessage(error));
        }

        throw error;
      }
    },
    [isCurrentVersion],
  );

  // En archivos `.tsx` se escribe `<T,>` (con coma) para que el parser no lo confunda con una etiqueta JSX.
  const requestWithCsrf = useCallback(
    async <T,>(
      request: (csrfToken: string) => Promise<T>,
      expectedVersion: number = sessionVersionRef.current,
    ): Promise<T | null> => {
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

        if (getErrorStatus(error) !== 403) {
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
    [csrfToken, isCurrentVersion],
  );

  const logout = useCallback(async (): Promise<void> => {
    // Invalidar inmediatamente las operaciones anteriores.
    const version = ++sessionVersionRef.current;

    setAuthError(null);

    try {
      await requestWithCsrf(authService.logout, version);
    } catch (error) {
      if (!isCurrentVersion(version)) return;

      if (getErrorStatus(error) !== 401) {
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

    const handleActivity = (event: Event): void => {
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

          const expiresAt = isRecord(response.data)
            ? response.data.expiresAt
            : undefined;

          if (
            typeof expiresAt !== 'string' ||
            Number.isNaN(Date.parse(expiresAt))
          ) {
            throw new ApiError(
              'El servidor devolvió una respuesta de actividad inválida.',
              502,
            );
          }
        })
        .catch((error) => {
          if (!isCurrentVersion(version)) return;

          if (activeUserIdRef.current !== participantId) return;

          if (getErrorStatus(error) === 401) {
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

  const users = useMemo<User[]>(() => {
    if (!activeUser) return demoUsers;

    return [
      activeUser,
      ...demoUsers.filter((user) => user.id !== activeUser.id),
    ];
  }, [activeUser, demoUsers]);

  const usersById = useMemo<Record<string, User>>(() => {
    const map: Record<string, User> = {};

    for (const user of users) {
      map[user.id] = user;
    }

    return map;
  }, [users]);

  const availableParticipantsCount = Math.max(
    0,
    users.length - (activeUser ? 1 : 0),
  );

  const resetAllDemoData = useCallback(async (): Promise<void> => {
    resetDemoData();
    await loadUsers();

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('plaza:conversations-updated'));
    }
  }, [loadUsers]);

  const dismissCredential = useCallback((): void => {
    setCredentialToDisplay(null);
  }, []);

  const value = useMemo<ActiveUserContextValue>(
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
    ],
  );

  return (
    <ActiveUserContext.Provider value={value}>
      {children}
    </ActiveUserContext.Provider>
  );
}

export function useActiveUser(): ActiveUserContextValue {
  const context = useContext(ActiveUserContext);

  if (!context) {
    throw new Error(
      'useActiveUser debe utilizarse dentro de ActiveUserProvider.',
    );
  }

  return context;
}