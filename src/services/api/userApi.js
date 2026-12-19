import { ApiError, httpClient } from './httpClient.js';

export const userApi = {
  async getUsers() {
    const response = await httpClient.get('/api/participants');
    const participants = response?.data?.participants;

    if (!Array.isArray(participants)) {
      throw new ApiError(
        'El servidor devolvió un listado de participantes inválido.',
        502
      );
    }

    return participants;
  },

  async registerParticipant({ name, username }) {
    return httpClient.post('/api/participants', { name, username });
  },

  async loginParticipant({ username, credential }) {
    return httpClient.post('/api/participants/sessions', {
      username,
      credential,
    });
  },

  async getCurrentParticipant() {
    return httpClient.get('/api/participants/me');
  },

  async getCsrfToken() {
    return httpClient.get('/api/participants/sessions/csrf');
  },

  async recordActivity(csrfToken) {
    return httpClient.post(
      '/api/participants/sessions/activity',
      undefined,
      {
        headers: { 'X-CSRF-Token': csrfToken },
      }
    );
  },

  async logout(csrfToken) {
    return httpClient.delete('/api/participants/sessions', {
      headers: { 'X-CSRF-Token': csrfToken },
    });
  },
};