export type MessageStatus = 'sending' | 'sent' | 'read' | 'failed';

export interface Message {
  readonly id: string;
  readonly conversationId: string;
  readonly senderId: string;
  readonly content: string;
  readonly isRead: boolean;
  readonly createdAt: string;
  readonly status?: MessageStatus;
}

export interface TypingEvent {
  readonly conversationId: string;
  readonly userId: string;
  readonly userName: string;
  readonly isTyping: boolean;
}
