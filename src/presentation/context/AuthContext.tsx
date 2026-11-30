import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import type { LoginInputDTO, RegisterInputDTO } from '@/application';
import type { User } from '@/domain/entities';
import { DomainError } from '@/domain/errors';

import { useDependencies } from './DependencyContext';

export interface AuthContextValue {
  readonly user: User | null;
  readonly isAuthenticated: boolean;
  readonly isInitializing: boolean;
  readonly isSubmitting: boolean;
  readonly error: string | null;
  readonly login: (input: LoginInputDTO) => Promise<User>;
  readonly register: (input: RegisterInputDTO) => Promise<User>;
  readonly logout: () => Promise<void>;
  readonly clearError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { auth } = useDependencies();
  const [user, setUser] = useState<User | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const bootstrap = async () => {
      try {
        const currentUser = await auth.getCurrentUser.execute();
        if (active) {
          setUser(currentUser);
        }
      } catch {
        if (active) {
          setUser(null);
        }
      } finally {
        if (active) {
          setIsInitializing(false);
        }
      }
    };

    void bootstrap();

    const unsubscribe = auth.observeAuthState.execute((nextUser) => {
      if (active) {
        setUser(nextUser);
        setIsInitializing(false);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [auth]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const login = useCallback(
    async (input: LoginInputDTO): Promise<User> => {
      setIsSubmitting(true);
      setError(null);
      try {
        const loggedUser = await auth.login.execute(input);
        setUser(loggedUser);
        return loggedUser;
      } catch (err) {
        const message =
          err instanceof DomainError
            ? err.message
            : 'No se pudo iniciar sesión. Inténtalo nuevamente.';
        setError(message);
        throw err;
      } finally {
        setIsSubmitting(false);
      }
    },
    [auth]
  );

  const register = useCallback(
    async (input: RegisterInputDTO): Promise<User> => {
      setIsSubmitting(true);
      setError(null);
      try {
        const createdUser = await auth.register.execute(input);
        setUser(createdUser);
        return createdUser;
      } catch (err) {
        const message =
          err instanceof DomainError
            ? err.message
            : 'No se pudo completar el registro.';
        setError(message);
        throw err;
      } finally {
        setIsSubmitting(false);
      }
    },
    [auth]
  );

  const logout = useCallback(async (): Promise<void> => {
    setIsSubmitting(true);
    setError(null);
    try {
      await auth.logout.execute();
      setUser(null);
    } catch (err) {
      const message =
        err instanceof DomainError
          ? err.message
          : 'Ocurrió un error al cerrar sesión.';
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  }, [auth]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isInitializing,
      isSubmitting,
      error,
      login,
      register,
      logout,
      clearError,
    }),
    [
      user,
      isInitializing,
      isSubmitting,
      error,
      login,
      register,
      logout,
      clearError,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuthContext(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth debe utilizarse dentro de un AuthProvider.');
  }
  return ctx;
}
