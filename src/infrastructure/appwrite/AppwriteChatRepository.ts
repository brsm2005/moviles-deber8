import type { Models } from 'react-native-appwrite';

import type {
  Conversation,
  ConversationParticipantSummary,
  ConversationProductSummary,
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
  APPWRITE_COLLECTIONS,
  APPWRITE_DATABASE_ID,
  assertAppwriteConfigured,
  client,
  databases,
  ID,
  isAppwriteConfigured,
  isAppwriteNotFoundError,
  Query,
} from './appwriteClient';

interface ProfileDocument extends Models.Document {
  email: string;
  full_name: string;
  role: string;
  avatar_url?: string | null;
}

interface ProductDocument extends Models.Document {
  name: string;
  price: number | string;
  currency: string;
  image_url?: string | null;
  category: string;
}

interface ConversationDocument extends Models.Document {
  product_id: string;
  client_id: string;
  vendor_id: string;
  last_message_preview?: string | null;
  last_message_at?: string | null;
  typing_user_id?: string | null;
  typing_user_name?: string | null;
  created_at?: string;
  updated_at?: string;
}

interface MessageDocument extends Models.Document {
  conversation_id: string;
  sender_id: string;
  content: string;
  is_read: boolean;
  created_at?: string;
}

const QUERY_BATCH_SIZE = 100;
const LAST_MESSAGE_PREVIEW_MAX_LENGTH = 120;

const DOCUMENT_CREATE_EVENT_REGEX =
  /^databases\.[^.]+\.collections\.[^.]+\.documents\.[^.]+\.create$/;
const DOCUMENT_UPDATE_EVENT_REGEX =
  /^databases\.[^.]+\.collections\.[^.]+\.documents\.[^.]+\.update$/;

function normalizeRole(role: string | undefined | null): UserRole {
  return role === 'vendor' ? 'vendor' : 'client';
}

function mapProfileToParticipant(
  doc: ProfileDocument | undefined
): ConversationParticipantSummary | undefined {
  if (!doc) {
    return undefined;
  }

  return {
    id: String(doc.$id),
    fullName: doc.full_name,
    email: doc.email,
    avatarUrl: doc.avatar_url ?? null,
    role: normalizeRole(doc.role),
  };
}

function mapProductToSummary(
  doc: ProductDocument | undefined
): ConversationProductSummary | undefined {
  if (!doc) {
    return undefined;
  }

  return {
    id: String(doc.$id),
    name: doc.name,
    price: typeof doc.price === 'number' ? doc.price : Number(doc.price),
    currency: doc.currency || 'USD',
    imageUrl: doc.image_url ?? null,
    category: doc.category || 'General',
  };
}

function mapMessageDocumentToMessage(doc: MessageDocument): Message {
  const isRead = Boolean(doc.is_read);
  return {
    id: String(doc.$id),
    conversationId: String(doc.conversation_id),
    senderId: String(doc.sender_id),
    content: doc.content,
    isRead,
    createdAt: doc.created_at ?? doc.$createdAt,
    status: isRead ? 'read' : 'sent',
  };
}

function sortConversationsByRecentActivity(
  conversations: Conversation[]
): Conversation[] {
  return [...conversations].sort((a, b) => {
    const aHasLast = Boolean(a.lastMessageAt);
    const bHasLast = Boolean(b.lastMessageAt);

    if (aHasLast && bHasLast) {
      const diff =
        new Date(b.lastMessageAt as string).getTime() -
        new Date(a.lastMessageAt as string).getTime();
      if (diff !== 0) {
        return diff;
      }
    } else if (aHasLast !== bHasLast) {
      return aHasLast ? -1 : 1;
    }

    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

export class AppwriteChatRepository implements IChatRepository {
  async getOrCreateConversation(
    params: GetOrCreateConversationParams
  ): Promise<Conversation> {
    assertAppwriteConfigured();

    const productId = String(params.productId).trim();
    const clientId = String(params.clientId).trim();
    const vendorId = String(params.vendorId).trim();

    if (!productId || !clientId || !vendorId) {
      throw new ChatError(
        'Datos incompletos para iniciar la conversación.',
        'CONVERSATION_CREATION_FAILED'
      );
    }

    const existing = await this.findConversationByProductAndClient(
      productId,
      clientId
    );
    if (existing) {
      return existing;
    }

    try {
      const created = await databases.createDocument<ConversationDocument>({
        databaseId: APPWRITE_DATABASE_ID,
        collectionId: APPWRITE_COLLECTIONS.CONVERSATIONS,
        documentId: ID.unique(),
        data: {
          product_id: productId,
          client_id: clientId,
          vendor_id: vendorId,
          last_message_preview: null,
          last_message_at: null,
        },
      });

      const [hydrated] = await this.hydrateConversations([created]);
      return hydrated;
    } catch (error) {
      // Manejo defensivo ante posible condición de carrera sin índice único en servidor.
      const conflicted = await this.findConversationByProductAndClient(
        productId,
        clientId
      );
      if (conflicted) {
        return conflicted;
      }

      throw new ChatError(
        'No se pudo iniciar la conversación sobre este producto.',
        'CONVERSATION_CREATION_FAILED',
        error
      );
    }
  }

  async getConversationById(
    conversationId: string
  ): Promise<Conversation | null> {
    assertAppwriteConfigured();

    try {
      const doc = await databases.getDocument<ConversationDocument>({
        databaseId: APPWRITE_DATABASE_ID,
        collectionId: APPWRITE_COLLECTIONS.CONVERSATIONS,
        documentId: String(conversationId),
      });

      const [hydrated] = await this.hydrateConversations([doc]);
      return hydrated ?? null;
    } catch (error) {
      if (isAppwriteNotFoundError(error)) {
        return null;
      }

      throw new ChatError(
        'No se pudo cargar la conversación.',
        'CONVERSATION_NOT_FOUND',
        error
      );
    }
  }

  async getConversationsForUser(
    userId: string,
    role: UserRole
  ): Promise<Conversation[]> {
    assertAppwriteConfigured();

    const filterAttribute = role === 'vendor' ? 'vendor_id' : 'client_id';
    const normalizedUserId = String(userId);

    try {
      const response = await databases.listDocuments<ConversationDocument>({
        databaseId: APPWRITE_DATABASE_ID,
        collectionId: APPWRITE_COLLECTIONS.CONVERSATIONS,
        queries: [
          Query.equal(filterAttribute, normalizedUserId),
          Query.orderDesc('$updatedAt'),
          Query.limit(QUERY_BATCH_SIZE),
        ],
      });

      if (response.documents.length === 0) {
        return [];
      }

      const hydrated = await this.hydrateConversations(
        response.documents,
        normalizedUserId
      );
      return sortConversationsByRecentActivity(hydrated);
    } catch (error) {
      throw new ChatError(
        'No se pudieron cargar las conversaciones.',
        'UNKNOWN_CHAT_ERROR',
        error
      );
    }
  }

  async getMessages(conversationId: string): Promise<Message[]> {
    assertAppwriteConfigured();

    try {
      const response = await databases.listDocuments<MessageDocument>({
        databaseId: APPWRITE_DATABASE_ID,
        collectionId: APPWRITE_COLLECTIONS.MESSAGES,
        queries: [
          Query.equal('conversation_id', String(conversationId)),
          Query.orderAsc('$createdAt'),
          Query.limit(QUERY_BATCH_SIZE),
        ],
      });

      return response.documents.map(mapMessageDocumentToMessage);
    } catch (error) {
      throw new ChatError(
        'No se pudo cargar el historial de mensajes.',
        'UNKNOWN_CHAT_ERROR',
        error
      );
    }
  }

  async sendMessage(params: SendMessageParams): Promise<Message> {
    assertAppwriteConfigured();

    const conversationId = String(params.conversationId);
    const senderId = String(params.senderId);

    try {
      const created = await databases.createDocument<MessageDocument>({
        databaseId: APPWRITE_DATABASE_ID,
        collectionId: APPWRITE_COLLECTIONS.MESSAGES,
        documentId: ID.unique(),
        data: {
          conversation_id: conversationId,
          sender_id: senderId,
          content: params.content,
          is_read: false,
        },
      });

      // Actualización manual del resumen de la conversación (sin triggers/funciones en Appwrite)
      // para mantener la bandeja actualizada y disparar el evento realtime `*.update`.
      const preview =
        params.content.length > LAST_MESSAGE_PREVIEW_MAX_LENGTH
          ? `${params.content.slice(0, LAST_MESSAGE_PREVIEW_MAX_LENGTH - 3)}...`
          : params.content;

      await databases
        .updateDocument({
          databaseId: APPWRITE_DATABASE_ID,
          collectionId: APPWRITE_COLLECTIONS.CONVERSATIONS,
          documentId: conversationId,
          data: {
            last_message_preview: preview,
            last_message_at: created.created_at ?? created.$createdAt,
          },
        })
        .catch(() => undefined);

      return mapMessageDocumentToMessage(created);
    } catch (error) {
      throw new ChatError(
        'No se pudo enviar el mensaje. Inténtalo nuevamente.',
        'MESSAGE_SEND_FAILED',
        error
      );
    }
  }

  async markMessagesAsRead(
    conversationId: string,
    readerId: string
  ): Promise<void> {
    assertAppwriteConfigured();

    try {
      const unread = await databases.listDocuments<MessageDocument>({
        databaseId: APPWRITE_DATABASE_ID,
        collectionId: APPWRITE_COLLECTIONS.MESSAGES,
        queries: [
          Query.equal('conversation_id', String(conversationId)),
          Query.equal('is_read', false),
          Query.notEqual('sender_id', String(readerId)),
          Query.limit(QUERY_BATCH_SIZE),
        ],
      });

      if (unread.documents.length === 0) {
        return;
      }

      await Promise.allSettled(
        unread.documents.map((doc) =>
          databases.updateDocument({
            databaseId: APPWRITE_DATABASE_ID,
            collectionId: APPWRITE_COLLECTIONS.MESSAGES,
            documentId: String(doc.$id),
            data: { is_read: true },
          })
        )
      );
    } catch {
      // Non-blocking: los recibos de lectura nunca deben interrumpir el flujo del chat.
    }
  }

  subscribeToMessages(
    conversationId: string,
    onMessage: (message: Message) => void,
    onMessageUpdated?: (message: Message) => void
  ): Unsubscribe {
    if (!isAppwriteConfigured) {
      return () => undefined;
    }

    const targetConversationId = String(conversationId);
    const channel = `databases.${APPWRITE_DATABASE_ID}.collections.${APPWRITE_COLLECTIONS.MESSAGES}.documents`;

    const unsubscribe = client.subscribe<MessageDocument>(
      channel,
      (response) => {
        const payload = response.payload;
        if (
          !payload ||
          !payload.$id ||
          String(payload.conversation_id) !== targetConversationId
        ) {
          return;
        }

        const events = response.events ?? [];
        const isCreate = events.some((event) =>
          DOCUMENT_CREATE_EVENT_REGEX.test(event)
        );
        const isUpdate = events.some((event) =>
          DOCUMENT_UPDATE_EVENT_REGEX.test(event)
        );

        if (isCreate) {
          onMessage(mapMessageDocumentToMessage(payload));
          return;
        }

        if (isUpdate && onMessageUpdated) {
          onMessageUpdated(mapMessageDocumentToMessage(payload));
        }
      }
    );

    return () => {
      try {
        unsubscribe();
      } catch {
        // Ignora errores de cierre si el socket ya fue desconectado.
      }
    };
  }

  subscribeToConversations(
    userId: string,
    role: UserRole,
    onConversationChanged: () => void
  ): Unsubscribe {
    if (!isAppwriteConfigured) {
      return () => undefined;
    }

    const targetUserId = String(userId);
    const channel = `databases.${APPWRITE_DATABASE_ID}.collections.${APPWRITE_COLLECTIONS.CONVERSATIONS}.documents`;
    const lastMessageSignature = new Map<string, string>();

    const unsubscribe = client.subscribe<ConversationDocument>(
      channel,
      (response) => {
        const payload = response.payload;
        if (!payload || !payload.$id) {
          return;
        }

        const events = response.events ?? [];
        const isCreate = events.some((event) =>
          DOCUMENT_CREATE_EVENT_REGEX.test(event)
        );
        const isUpdate = events.some((event) =>
          DOCUMENT_UPDATE_EVENT_REGEX.test(event)
        );

        if (!isCreate && !isUpdate) {
          return;
        }

        const participantId =
          role === 'vendor'
            ? String(payload.vendor_id)
            : String(payload.client_id);

        if (participantId !== targetUserId) {
          return;
        }

        const convId = String(payload.$id);
        const signature = `${payload.last_message_at ?? ''}|${payload.last_message_preview ?? ''}`;

        // Ignora actualizaciones puras de estado "escribiendo..." que no alteran el resumen de la bandeja.
        if (isUpdate && lastMessageSignature.get(convId) === signature) {
          return;
        }

        lastMessageSignature.set(convId, signature);
        onConversationChanged();
      }
    );

    return () => {
      try {
        unsubscribe();
      } catch {
        // Ignora errores de cierre si el socket ya fue desconectado.
      }
    };
  }

  /**
   * Propaga el estado "escribiendo..." 100% con Appwrite Realtime observando
   * los atributos opcionales `typing_user_id` y `typing_user_name` en la
   * colección `conversations`. Si el esquema en Appwrite aún no define esos
   * atributos, se desactiva silenciosamente sin afectar el envío de mensajes.
   */
  subscribeToTyping(
    conversationId: string,
    currentUserId: string,
    onTypingChange: (event: TypingEvent) => void
  ): TypingSubscriptionHandle {
    if (!isAppwriteConfigured) {
      return {
        setTyping: () => undefined,
        unsubscribe: () => undefined,
      };
    }

    const targetConversationId = String(conversationId);
    const normalizedUserId = String(currentUserId);
    const channel = `databases.${APPWRITE_DATABASE_ID}.collections.${APPWRITE_COLLECTIONS.CONVERSATIONS}.documents.${targetConversationId}`;

    let lastSentTypingAt = 0;
    let isCurrentlyTyping = false;
    let schemaUnsupported = false;

    const unsubscribe = client.subscribe<ConversationDocument>(
      channel,
      (response) => {
        const payload = response.payload;
        if (!payload || !payload.$id) {
          return;
        }

        const events = response.events ?? [];
        const isUpdate = events.some((event) =>
          DOCUMENT_UPDATE_EVENT_REGEX.test(event)
        );
        if (!isUpdate) {
          return;
        }

        const typingUserId = payload.typing_user_id
          ? String(payload.typing_user_id).trim()
          : '';

        if (!typingUserId) {
          onTypingChange({
            conversationId: targetConversationId,
            userId: '',
            userName: '',
            isTyping: false,
          });
          return;
        }

        if (typingUserId === normalizedUserId) {
          return;
        }

        onTypingChange({
          conversationId: targetConversationId,
          userId: typingUserId,
          userName: payload.typing_user_name
            ? String(payload.typing_user_name)
            : 'Usuario',
          isTyping: true,
        });
      }
    );

    return {
      setTyping: (isTyping: boolean, userName: string) => {
        if (schemaUnsupported) {
          return;
        }

        const now = Date.now();
        if (isTyping) {
          if (isCurrentlyTyping && now - lastSentTypingAt < 1200) {
            return;
          }
          isCurrentlyTyping = true;
          lastSentTypingAt = now;
        } else {
          if (!isCurrentlyTyping) {
            return;
          }
          isCurrentlyTyping = false;
          lastSentTypingAt = 0;
        }

        void databases
          .updateDocument({
            databaseId: APPWRITE_DATABASE_ID,
            collectionId: APPWRITE_COLLECTIONS.CONVERSATIONS,
            documentId: targetConversationId,
            data: isTyping
              ? {
                  typing_user_id: normalizedUserId,
                  typing_user_name: userName.slice(0, 120),
                }
              : {
                  typing_user_id: null,
                  typing_user_name: null,
                },
          })
          .catch((error: unknown) => {
            const message =
              error instanceof Error ? error.message.toLowerCase() : '';
            if (
              message.includes('unknown attribute') ||
              message.includes('invalid document structure')
            ) {
              schemaUnsupported = true;
              if (__DEV__) {
                console.warn(
                  '[AppwriteChatRepository] Para ver el indicador "escribiendo...", agrega los atributos String opcionales `typing_user_id` y `typing_user_name` en la colección `conversations` de Appwrite.'
                );
              }
            }
          });
      },
      unsubscribe: () => {
        isCurrentlyTyping = false;
        try {
          unsubscribe();
        } catch {
          // Ignora errores de cierre si el socket ya fue desconectado.
        }
      },
    };
  }

  private async findConversationByProductAndClient(
    productId: string,
    clientId: string
  ): Promise<Conversation | null> {
    try {
      const response = await databases.listDocuments<ConversationDocument>({
        databaseId: APPWRITE_DATABASE_ID,
        collectionId: APPWRITE_COLLECTIONS.CONVERSATIONS,
        queries: [
          Query.equal('product_id', String(productId)),
          Query.equal('client_id', String(clientId)),
          Query.limit(1),
        ],
      });

      const found = response.documents[0];
      if (!found) {
        return null;
      }

      const [hydrated] = await this.hydrateConversations([found]);
      return hydrated ?? null;
    } catch {
      return null;
    }
  }

  /**
   * Resuelve manualmente las relaciones (`product_id`, `client_id`, `vendor_id`)
   * y el conteo de mensajes no leídos comparando identificadores tipo string.
   */
  private async hydrateConversations(
    docs: ConversationDocument[],
    currentUserId?: string
  ): Promise<Conversation[]> {
    if (docs.length === 0) {
      return [];
    }

    const productIds = docs.map((doc) => String(doc.product_id));
    const profileIds = docs.flatMap((doc) => [
      String(doc.client_id),
      String(doc.vendor_id),
    ]);
    const conversationIds = docs.map((doc) => String(doc.$id));

    const [productsMap, profilesMap, unreadMap] = await Promise.all([
      this.fetchDocumentsByIds<ProductDocument>(
        APPWRITE_COLLECTIONS.PRODUCTS,
        productIds
      ),
      this.fetchDocumentsByIds<ProfileDocument>(
        APPWRITE_COLLECTIONS.PROFILES,
        profileIds
      ),
      currentUserId
        ? this.getUnreadCountsByConversation(conversationIds, currentUserId)
        : Promise.resolve(new Map<string, number>()),
    ]);

    return docs.map((doc) => {
      const id = String(doc.$id);
      const productId = String(doc.product_id);
      const clientId = String(doc.client_id);
      const vendorId = String(doc.vendor_id);

      return {
        id,
        productId,
        clientId,
        vendorId,
        lastMessagePreview: doc.last_message_preview ?? null,
        lastMessageAt: doc.last_message_at ?? null,
        createdAt: doc.created_at ?? doc.$createdAt,
        updatedAt: doc.updated_at ?? doc.$updatedAt,
        product: mapProductToSummary(productsMap.get(productId)),
        client: mapProfileToParticipant(profilesMap.get(clientId)),
        vendor: mapProfileToParticipant(profilesMap.get(vendorId)),
        unreadCount: unreadMap.get(id) ?? 0,
      };
    });
  }

  private async fetchDocumentsByIds<T extends Models.Document>(
    collectionId: string,
    ids: string[]
  ): Promise<Map<string, T>> {
    const result = new Map<string, T>();
    const uniqueIds = Array.from(
      new Set(ids.map((id) => String(id).trim()).filter(Boolean))
    );

    if (uniqueIds.length === 0) {
      return result;
    }

    for (let i = 0; i < uniqueIds.length; i += QUERY_BATCH_SIZE) {
      const batch = uniqueIds.slice(i, i + QUERY_BATCH_SIZE);
      try {
        const response = await databases.listDocuments<T>({
          databaseId: APPWRITE_DATABASE_ID,
          collectionId,
          queries: [
            Query.equal('$id', batch),
            Query.limit(QUERY_BATCH_SIZE),
          ],
        });

        for (const doc of response.documents) {
          result.set(String(doc.$id), doc);
        }
      } catch {
        // Non-blocking: mantiene los campos relacionados como undefined si falla la consulta.
      }
    }

    return result;
  }

  private async getUnreadCountsByConversation(
    conversationIds: string[],
    currentUserId: string
  ): Promise<Map<string, number>> {
    const counts = new Map<string, number>();
    const uniqueIds = Array.from(
      new Set(conversationIds.map((id) => String(id).trim()).filter(Boolean))
    );

    if (uniqueIds.length === 0) {
      return counts;
    }

    for (let i = 0; i < uniqueIds.length; i += QUERY_BATCH_SIZE) {
      const batch = uniqueIds.slice(i, i + QUERY_BATCH_SIZE);
      try {
        const response = await databases.listDocuments<MessageDocument>({
          databaseId: APPWRITE_DATABASE_ID,
          collectionId: APPWRITE_COLLECTIONS.MESSAGES,
          queries: [
            Query.equal('conversation_id', batch),
            Query.equal('is_read', false),
            Query.notEqual('sender_id', String(currentUserId)),
            Query.limit(500),
          ],
        });

        for (const doc of response.documents) {
          const convId = String(doc.conversation_id);
          counts.set(convId, (counts.get(convId) ?? 0) + 1);
        }
      } catch {
        // Non-blocking: si falla el conteo, las conversaciones igual se muestran.
      }
    }

    return counts;
  }
}
