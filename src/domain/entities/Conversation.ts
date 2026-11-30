import type { Product } from './Product';
import type { User } from './User';

export type ConversationProductSummary = Pick<
  Product,
  'id' | 'name' | 'price' | 'currency' | 'imageUrl' | 'category'
>;

export type ConversationParticipantSummary = Pick<
  User,
  'id' | 'fullName' | 'email' | 'avatarUrl' | 'role'
>;

export interface Conversation {
  readonly id: string;
  readonly productId: string;
  readonly clientId: string;
  readonly vendorId: string;
  readonly lastMessagePreview: string | null;
  readonly lastMessageAt: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly product?: ConversationProductSummary;
  readonly client?: ConversationParticipantSummary;
  readonly vendor?: ConversationParticipantSummary;
  readonly unreadCount: number;
}
