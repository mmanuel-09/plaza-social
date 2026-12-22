import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, RotateCcw } from 'lucide-react';
import { ConfirmModal } from '../components/common/ConfirmModal.js';
import { ErrorBanner } from '../components/common/ErrorBanner.js';
import { LoadingState } from '../components/common/LoadingState.js';
import { ParticipantCard } from '../components/users/ParticipantCard.js';
import { useConfirm } from '../hooks/useConfirm.js';
import { useUsers } from '../hooks/useUsers.js';
import { SERVICE_MODE } from '../services/index.js';

export function ParticipantsPage() {
  const navigate = useNavigate();

  const {
    users,
    activeUserId,
    isLoadingUsers,
    usersError,
    reloadUsers,
    resetAllDemoData,
  } = useUsers();

  const { dialogState, requestConfirm, closeConfirm, handleConfirm } = useConfirm();

  // Si alguien guarda `null` o un objeto por error acá, tsc frena antes de romper el texto del banner.
  const [resetNotice, setResetNotice] = useState<string>('');

  // Protege que `ParticipantCard` envíe `user.id` (string) y evita pasar `undefined` o un objeto a `encodeURIComponent`.
  const handleStartMessage = (participantId: string): void => {
    navigate(`/mensajes?participant=${encodeURIComponent(participantId)}`);
  };

  // `tone: 'primary'` y `onConfirm` async se validan directo contra `ConfirmTone` y `ConfirmAction` en `useConfirm.ts`.
  // Si el modal cambiara los nombres de tonos o dejara de aceptar promesas, `tsc` avisa acá.
  const handleRequestReset = (): void => {
    requestConfirm({
      title: 'Restaurar datos de prueba',
      description:
        'Se restablecerán los datos simulados locales. Las publicaciones reales del muro guardadas en MongoDB no se modificarán.',
      confirmLabel: 'Restaurar',
      tone: 'primary',
      onConfirm: async () => {
        await resetAllDemoData();
        setResetNotice('Datos de prueba restaurados correctamente.');
      },
    });
  };

  return (
    <div className="app-page-container space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[var(--color-text-primary)]">
            Participantes
          </h1>

          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
            Tu cuenta autenticada y participantes de prueba para las conversaciones simuladas.
          </p>
        </div>

        {/* Si el tipo unión de `SERVICE_MODE` en `services/index.ts` dejara de incluir `'hybrid'`, tsc lo marca con TS2367 acá. */}
        {SERVICE_MODE === 'hybrid' ? (
          <button
            type="button"
            onClick={handleRequestReset}
            className="inline-flex min-h-[36px] items-center gap-1.5 self-start rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1.5 text-xs font-medium text-[var(--color-text-primary)] hover:bg-[var(--color-elevated)] transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Restaurar datos</span>
          </button>
        ) : null}
      </div>

      {resetNotice ? (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-lg border border-[var(--color-success)] bg-[var(--color-surface)] px-4 py-2.5 text-sm text-[var(--color-text-primary)]"
        >
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--color-success)]" />
            <span>{resetNotice}</span>
          </span>

          <button
            type="button"
            onClick={() => setResetNotice('')}
            className="text-xs font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:underline"
          >
            Ocultar
          </button>
        </div>
      ) : null}

      {usersError ? <ErrorBanner message={usersError} onRetry={reloadUsers} /> : null}

      {isLoadingUsers ? (
        <LoadingState rows={3} label="Cargando directorio de participantes" />
      ) : (
        <div className="participants-list">
          {users.map((user) => (
            <ParticipantCard
              key={user.id}
              user={user}
              isActiveUser={user.id === activeUserId}
              onStartMessage={handleStartMessage}
            />
          ))}
        </div>
      )}

      <ConfirmModal
        isOpen={dialogState.isOpen}
        title={dialogState.title}
        description={dialogState.description}
        confirmLabel={dialogState.confirmLabel}
        tone={dialogState.tone}
        onConfirm={handleConfirm}
        onCancel={closeConfirm}
      />
    </div>
  );
}