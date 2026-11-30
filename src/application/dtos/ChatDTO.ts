import type { Message, TypingEvent, UserRole } from '@/domain/entities';

export interface GetOrCreateConversationInputDTO {
  readonly productId: string;
  readonly clientId: string;
  readonly vendorId: string;
}

export interface GetConversationsInputDTO {
  readonly userId: string;
  readonly role: UserRole;
}

export interface SendMessageInputDTO {
  readonly conversationId: string;
  readonly senderId: string;
  readonly content: string;
}

export interface MarkMessagesAsReadInputDTO {
  readonly conversationId: string;
  readonly readerId: string;
}

export interface SubscribeToMessagesInputDTO {
  readonly conversationId: string;
  readonly onMessage: (message: Message) => void;
  readonly onMessageUpdated?: (message: Message) => void;
}

export interface SubscribeToConversationsInputDTO {
  readonly userId: string;
  readonly role: UserRole;
  readonly onConversationChanged: () => void;
}

export interface SubscribeToTypingInputDTO {
  readonly conversationId: string;
  readonly currentUserId: string;
  readonly onTypingChange: (event: TypingEvent) => void;
}
