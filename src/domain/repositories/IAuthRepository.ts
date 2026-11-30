import type { User } from '../entities';

export interface LoginCredentials {
  readonly email: string;
  readonly password: string;
}

export interface RegisterParams {
  readonly email: string;
  readonly password: string;
  readonly fullName: string;
}

export interface CreateVendorParams {
  readonly email: string;
  readonly password: string;
  readonly fullName: string;
}

export interface CreateVendorResult {
  readonly vendor: User;
  readonly requiresEmailConfirmation: boolean;
}

export type Unsubscribe = () => void;

export interface IAuthRepository {
  login(credentials: LoginCredentials): Promise<User>;
  register(params: RegisterParams): Promise<User>;
  createVendor(params: CreateVendorParams): Promise<CreateVendorResult>;
  getVendors(): Promise<User[]>;
  logout(): Promise<void>;
  getCurrentUser(): Promise<User | null>;
  onAuthStateChange(callback: (user: User | null) => void): Unsubscribe;
}
