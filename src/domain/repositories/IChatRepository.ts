import type { Conversation, Message, TypingEvent, UserRole } from '../entities';
import type { Unsubscribe } from './IAuthRepository';

export interface GetOrCreateConversationParams {
  readonly productId: string;
  readonly clientId: string;
  readonly vendorId: string;
}

export interface SendMessageParams {
  readonly conversationId: string;
  readonly senderId: string;
  readonly content: string;
}

export interface TypingSubscriptionHandle {
  readonly setTyping: (isTyping: boolean, userName: string) => void;
  readonly unsubscribe: Unsubscribe;
}

export interface IChatRepository {
  getOrCreateConversation(
    params: GetOrCreateConversationParams
  ): Promise<Conversation>;
  getConversationById(conversationId: string): Promise<Conversation | null>;
  getConversationsForUser(
    userId: string,
    role: UserRole
  ): Promise<Conversation[]>;
  getMessages(conversationId: string): Promise<Message[]>;
  sendMessage(params: SendMessageParams): Promise<Message>;
  markMessagesAsRead(conversationId: string, readerId: string): Promise<void>;
  subscribeToMessages(
    conversationId: string,
    onMessage: (message: Message) => void,
    onMessageUpdated?: (message: Message) => void
  ): Unsubscribe;
  subscribeToConversations(
    userId: string,
    role: UserRole,
    onConversationChanged: () => void
  ): Unsubscribe;
  subscribeToTyping(
    conversationId: string,
    currentUserId: string,
    onTypingChange: (event: TypingEvent) => void
  ): TypingSubscriptionHandle;
}
