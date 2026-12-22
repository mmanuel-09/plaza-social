import { useCallback, useEffect, useState } from 'react';
import type { Conversation } from '../types/models';
import { conversationService } from '../services/index.js';

/**
 * Hook ligero para mantener sincronizada la lista de conversaciones recientes
 * en la barra lateral izquierda.
 */
export function useRecentConversations(activeUserId?: string | null) {
  // Indicar <Conversation[]> evita que TypeScript infiera `never[]` desde `useState([])`.
  const [recentConversations, setRecentConversations] = useState<Conversation[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const refresh = useCallback(async (): Promise<void> => {
    if (!activeUserId) {
      setRecentConversations([]);
      return;
    }

    setIsLoading(true);
    try {
      // `conversationApi.getConversations()` no recibe argumentos: el backend toma el usuario de la sesión.
      const list = await conversationService.getConversations();
      setRecentConversations(Array.isArray(list) ? list : []);
    } catch {
      // Silencioso en barra lateral; la página de mensajes gestiona errores explícitos
    } finally {
      setIsLoading(false);
    }
  }, [activeUserId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    const handleUpdate = (): void => {
      void refresh();
    };
    window.addEventListener('plaza:conversations-updated', handleUpdate);
    window.addEventListener('storage', handleUpdate);
    return () => {
      window.removeEventListener('plaza:conversations-updated', handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, [refresh]);

  return {
    recentConversations,
    isLoading,
    refreshRecentConversations: refresh,
  };
}