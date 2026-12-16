import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, RotateCcw } from 'lucide-react';
import { ConfirmModal } from '../components/common/ConfirmModal.jsx';
import { ErrorBanner } from '../components/common/ErrorBanner.jsx';
import { LoadingState } from '../components/common/LoadingState.jsx';
import { ParticipantCard } from '../components/users/ParticipantCard.jsx';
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
    selectActiveUser,
    reloadUsers,
    resetAllDemoData,
  } = useUsers();

  const { dialogState, requestConfirm, closeConfirm, handleConfirm } = useConfirm();
  const [resetNotice, setResetNotice] = useState('');

  const handleStartMessage = (participantId) => {
    navigate(`/mensajes?participant=${encodeURIComponent(participantId)}`);
  };

  const handleRequestReset = () => {
    requestConfirm({
      title: 'Restaurar datos de prueba',
      description:
        'Se restablecerán las publicaciones, conversaciones y mensajes simulados en localStorage a su estado inicial.',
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
            Cambia el usuario activo o inicia una conversación privada directa.
          </p>
        </div>

        {SERVICE_MODE === 'mock' ? (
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
              onActivate={selectActiveUser}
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
