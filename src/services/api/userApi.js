import { httpClient } from './httpClient.js';

/**
 * Contrato HTTP para Participantes / Usuarios:
 * - GET    /api/users
 * - GET    /api/users/:id
 * - POST   /api/participants
 * - DELETE /api/participants/:id
 */
export const userApi = {
  async getUsers() {
    return httpClient.get('/api/users');
  },

  async getUserById(id) {
    return httpClient.get(`/api/users/${encodeURIComponent(id)}`);
  },

  async createParticipant(data) {
    return httpClient.post('/api/participants', data);
  },

  async deleteParticipant(id) {
    return httpClient.delete(`/api/participants/${encodeURIComponent(id)}`);
  },

  async getAvailableParticipantsCount(excludeUserId) {
    const users = await this.getUsers();
    if (!Array.isArray(users)) return 0;
    if (!excludeUserId) return users.length;
    return users.filter((user) => user.id !== excludeUserId).length;
  },
};
