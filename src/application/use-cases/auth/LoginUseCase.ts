import type { LoginInputDTO } from '@/application/dtos';
import type { User } from '@/domain/entities';
import { AuthError } from '@/domain/errors';
import type { IAuthRepository } from '@/domain/repositories';
import { isValidEmail, isValidPassword, normalizeEmail } from '@/shared';

export class LoginUseCase {
  constructor(private readonly authRepository: IAuthRepository) {}

  async execute(input: LoginInputDTO): Promise<User> {
    const email = normalizeEmail(input.email);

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

    return this.authRepository.login({
      email,
      password: input.password,
    });
  }
}
