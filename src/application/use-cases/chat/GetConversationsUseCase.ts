import type { GetConversationsInputDTO } from '@/application/dtos';
import type { Conversation } from '@/domain/entities';
import type { IChatRepository } from '@/domain/repositories';

export class GetConversationsUseCase {
  constructor(private readonly chatRepository: IChatRepository) {}

  async execute(input: GetConversationsInputDTO): Promise<Conversation[]> {
    return this.chatRepository.getConversationsForUser(
      input.userId,
      input.role
    );
  }
}
