import type { Conversation, Message, Post, User } from './models';

export interface ApiResponse<T = unknown> {
  success: boolean;
  data: T;
  message?: string;
}

export type ConversationsPayload =
  | Conversation[]
  | { conversations: Conversation[] };

export type CreatedConversationPayload =
  | Conversation
  | { conversation: Conversation };

export type MessagesPayload =
  | Message[]
  | { messages: Message[] };

export type SentMessagePayload =
  | Message
  | { message: Message };

export interface PostsPagePayload {
  posts: Post[];
  nextCursor?: string | null;
}

export interface ParticipantsPayload {
  participants: User[];
}