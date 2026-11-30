import { useCallback, useEffect, useState } from 'react';

import type { CreateVendorInputDTO } from '@/application';
import type { User } from '@/domain/entities';
import { DomainError } from '@/domain/errors';
import type { CreateVendorResult } from '@/domain/repositories';
import { useDependencies } from '@/presentation/context';

export function useVendorManagement() {
  const { auth } = useDependencies();

  const [vendors, setVendors] = useState<User[]>([]);
  const [isLoadingVendors, setIsLoadingVendors] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const loadVendors = useCallback(async () => {
    setIsLoadingVendors(true);
    try {
      const list = await auth.getVendors.execute();
      setVendors(list);
    } catch {
      // Non-blocking: vendor list stays empty if fetch fails
    } finally {
      setIsLoadingVendors(false);
    }
  }, [auth]);

  useEffect(() => {
    let active = true;

    const bootstrap = async () => {
      try {
        const list = await auth.getVendors.execute();
        if (active) {
          setVendors(list);
        }
      } catch {
        // Non-blocking: vendor list stays empty if fetch fails
      } finally {
        if (active) {
          setIsLoadingVendors(false);
        }
      }
    };

    void bootstrap();

    return () => {
      active = false;
    };
  }, [auth]);

  const clearFeedback = useCallback(() => {
    setError(null);
    setSuccessMessage(null);
  }, []);

  const createVendor = useCallback(
    async (input: CreateVendorInputDTO): Promise<CreateVendorResult> => {
      setIsCreating(true);
      setError(null);
      setSuccessMessage(null);

      try {
        const result = await auth.createVendor.execute(input);
        setVendors((prev) => {
          const exists = prev.some((v) => v.id === result.vendor.id);
          return exists ? prev : [result.vendor, ...prev];
        });

        setSuccessMessage(
          result.requiresEmailConfirmation
            ? `Vendedor ${result.vendor.fullName} creado. Debe confirmar su correo (${result.vendor.email}) antes de iniciar sesión.`
            : `Cuenta de vendedor creada para ${result.vendor.fullName} (${result.vendor.email}). Ya puede iniciar sesión.`
        );
        return result;
      } catch (err) {
        const message =
          err instanceof DomainError
            ? err.message
            : 'No se pudo crear la cuenta de vendedor.';
        setError(message);
        throw err;
      } finally {
        setIsCreating(false);
      }
    },
    [auth]
  );

  return {
    vendors,
    isLoadingVendors,
    isCreating,
    error,
    successMessage,
    clearFeedback,
    reloadVendors: loadVendors,
    createVendor,
  };
}
