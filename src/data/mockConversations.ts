// `import type` importa únicamente la interfaz para validar tipos en desarrollo.
// Gracias a `isolatedModules`, TypeScript borra esta línea al compilar con Vite.
import type { Conversation } from '../types/models';

/**
 * Conversaciones privadas iniciales entre pares de participantes.
 * Cada conversación vincula exactamente dos IDs de participantes sin duplicados.
 */

// `: Conversation[]` exige que cada objeto del arreglo tenga las 4 propiedades
// definidas en `src/types/models.ts` con sus tipos exactos (sin errores de tipeo ni campos faltantes).
export const MOCK_CONVERSATIONS: Conversation[] = [
  {
    id: 'conv_01', // string: identificador único de la conversación privada
    participantIds: ['usr_01', 'usr_02'], // string[]: lista de IDs (flexible para .filter() / .map() y JSON)
    createdAt: '2026-12-15T19:00:00.000Z', // string ISO-8601 en UTC: momento en que se creó el chat
    updatedAt: '2026-12-16T09:50:00.000Z', // string (no null): a diferencia de Post, siempre tiene fecha desde el inicio
  },
  {
    id: 'conv_02',
    participantIds: ['usr_01', 'usr_03'],
    createdAt: '2026-12-16T07:40:00.000Z',
    updatedAt: '2026-12-16T08:05:00.000Z',
  },
  {
    id: 'conv_03',
    participantIds: ['usr_02', 'usr_04'],
    createdAt: '2026-12-16T10:00:00.000Z',
    updatedAt: '2026-12-16T10:20:00.000Z',
  },
];