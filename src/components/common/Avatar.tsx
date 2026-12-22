import type { User } from '../../types/models';

// `as const` fija los valores exactos y deja el objeto en modo solo lectura.
const SIZE_CLASSES = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-12 w-12 text-base',
  xl: 'h-16 w-16 text-lg',
} as const;

// `keyof typeof SIZE_CLASSES` arma solo la unión 'sm' | 'md' | 'lg' | 'xl'.
// Si algún día agregas otro tamaño arriba, el tipo se actualiza automáticamente.
export type AvatarSize = keyof typeof SIZE_CLASSES;

const AVATAR_TONES: readonly string[] = [
  'bg-[var(--color-elevated)] text-[var(--color-text-primary)] border border-[var(--color-border)]',
  'bg-[var(--color-surface)] text-[var(--color-text-primary)] border border-[var(--color-border)]',
  'bg-[var(--color-border)] text-[var(--color-text-primary)] border border-[var(--color-border)]',
  'bg-[var(--color-text-primary)] text-[var(--color-bg)] border border-[var(--color-border)]',
];

function getInitials(name: string = ''): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'PL';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function getToneClass(seed: string = ''): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return AVATAR_TONES[hash % AVATAR_TONES.length];
}

export interface AvatarProps {
  // `Pick` toma solo las propiedades que este componente realmente lee (`id` y `name`).
  // Acepta tanto un `User` completo como un objeto mínimo con esos dos campos, o `null`/`undefined`.
  user?: Pick<User, 'id' | 'name'> | null;
  nameOverride?: string;
  size?: AvatarSize;
  className?: string;
}

/**
 * Genera automáticamente un avatar visual a partir de las iniciales del nombre.
 */
export function Avatar({
  user,
  nameOverride = '',
  size = 'md',
  className = '',
}: AvatarProps) {
  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;
  const displayName = (nameOverride || user?.name || 'Participante').trim();
  const seed = user?.id || displayName;
  const toneClass = getToneClass(seed);

  return (
    <div
      aria-label={displayName}
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-display font-semibold select-none ${toneClass} ${sizeClass} ${className}`}
    >
      {getInitials(displayName)}
    </div>
  );
}