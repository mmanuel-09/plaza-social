import { MOCK_USERS } from '../../data/mockUsers.js';
import { MOCK_POSTS } from '../../data/mockPosts.js';
import { MOCK_CONVERSATIONS } from '../../data/mockConversations.js';
import { MOCK_MESSAGES } from '../../data/mockMessages.js';
import { readStorage, writeStorage } from '../../utils/storage.js';
import { MOCK_DELAY_MS } from '../config.js';

export const STORAGE_KEYS = {
  USERS: 'plaza_mock_users',
  POSTS: 'plaza_mock_posts',
  CONVERSATIONS: 'plaza_mock_conversations',
  MESSAGES: 'plaza_mock_messages',
};

export function simulateLatency(ms = MOCK_DELAY_MS) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function ensureCollection(key, seedData) {
  const existing = readStorage(key, null);
  if (Array.isArray(existing)) {
    return existing;
  }
  writeStorage(key, seedData);
  return [...seedData];
}

export const mockDb = {
  getUsers() {
    return ensureCollection(STORAGE_KEYS.USERS, MOCK_USERS);
  },

  saveUsers(users) {
    writeStorage(STORAGE_KEYS.USERS, users);
    return users;
  },

  getPosts() {
    return ensureCollection(STORAGE_KEYS.POSTS, MOCK_POSTS);
  },

  savePosts(posts) {
    writeStorage(STORAGE_KEYS.POSTS, posts);
    return posts;
  },

  getConversations() {
    return ensureCollection(STORAGE_KEYS.CONVERSATIONS, MOCK_CONVERSATIONS);
  },

  saveConversations(conversations) {
    writeStorage(STORAGE_KEYS.CONVERSATIONS, conversations);
    return conversations;
  },

  getMessages() {
    return ensureCollection(STORAGE_KEYS.MESSAGES, MOCK_MESSAGES);
  },

  saveMessages(messages) {
    writeStorage(STORAGE_KEYS.MESSAGES, messages);
    return messages;
  },

  resetAll() {
    writeStorage(STORAGE_KEYS.USERS, MOCK_USERS);
    writeStorage(STORAGE_KEYS.POSTS, MOCK_POSTS);
    writeStorage(STORAGE_KEYS.CONVERSATIONS, MOCK_CONVERSATIONS);
    writeStorage(STORAGE_KEYS.MESSAGES, MOCK_MESSAGES);
  },
};
