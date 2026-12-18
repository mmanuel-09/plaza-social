import { httpClient } from './httpClient.js';

export const userApi = {
  async registerParticipant({ name, username }) {
    return httpClient.post('/api/participants', { name, username });
  },

  async loginParticipant({ username, credential }) {
    return httpClient.post('/api/participants/sessions', { username, credential });
  },

  async getCurrentParticipant() {
    return httpClient.get('/api/participants/me');
  },

  async getCsrfToken() {
    return httpClient.get('/api/participants/sessions/csrf');
  },

  async recordActivity(csrfToken) {
    return httpClient.post('/api/participants/sessions/activity', undefined, {
      headers: { 'X-CSRF-Token': csrfToken },
    });
  },

  async logout(csrfToken) {
    return httpClient.delete('/api/participants/sessions', {
      headers: { 'X-CSRF-Token': csrfToken },
    });
  },
};
