export type UserRole = 'client' | 'vendor';

export interface User {
  readonly id: string;
  readonly email: string;
  readonly fullName: string;
  readonly role: UserRole;
  readonly avatarUrl: string | null;
  readonly createdAt: string;
}

export function isVendor(user: User | null): boolean {
  return user?.role === 'vendor';
}

export function isClient(user: User | null): boolean {
  return user?.role === 'client';
}
