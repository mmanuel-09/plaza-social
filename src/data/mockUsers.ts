import type { User } from '../types/models';

/**
 * Participantes iniciales de prueba.
 * Cada usuario posee un ID único independiente de su nombre y apodo.
 * Los avatares visuales se generan automáticamente a partir de las iniciales del nombre.
 */
export const MOCK_USERS: User[] = [
  {
    id: 'usr_01',
    name: 'Sofía Mendoza',
    username: 'sofia.mendoza',
  },
  {
    id: 'usr_02',
    name: 'Mateo Ríos',
    username: 'mateo.rios',
  },
  {
    id: 'usr_03',
    name: 'Valentina Cruz',
    username: 'valen.cruz',
  },
  {
    id: 'usr_04',
    name: 'Lucas Navarro',
    username: 'lucas.navarro',
  },
  {
    id: 'usr_05',
    name: 'Camila Herrera',
    username: 'camila.h',
  },
];