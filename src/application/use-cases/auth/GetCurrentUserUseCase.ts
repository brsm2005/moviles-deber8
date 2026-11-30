import type { User } from '@/domain/entities';
import type { IAuthRepository } from '@/domain/repositories';

export class GetCurrentUserUseCase {
  constructor(private readonly authRepository: IAuthRepository) {}

  async execute(): Promise<User | null> {
    return this.authRepository.getCurrentUser();
  }
}
