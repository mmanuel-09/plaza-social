import { Check, MessageSquare } from 'lucide-react';
import { Avatar } from '../common/Avatar.jsx';

export function ParticipantCard({ user, isActiveUser, onActivate, onStartMessage }) {
  return (
    <article
      className={`participant-row ${isActiveUser ? 'participant-row-active' : ''}`}
    >
      <div className="flex items-center gap-3.5 min-w-0">
        <Avatar user={user} size="md" />
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <h3 className="font-display text-sm font-semibold text-[var(--color-text-primary)]">{user.name}</h3>
            <span className="text-xs text-[var(--color-text-secondary)]">@{user.username}</span>
          </div>
          <p className="mt-0.5 font-mono-tabular text-xs text-[var(--color-text-secondary)]">{user.id}</p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0 sm:pl-4">
        {isActiveUser ? (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[var(--color-success)]">
            <Check className="h-3.5 w-3.5" />
            <span>Activo</span>
          </span>
        ) : (
          <>
            <button
              type="button"
              onClick={() => onActivate(user.id)}
              className="min-h-[36px] rounded-lg border border-[var(--color-border)] bg-[var(--color-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--color-text-primary)] hover:border-[var(--color-text-secondary)] transition-colors whitespace-nowrap"
            >
              Usar perfil
            </button>
            <button
              type="button"
              onClick={() => onStartMessage(user.id)}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[var(--color-text-primary)] px-3 py-1.5 text-xs font-medium text-[var(--color-bg)] hover:opacity-90 transition-opacity whitespace-nowrap"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span>Mensaje</span>
            </button>
          </>
        )}
      </div>
    </article>
  );
}
