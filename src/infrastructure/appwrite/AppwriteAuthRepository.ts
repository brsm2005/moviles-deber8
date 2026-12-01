import type { Models } from 'react-native-appwrite';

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
  account,
  APPWRITE_COLLECTIONS,
  APPWRITE_DATABASE_ID,
  AppwriteException,
  assertAppwriteConfigured,
  databases,
  ID,
  isAppwriteConfigured,
  isAppwriteNotFoundError,
  Query,
} from './appwriteClient';

interface ProfileDocument extends Models.Document {
  email: string;
  full_name: string;
  role: string;
  avatar_url?: string | null;
  created_at?: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const APPWRITE_MIN_PASSWORD_LENGTH = 8;
const APPWRITE_MAX_PASSWORD_LENGTH = 256;
const MIN_FULL_NAME_LENGTH = 2;
const MAX_FULL_NAME_LENGTH = 128;

function parseRole(role: unknown): UserRole | null {
  if (typeof role !== 'string') {
    return null;
  }

  const normalized = role.trim().toLowerCase();
  if (normalized === 'vendor' || normalized === 'client') {
    return normalized;
  }

  return null;
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function mapProfileDocumentToUser(doc: ProfileDocument): User {
  const role = parseRole(doc.role);
  if (!role) {
    throw new AuthError(
      'El perfil encontrado en Appwrite no tiene un rol válido (client o vendor).',
      'PROFILE_NOT_FOUND'
    );
  }

  return {
    id: String(doc.$id),
    email: normalizeEmail(doc.email),
    fullName: doc.full_name,
    role,
    avatarUrl: doc.avatar_url ?? null,
    createdAt: doc.created_at ?? doc.$createdAt,
  };
}

export class AppwriteAuthRepository implements IAuthRepository {
  private readonly authListeners = new Set<(user: User | null) => void>();

  async login(credentials: LoginCredentials): Promise<User> {
    assertAppwriteConfigured();

    const email = this.validateEmail(credentials.email);
    const password = credentials.password;

    if (!password) {
      throw new AuthError(
        'Ingresa tu contraseña para continuar.',
        'INVALID_CREDENTIALS'
      );
    }

    try {
      await this.clearCurrentSessionSilently();
      await account.createEmailPasswordSession({
        email,
        password,
      });

      const authUser = await account.get();
      let user: User;
      try {
        user = await this.resolveProfileByEmail(authUser);
      } catch (profileError) {
        await this.clearCurrentSessionSilently();
        throw profileError;
      }

      this.notifyAuthListeners(user);
      return user;
    } catch (error) {
      throw this.mapAuthError(error, 'login');
    }
  }

  /**
   * Registro público exclusivo para cuentas con rol Cliente.
   * Crea el usuario en Appwrite Auth y aparte inserta su perfil en la colección
   * `profiles` con su propio `ID.unique()`, asociando ambos registros por `email`.
   */
  async register(params: RegisterParams): Promise<User> {
    assertAppwriteConfigured();

    const email = this.validateEmail(params.email);
    const fullName = this.validateFullName(params.fullName);
    this.validatePasswordForCreation(params.password);
    await this.assertEmailAvailableInProfiles(email);

    try {
      await this.clearCurrentSessionSilently();

      await account.create({
        userId: ID.unique(),
        email,
        password: params.password,
        name: fullName,
      });

      await account.createEmailPasswordSession({
        email,
        password: params.password,
      });

      let profileDoc: ProfileDocument;
      try {
        profileDoc = await this.createProfileDocument({
          email,
          fullName,
          role: 'client',
        });
      } catch (profileError) {
        await this.clearCurrentSessionSilently();
        throw profileError;
      }

      const user = mapProfileDocumentToUser(profileDoc);
      this.notifyAuthListeners(user);
      return user;
    } catch (error) {
      throw this.mapAuthError(error, 'register');
    }
  }

  /**
   * Permite a un vendedor autenticado crear nuevas cuentas con rol Vendedor.
   * Crea el usuario en Appwrite Auth sin reemplazar la sesión actual y luego
   * inserta aparte el documento en `profiles` con rol `'vendor'`.
   */
  async createVendor(params: CreateVendorParams): Promise<CreateVendorResult> {
    assertAppwriteConfigured();

    const currentUser = await this.getCurrentUser();
    if (!currentUser || currentUser.role !== 'vendor') {
      throw new AuthError(
        'Solo un vendedor autenticado puede crear cuentas de vendedor.',
        'UNAUTHORIZED_ROLE_CREATION'
      );
    }

    const email = this.validateEmail(params.email);
    const fullName = this.validateFullName(params.fullName);
    this.validatePasswordForCreation(params.password);
    await this.assertEmailAvailableInProfiles(email);

    try {
      await account.create({
        userId: ID.unique(),
        email,
        password: params.password,
        name: fullName,
      });

      const profileDoc = await this.createProfileDocument({
        email,
        fullName,
        role: 'vendor',
      });

      return {
        vendor: mapProfileDocumentToUser(profileDoc),
        requiresEmailConfirmation: false,
      };
    } catch (error) {
      throw this.mapAuthError(error, 'register');
    }
  }

  async getVendors(): Promise<User[]> {
    assertAppwriteConfigured();

    try {
      const response = await databases.listDocuments<ProfileDocument>({
        databaseId: APPWRITE_DATABASE_ID,
        collectionId: APPWRITE_COLLECTIONS.PROFILES,
        queries: [
          Query.equal('role', 'vendor'),
          Query.orderDesc('$createdAt'),
          Query.limit(100),
        ],
      });

      return response.documents.map(mapProfileDocumentToUser);
    } catch (error) {
      throw new AuthError(
        'No se pudo cargar la lista de vendedores.',
        'UNKNOWN_AUTH_ERROR',
        error
      );
    }
  }

  async logout(): Promise<void> {
    if (!isAppwriteConfigured) {
      this.notifyAuthListeners(null);
      return;
    }

    try {
      await account.deleteSession('current');
    } catch (error) {
      if (!(error instanceof AppwriteException && error.code === 401)) {
        throw new AuthError(
          'No se pudo cerrar sesión correctamente.',
          'UNKNOWN_AUTH_ERROR',
          error
        );
      }
    } finally {
      this.notifyAuthListeners(null);
    }
  }

  async getCurrentUser(): Promise<User | null> {
    if (!isAppwriteConfigured) {
      return null;
    }

    try {
      const authUser = await account.get();
      return await this.resolveProfileByEmail(authUser);
    } catch {
      return null;
    }
  }

  onAuthStateChange(callback: (user: User | null) => void): Unsubscribe {
    if (!isAppwriteConfigured) {
      return () => undefined;
    }

    this.authListeners.add(callback);

    return () => {
      this.authListeners.delete(callback);
    };
  }

  private notifyAuthListeners(user: User | null): void {
    this.authListeners.forEach((listener) => {
      try {
        listener(user);
      } catch {
        // Isolate subscriber errors so all listeners stay consistent.
      }
    });
  }

  private validateEmail(rawEmail: string): string {
    const email = normalizeEmail(rawEmail);
    if (!email || email.length > 254 || !EMAIL_REGEX.test(email)) {
      throw new AuthError(
        'Ingresa un correo electrónico válido.',
        'INVALID_EMAIL'
      );
    }
    return email;
  }

  private validateFullName(rawFullName: string): string {
    const fullName = rawFullName.trim();
    if (
      fullName.length < MIN_FULL_NAME_LENGTH ||
      fullName.length > MAX_FULL_NAME_LENGTH
    ) {
      throw new AuthError(
        'Ingresa un nombre completo válido (entre 2 y 128 caracteres).',
        'UNKNOWN_AUTH_ERROR'
      );
    }
    return fullName;
  }

  private validatePasswordForCreation(password: string): void {
    if (!password || password.length < APPWRITE_MIN_PASSWORD_LENGTH) {
      throw new AuthError(
        `La contraseña debe tener al menos ${APPWRITE_MIN_PASSWORD_LENGTH} caracteres.`,
        'WEAK_PASSWORD'
      );
    }

    if (password.length > APPWRITE_MAX_PASSWORD_LENGTH) {
      throw new AuthError(
        `La contraseña no puede superar los ${APPWRITE_MAX_PASSWORD_LENGTH} caracteres.`,
        'WEAK_PASSWORD'
      );
    }
  }

  private async assertEmailAvailableInProfiles(email: string): Promise<void> {
    try {
      const existing = await this.findProfileByEmail(email);
      if (existing) {
        throw new AuthError(
          'Ya existe una cuenta registrada con este correo.',
          'EMAIL_ALREADY_EXISTS'
        );
      }
    } catch (error) {
      if (error instanceof AuthError) {
        throw error;
      }
      // Si la colección `profiles` restringe lectura a usuarios autenticados,
      // dejamos que Appwrite Auth valide la unicidad al ejecutar account.create().
    }
  }

  private async clearCurrentSessionSilently(): Promise<void> {
    try {
      await account.deleteSession('current');
    } catch {
      // No había sesión activa; es el flujo esperado.
    }
  }

  private async createProfileDocument(params: {
    email: string;
    fullName: string;
    role: UserRole;
  }): Promise<ProfileDocument> {
    const safeRole = parseRole(params.role);
    if (!safeRole) {
      throw new AuthError(
        'El rol asignado al perfil no es válido (debe ser client o vendor).',
        'UNKNOWN_AUTH_ERROR'
      );
    }

    const normalizedEmail = normalizeEmail(params.email);

    const existing = await this.findProfileByEmail(normalizedEmail);
    if (existing) {
      return existing;
    }

    return databases.createDocument<ProfileDocument>({
      databaseId: APPWRITE_DATABASE_ID,
      collectionId: APPWRITE_COLLECTIONS.PROFILES,
      documentId: ID.unique(),
      data: {
        email: normalizedEmail,
        full_name: params.fullName,
        role: safeRole,
        avatar_url: null,
      },
    });
  }

  private async findProfileByEmail(
    rawEmail: string
  ): Promise<ProfileDocument | null> {
    const trimmedEmail = rawEmail.trim();
    const normalizedEmail = normalizeEmail(rawEmail);

    if (!normalizedEmail) {
      return null;
    }

    const byNormalized = await databases.listDocuments<ProfileDocument>({
      databaseId: APPWRITE_DATABASE_ID,
      collectionId: APPWRITE_COLLECTIONS.PROFILES,
      queries: [Query.equal('email', normalizedEmail), Query.limit(1)],
    });

    if (byNormalized.documents[0]) {
      return byNormalized.documents[0];
    }

    if (trimmedEmail !== normalizedEmail) {
      const byExact = await databases.listDocuments<ProfileDocument>({
        databaseId: APPWRITE_DATABASE_ID,
        collectionId: APPWRITE_COLLECTIONS.PROFILES,
        queries: [Query.equal('email', trimmedEmail), Query.limit(1)],
      });

      if (byExact.documents[0]) {
        return byExact.documents[0];
      }
    }

    return null;
  }

  /**
   * Resuelve el perfil en `profiles` usando el `email` como identificador principal
   * (ya que Appwrite Auth y la colección `profiles` tienen IDs distintos) y valida
   * que el rol (`client` | `vendor`) llegue correctamente.
   * El `$id` devuelto como `User.id` corresponde al documento en `profiles` para
   * guardar y comparar manualmente las relaciones en el resto de colecciones.
   */
  private async resolveProfileByEmail(
    authUser: Models.User<Models.Preferences>
  ): Promise<User> {
    const rawEmail = authUser.email?.trim() ?? '';

    if (!rawEmail) {
      throw new AuthError(
        'La cuenta autenticada no tiene un correo electrónico asociado.',
        'PROFILE_NOT_FOUND'
      );
    }

    let profile: ProfileDocument | null = null;

    try {
      profile = await this.findProfileByEmail(rawEmail);
    } catch (error) {
      if (error instanceof AppwriteException) {
        if (error.type === 'database_not_found') {
          throw new AuthError(
            `No se encontró la base de datos "${APPWRITE_DATABASE_ID}" en Appwrite. Configura EXPO_PUBLIC_APPWRITE_DATABASE_ID en tu .env.`,
            'PROFILE_NOT_FOUND',
            error
          );
        }

        if (error.type === 'collection_not_found') {
          throw new AuthError(
            `No se encontró la colección "${APPWRITE_COLLECTIONS.PROFILES}" en la base de datos "${APPWRITE_DATABASE_ID}". Verifica EXPO_PUBLIC_APPWRITE_PROFILES_COLLECTION_ID en tu .env.`,
            'PROFILE_NOT_FOUND',
            error
          );
        }

        if (error.code === 401 || error.code === 403) {
          throw new AuthError(
            `Permiso denegado al leer "${APPWRITE_COLLECTIONS.PROFILES}" (${error.message}). Habilita permisos de lectura (Read) para Users en la colección.`,
            'PROFILE_NOT_FOUND',
            error
          );
        }

        throw new AuthError(
          `Error de Appwrite al leer "${APPWRITE_COLLECTIONS.PROFILES}" (${error.code} ${error.type || ''}): ${error.message}`.trim(),
          'PROFILE_NOT_FOUND',
          error
        );
      }

      throw new AuthError(
        'No se pudo consultar el perfil del usuario en Appwrite.',
        'PROFILE_NOT_FOUND',
        error
      );
    }

    if (!profile && authUser.$id) {
      try {
        profile = await databases.getDocument<ProfileDocument>({
          databaseId: APPWRITE_DATABASE_ID,
          collectionId: APPWRITE_COLLECTIONS.PROFILES,
          documentId: String(authUser.$id),
        });
      } catch (error) {
        if (!isAppwriteNotFoundError(error)) {
          throw new AuthError(
            'No se pudo verificar el perfil del usuario en Appwrite.',
            'PROFILE_NOT_FOUND',
            error
          );
        }
      }
    }

    if (!profile) {
      throw new AuthError(
        'No existe un perfil registrado para este correo en la colección profiles.',
        'PROFILE_NOT_FOUND'
      );
    }

    return mapProfileDocumentToUser(profile);
  }

  private mapAuthError(
    error: unknown,
    context: 'login' | 'register'
  ): AuthError {
    if (error instanceof AuthError) {
      return error;
    }

    if (error instanceof AppwriteException) {
      const type = (error.type ?? '').toLowerCase();
      const message = (error.message ?? '').toLowerCase();

      if (
        type === 'user_invalid_credentials' ||
        (context === 'login' && error.code === 401)
      ) {
        return new AuthError(
          'Correo o contraseña incorrectos.',
          'INVALID_CREDENTIALS',
          error
        );
      }

      if (
        type === 'user_already_exists' ||
        type === 'document_already_exists' ||
        error.code === 409 ||
        message.includes('already exists')
      ) {
        return new AuthError(
          'Ya existe una cuenta registrada con este correo.',
          'EMAIL_ALREADY_EXISTS',
          error
        );
      }

      if (
        type === 'user_password_mismatch' ||
        (message.includes('password') &&
          (error.code === 400 || message.includes('between 8')))
      ) {
        return new AuthError(
          'La contraseña debe tener al menos 8 caracteres y cumplir los requisitos de seguridad.',
          'WEAK_PASSWORD',
          error
        );
      }

      if (error.code === 400 && message.includes('email')) {
        return new AuthError(
          'Ingresa un correo electrónico válido.',
          'INVALID_EMAIL',
          error
        );
      }

      if (type === 'user_not_found' || error.code === 404) {
        return new AuthError(
          'No se encontró la cuenta solicitada.',
          'USER_NOT_FOUND',
          error
        );
      }

      if (type === 'general_rate_limit_exceeded' || error.code === 429) {
        return new AuthError(
          'Demasiados intentos en poco tiempo. Espera unos segundos e inténtalo de nuevo.',
          'UNKNOWN_AUTH_ERROR',
          error
        );
      }

      return new AuthError(
        error.message || 'Ocurrió un error al autenticar el usuario.',
        'UNKNOWN_AUTH_ERROR',
        error
      );
    }

    return new AuthError(
      'Ocurrió un error inesperado al autenticar el usuario.',
      'UNKNOWN_AUTH_ERROR',
      error
    );
  }
}
