import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowUp, MessageSquare } from 'lucide-react';
import type { Conversation, Message, User } from '../../types/models';
import { Avatar } from '../common/Avatar.js';
import { MessageBubble } from './MessageBubble.js';

export interface ChatWindowProps {
  // Pueden ser null/undefined cuando todavía no se eligió chat; obliga a mantener el guard inicial.
  conversation?: Conversation | null;
  // `Pick` deja explícitos los 3 campos que lee el header y <Avatar>; si cambia `username` o `name`, falla acá.
  peerUser?: Pick<User, 'id' | 'name' | 'username'> | null;
  activeUserId?: string | null;
  usersById: Record<string, User>;
  // Si el padre olvida pasar el array o lo deja null, falla al compilar en vez de romper `messages.length`.
  messages: Message[];
  isLoadingMessages: boolean;
  isSending: boolean;
  // `void | Promise<unknown>` acepta tanto `sendMessage` (Promise<Message>) como mocks síncronos.
  onSendMessage: (content: string) => void | Promise<unknown>;
  // Misma firma que `MessageBubbleProps['onRequestDelete']`: asegura que el modal reciba el `Message` completo.
  onRequestDeleteMessage: (message: Message) => void;
  onBackToList: () => void;
}

export function ChatWindow({
  conversation,
  peerUser,
  activeUserId,
  usersById,
  messages,
  isLoadingMessages,
  isSending,
  onSendMessage,
  onRequestDeleteMessage,
  onBackToList,
}: ChatWindowProps) {
  const [draft, setDraft] = useState<string>('');
  const [validationError, setValidationError] = useState<string>('');
  // Sin `<HTMLDivElement>`, `endRef.current` queda tipado como `null` y no deja llamar `.scrollIntoView()`.
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDraft('');
    setValidationError('');
  }, [conversation?.id]);

  useEffect(() => {
    if (endRef.current) {
      endRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length, conversation?.id]);

  if (!conversation || !peerUser) {
    return (
      <section className="chat-thread items-center justify-center p-8 text-center">
        <div className="max-w-sm">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)]">
            <MessageSquare className="h-5 w-5" />
          </div>
          <h2 className="font-display text-base font-semibold text-[var(--color-text-primary)]">
            Selecciona una conversación
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-[var(--color-text-secondary)]">
            Elige un participante en el panel izquierdo para ver el historial o iniciar un chat
            privado.
          </p>
        </div>
      </section>
    );
  }

  // Extraer el envío evita pasar un KeyboardEvent desde el textarea como si fuera un FormEvent del form.
  const submitDraft = async (): Promise<void> => {
    if (!draft.trim()) {
      setValidationError('Escribe un mensaje antes de enviarlo.');
      return;
    }

    setValidationError('');
    try {
      await onSendMessage(draft);
      setDraft('');
    } catch {
      // El error de envío se muestra mediante ErrorBanner en MessagesPage
    }
  };

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> => {
    event.preventDefault();
    await submitDraft();
  };

  return (
    <section className="chat-thread" aria-label={`Conversación privada con ${peerUser.name}`}>
      <header className="flex items-center justify-between gap-3 border-b border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-3 md:px-6">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBackToList}
            aria-label="Volver a conversaciones"
            className="md:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg text-[var(--color-text-secondary)] hover:bg-[var(--color-surface)] hover:text-[var(--color-text-primary)]"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          <Avatar user={peerUser} size="sm" />
          <div className="min-w-0">
            <div className="flex items-baseline gap-2">
              <h2 className="font-display text-sm font-semibold text-[var(--color-text-primary)] truncate">
                {peerUser.name}
              </h2>
              <span className="text-xs text-[var(--color-text-secondary)] truncate">@{peerUser.username}</span>
            </div>
            <p className="font-mono-tabular text-xs text-[var(--color-text-secondary)] truncate">
              {conversation.id}
            </p>
          </div>
        </div>
      </header>

      <div className="chat-messages-scroll">
        <div className="chat-messages-inner">
          {isLoadingMessages ? (
            <div className="space-y-4">
              <div className="h-12 w-2/3 rounded-2xl bg-[var(--color-surface)] animate-pulse" />
              <div className="ml-auto h-12 w-1/2 rounded-2xl bg-[var(--color-elevated)] animate-pulse" />
              <div className="h-14 w-3/4 rounded-2xl bg-[var(--color-surface)] animate-pulse" />
            </div>
          ) : messages.length === 0 ? (
            <div className="m-auto max-w-sm text-center py-14">
              <p className="text-sm font-medium text-[var(--color-text-primary)]">
                Conversación privada con {peerUser.name}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[var(--color-text-secondary)]">
                Envía el primer mensaje abajo para comenzar.
              </p>
            </div>
          ) : (
            messages.map((message) => (
              <MessageBubble
                key={message.id}
                message={message}
                sender={usersById[message.senderId]}
                isOwn={message.senderId === activeUserId}
                onRequestDelete={onRequestDeleteMessage}
              />
            ))
          )}
          <div ref={endRef} />
        </div>
      </div>

      <form onSubmit={handleSubmit} className="bg-[var(--color-bg)] px-4 pb-4 pt-2 md:px-6 md:pb-5">
        {validationError ? (
          <p className="mx-auto mb-2 max-w-[740px] text-xs font-medium text-[var(--color-danger)]">
            {validationError}
          </p>
        ) : null}

        <div className="chat-composer-shell">
          <label htmlFor="private-message-input" className="sr-only">
            Escribe un mensaje privado para {peerUser.name}
          </label>
          <textarea
            id="private-message-input"
            rows={1}
            value={draft}
            onChange={(event) => {
              setDraft(event.target.value);
              if (validationError) setValidationError('');
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                void submitDraft();
              }
            }}
            placeholder={`Mensaje para ${peerUser.name}...`}
            className="min-h-[36px] max-h-32 flex-1 resize-none bg-transparent py-1.5 text-[15px] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-secondary)] focus:outline-none"
          />

          <button
            type="submit"
            disabled={isSending || !draft.trim()}
            aria-label="Enviar mensaje"
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--color-text-primary)] px-3.5 text-xs font-medium text-[var(--color-bg)] hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-30 transition-opacity whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-text-primary)]"
          >
            <ArrowUp className="h-3.5 w-3.5" />
            <span>{isSending ? 'Enviando' : 'Enviar'}</span>
          </button>
        </div>
      </form>
    </section>
  );
}