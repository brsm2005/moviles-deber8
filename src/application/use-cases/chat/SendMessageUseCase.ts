import type { SendMessageInputDTO } from '@/application/dtos';
import type { Message } from '@/domain/entities';
import { ChatError } from '@/domain/errors';
import type { IChatRepository } from '@/domain/repositories';
import {
  isWithinMessageLimit,
  MAX_MESSAGE_LENGTH,
  sanitizeMessageContent,
} from '@/shared';

export class SendMessageUseCase {
  constructor(private readonly chatRepository: IChatRepository) {}

  async execute(input: SendMessageInputDTO): Promise<Message> {
    const content = sanitizeMessageContent(input.content);

    if (!content) {
      throw new ChatError(
        'No puedes enviar un mensaje vacío.',
        'EMPTY_MESSAGE'
      );
    }

    if (!isWithinMessageLimit(content)) {
      throw new ChatError(
        `El mensaje supera el máximo permitido de ${MAX_MESSAGE_LENGTH} caracteres.`,
        'MESSAGE_TOO_LONG'
      );
    }

    return this.chatRepository.sendMessage({
      conversationId: input.conversationId,
      senderId: input.senderId,
      content,
    });
  }
}
