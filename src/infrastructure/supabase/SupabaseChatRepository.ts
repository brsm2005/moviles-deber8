import type {
  Conversation,
  Message,
  TypingEvent,
  UserRole,
} from '@/domain/entities';
import { ChatError } from '@/domain/errors';
import type {
  GetOrCreateConversationParams,
  IChatRepository,
  SendMessageParams,
  TypingSubscriptionHandle,
  Unsubscribe,
} from '@/domain/repositories';

import {
  mapConversationRowToConversation,
  mapMessageRowToMessage,
  type ConversationRow,
  type MessageRow,
} from './mappers/supabaseMappers';
import { assertSupabaseConfigured, supabase } from './supabaseClient';

const CONVERSATION_SELECT = `
  id,
  product_id,
  client_id,
  vendor_id,
  last_message_preview,
  last_message_at,
  created_at,
  updated_at,
  product:products!conversations_product_id_fkey(id, name, price, currency, image_url, category),
  client:profiles!conversations_client_id_fkey(id, email, full_name, role, avatar_url, created_at),
  vendor:profiles!conversations_vendor_id_fkey(id, email, full_name, role, avatar_url, created_at)
`;

export class SupabaseChatRepository implements IChatRepository {
  async getOrCreateConversation(
    params: GetOrCreateConversationParams
  ): Promise<Conversation> {
    assertSupabaseConfigured();

    const existing = await this.findConversationByProductAndClient(
      params.productId,
      params.clientId
    );
    if (existing) {
      return existing;
    }

    const { data, error } = await supabase
      .from('conversations')
      .insert({
        product_id: params.productId,
        client_id: params.clientId,
        vendor_id: params.vendorId,
      })
      .select(CONVERSATION_SELECT)
      .single<ConversationRow>();

    if (error) {
      if (error.code === '23505') {
        const conflicted = await this.findConversationByProductAndClient(
          params.productId,
          params.clientId
        );
        if (conflicted) {
          return conflicted;
        }
      }

      throw new ChatError(
        'No se pudo iniciar la conversación sobre este producto.',
        'CONVERSATION_CREATION_FAILED',
        error
      );
    }

    return mapConversationRowToConversation(data, 0);
  }

  async getConversationById(
    conversationId: string
  ): Promise<Conversation | null> {
    assertSupabaseConfigured();

    const { data, error } = await supabase
      .from('conversations')
      .select(CONVERSATION_SELECT)
      .eq('id', conversationId)
      .maybeSingle<ConversationRow>();

    if (error) {
      throw new ChatError(
        'No se pudo cargar la conversación.',
        'CONVERSATION_NOT_FOUND',
        error
      );
    }

    return data ? mapConversationRowToConversation(data, 0) : null;
  }

  async getConversationsForUser(
    userId: string,
    role: UserRole
  ): Promise<Conversation[]> {
    assertSupabaseConfigured();

    const filterColumn = role === 'vendor' ? 'vendor_id' : 'client_id';

    const { data, error } = await supabase
      .from('conversations')
      .select(CONVERSATION_SELECT)
      .eq(filterColumn, userId)
      .order('last_message_at', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false });

    if (error) {
      throw new ChatError(
        'No se pudieron cargar las conversaciones.',
        'UNKNOWN_CHAT_ERROR',
        error
      );
    }

    const rows = (data ?? []) as ConversationRow[];
    if (rows.length === 0) {
      return [];
    }

    const unreadMap = await this.getUnreadCountsByConversation(
      rows.map((row) => row.id),
      userId
    );

    return rows.map((row) =>
      mapConversationRowToConversation(row, unreadMap.get(row.id) ?? 0)
    );
  }

  async getMessages(conversationId: string): Promise<Message[]> {
    assertSupabaseConfigured();

    const { data, error } = await supabase
      .from('messages')
      .select('id, conversation_id, sender_id, content, is_read, created_at')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true });

    if (error) {
      throw new ChatError(
        'No se pudo cargar el historial de mensajes.',
        'UNKNOWN_CHAT_ERROR',
        error
      );
    }

    return ((data ?? []) as MessageRow[]).map(mapMessageRowToMessage);
  }

  async sendMessage(params: SendMessageParams): Promise<Message> {
    assertSupabaseConfigured();

    const { data, error } = await supabase
      .from('messages')
      .insert({
        conversation_id: params.conversationId,
        sender_id: params.senderId,
        content: params.content,
      })
      .select('id, conversation_id, sender_id, content, is_read, created_at')
      .single<MessageRow>();

    if (error || !data) {
      throw new ChatError(
        'No se pudo enviar el mensaje. Inténtalo nuevamente.',
        'MESSAGE_SEND_FAILED',
        error
      );
    }

    return mapMessageRowToMessage(data);
  }

  async markMessagesAsRead(
    conversationId: string,
    readerId: string
  ): Promise<void> {
    assertSupabaseConfigured();

    const { error } = await supabase
      .from('messages')
      .update({ is_read: true })
      .eq('conversation_id', conversationId)
      .neq('sender_id', readerId)
      .eq('is_read', false);

    if (error) {
      // Non-blocking: read receipts should never crash the chat flow.
      return;
    }
  }

  subscribeToMessages(
    conversationId: string,
    onMessage: (message: Message) => void,
    onMessageUpdated?: (message: Message) => void
  ): Unsubscribe {
    const channel = supabase
      .channel(`realtime:messages:${conversationId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const row = payload.new as MessageRow;
          if (row?.id) {
            onMessage(mapMessageRowToMessage(row));
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const row = payload.new as MessageRow;
          if (row?.id && onMessageUpdated) {
            onMessageUpdated(mapMessageRowToMessage(row));
          }
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }

  subscribeToConversations(
    userId: string,
    role: UserRole,
    onConversationChanged: () => void
  ): Unsubscribe {
    const filterColumn = role === 'vendor' ? 'vendor_id' : 'client_id';

    const channel = supabase
      .channel(`realtime:conversations:${role}:${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'conversations',
          filter: `${filterColumn}=eq.${userId}`,
        },
        () => {
          onConversationChanged();
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }

  subscribeToTyping(
    conversationId: string,
    currentUserId: string,
    onTypingChange: (event: TypingEvent) => void
  ): TypingSubscriptionHandle {
    const channel = supabase
      .channel(`realtime:typing:${conversationId}`, {
        config: {
          broadcast: { self: false },
        },
      })
      .on('broadcast', { event: 'typing' }, ({ payload }) => {
        if (!payload || payload.userId === currentUserId) {
          return;
        }

        onTypingChange({
          conversationId,
          userId: String(payload.userId),
          userName: String(payload.userName ?? 'Usuario'),
          isTyping: Boolean(payload.isTyping),
        });
      })
      .subscribe();

    return {
      setTyping: (isTyping: boolean, userName: string) => {
        void channel.send({
          type: 'broadcast',
          event: 'typing',
          payload: {
            conversationId,
            userId: currentUserId,
            userName,
            isTyping,
          },
        });
      },
      unsubscribe: () => {
        void supabase.removeChannel(channel);
      },
    };
  }

  private async findConversationByProductAndClient(
    productId: string,
    clientId: string
  ): Promise<Conversation | null> {
    const { data, error } = await supabase
      .from('conversations')
      .select(CONVERSATION_SELECT)
      .eq('product_id', productId)
      .eq('client_id', clientId)
      .maybeSingle<ConversationRow>();

    if (error || !data) {
      return null;
    }

    return mapConversationRowToConversation(data, 0);
  }

  private async getUnreadCountsByConversation(
    conversationIds: string[],
    currentUserId: string
  ): Promise<Map<string, number>> {
    const counts = new Map<string, number>();

    const { data, error } = await supabase
      .from('messages')
      .select('conversation_id')
      .in('conversation_id', conversationIds)
      .neq('sender_id', currentUserId)
      .eq('is_read', false);

    if (error || !data) {
      return counts;
    }

    for (const row of data as { conversation_id: string }[]) {
      counts.set(row.conversation_id, (counts.get(row.conversation_id) ?? 0) + 1);
    }

    return counts;
  }
}
