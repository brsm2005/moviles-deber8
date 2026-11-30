import type { GetOrCreateConversationInputDTO } from '@/application/dtos';
import type { Conversation } from '@/domain/entities';
import { ChatError } from '@/domain/errors';
import type { IChatRepository } from '@/domain/repositories';

export class GetOrCreateConversationUseCase {
  constructor(private readonly chatRepository: IChatRepository) {}

  async execute(
    input: GetOrCreateConversationInputDTO
  ): Promise<Conversation> {
    if (!input.productId || !input.clientId || !input.vendorId) {
      throw new ChatError(
        'Datos incompletos para iniciar la conversación.',
        'CONVERSATION_CREATION_FAILED'
      );
    }

    if (input.clientId === input.vendorId) {
      throw new ChatError(
        'No puedes iniciar una conversación contigo mismo sobre tu propio producto.',
        'UNAUTHORIZED_ACCESS'
      );
    }

    return this.chatRepository.getOrCreateConversation(input);
  }
}
