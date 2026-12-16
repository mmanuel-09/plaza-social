/**
 * Configuración centralizada de la capa de servicios.
 *
 * Para conectar el backend REST independiente:
 * 1. Definir VITE_API_URL en el archivo .env (ej: http://localhost:4000)
 * 2. Definir VITE_USE_MOCK=false en el archivo .env
 */
export const API_BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

const useMockEnv = import.meta.env.VITE_USE_MOCK;

/**
 * Si VITE_USE_MOCK es "false" y existe VITE_API_URL configurado, utiliza los servicios HTTP reales.
 * En cualquier otro caso, utiliza la capa simulada con persistencia en localStorage.
 */
export const USE_MOCK_SERVICES =
  useMockEnv === 'false' && Boolean(API_BASE_URL) ? false : true;

export const SERVICE_MODE = USE_MOCK_SERVICES ? 'mock' : 'api';

/**
 * Latencia artificial mínima (ms) para simular asincronía realista en modo mock.
 */
export const MOCK_DELAY_MS = 120;
