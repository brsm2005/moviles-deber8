import type { User as SupabaseAuthUser } from '@supabase/supabase-js';

import type { User, UserRole } from '@/domain/entities';
import { AuthError } from '@/domain/errors';
import type {
  CreateVendorParams,
  CreateVendorResult,
  IAuthRepository,
  LoginCredentials,
  RegisterParams,
  Unsubscribe,
} from '@/domain/repositories';

import {
  mapProfileToUser,
  normalizeRole,
  type ProfileRow,
} from './mappers/supabaseMappers';
import {
  assertSupabaseConfigured,
  createEphemeralSupabaseClient,
  isSupabaseConfigured,
  supabase,
} from './supabaseClient';

export class SupabaseAuthRepository implements IAuthRepository {
  async login(credentials: LoginCredentials): Promise<User> {
    assertSupabaseConfigured();

    const { data, error } = await supabase.auth.signInWithPassword({
      email: credentials.email,
      password: credentials.password,
    });

    if (error || !data.user) {
      throw this.mapAuthError(error);
    }

    return this.resolveProfile(data.user);
  }

  /**
   * Registro público exclusivo para cuentas con rol Cliente.
   */
  async register(params: RegisterParams): Promise<User> {
    assertSupabaseConfigured();

    const { data, error } = await supabase.auth.signUp({
      email: params.email,
      password: params.password,
      options: {
        data: {
          full_name: params.fullName,
          role: 'client',
        },
      },
    });

    if (error) {
      throw this.mapAuthError(error);
    }

    if (!data.user) {
      throw new AuthError(
        'No se pudo completar el registro de usuario.',
        'UNKNOWN_AUTH_ERROR'
      );
    }

    if (
      Array.isArray(data.user.identities) &&
      data.user.identities.length === 0
    ) {
      throw new AuthError(
        'Ya existe una cuenta registrada con este correo.',
        'EMAIL_ALREADY_EXISTS'
      );
    }

    if (!data.session) {
      throw new AuthError(
        'Cuenta creada con éxito. Revisa tu correo para confirmar tu cuenta e inicia sesión.',
        'EMAIL_CONFIRMATION_REQUIRED'
      );
    }

    return this.resolveProfile(data.user, {
      fullName: params.fullName,
      role: 'client',
    });
  }

  /**
   * Crea una nueva cuenta de Vendedor usando un cliente efímero para no
   * alterar la sesión del vendedor actualmente autenticado.
   */
  async createVendor(params: CreateVendorParams): Promise<CreateVendorResult> {
    assertSupabaseConfigured();

    const currentUser = await this.getCurrentUser();
    if (!currentUser || currentUser.role !== 'vendor') {
      throw new AuthError(
        'Solo un vendedor autenticado puede crear cuentas de vendedor.',
        'UNAUTHORIZED_ROLE_CREATION'
      );
    }

    const ephemeralClient = createEphemeralSupabaseClient();

    const { data, error } = await ephemeralClient.auth.signUp({
      email: params.email,
      password: params.password,
      options: {
        data: {
          full_name: params.fullName,
          role: 'vendor',
        },
      },
    });

    if (error) {
      throw this.mapAuthError(error);
    }

    if (!data.user) {
      throw new AuthError(
        'No se pudo crear la cuenta de vendedor.',
        'UNKNOWN_AUTH_ERROR'
      );
    }

    if (
      Array.isArray(data.user.identities) &&
      data.user.identities.length === 0
    ) {
      throw new AuthError(
        'Ya existe una cuenta registrada con este correo.',
        'EMAIL_ALREADY_EXISTS'
      );
    }

    let createdVendor: User = {
      id: data.user.id,
      email: data.user.email ?? params.email,
      fullName: params.fullName,
      role: 'vendor',
      avatarUrl: null,
      createdAt: data.user.created_at,
    };

    if (data.session) {
      const { data: profileRow } = await ephemeralClient
        .from('profiles')
        .upsert(
          {
            id: data.user.id,
            email: data.user.email ?? params.email,
            full_name: params.fullName,
            role: 'vendor',
            avatar_url: null,
          },
          { onConflict: 'id' }
        )
        .select('id, email, full_name, role, avatar_url, created_at')
        .single<ProfileRow>();

      if (profileRow) {
        createdVendor = mapProfileToUser(profileRow);
      }

      await ephemeralClient.auth.signOut();
    }

    return {
      vendor: createdVendor,
      requiresEmailConfirmation: !data.session,
    };
  }

  async getVendors(): Promise<User[]> {
    assertSupabaseConfigured();

    const { data, error } = await supabase
      .from('profiles')
      .select('id, email, full_name, role, avatar_url, created_at')
      .eq('role', 'vendor')
      .order('created_at', { ascending: false });

    if (error) {
      throw new AuthError(
        'No se pudo cargar la lista de vendedores.',
        'UNKNOWN_AUTH_ERROR',
        error
      );
    }

    return ((data ?? []) as ProfileRow[]).map(mapProfileToUser);
  }

  async logout(): Promise<void> {
    if (!isSupabaseConfigured) {
      return;
    }

    const { error } = await supabase.auth.signOut();
    if (error) {
      throw new AuthError(
        'No se pudo cerrar sesión correctamente.',
        'UNKNOWN_AUTH_ERROR',
        error
      );
    }
  }

  async getCurrentUser(): Promise<User | null> {
    if (!isSupabaseConfigured) {
      return null;
    }

    const { data, error } = await supabase.auth.getSession();
    if (error || !data.session?.user) {
      return null;
    }

    try {
      return await this.resolveProfile(data.session.user);
    } catch {
      return null;
    }
  }

  onAuthStateChange(callback: (user: User | null) => void): Unsubscribe {
    if (!isSupabaseConfigured) {
      return () => undefined;
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session?.user) {
        callback(null);
        return;
      }

      void this.resolveProfile(session.user)
        .then((user) => callback(user))
        .catch(() => callback(null));
    });

    return () => {
      subscription.unsubscribe();
    };
  }

  private async resolveProfile(
    authUser: SupabaseAuthUser,
    fallback?: { fullName: string; role: UserRole }
  ): Promise<User> {
    const { data: existingProfile, error: selectError } = await supabase
      .from('profiles')
      .select('id, email, full_name, role, avatar_url, created_at')
      .eq('id', authUser.id)
      .maybeSingle<ProfileRow>();

    if (!selectError && existingProfile) {
      return mapProfileToUser(existingProfile);
    }

    const metadata = authUser.user_metadata ?? {};
    const fullName =
      fallback?.fullName ??
      (typeof metadata.full_name === 'string' && metadata.full_name.trim()
        ? metadata.full_name.trim()
        : authUser.email?.split('@')[0] ?? 'Usuario');
    const role = normalizeRole(
      fallback?.role ??
        (typeof metadata.role === 'string' ? metadata.role : undefined)
    );

    const { data: createdProfile, error: upsertError } = await supabase
      .from('profiles')
      .upsert(
        {
          id: authUser.id,
          email: authUser.email ?? '',
          full_name: fullName,
          role,
          avatar_url:
            typeof metadata.avatar_url === 'string'
              ? metadata.avatar_url
              : null,
        },
        { onConflict: 'id' }
      )
      .select('id, email, full_name, role, avatar_url, created_at')
      .single<ProfileRow>();

    if (upsertError || !createdProfile) {
      return {
        id: authUser.id,
        email: authUser.email ?? '',
        fullName,
        role,
        avatarUrl: null,
        createdAt: authUser.created_at,
      };
    }

    return mapProfileToUser(createdProfile);
  }

  private mapAuthError(error: { message?: string } | null): AuthError {
    const message = error?.message?.toLowerCase() ?? '';

    if (message.includes('invalid login credentials')) {
      return new AuthError(
        'Correo o contraseña incorrectos.',
        'INVALID_CREDENTIALS',
        error
      );
    }

    if (message.includes('already registered') || message.includes('exists')) {
      return new AuthError(
        'Ya existe una cuenta registrada con este correo.',
        'EMAIL_ALREADY_EXISTS',
        error
      );
    }

    if (message.includes('email not confirmed')) {
      return new AuthError(
        'Debes confirmar tu correo electrónico antes de iniciar sesión.',
        'EMAIL_CONFIRMATION_REQUIRED',
        error
      );
    }

    if (message.includes('password')) {
      return new AuthError(
        'La contraseña no cumple con los requisitos mínimos de seguridad.',
        'WEAK_PASSWORD',
        error
      );
    }

    return new AuthError(
      error?.message || 'Ocurrió un error al autenticar el usuario.',
      'UNKNOWN_AUTH_ERROR',
      error
    );
  }
}
