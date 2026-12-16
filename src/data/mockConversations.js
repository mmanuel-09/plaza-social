/**
 * Conversaciones privadas iniciales entre pares de participantes.
 * Cada conversación vincula exactamente dos IDs de participantes sin duplicados.
 */
export const MOCK_CONVERSATIONS = [
  {
    id: 'conv_01',
    participantIds: ['usr_01', 'usr_02'],
    createdAt: '2026-12-15T19:00:00.000Z',
    updatedAt: '2026-12-16T09:50:00.000Z',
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
