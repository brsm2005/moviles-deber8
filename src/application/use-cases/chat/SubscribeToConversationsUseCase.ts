import type { SubscribeToConversationsInputDTO } from '@/application/dtos';
import type { IChatRepository, Unsubscribe } from '@/domain/repositories';

export class SubscribeToConversationsUseCase {
  constructor(private readonly chatRepository: IChatRepository) {}

  execute(input: SubscribeToConversationsInputDTO): Unsubscribe {
    return this.chatRepository.subscribeToConversations(
      input.userId,
      input.role,
      input.onConversationChanged
    );
  }
}
