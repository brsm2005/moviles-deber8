import type { CreateVendorInputDTO } from '@/application/dtos';
import { AuthError } from '@/domain/errors';
import type {
  CreateVendorResult,
  IAuthRepository,
} from '@/domain/repositories';
import {
  isValidEmail,
  isValidFullName,
  isValidPassword,
  normalizeEmail,
} from '@/shared';

/**
 * Permite a un vendedor autenticado crear nuevas cuentas con rol Vendedor
 * desde su perfil, sin reemplazar ni cerrar la sesión activa.
 */
export class CreateVendorUseCase {
  constructor(private readonly authRepository: IAuthRepository) {}

  async execute(input: CreateVendorInputDTO): Promise<CreateVendorResult> {
    const fullName = input.fullName.trim();
    const email = normalizeEmail(input.email);

    if (!isValidFullName(fullName)) {
      throw new AuthError(
        'Ingresa el nombre completo del vendedor (mínimo 2 caracteres).',
        'UNKNOWN_AUTH_ERROR'
      );
    }

    if (!isValidEmail(email)) {
      throw new AuthError(
        'Ingresa un correo electrónico válido para el vendedor.',
        'INVALID_EMAIL'
      );
    }

    if (!isValidPassword(input.password)) {
      throw new AuthError(
        'La contraseña temporal debe tener al menos 6 caracteres.',
        'WEAK_PASSWORD'
      );
    }

    return this.authRepository.createVendor({
      email,
      password: input.password,
      fullName,
    });
  }
}
