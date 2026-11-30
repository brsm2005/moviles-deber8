import { useAuthContext, type AuthContextValue } from '@/presentation/context';

export function useAuth(): AuthContextValue {
  return useAuthContext();
}
