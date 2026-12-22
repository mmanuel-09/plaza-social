/**
 * Wrapper seguro sobre localStorage.
 * Solo debe ser utilizado por la capa de servicios simulados y el contexto de sesión activa.
 */

// `<T = unknown>` es un genérico con valor por defecto:
// si quien llama especifica el tipo (ej. readStorage<string[]>('ids', [])), recibe `string[] | null`;
// si no lo especifica, recibe `unknown | null` en lugar de `any`.
export function readStorage<T = unknown>(
  key: string,
  fallbackValue: T | null = null,
): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallbackValue;
    // `as T` le indica al compilador qué tipo esperar al parsear JSON.
    // Ojo: no valida el contenido en tiempo de ejecución si el dato fue alterado.
    return JSON.parse(raw) as T;
  } catch {
    return fallbackValue;
  }
}

// Usamos `unknown` en lugar de `<T>` porque `value` solo entra y no se relaciona con el retorno (boolean).
export function writeStorage(key: string, value: unknown): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

// Devuelve `boolean` indicando si la eliminación salió bien o falló en el `catch`.
export function removeStorage(key: string): boolean {
  try {
    window.localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}