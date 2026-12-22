import type { Conversation, Message, Post, User } from './models';

// Envelope estándar que devuelve el backend Express: { success, data, message? }.
// Usamos el genérico <T> para reutilizar una sola interfaz con cualquier recurso.
export interface ApiResponse<T = unknown> {
  success: boolean;
  data: T;
  message?: string;
}

// Según el endpoint, las conversaciones y los mensajes pueden llegar como arreglo directo
// o dentro de un objeto contenedor. Estos tipos unión reflejan ambos casos reales que consume tu UI.
export type ConversationsPayload =
  | Conversation[]
  | { conversations: Conversation[] };

export type MessagesPayload =
  | Message[]
  | { messages: Message[] };

export type SentMessagePayload =
  | Message
  | { message: Message };

export interface PostsPagePayload {
  posts: Post[];
}

export interface ParticipantsPayload {
  participants: User[];
}