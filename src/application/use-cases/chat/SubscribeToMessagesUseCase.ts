import type { SubscribeToMessagesInputDTO } from '@/application/dtos';
import type { IChatRepository, Unsubscribe } from '@/domain/repositories';

export class SubscribeToMessagesUseCase {
  constructor(private readonly chatRepository: IChatRepository) {}

  execute(input: SubscribeToMessagesInputDTO): Unsubscribe {
    return this.chatRepository.subscribeToMessages(
      input.conversationId,
      input.onMessage,
      input.onMessageUpdated
    );
  }
}
