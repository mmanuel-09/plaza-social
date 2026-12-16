import { generateId } from '../../utils/idGenerator.js';
import { mockDb, simulateLatency } from './mockDb.js';

function normalizeUsername(rawUsername = '') {
  return rawUsername.trim().replace(/^@+/, '').toLowerCase();
}

export const userMock = {
  async getUsers() {
    await simulateLatency(80);
    return mockDb.getUsers();
  },

  async getUserById(id) {
    await simulateLatency(60);
    if (!id) {
      throw new Error('Se requiere un ID de usuario válido.');
    }
    const users = mockDb.getUsers();
    const user = users.find((item) => item.id === id);
    if (!user) {
      throw new Error(`Participante no encontrado (${id}).`);
    }
    return user;
  },

  async createParticipant(data) {
    await simulateLatency(120);
    const name = (data?.name || '').trim();
    const username = normalizeUsername(data?.username || '');

    if (name.length < 2) {
      throw new Error('Ingresa un nombre válido (al menos 2 caracteres).');
    }

    if (!/^[a-z0-9._-]{3,24}$/.test(username)) {
      throw new Error(
        'El apodo debe tener entre 3 y 24 caracteres (letras minúsculas, números, ".", "_" o "-").'
      );
    }

    const users = mockDb.getUsers();
    const duplicate = users.some(
      (existing) => normalizeUsername(existing.username) === username
    );

    if (duplicate) {
      throw new Error('Ese apodo ya está en uso en la comunidad. Elige otro.');
    }

    const newParticipant = {
      id: generateId('usr'),
      name,
      username,
      createdAt: new Date().toISOString(),
    };

    mockDb.saveUsers([...users, newParticipant]);
    return newParticipant;
  },

  async deleteParticipant(id) {
    await simulateLatency(80);
    if (!id) {
      throw new Error('Se requiere un ID de participante válido.');
    }
    const users = mockDb.getUsers();
    const exists = users.some((user) => user.id === id);
    if (!exists) {
      throw new Error(`Participante no encontrado (${id}).`);
    }
    const nextUsers = users.filter((user) => user.id !== id);
    mockDb.saveUsers(nextUsers);
    return { deleted: true, id };
  },

  async getAvailableParticipantsCount(excludeUserId) {
    await simulateLatency(40);
    const users = mockDb.getUsers();
    if (!excludeUserId) return users.length;
    return users.filter((user) => user.id !== excludeUserId).length;
  },
};
