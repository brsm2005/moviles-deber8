import type { User } from '@/domain/entities';
import type { IAuthRepository, Unsubscribe } from '@/domain/repositories';

export class ObserveAuthStateUseCase {
  constructor(private readonly authRepository: IAuthRepository) {}

  execute(callback: (user: User | null) => void): Unsubscribe {
    return this.authRepository.onAuthStateChange(callback);
  }
}
