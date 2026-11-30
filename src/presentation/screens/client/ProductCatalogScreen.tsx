import { router } from 'expo-router';
import {
  AlertCircle,
  LayoutGrid,
  LogOut,
  MessageCircle,
  PackageSearch,
  Search,
  Store,
  X,
} from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Conversation, Product } from '@/domain/entities';
import { DomainError } from '@/domain/errors';
import {
  ConversationCard,
  CustomButton,
  EmptyState,
  RoleBadge,
  SkewedProductCarousel,
} from '@/presentation/components';
import { useDependencies } from '@/presentation/context';
import { useAuth, useConversations, useProducts } from '@/presentation/hooks';
import {
  colors,
  motion,
  radii,
  shadows,
  spacing,
  typography,
} from '@/presentation/theme';
import {
  triggerLightImpact,
  triggerSelectionHaptic,
} from '@/presentation/utils/haptics';
import { formatPrice } from '@/shared';

type ClientTab = 'catalog' | 'chats';

interface SegmentLayout {
  x: number;
  width: number;
}

const EASE_IN_OUT = Easing.bezier(0.77, 0, 0.175, 1);
const SPOTLIGHT_ENTER = FadeIn.duration(200).reduceMotion(ReduceMotion.System);

export function ProductCatalogScreen() {
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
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
  const [activeProductIndex, setActiveProductIndex] = useState(0);
  const [searchFocused, setSearchFocused] = useState(false);
  const [openingProductId, setOpeningProductId] = useState<string | null>(null);
  const [tabLayouts, setTabLayouts] = useState<
    Partial<Record<ClientTab, SegmentLayout>>
  >({});

  const indicatorX = useSharedValue(0);
  const indicatorW = useSharedValue(0);

  // Keep active carousel index valid whenever filters change
  const safeProductIndex =
    products.length > 0 ? Math.min(activeProductIndex, products.length - 1) : 0;
  const focusedProduct: Product | null = products[safeProductIndex] ?? null;

  useEffect(() => {
    const activeLayout = tabLayouts[activeTab];
    if (!activeLayout) {
      return;
    }

    if (indicatorW.get() === 0 || reducedMotion) {
      indicatorX.set(activeLayout.x);
      indicatorW.set(activeLayout.width);
      return;
    }

    indicatorX.set(
      withTiming(activeLayout.x, {
        duration: motion.base,
        easing: EASE_IN_OUT,
        reduceMotion: ReduceMotion.System,
      })
    );
    indicatorW.set(
      withTiming(activeLayout.width, {
        duration: motion.base,
        easing: EASE_IN_OUT,
        reduceMotion: ReduceMotion.System,
      })
    );
  }, [activeTab, indicatorW, indicatorX, reducedMotion, tabLayouts]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: indicatorX.get() }],
    width: indicatorW.get(),
    opacity: indicatorW.get() > 0 ? 1 : 0,
  }));

  const handleSegmentLayout =
    (tab: ClientTab) => (event: LayoutChangeEvent) => {
      const { x, width } = event.nativeEvent.layout;
      setTabLayouts((prev) => {
        const current = prev[tab];
        if (current && current.x === x && current.width === width) {
          return prev;
        }
        return { ...prev, [tab]: { x, width } };
      });
    };

  const handleSelectTab = (tab: ClientTab) => {
    if (tab !== activeTab) {
      triggerSelectionHaptic();
      setActiveTab(tab);
    }
  };

  const handleSearchChange = (text: string) => {
    setActiveProductIndex(0);
    setSearchQuery(text);
  };

  const handleCategoryChange = (category: string) => {
    triggerSelectionHaptic();
    setActiveProductIndex(0);
    setSelectedCategory(category);
  };

  const handleStartChat = useCallback(
    async (product: Product) => {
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
    },
    [chat.getOrCreateConversation, user]
  );

  const handleOpenConversation = useCallback((conversation: Conversation) => {
    router.push({
      pathname: '/(client)/chat/[conversationId]',
      params: { conversationId: conversation.id },
    });
  }, []);

  const renderConversationItem = useCallback(
    ({ item, index }: { item: Conversation; index: number }) => (
      <ConversationCard
        conversation={item}
        index={index}
        perspective="client"
        onPress={handleOpenConversation}
      />
    ),
    [handleOpenConversation]
  );

  return (
    <KeyboardAvoidingView style={styles.root} behavior="padding">
      {/* Editorial Warm Header */}
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <View style={styles.topBar}>
          <View style={styles.greetingBlock}>
            <Text style={styles.greetingSub} numberOfLines={1}>
              Hola, {user?.fullName ?? 'Cliente'}
            </Text>
            <Text style={styles.greetingTitle}>
              {activeTab === 'catalog' ? 'Vitrina curada' : 'Mis consultas'}
            </Text>
          </View>

          <View style={styles.topActions}>
            <RoleBadge role="client" compact />
            <Pressable
              onPress={() => {
                triggerLightImpact();
                void logout();
              }}
              hitSlop={8}
              pressRetentionOffset={14}
              style={({ pressed }) => [
                styles.logoutBtn,
                pressed ? styles.logoutBtnPressed : undefined,
              ]}
              accessibilityRole="button"
              accessibilityLabel="Cerrar sesión"
            >
              <LogOut size={18} color={colors.inkPrimary} />
            </Pressable>
          </View>
        </View>

        {/* Sliding Editorial Segment Switcher */}
        <View style={styles.segmentWrap}>
          <Animated.View
            pointerEvents="none"
            style={[styles.segmentPill, shadows.sm, indicatorStyle]}
          />

          <Pressable
            onLayout={handleSegmentLayout('catalog')}
            onPress={() => handleSelectTab('catalog')}
            accessibilityRole="tab"
            accessibilityState={{ selected: activeTab === 'catalog' }}
            style={styles.segmentItem}
          >
            <LayoutGrid
              size={15}
              color={
                activeTab === 'catalog'
                  ? colors.inkPrimary
                  : colors.inkSecondary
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
            onLayout={handleSegmentLayout('chats')}
            onPress={() => handleSelectTab('chats')}
            accessibilityRole="tab"
            accessibilityState={{ selected: activeTab === 'chats' }}
            style={styles.segmentItem}
          >
            <MessageCircle
              size={15}
              color={
                activeTab === 'chats' ? colors.inkPrimary : colors.inkSecondary
              }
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
                <Text style={styles.tabUnreadText}>
                  {totalUnread > 99 ? '99+' : totalUnread}
                </Text>
              </View>
            ) : null}
          </Pressable>
        </View>
      </View>

      {activeTab === 'catalog' ? (
        <View style={styles.flex}>
          {/* Search + Category Filters */}
          <View style={styles.filtersBlock}>
            <View
              style={[
                styles.searchBox,
                searchFocused ? styles.searchBoxFocused : undefined,
              ]}
            >
              <Search size={18} color={colors.inkMuted} />
              <TextInput
                value={searchQuery}
                onChangeText={handleSearchChange}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setSearchFocused(false)}
                placeholder="Buscar piezas o vendedores…"
                placeholderTextColor={colors.inkMuted}
                selectionColor={colors.primary}
                cursorColor={colors.primary}
                style={styles.searchInput}
              />
              {searchQuery.length > 0 ? (
                <Pressable
                  onPress={() => handleSearchChange('')}
                  hitSlop={10}
                  accessibilityRole="button"
                  accessibilityLabel="Limpiar búsqueda"
                >
                  <X size={16} color={colors.inkMuted} />
                </Pressable>
              ) : null}
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.categoriesRow}
            >
              {categories.map((category) => {
                const isSelected = selectedCategory === category;
                return (
                  <Pressable
                    key={category}
                    onPress={() => handleCategoryChange(category)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSelected }}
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
              <ActivityIndicator size="large" color={colors.identity} />
              <Text style={styles.loadingText}>Cargando vitrina…</Text>
            </View>
          ) : productsError ? (
            <EmptyState
              icon={<AlertCircle size={28} color={colors.danger} />}
              title="Error al cargar el catálogo"
              description={productsError}
              actionLabel="Reintentar"
              onAction={() => void reloadProducts()}
            />
          ) : products.length === 0 ? (
            <EmptyState
              icon={<PackageSearch size={28} color={colors.inkPrimary} />}
              title="Sin productos disponibles"
              description="No encontramos artículos con este filtro. Prueba otra categoría o limpia tu búsqueda."
              actionLabel="Actualizar"
              onAction={() => void reloadProducts()}
            />
          ) : (
            <ScrollView
              contentContainerStyle={[
                styles.carouselScrollContent,
                { paddingBottom: Math.max(insets.bottom, spacing.xl) },
              ]}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="interactive"
              automaticallyAdjustKeyboardInsets
              refreshControl={
                <RefreshControl
                  refreshing={isRefreshingProducts}
                  onRefresh={() => void refreshProducts()}
                  tintColor={colors.identity}
                  colors={[colors.primary, colors.identity]}
                />
              }
            >
              {/* 3D Skewed Product Carousel (from components/img/SkewedProductCarousel) */}
              <SkewedProductCarousel
                products={products}
                activeIndex={safeProductIndex}
                onActiveIndexChange={setActiveProductIndex}
                onSelectProduct={(product) => void handleStartChat(product)}
                loadingProductId={openingProductId}
                autoPlay
                interval={4500}
              />

              {/* Active Product Editorial Details + Direct Chat CTA */}
              {focusedProduct ? (
                <Animated.View
                  key={focusedProduct.id}
                  entering={SPOTLIGHT_ENTER}
                  style={[styles.spotlightCard, shadows.sm]}
                >
                  <View style={styles.spotlightTopRow}>
                    <View style={styles.spotlightVendorRow}>
                      <View style={styles.vendorIconWrap}>
                        <Store size={13} color={colors.primaryInk} />
                      </View>
                      <Text style={styles.vendorName} numberOfLines={1}>
                        {focusedProduct.vendorName}
                      </Text>
                    </View>

                    <Text selectable style={styles.spotlightPrice}>
                      {formatPrice(
                        focusedProduct.price,
                        focusedProduct.currency
                      )}
                    </Text>
                  </View>

                  <Text style={styles.spotlightTitle} numberOfLines={2}>
                    {focusedProduct.name}
                  </Text>

                  {focusedProduct.description.trim().length > 0 ? (
                    <Text style={styles.spotlightDescription} numberOfLines={3}>
                      {focusedProduct.description}
                    </Text>
                  ) : null}

                  <CustomButton
                    title="Preguntar por este producto"
                    onPress={() => void handleStartChat(focusedProduct)}
                    loading={openingProductId === focusedProduct.id}
                    variant="primary"
                    size="md"
                    leftIcon={
                      <MessageCircle size={17} color={colors.inkOnAccent} />
                    }
                  />
                </Animated.View>
              ) : null}
            </ScrollView>
          )}
        </View>
      ) : (
        <View style={styles.flex}>
          {isLoadingChats ? (
            <View style={styles.centerState}>
              <ActivityIndicator size="large" color={colors.identity} />
              <Text style={styles.loadingText}>Cargando tus consultas…</Text>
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
                  tintColor={colors.identity}
                  colors={[colors.primary, colors.identity]}
                />
              }
              ListEmptyComponent={
                <EmptyState
                  icon={<MessageCircle size={28} color={colors.primaryInk} />}
                  title="Aún no tienes consultas"
                  description="Toca «Preguntar por este producto» en cualquier artículo de la vitrina para conversar en directo con su vendedor."
                  actionLabel="Explorar vitrina"
                  onAction={() => handleSelectTab('catalog')}
                />
              }
              renderItem={renderConversationItem}
            />
          )}
        </View>
      )}
    </KeyboardAvoidingView>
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
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: spacing.md,
    backgroundColor: colors.background,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  greetingBlock: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  greetingSub: {
    ...typography.caption,
    color: colors.inkSecondary,
  },
  greetingTitle: {
    ...typography.display,
    fontSize: 28,
    lineHeight: 34,
    color: colors.inkPrimary,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    flexShrink: 0,
  },
  logoutBtn: {
    width: 44,
    height: 44,
    borderRadius: radii.sm,
    borderCurve: 'continuous',
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutBtnPressed: {
    opacity: 0.72,
  },
  segmentWrap: {
    position: 'relative',
    flexDirection: 'row',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: colors.border,
    padding: 4,
    gap: 4,
  },
  segmentPill: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    left: 0,
    backgroundColor: colors.surface,
    borderRadius: radii.sm,
    borderCurve: 'continuous',
  },
  segmentItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 40,
    borderRadius: radii.sm,
  },
  segmentText: {
    ...typography.captionMedium,
    color: colors.inkSecondary,
  },
  segmentTextActive: {
    ...typography.bodySemiBold,
    fontSize: 13,
    color: colors.inkPrimary,
  },
  tabUnreadPill: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 5,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabUnreadText: {
    ...typography.tabularMicro,
    fontSize: 10,
    color: colors.inkOnAccent,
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
    backgroundColor: colors.surfaceSubtle,
    borderRadius: radii.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.sm,
    minHeight: 48,
  },
  searchBoxFocused: {
    borderColor: colors.primary,
    borderWidth: 1.5,
    backgroundColor: colors.surfaceElevated,
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    ...typography.body,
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
    minHeight: 38,
    justifyContent: 'center',
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  categoryChipActive: {
    backgroundColor: colors.identity,
    borderColor: colors.identity,
  },
  categoryChipText: {
    ...typography.captionMedium,
    fontSize: 12,
    color: colors.inkSecondary,
  },
  categoryChipTextActive: {
    color: colors.inkInverse,
  },
  carouselScrollContent: {
    paddingTop: spacing.xs,
    gap: spacing.md,
  },
  spotlightCard: {
    marginHorizontal: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    padding: spacing.md,
    gap: spacing.xs,
  },
  spotlightTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  spotlightVendorRow: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  vendorIconWrap: {
    width: 24,
    height: 24,
    borderRadius: radii.pill,
    backgroundColor: colors.vendorSoft,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  vendorName: {
    ...typography.captionMedium,
    color: colors.inkSecondary,
    flex: 1,
    minWidth: 0,
  },
  spotlightPrice: {
    ...typography.price,
    fontSize: 17,
    color: colors.inkPrimary,
    flexShrink: 0,
  },
  spotlightTitle: {
    ...typography.productTitle,
    fontSize: 20,
    lineHeight: 26,
    color: colors.inkPrimary,
  },
  spotlightDescription: {
    ...typography.caption,
    color: colors.inkSecondary,
    marginBottom: spacing.xs,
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
