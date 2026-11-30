import { createContext, useContext, type ReactNode } from 'react';

import type {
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

export interface DependencyContainer {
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

const DependencyContext = createContext<DependencyContainer | null>(null);

interface DependencyProviderProps {
  container: DependencyContainer;
  children: ReactNode;
}

export function DependencyProvider({
  container,
  children,
}: DependencyProviderProps) {
  return (
    <DependencyContext.Provider value={container}>
      {children}
    </DependencyContext.Provider>
  );
}

export function useDependencies(): DependencyContainer {
  const ctx = useContext(DependencyContext);
  if (!ctx) {
    throw new Error(
      'useDependencies debe utilizarse dentro de un DependencyProvider.'
    );
  }
  return ctx;
}
