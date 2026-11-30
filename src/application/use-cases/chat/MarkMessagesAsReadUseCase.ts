import type { MarkMessagesAsReadInputDTO } from '@/application/dtos';
import type { IChatRepository } from '@/domain/repositories';

export class MarkMessagesAsReadUseCase {
  constructor(private readonly chatRepository: IChatRepository) {}

  async execute(input: MarkMessagesAsReadInputDTO): Promise<void> {
    if (!input.conversationId || !input.readerId) {
      return;
    }

    await this.chatRepository.markMessagesAsRead(
      input.conversationId,
      input.readerId
    );
  }
}
