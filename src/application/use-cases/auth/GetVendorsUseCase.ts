import type { User } from '@/domain/entities';
import type { IAuthRepository } from '@/domain/repositories';

export class GetVendorsUseCase {
  constructor(private readonly authRepository: IAuthRepository) {}

  async execute(): Promise<User[]> {
    return this.authRepository.getVendors();
  }
}
