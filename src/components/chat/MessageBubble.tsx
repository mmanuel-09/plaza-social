import { Trash2 } from 'lucide-react';
import type { Message, User } from '../../types/models';
import { formatDateTime } from '../../utils/dateFormat.js';

export interface MessageBubbleProps {
  // Usa el `Message` completo porque se lo reenviamos entero a `onRequestDelete(message)`.
  // Si el backend renombra `content`, `createdAt` o `senderId`, tsc frena acá y no en tiempo de ejecución.
  message: Message;
  // Puede faltar si el remitente todavía no cargó en `usersById`; obliga a usar `sender?.name`.
  // `Pick` deja explícito que este componente solo lee `name`.
  sender?: Pick<User, 'name'> | null;
  // Obligatorio: si se omite, el mensaje se alinearía siempre a la izquierda y ocultaría el botón de borrar.
  isOwn: boolean;
  // Protege que el padre espere un `Message` completo (no solo `messageId: string`) al abrir el modal de borrado.
  onRequestDelete: (message: Message) => void;
}

export function MessageBubble({
  message,
  sender,
  isOwn,
  onRequestDelete,
}: MessageBubbleProps) {
  const senderName = isOwn ? 'Tú' : sender?.name || `Usuario (${message.senderId})`;

  return (
    <div className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'}`}>
      <div
        className={`mb-1 flex items-center gap-2 text-[11px] text-[var(--color-text-secondary)] ${
          isOwn ? 'flex-row-reverse' : 'flex-row'
        }`}
      >
        <span className="font-medium text-[var(--color-text-primary)]">{senderName}</span>
        <span aria-hidden="true">·</span>
        <time dateTime={message.createdAt} className="font-mono-tabular">
          {formatDateTime(message.createdAt)}
        </time>
      </div>

      <div
        className={`group flex items-end gap-2 max-w-[85%] sm:max-w-[72%] ${
          isOwn ? 'flex-row-reverse' : 'flex-row'
        }`}
      >
        <div
          className={`px-4 py-2.5 text-[15px] leading-relaxed whitespace-pre-wrap break-words ${
            isOwn ? 'chat-bubble-own' : 'chat-bubble-other'
          }`}
        >
          {message.content}
        </div>

        {isOwn ? (
          <button
            type="button"
            onClick={() => onRequestDelete(message)}
            aria-label="Eliminar mensaje"
            title="Eliminar mensaje"
            className="opacity-0 group-hover:opacity-100 focus:opacity-100 rounded-md p-1.5 text-[var(--color-text-secondary)] hover:bg-[var(--color-elevated)] hover:text-[var(--color-danger)] transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-danger)]"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        ) : null}
      </div>
    </div>
  );
}