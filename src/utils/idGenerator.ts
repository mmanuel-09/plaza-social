/**
 * Genera identificadores únicos legibles para el entorno simulado.
 * Cuando se conecte el backend, los IDs definitivos serán asignados por el servidor.
 */
export function generateId(prefix: string = 'item'): string {
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;

  return `${prefix}_${randomPart}`;
}