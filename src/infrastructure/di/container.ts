import {
  CreateProductUseCase,
  CreateVendorUseCase,
  DeleteProductUseCase,
  GetConversationByIdUseCase,
  GetConversationsUseCase,
  GetCurrentUserUseCase,
  GetMessagesUseCase,
  GetOrCreateConversationUseCase,
  GetProductByIdUseCase,
  GetProductsUseCase,
  GetVendorsUseCase,
  LoginUseCase,
  LogoutUseCase,
  MarkMessagesAsReadUseCase,
  ObserveAuthStateUseCase,
  RegisterUseCase,
  SendMessageUseCase,
  SubscribeToConversationsUseCase,
  SubscribeToMessagesUseCase,
  SubscribeToTypingUseCase,
  UpdateProductUseCase,
} from '@/application';
import type {
  IAuthRepository,
  IChatRepository,
  IProductRepository,
} from '@/domain/repositories';
import { SupabaseAuthRepository } from '@/infrastructure/supabase/SupabaseAuthRepository';
import { SupabaseChatRepository } from '@/infrastructure/supabase/SupabaseChatRepository';
import { SupabaseProductRepository } from '@/infrastructure/supabase/SupabaseProductRepository';

/**
 * Contrato agnóstico al proveedor de infraestructura.
 * La capa de presentación solo conoce casos de uso, nunca repositorios concretos ni SDKs.
 */
export interface AppContainer {
  readonly auth: {
    readonly login: LoginUseCase;
    readonly register: RegisterUseCase;
    readonly createVendor: CreateVendorUseCase;
    readonly getVendors: GetVendorsUseCase;
    readonly logout: LogoutUseCase;
    readonly getCurrentUser: GetCurrentUserUseCase;
    readonly observeAuthState: ObserveAuthStateUseCase;
  };
  readonly products: {
    readonly getProducts: GetProductsUseCase;
    readonly getProductById: GetProductByIdUseCase;
    readonly createProduct: CreateProductUseCase;
    readonly updateProduct: UpdateProductUseCase;
    readonly deleteProduct: DeleteProductUseCase;
  };
  readonly chat: {
    readonly getOrCreateConversation: GetOrCreateConversationUseCase;
    readonly getConversationById: GetConversationByIdUseCase;
    readonly getConversations: GetConversationsUseCase;
    readonly getMessages: GetMessagesUseCase;
    readonly sendMessage: SendMessageUseCase;
    readonly markMessagesAsRead: MarkMessagesAsReadUseCase;
    readonly subscribeToMessages: SubscribeToMessagesUseCase;
    readonly subscribeToConversations: SubscribeToConversationsUseCase;
    readonly subscribeToTyping: SubscribeToTypingUseCase;
  };
}

/**
 * Composition Root (DIP / LSP).
 * Para migrar a Appwrite en Fase 2, únicamente reemplaza estas 3 instancias
 * por AppwriteAuthRepository, AppwriteProductRepository y AppwriteChatRepository.
 */
export function createAppContainer(): AppContainer {
  const authRepository: IAuthRepository = new SupabaseAuthRepository();
  const productRepository: IProductRepository = new SupabaseProductRepository();
  const chatRepository: IChatRepository = new SupabaseChatRepository();

  return {
    auth: {
      login: new LoginUseCase(authRepository),
      register: new RegisterUseCase(authRepository),
      createVendor: new CreateVendorUseCase(authRepository),
      getVendors: new GetVendorsUseCase(authRepository),
      logout: new LogoutUseCase(authRepository),
      getCurrentUser: new GetCurrentUserUseCase(authRepository),
      observeAuthState: new ObserveAuthStateUseCase(authRepository),
    },
    products: {
      getProducts: new GetProductsUseCase(productRepository),
      getProductById: new GetProductByIdUseCase(productRepository),
      createProduct: new CreateProductUseCase(productRepository),
      updateProduct: new UpdateProductUseCase(productRepository),
      deleteProduct: new DeleteProductUseCase(productRepository),
    },
    chat: {
      getOrCreateConversation: new GetOrCreateConversationUseCase(
        chatRepository
      ),
      getConversationById: new GetConversationByIdUseCase(chatRepository),
      getConversations: new GetConversationsUseCase(chatRepository),
      getMessages: new GetMessagesUseCase(chatRepository),
      sendMessage: new SendMessageUseCase(chatRepository),
      markMessagesAsRead: new MarkMessagesAsReadUseCase(chatRepository),
      subscribeToMessages: new SubscribeToMessagesUseCase(chatRepository),
      subscribeToConversations: new SubscribeToConversationsUseCase(
        chatRepository
      ),
      subscribeToTyping: new SubscribeToTypingUseCase(chatRepository),
    },
  };
}

export const appContainer: AppContainer = createAppContainer();
