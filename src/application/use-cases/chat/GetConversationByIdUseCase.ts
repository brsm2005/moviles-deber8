import type { Conversation } from '@/domain/entities';
import { ChatError } from '@/domain/errors';
import type { IChatRepository } from '@/domain/repositories';

export class GetConversationByIdUseCase {
  constructor(private readonly chatRepository: IChatRepository) {}

  async execute(conversationId: string): Promise<Conversation> {
    if (!conversationId.trim()) {
      throw new ChatError(
        'Identificador de conversación inválido.',
        'CONVERSATION_NOT_FOUND'
      );
    }

    const conversation =
      await this.chatRepository.getConversationById(conversationId);
    if (!conversation) {
      throw new ChatError(
        'No se encontró la conversación solicitada.',
        'CONVERSATION_NOT_FOUND'
      );
    }

    return conversation;
  }
}
