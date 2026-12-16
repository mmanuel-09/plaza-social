import { useCallback, useEffect, useState } from 'react';
import { conversationService } from '../services/index.js';

/**
 * Hook ligero para mantener sincronizada la lista de conversaciones recientes
 * en la barra lateral izquierda.
 */
export function useRecentConversations(activeUserId) {
  const [recentConversations, setRecentConversations] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!activeUserId) {
      setRecentConversations([]);
      return;
    }

    setIsLoading(true);
    try {
      const list = await conversationService.getConversations(activeUserId);
      setRecentConversations(Array.isArray(list) ? list : []);
    } catch {
      // Silencioso en barra lateral; la página de mensajes gestiona errores explícitos
    } finally {
      setIsLoading(false);
    }
  }, [activeUserId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    const handleUpdate = () => {
      refresh();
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
