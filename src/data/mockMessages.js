/**
 * Mensajes privados iniciales.
 * Cada mensaje pertenece estrictamente a un conversationId y nunca se mezcla con el muro público.
 * `readBy` registra los IDs de participantes que ya leyeron el mensaje (el remitente siempre está incluido).
 */
export const MOCK_MESSAGES = [
  {
    id: 'msg_01',
    conversationId: 'conv_01',
    senderId: 'usr_01',
    content: 'Hola Mateo, ¿ya pudiste revisar el formato de fechas que espera el frontend?',
    createdAt: '2026-12-15T19:05:00.000Z',
    readBy: ['usr_01', 'usr_02'],
  },
  {
    id: 'msg_02',
    conversationId: 'conv_01',
    senderId: 'usr_02',
    content: 'Sí, Sofía. Vamos a devolver timestamps ISO-8601 en UTC desde Express para que el cliente los formatee en la zona horaria local.',
    createdAt: '2026-12-16T09:48:00.000Z',
    readBy: ['usr_02', 'usr_01'],
  },
  {
    id: 'msg_03',
    conversationId: 'conv_01',
    senderId: 'usr_01',
    content: 'Perfecto, con eso las burbujas y el orden del historial quedan consistentes.',
    createdAt: '2026-12-16T09:50:00.000Z',
    readBy: ['usr_01'],
  },
  {
    id: 'msg_04',
    conversationId: 'conv_02',
    senderId: 'usr_03',
    content: 'Sofía, confirmé que si vuelvo a abrir tu chat desde la lista de participantes se recupera esta misma conversación sin duplicar el ID.',
    createdAt: '2026-12-16T08:02:00.000Z',
    readBy: ['usr_03', 'usr_01'],
  },
  {
    id: 'msg_05',
    conversationId: 'conv_02',
    senderId: 'usr_01',
    content: 'Genial Valentina, y estos mensajes privados no aparecen por ningún lado en el muro general.',
    createdAt: '2026-12-16T08:05:00.000Z',
    readBy: ['usr_01', 'usr_03'],
  },
  {
    id: 'msg_06',
    conversationId: 'conv_02',
    senderId: 'usr_03',
    content: 'Por cierto Sofía, ¿pudiste probar si el contador de mensajes pendientes se limpia al abrir el chat?',
    createdAt: '2026-12-16T10:35:00.000Z',
    readBy: ['usr_03'],
  },
  {
    id: 'msg_07',
    conversationId: 'conv_03',
    senderId: 'usr_04',
    content: 'Mateo, dejé preparado el cliente HTTP en src/services/api/httpClient.js leyendo VITE_API_URL.',
    createdAt: '2026-12-16T10:15:00.000Z',
    readBy: ['usr_04', 'usr_02'],
  },
  {
    id: 'msg_08',
    conversationId: 'conv_03',
    senderId: 'usr_02',
    content: 'Excelente, cuando levante el servidor en el puerto 4000 cambiamos VITE_USE_MOCK=false y probamos en vivo.',
    createdAt: '2026-12-16T10:20:00.000Z',
    readBy: ['usr_02'],
  },
];
