import type { Message } from '@/domain/entities';
import { ChatError } from '@/domain/errors';
import type { IChatRepository } from '@/domain/repositories';

export class GetMessagesUseCase {
  constructor(private readonly chatRepository: IChatRepository) {}

  async execute(conversationId: string): Promise<Message[]> {
    if (!conversationId.trim()) {
      throw new ChatError(
        'Conversación inválida para cargar mensajes.',
        'CONVERSATION_NOT_FOUND'
      );
    }

    return this.chatRepository.getMessages(conversationId);
  }
}
