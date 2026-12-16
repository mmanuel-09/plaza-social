import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { resetDemoData, userService } from '../services/index.js';
import { readStorage, removeStorage, writeStorage } from '../utils/storage.js';

const ACTIVE_USER_STORAGE_KEY = 'plaza_active_user_id';

const ActiveUserContext = createContext(null);

export function ActiveUserProvider({ children }) {
  const [users, setUsers] = useState([]);
  const [activeUserId, setActiveUserId] = useState(() =>
    readStorage(ACTIVE_USER_STORAGE_KEY, null)
  );
  const [availableParticipantsCount, setAvailableParticipantsCount] = useState(0);
  const [isLoadingUsers, setIsLoadingUsers] = useState(true);
  const [usersError, setUsersError] = useState(null);

  const syncAvailableCount = useCallback(async (targetUserId) => {
    try {
      const count = await userService.getAvailableParticipantsCount(targetUserId);
      setAvailableParticipantsCount(typeof count === 'number' ? count : 0);
    } catch {
      // Mantiene el último valor consistente si falla la consulta auxiliar
    }
  }, []);

  const loadUsers = useCallback(async () => {
    setIsLoadingUsers(true);
    setUsersError(null);
    try {
      const list = await userService.getUsers();
      setUsers(Array.isArray(list) ? list : []);
    } catch (error) {
      setUsersError(error.message || 'No se pudieron cargar los participantes.');
    } finally {
      setIsLoadingUsers(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const activeUser = useMemo(() => {
    if (!activeUserId || users.length === 0) return null;
    return users.find((user) => user.id === activeUserId) || null;
  }, [activeUserId, users]);

  useEffect(() => {
    if (!isLoadingUsers && activeUserId && users.length > 0 && !activeUser) {
      removeStorage(ACTIVE_USER_STORAGE_KEY);
      setActiveUserId(null);
    }
  }, [isLoadingUsers, activeUserId, users, activeUser]);

  useEffect(() => {
    syncAvailableCount(activeUser ? activeUser.id : null);
  }, [users, activeUser, syncAvailableCount]);

  useEffect(() => {
    const handleStorageChange = (event) => {
      if (!event.key || event.key === 'plaza_mock_users') {
        loadUsers();
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [loadUsers]);

  const usersById = useMemo(() => {
    const map = {};
    for (const user of users) {
      map[user.id] = user;
    }
    return map;
  }, [users]);

  const selectActiveUser = useCallback((userId) => {
    if (!userId) return;
    writeStorage(ACTIVE_USER_STORAGE_KEY, userId);
    setActiveUserId(userId);
  }, []);

  const createParticipant = useCallback(
    async ({ name, username }) => {
      const created = await userService.createParticipant({ name, username });
      setUsers((prev) => {
        const exists = prev.some((item) => item.id === created.id);
        return exists ? prev : [...prev, created];
      });
      writeStorage(ACTIVE_USER_STORAGE_KEY, created.id);
      setActiveUserId(created.id);
      await syncAvailableCount(created.id);
      return created;
    },
    [syncAvailableCount]
  );

  const deleteParticipant = useCallback(
    async (userId) => {
      await userService.deleteParticipant(userId);
      setUsers((prev) => prev.filter((item) => item.id !== userId));
      const nextActiveId = activeUserId === userId ? null : activeUserId;
      if (activeUserId === userId) {
        removeStorage(ACTIVE_USER_STORAGE_KEY);
        setActiveUserId(null);
      }
      await syncAvailableCount(nextActiveId);
    },
    [activeUserId, syncAvailableCount]
  );

  const clearActiveUser = useCallback(() => {
    removeStorage(ACTIVE_USER_STORAGE_KEY);
    setActiveUserId(null);
  }, []);

  const resetAllDemoData = useCallback(async () => {
    resetDemoData();
    await loadUsers();
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('plaza:conversations-updated'));
    }
  }, [loadUsers]);

  const value = useMemo(
    () => ({
      users,
      usersById,
      activeUser,
      activeUserId: activeUser ? activeUser.id : null,
      availableParticipantsCount,
      isLoadingUsers,
      usersError,
      selectActiveUser,
      createParticipant,
      deleteParticipant,
      clearActiveUser,
      reloadUsers: loadUsers,
      resetAllDemoData,
    }),
    [
      users,
      usersById,
      activeUser,
      availableParticipantsCount,
      isLoadingUsers,
      usersError,
      selectActiveUser,
      createParticipant,
      deleteParticipant,
      clearActiveUser,
      loadUsers,
      resetAllDemoData,
    ]
  );

  return <ActiveUserContext.Provider value={value}>{children}</ActiveUserContext.Provider>;
}

export function useActiveUser() {
  const context = useContext(ActiveUserContext);
  if (!context) {
    throw new Error('useActiveUser debe utilizarse dentro de ActiveUserProvider.');
  }
  return context;
}
