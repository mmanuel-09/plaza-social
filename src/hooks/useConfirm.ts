import { useCallback, useState } from 'react';

// Unión literal exacta según los usos reales encontrados en FeedPage, MessagesPage y ParticipantsPage.
export type ConfirmTone = 'danger' | 'primary';

export type ConfirmAction = () => void | Promise<void>;

export interface ConfirmDialogState {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  tone: ConfirmTone;
  onConfirm: ConfirmAction | null;
}

export interface RequestConfirmOptions {
  title: string;
  description: string;
  confirmLabel?: string;
  tone?: ConfirmTone;
  onConfirm?: ConfirmAction | null;
}

/**
 * Hook reutilizable para gestionar diálogos de confirmación sin depender de window.confirm().
 */
export function useConfirm() {
  // Sin <ConfirmDialogState>, TypeScript infería `onConfirm` como `null` fijo,
  // lo que provocaba el error TS2349 ("Type 'never' has no call signatures").
  const [dialogState, setDialogState] = useState<ConfirmDialogState>({
    isOpen: false,
    title: '',
    description: '',
    confirmLabel: 'Confirmar',
    tone: 'danger',
    onConfirm: null,
  });

  const requestConfirm = useCallback(
    ({
      title,
      description,
      confirmLabel = 'Confirmar',
      tone = 'danger',
      onConfirm = null,
    }: RequestConfirmOptions): void => {
      setDialogState({
        isOpen: true,
        title,
        description,
        confirmLabel,
        tone,
        onConfirm,
      });
    },
    [],
  );

  const closeConfirm = useCallback((): void => {
    setDialogState((prev) => ({ ...prev, isOpen: false, onConfirm: null }));
  }, []);

  const handleConfirm = useCallback(async (): Promise<void> => {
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