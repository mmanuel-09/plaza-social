export interface User {
  id: string;
  name: string;
  username: string;
  // Opcional (`?`): los datos iniciales de `mockUsers.ts` no lo traen,
  // pero `userMock.createParticipant` sí lo agrega al crear un participante nuevo.
  createdAt?: string;
}

export interface Post {
  id: string;
  authorId: string;
  content: string;
  createdAt: string;
  updatedAt: string | null;
  authorName?: string;
}

export interface Conversation {
  id: string;
  participantIds: string[];
  createdAt: string;
  updatedAt: string;
  unreadCount?: number;
  lastMessage?: Pick<Message, 'senderId' | 'content' | 'createdAt'> | null;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  createdAt: string;
  readBy: string[];
}

// `extends Conversation` hereda los 4 campos base y añade los calculados para la lista de chats.
export interface ConversationSummary extends Conversation {
  lastMessage: Message | null;
  messageCount: number;
  unreadCount: number;
  hasUnread: boolean;
}

export interface UnreadSummary {
  totalUnread: number;
  // `Record<string, number>`: objeto con `conversationId` (string) como clave y cantidad (number) como valor.
  byConversation: Record<string, number>;
  unreadMessages: Message[];
}

export interface MarkReadResult {
  conversationId?: string | null;
  userId?: string | null;
  markedCount: number;
}

export interface DeleteResult {
  // Literal `true` (en lugar de `boolean`): indica que si la promesa resuelve, se eliminó.
  deleted: true;
  id: string;
}