import type { User } from '../../types/models';
import type { ApiResponse, ParticipantsPayload } from '../../types/api';
import { ApiError, httpClient } from './httpClient.js';

export interface RegisterParticipantInput {
  name: string;
  username: string;
}

export interface LoginParticipantInput {
  username: string;
  credential: string;
}

export const userApi = {
  async getUsers(): Promise<User[]> {
    // `Partial<...>` vuelve opcionales las propiedades de ApiResponse porque aquí todavía
    // comprobamos en tiempo de ejecución si `response?.data?.participants` es realmente un arreglo.
    const response = await httpClient.get<Partial<ApiResponse<ParticipantsPayload>>>(
      '/api/participants',
    );
    const participants = response?.data?.participants;

    if (!Array.isArray(participants)) {
      throw new ApiError(
        'El servidor devolvió un listado de participantes inválido.',
        502,
      );
    }

    return participants;
  },

  async registerParticipant({
    name,
    username,
  }: RegisterParticipantInput): Promise<ApiResponse<unknown>> {
    return httpClient.post<ApiResponse<unknown>>('/api/participants', {
      name,
      username,
    });
  },

  async loginParticipant({
    username,
    credential,
  }: LoginParticipantInput): Promise<ApiResponse<unknown>> {
    return httpClient.post<ApiResponse<unknown>>('/api/participants/sessions', {
      username,
      credential,
    });
  },

  async getCurrentParticipant(): Promise<ApiResponse<unknown>> {
    return httpClient.get<ApiResponse<unknown>>('/api/participants/me');
  },

  async getCsrfToken(): Promise<ApiResponse<unknown>> {
    return httpClient.get<ApiResponse<unknown>>('/api/participants/sessions/csrf');
  },

  async recordActivity(csrfToken: string): Promise<ApiResponse<unknown>> {
    return httpClient.post<ApiResponse<unknown>>(
      '/api/participants/sessions/activity',
      undefined,
      {
        headers: { 'X-CSRF-Token': csrfToken },
      },
    );
  },

  async logout(csrfToken: string): Promise<ApiResponse<unknown>> {
    return httpClient.delete<ApiResponse<unknown>>('/api/participants/sessions', {
      headers: { 'X-CSRF-Token': csrfToken },
    });
  },
};