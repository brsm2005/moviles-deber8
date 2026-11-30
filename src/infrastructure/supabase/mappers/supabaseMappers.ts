import type {
  Conversation,
  ConversationParticipantSummary,
  ConversationProductSummary,
  Message,
  Product,
  User,
  UserRole,
} from '@/domain/entities';

export interface ProfileRow {
  id: string;
  email: string;
  full_name: string;
  role: string;
  avatar_url: string | null;
  created_at: string;
}

export interface ProductRow {
  id: string;
  vendor_id: string;
  name: string;
  description: string;
  price: number | string;
  currency: string;
  category: string;
  image_url: string | null;
  stock: number;
  is_active: boolean;
  created_at: string;
  vendor?: Pick<ProfileRow, 'id' | 'full_name'> | Pick<ProfileRow, 'id' | 'full_name'>[] | null;
}

export interface ConversationProductRow {
  id: string;
  name: string;
  price: number | string;
  currency: string;
  image_url: string | null;
  category: string;
}

export interface ConversationRow {
  id: string;
  product_id: string;
  client_id: string;
  vendor_id: string;
  last_message_preview: string | null;
  last_message_at: string | null;
  created_at: string;
  updated_at: string;
  product?: ConversationProductRow | ConversationProductRow[] | null;
  client?: ProfileRow | ProfileRow[] | null;
  vendor?: ProfileRow | ProfileRow[] | null;
}

export interface MessageRow {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  is_read: boolean;
  created_at: string;
}

export function unwrapRelation<T>(
  relation: T | T[] | null | undefined
): T | null {
  if (!relation) {
    return null;
  }
  return Array.isArray(relation) ? (relation[0] ?? null) : relation;
}

export function normalizeRole(role: string | undefined | null): UserRole {
  return role === 'vendor' ? 'vendor' : 'client';
}

export function mapProfileToUser(row: ProfileRow): User {
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    role: normalizeRole(row.role),
    avatarUrl: row.avatar_url,
    createdAt: row.created_at,
  };
}

export function mapProductRowToProduct(row: ProductRow): Product {
  const vendor = unwrapRelation(row.vendor);
  return {
    id: row.id,
    vendorId: row.vendor_id,
    vendorName: vendor?.full_name ?? 'Vendedor verificado',
    name: row.name,
    description: row.description,
    price: typeof row.price === 'number' ? row.price : Number(row.price),
    currency: row.currency || 'USD',
    category: row.category || 'General',
    imageUrl: row.image_url,
    stock: row.stock ?? 0,
    isActive: row.is_active ?? true,
    createdAt: row.created_at,
  };
}

function mapParticipant(
  row: ProfileRow | null
): ConversationParticipantSummary | undefined {
  if (!row) {
    return undefined;
  }
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    avatarUrl: row.avatar_url,
    role: normalizeRole(row.role),
  };
}

function mapProductSummary(
  row: ConversationProductRow | null
): ConversationProductSummary | undefined {
  if (!row) {
    return undefined;
  }
  return {
    id: row.id,
    name: row.name,
    price: typeof row.price === 'number' ? row.price : Number(row.price),
    currency: row.currency || 'USD',
    imageUrl: row.image_url,
    category: row.category || 'General',
  };
}

export function mapConversationRowToConversation(
  row: ConversationRow,
  unreadCount = 0
): Conversation {
  return {
    id: row.id,
    productId: row.product_id,
    clientId: row.client_id,
    vendorId: row.vendor_id,
    lastMessagePreview: row.last_message_preview,
    lastMessageAt: row.last_message_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    product: mapProductSummary(unwrapRelation(row.product)),
    client: mapParticipant(unwrapRelation(row.client)),
    vendor: mapParticipant(unwrapRelation(row.vendor)),
    unreadCount,
  };
}

export function mapMessageRowToMessage(row: MessageRow): Message {
  return {
    id: row.id,
    conversationId: row.conversation_id,
    senderId: row.sender_id,
    content: row.content,
    isRead: row.is_read,
    createdAt: row.created_at,
    status: row.is_read ? 'read' : 'sent',
  };
}
