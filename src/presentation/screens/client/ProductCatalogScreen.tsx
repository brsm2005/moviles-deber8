import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import {
  AlertCircle,
  LogOut,
  MessageCircle,
  PackageSearch,
  Search,
  ShoppingBag,
  X,
} from 'lucide-react-native';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Conversation, Product } from '@/domain/entities';
import { DomainError } from '@/domain/errors';
import {
  ConversationCard,
  EmptyState,
  ProductCard,
  RoleBadge,
} from '@/presentation/components';
import { useDependencies } from '@/presentation/context';
import { useAuth, useConversations, useProducts } from '@/presentation/hooks';
import {
  colors,
  gradients,
  radii,
  shadows,
  spacing,
  typography,
} from '@/presentation/theme';

type ClientTab = 'catalog' | 'chats';

export function ProductCatalogScreen() {
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuth();
  const { chat } = useDependencies();

  const {
    products,
    categories,
    selectedCategory,
    setSelectedCategory,
    searchQuery,
    setSearchQuery,
    isLoading: isLoadingProducts,
    isRefreshing: isRefreshingProducts,
    error: productsError,
    refresh: refreshProducts,
    reload: reloadProducts,
  } = useProducts();

  const {
    conversations,
    totalUnread,
    isLoading: isLoadingChats,
    isRefreshing: isRefreshingChats,
    error: chatsError,
    refresh: refreshChats,
    reload: reloadChats,
  } = useConversations();

  const [activeTab, setActiveTab] = useState<ClientTab>('catalog');
  const [openingProductId, setOpeningProductId] = useState<string | null>(null);

  const handleStartChat = async (product: Product) => {
    if (!user) {
      return;
    }

    setOpeningProductId(product.id);
    try {
      const conversation = await chat.getOrCreateConversation.execute({
        productId: product.id,
        clientId: user.id,
        vendorId: product.vendorId,
      });

      router.push({
        pathname: '/(client)/chat/[conversationId]',
        params: { conversationId: conversation.id },
      });
    } catch (err) {
      const message =
        err instanceof DomainError
          ? err.message
          : 'No se pudo iniciar la conversación.';
      Alert.alert('No se pudo abrir el chat', message);
    } finally {
      setOpeningProductId(null);
    }
  };

  const handleOpenConversation = (conversation: Conversation) => {
    router.push({
      pathname: '/(client)/chat/[conversationId]',
      params: { conversationId: conversation.id },
    });
  };

  return (
    <View style={styles.root}>
      {/* Gradient Header */}
      <LinearGradient
        colors={gradients.client}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.header, { paddingTop: insets.top + spacing.md }]}
      >
        <View style={styles.topBar}>
          <View style={styles.greetingBlock}>
            <Text style={styles.greetingSub}>Hola, {user?.fullName ?? 'Cliente'}</Text>
            <Text style={styles.greetingTitle}>Explora y consulta</Text>
          </View>

          <View style={styles.topActions}>
            <RoleBadge role="client" compact />
            <Pressable
              onPress={() => void logout()}
              hitSlop={10}
              style={styles.logoutBtn}
              accessibilityLabel="Cerrar sesión"
            >
              <LogOut size={18} color={colors.inkInverse} />
            </Pressable>
          </View>
        </View>

        {/* Segment switcher */}
        <View style={styles.segmentWrap}>
          <Pressable
            onPress={() => setActiveTab('catalog')}
            style={[
              styles.segmentItem,
              activeTab === 'catalog' ? styles.segmentActive : undefined,
            ]}
          >
            <ShoppingBag
              size={15}
              color={
                activeTab === 'catalog' ? colors.primary : colors.inkInverse
              }
            />
            <Text
              style={[
                styles.segmentText,
                activeTab === 'catalog' ? styles.segmentTextActive : undefined,
              ]}
            >
              Catálogo
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setActiveTab('chats')}
            style={[
              styles.segmentItem,
              activeTab === 'chats' ? styles.segmentActive : undefined,
            ]}
          >
            <MessageCircle
              size={15}
              color={activeTab === 'chats' ? colors.primary : colors.inkInverse}
            />
            <Text
              style={[
                styles.segmentText,
                activeTab === 'chats' ? styles.segmentTextActive : undefined,
              ]}
            >
              Mis chats
            </Text>
            {totalUnread > 0 ? (
              <View style={styles.tabUnreadPill}>
                <Text style={styles.tabUnreadText}>{totalUnread}</Text>
              </View>
            ) : null}
          </Pressable>
        </View>
      </LinearGradient>

      {activeTab === 'catalog' ? (
        <View style={styles.flex}>
          {/* Search + Category Filters */}
          <View style={styles.filtersBlock}>
            <View style={[styles.searchBox, shadows.sm]}>
              <Search size={18} color={colors.inkMuted} />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Buscar productos o vendedores..."
                placeholderTextColor={colors.inkMuted}
                style={styles.searchInput}
              />
              {searchQuery.length > 0 ? (
                <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
                  <X size={16} color={colors.inkMuted} />
                </Pressable>
              ) : null}
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categoriesRow}
            >
              {categories.map((category) => {
                const isSelected = selectedCategory === category;
                return (
                  <Pressable
                    key={category}
                    onPress={() => setSelectedCategory(category)}
                    style={[
                      styles.categoryChip,
                      isSelected ? styles.categoryChipActive : undefined,
                    ]}
                  >
                    <Text
                      style={[
                        styles.categoryChipText,
                        isSelected ? styles.categoryChipTextActive : undefined,
                      ]}
                    >
                      {category}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          {isLoadingProducts ? (
            <View style={styles.centerState}>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={styles.loadingText}>Cargando catálogo...</Text>
            </View>
          ) : productsError ? (
            <EmptyState
              icon={<AlertCircle size={28} color={colors.danger} />}
              title="Error al cargar productos"
              description={productsError}
              actionLabel="Reintentar"
              onAction={() => void reloadProducts()}
            />
          ) : (
            <FlatList
              data={products}
              keyExtractor={(item) => item.id}
              contentContainerStyle={[
                styles.listContent,
                { paddingBottom: Math.max(insets.bottom, spacing.xl) },
              ]}
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl
                  refreshing={isRefreshingProducts}
                  onRefresh={() => void refreshProducts()}
                  tintColor={colors.primary}
                  colors={[colors.primary]}
                />
              }
              ListEmptyComponent={
                <EmptyState
                  icon={<PackageSearch size={28} color={colors.primary} />}
                  title="Sin productos disponibles"
                  description="No encontramos productos con este filtro. Si acabas de configurar Supabase, ejecuta supabase/seed.sql para cargar productos de muestra."
                  actionLabel="Actualizar"
                  onAction={() => void reloadProducts()}
                />
              }
              renderItem={({ item, index }) => (
                <ProductCard
                  product={item}
                  index={index}
                  loading={openingProductId === item.id}
                  onStartChat={(product) => void handleStartChat(product)}
                />
              )}
            />
          )}
        </View>
      ) : (
        <View style={styles.flex}>
          {isLoadingChats ? (
            <View style={styles.centerState}>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={styles.loadingText}>Cargando tus chats...</Text>
            </View>
          ) : chatsError ? (
            <EmptyState
              icon={<AlertCircle size={28} color={colors.danger} />}
              title="No se pudieron cargar tus chats"
              description={chatsError}
              actionLabel="Reintentar"
              onAction={() => void reloadChats()}
            />
          ) : (
            <FlatList
              data={conversations}
              keyExtractor={(item) => item.id}
              contentContainerStyle={[
                styles.listContent,
                {
                  paddingTop: spacing.md,
                  paddingBottom: Math.max(insets.bottom, spacing.xl),
                },
              ]}
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl
                  refreshing={isRefreshingChats}
                  onRefresh={() => void refreshChats()}
                  tintColor={colors.primary}
                  colors={[colors.primary]}
                />
              }
              ListEmptyComponent={
                <EmptyState
                  icon={<MessageCircle size={28} color={colors.primary} />}
                  title="Aún no tienes consultas"
                  description="Selecciona cualquier producto del catálogo para conversar en tiempo real con su vendedor."
                  actionLabel="Ver catálogo"
                  onAction={() => setActiveTab('catalog')}
                />
              }
              renderItem={({ item, index }) => (
                <ConversationCard
                  conversation={item}
                  index={index}
                  perspective="client"
                  onPress={handleOpenConversation}
                />
              )}
            />
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    borderBottomLeftRadius: 26,
    borderBottomRightRadius: 26,
    gap: spacing.md,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  greetingBlock: {
    flex: 1,
    gap: 2,
  },
  greetingSub: {
    ...typography.caption,
    color: 'rgba(255, 255, 255, 0.82)',
  },
  greetingTitle: {
    ...typography.title,
    color: colors.inkInverse,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  logoutBtn: {
    width: 38,
    height: 38,
    borderRadius: radii.md,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderRadius: radii.md,
    padding: 4,
    gap: 4,
  },
  segmentItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: radii.sm,
  },
  segmentActive: {
    backgroundColor: colors.surface,
  },
  segmentText: {
    ...typography.caption,
    color: colors.inkInverse,
    fontWeight: '700',
  },
  segmentTextActive: {
    color: colors.primary,
  },
  tabUnreadPill: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 5,
    backgroundColor: colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabUnreadText: {
    ...typography.micro,
    fontSize: 10,
    color: colors.inkInverse,
  },
  filtersBlock: {
    paddingTop: spacing.md,
    gap: spacing.sm,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginHorizontal: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    paddingHorizontal: spacing.sm,
    minHeight: 46,
  },
  searchInput: {
    flex: 1,
    ...typography.body,
    fontSize: 14,
    color: colors.inkPrimary,
    paddingVertical: spacing.xs,
  },
  categoriesRow: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xs,
    gap: spacing.xs,
  },
  categoryChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  categoryChipActive: {
    backgroundColor: colors.inkPrimary,
    borderColor: colors.inkPrimary,
  },
  categoryChipText: {
    ...typography.caption,
    color: colors.inkSecondary,
    fontWeight: '600',
  },
  categoryChipTextActive: {
    color: colors.inkInverse,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  loadingText: {
    ...typography.caption,
    color: colors.inkSecondary,
  },
});
