import type { UserRole } from '@/domain/entities';

export const MAX_MESSAGE_LENGTH = 1000;
export const MIN_PASSWORD_LENGTH = 6;
export const MIN_FULL_NAME_LENGTH = 2;
export const TYPING_TIMEOUT_MS = 2200;

export const ROLE_LABELS: Record<UserRole, string> = {
  client: 'Cliente',
  vendor: 'Vendedor',
};

export const ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  client: 'Explora el catálogo y consulta en vivo con vendedores.',
  vendor: 'Gestiona tus productos, consultas y equipo vendedor.',
};

export const DEFAULT_PRODUCT_CATEGORY = 'Todos';

export const PRODUCT_CATEGORIES = [
  'Audio',
  'Periféricos',
  'Wearables',
  'Fotografía',
  'Accesorios',
  'Hogar',
  'Tecnología',
  'General',
] as const;
