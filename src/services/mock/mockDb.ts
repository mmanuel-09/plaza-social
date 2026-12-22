import type { Conversation, Message, Post, User } from '../../types/models';
import { MOCK_USERS } from '../../data/mockUsers.js';
import { MOCK_POSTS } from '../../data/mockPosts.js';
import { MOCK_CONVERSATIONS } from '../../data/mockConversations.js';
import { MOCK_MESSAGES } from '../../data/mockMessages.js';
import { readStorage, writeStorage } from '../../utils/storage.js';
import { MOCK_DELAY_MS } from '../config.js';

// `as const` convierte cada propiedad en `readonly` y conserva el texto exacto como tipo literal
// (por ejemplo, 'plaza_mock_users' en lugar de cualquier `string`).
export const STORAGE_KEYS = {
  USERS: 'plaza_mock_users',
  POSTS: 'plaza_mock_posts',
  CONVERSATIONS: 'plaza_mock_conversations',
  MESSAGES: 'plaza_mock_messages',
} as const;

export function simulateLatency(ms: number = MOCK_DELAY_MS): Promise<void> {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

// Genérico `<T>`: una sola función sirve para las 4 colecciones manteniendo el tipo exacto de `seedData`.
function ensureCollection<T>(key: string, seedData: T[]): T[] {
  const existing = readStorage<T[]>(key, null);
  if (Array.isArray(existing)) {
    return existing;
  }
  writeStorage(key, seedData);
  return [...seedData];
}

export const mockDb = {
  getUsers(): User[] {
    return ensureCollection<User>(STORAGE_KEYS.USERS, MOCK_USERS);
  },

  saveUsers(users: User[]): User[] {
    writeStorage(STORAGE_KEYS.USERS, users);
    return users;
  },

  getPosts(): Post[] {
    return ensureCollection<Post>(STORAGE_KEYS.POSTS, MOCK_POSTS);
  },

  savePosts(posts: Post[]): Post[] {
    writeStorage(STORAGE_KEYS.POSTS, posts);
    return posts;
  },

  getConversations(): Conversation[] {
    return ensureCollection<Conversation>(STORAGE_KEYS.CONVERSATIONS, MOCK_CONVERSATIONS);
  },

  saveConversations(conversations: Conversation[]): Conversation[] {
    writeStorage(STORAGE_KEYS.CONVERSATIONS, conversations);
    return conversations;
  },

  getMessages(): Message[] {
    return ensureCollection<Message>(STORAGE_KEYS.MESSAGES, MOCK_MESSAGES);
  },

  saveMessages(messages: Message[]): Message[] {
    writeStorage(STORAGE_KEYS.MESSAGES, messages);
    return messages;
  },

  resetAll(): void {
    writeStorage(STORAGE_KEYS.USERS, MOCK_USERS);
    writeStorage(STORAGE_KEYS.POSTS, MOCK_POSTS);
    writeStorage(STORAGE_KEYS.CONVERSATIONS, MOCK_CONVERSATIONS);
    writeStorage(STORAGE_KEYS.MESSAGES, MOCK_MESSAGES);
  },
};