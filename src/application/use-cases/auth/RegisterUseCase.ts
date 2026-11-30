import type { RegisterInputDTO } from '@/application/dtos';
import type { User } from '@/domain/entities';
import { AuthError } from '@/domain/errors';
import type { IAuthRepository } from '@/domain/repositories';
import {
  isValidEmail,
  isValidFullName,
  isValidPassword,
  normalizeEmail,
} from '@/shared';

/**
 * El registro público únicamente permite crear cuentas con rol Cliente.
 * La creación de cuentas de Vendedor está restringida a CreateVendorUseCase.
 */
export class RegisterUseCase {
  constructor(private readonly authRepository: IAuthRepository) {}

  async execute(input: RegisterInputDTO): Promise<User> {
    const fullName = input.fullName.trim();
    const email = normalizeEmail(input.email);

    if (!isValidFullName(fullName)) {
      throw new AuthError(
        'Ingresa tu nombre completo (mínimo 2 caracteres).',
        'UNKNOWN_AUTH_ERROR'
      );
    }

    if (!isValidEmail(email)) {
      throw new AuthError(
        'Ingresa un correo electrónico válido.',
        'INVALID_EMAIL'
      );
    }

    if (!isValidPassword(input.password)) {
      throw new AuthError(
        'La contraseña debe tener al menos 6 caracteres.',
        'WEAK_PASSWORD'
      );
    }

    return this.authRepository.register({
      email,
      password: input.password,
      fullName,
    });
  }
}
