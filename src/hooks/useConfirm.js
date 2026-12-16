import { useCallback, useState } from 'react';

/**
 * Hook reutilizable para gestionar diálogos de confirmación sin depender de window.confirm().
 */
export function useConfirm() {
  const [dialogState, setDialogState] = useState({
    isOpen: false,
    title: '',
    description: '',
    confirmLabel: 'Confirmar',
    tone: 'danger',
    onConfirm: null,
  });

  const requestConfirm = useCallback(
    ({ title, description, confirmLabel = 'Confirmar', tone = 'danger', onConfirm }) => {
      setDialogState({
        isOpen: true,
        title,
        description,
        confirmLabel,
        tone,
        onConfirm,
      });
    },
    []
  );

  const closeConfirm = useCallback(() => {
    setDialogState((prev) => ({ ...prev, isOpen: false, onConfirm: null }));
  }, []);

  const handleConfirm = useCallback(async () => {
    if (typeof dialogState.onConfirm === 'function') {
      await dialogState.onConfirm();
    }
    closeConfirm();
  }, [dialogState, closeConfirm]);

  return {
    dialogState,
    requestConfirm,
    closeConfirm,
    handleConfirm,
  };
}
