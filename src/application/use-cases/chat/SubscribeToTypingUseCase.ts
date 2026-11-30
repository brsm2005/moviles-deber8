import type { SubscribeToTypingInputDTO } from '@/application/dtos';
import type {
  IChatRepository,
  TypingSubscriptionHandle,
} from '@/domain/repositories';

export class SubscribeToTypingUseCase {
  constructor(private readonly chatRepository: IChatRepository) {}

  execute(input: SubscribeToTypingInputDTO): TypingSubscriptionHandle {
    return this.chatRepository.subscribeToTyping(
      input.conversationId,
      input.currentUserId,
      input.onTypingChange
    );
  }
}
