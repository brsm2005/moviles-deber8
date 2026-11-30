import {
  AlertCircle,
  Package,
  Plus,
  Search,
  X,
} from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, {
  Easing,
  LinearTransition,
  ReduceMotion,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Product } from '@/domain/entities';
import { DomainError } from '@/domain/errors';
import {
  EmptyState,
  FeedbackToast,
  ProductFormModal,
  RoleBadge,
  VendorProductCard,
  type ToastTone,
} from '@/presentation/components';
import type {
  ProductFormValues,
  useVendorProducts,
} from '@/presentation/hooks';
import {
  colors,
  radii,
  shadows,
  spacing,
  typography,
} from '@/presentation/theme';
import {
  triggerLightImpact,
  triggerMediumImpact,
  triggerSelectionHaptic,
  triggerSuccessHaptic,
} from '@/presentation/utils/haptics';

type VendorProductsState = ReturnType<typeof useVendorProducts>;

interface VendorProductsScreenProps {
  vendorProducts: VendorProductsState;
}

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
const LIST_LAYOUT = LinearTransition.duration(240)
  .easing(EASE_OUT)
  .reduceMotion(ReduceMotion.System);

export function VendorProductsScreen({
  vendorProducts,
}: VendorProductsScreenProps) {
  const insets = useSafeAreaInsets();
  const {
    products,
    totalCount,
    activeCount,
    pausedCount,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    isLoading,
    isRefreshing,
    isMutating,
    error,
    refresh,
    reload,
    createProduct,
    updateProduct,
    toggleProductActive,
    deleteProduct,
  } = vendorProducts;

  const [modalVisible, setModalVisible] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [searchFocused, setSearchFocused] = useState(false);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    message: string;
    tone: ToastTone;
  } | null>(null);

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const highlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
    };
  }, []);

  const showToast = useCallback(
    (message: string, tone: ToastTone = 'success', flashProductId?: string) => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);

      setToast({ message, tone });
      toastTimerRef.current = setTimeout(() => {
        setToast(null);
      }, 2600);

      if (flashProductId) {
        setHighlightedId(flashProductId);
        highlightTimerRef.current = setTimeout(() => {
          setHighlightedId(null);
        }, 1050);
      }
    },
    []
  );

  const handleOpenCreate = useCallback(() => {
    triggerLightImpact();
    setEditingProduct(null);
    setModalVisible(true);
  }, []);

  const handleOpenEdit = useCallback((product: Product) => {
    setEditingProduct(product);
    setModalVisible(true);
  }, []);

  const handleSubmitForm = async (values: ProductFormValues) => {
    if (editingProduct) {
      const updated = await updateProduct(editingProduct.id, values);
      triggerSuccessHaptic();
      showToast('Cambios guardados en tu vitrina', 'success', updated.id);
    } else {
      const created = await createProduct(values);
      triggerSuccessHaptic();
      showToast('Producto publicado en tu vitrina', 'success', created.id);
    }
  };

  const handleToggleActive = useCallback(
    async (product: Product) => {
      try {
        const updated = await toggleProductActive(product);
        triggerSuccessHaptic();
        showToast(
          updated.isActive
            ? 'Artículo visible en vitrina'
            : 'Artículo pausado temporalmente',
          'success',
          updated.id
        );
      } catch (err) {
        const message =
          err instanceof DomainError
            ? err.message
            : 'No se pudo cambiar el estado del producto.';
        Alert.alert('Error', message);
      }
    },
    [showToast, toggleProductActive]
  );

  const confirmAndDelete = useCallback(
    async (product: Product) => {
      const performDelete = async () => {
        try {
          await deleteProduct(product.id);
          triggerMediumImpact();
          showToast('Artículo eliminado del catálogo', 'neutral');
        } catch (err) {
          const message =
            err instanceof DomainError
              ? err.message
              : 'No se pudo eliminar el producto.';
          Alert.alert('Error al eliminar', message);
        }
      };

      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        const confirmed = window.confirm(
          `¿Seguro que deseas eliminar "${product.name}"? Esta acción también eliminará sus conversaciones asociadas.`
        );
        if (confirmed) {
          await performDelete();
        }
        return;
      }

      Alert.alert(
        'Eliminar artículo',
        `¿Seguro que deseas eliminar "${product.name}"? Esta acción no se puede deshacer.`,
        [
          { text: 'Cancelar', style: 'cancel' },
          {
            text: 'Eliminar',
            style: 'destructive',
            onPress: () => {
              void performDelete();
            },
          },
        ]
      );
    },
    [deleteProduct, showToast]
  );

  const renderProductItem = useCallback(
    ({ item, index }: { item: Product; index: number }) => (
      <VendorProductCard
        product={item}
        index={index}
        disabled={isMutating}
        isHighlighted={highlightedId === item.id}
        onEdit={handleOpenEdit}
        onToggleActive={(prod) => void handleToggleActive(prod)}
        onDelete={(prod) => void confirmAndDelete(prod)}
      />
    ),
    [
      confirmAndDelete,
      handleOpenEdit,
      handleToggleActive,
      highlightedId,
      isMutating,
    ]
  );

  return (
    <KeyboardAvoidingView style={styles.root} behavior="padding">
      {/* Editorial Warm Header */}
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <View style={styles.topBar}>
          <View style={styles.titleBlock}>
            <View style={styles.subRow}>
              <Text style={styles.headerSub}>Gestión de vitrina</Text>
              <RoleBadge role="vendor" compact />
            </View>
            <Text style={styles.headerTitle}>Mi catálogo</Text>
          </View>

          <Pressable
            onPress={handleOpenCreate}
            hitSlop={6}
            pressRetentionOffset={14}
            style={({ pressed }) => [
              styles.addButton,
              shadows.sm,
              pressed ? styles.pressed : undefined,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Publicar nuevo producto"
          >
            <Plus size={16} color={colors.inkOnAccent} />
            <Text style={styles.addButtonText}>Publicar</Text>
          </Pressable>
        </View>

        {/* Hairline Product Metrics */}
        <View style={styles.metricsStrip}>
          <View style={styles.metricCell}>
            <Text style={styles.metricValue}>{totalCount}</Text>
            <Text style={styles.metricLabel}>Total</Text>
          </View>
          <View style={styles.metricDivider} />
          <View style={styles.metricCell}>
            <Text style={[styles.metricValue, styles.metricValueActive]}>
              {activeCount}
            </Text>
            <Text style={styles.metricLabel}>Disponibles</Text>
          </View>
          <View style={styles.metricDivider} />
          <View style={styles.metricCell}>
            <Text style={styles.metricValue}>{pausedCount}</Text>
            <Text style={styles.metricLabel}>Pausados</Text>
          </View>
        </View>
      </View>

      {/* Search + Status Filter Pills */}
      <View style={styles.controlsBlock}>
        <View
          style={[
            styles.searchBox,
            searchFocused ? styles.searchBoxFocused : undefined,
          ]}
        >
          <Search size={18} color={colors.inkMuted} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
            placeholder="Buscar en mi catálogo…"
            placeholderTextColor={colors.inkMuted}
            selectionColor={colors.primary}
            cursorColor={colors.primary}
            style={styles.searchInput}
          />
          {searchQuery.length > 0 ? (
            <Pressable
              onPress={() => setSearchQuery('')}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Limpiar búsqueda"
            >
              <X size={16} color={colors.inkMuted} />
            </Pressable>
          ) : null}
        </View>

        <View style={styles.filterPills}>
          {(
            [
              { key: 'all', label: `Todos (${totalCount})` },
              { key: 'active', label: `Disponibles (${activeCount})` },
              { key: 'paused', label: `Pausados (${pausedCount})` },
            ] as const
          ).map((tab) => {
            const selected = statusFilter === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => {
                  triggerSelectionHaptic();
                  setStatusFilter(tab.key);
                }}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                style={[styles.pill, selected ? styles.pillActive : undefined]}
              >
                <Text
                  style={[
                    styles.pillText,
                    selected ? styles.pillTextActive : undefined,
                  ]}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {isLoading ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color={colors.identity} />
          <Text style={styles.loadingText}>Cargando tus productos…</Text>
        </View>
      ) : error ? (
        <EmptyState
          icon={<AlertCircle size={28} color={colors.danger} />}
          title="No se pudo cargar tu catálogo"
          description={error}
          actionLabel="Reintentar"
          onAction={() => void reload()}
        />
      ) : (
        <Animated.FlatList
          data={products}
          keyExtractor={(item) => item.id}
          itemLayoutAnimation={LIST_LAYOUT}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          automaticallyAdjustKeyboardInsets
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => void refresh()}
              tintColor={colors.identity}
              colors={[colors.primary, colors.identity]}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon={<Package size={28} color={colors.primaryInk} />}
              title={
                totalCount === 0
                  ? 'Aún no tienes artículos'
                  : 'Sin coincidencias'
              }
              description={
                totalCount === 0
                  ? 'Publica tu primera pieza para que los clientes puedan consultarte en tiempo real.'
                  : 'Prueba cambiando el filtro o los términos de búsqueda.'
              }
              actionLabel={
                totalCount === 0 ? 'Publicar producto' : 'Ver todos'
              }
              onAction={() => {
                if (totalCount === 0) {
                  handleOpenCreate();
                } else {
                  setSearchQuery('');
                  setStatusFilter('all');
                }
              }}
            />
          }
          renderItem={renderProductItem}
        />
      )}

      <ProductFormModal
        visible={modalVisible}
        editingProduct={editingProduct}
        submitting={isMutating}
        onClose={() => setModalVisible(false)}
        onSubmit={handleSubmitForm}
      />

      <FeedbackToast
        message={toast?.message ?? null}
        tone={toast?.tone ?? 'success'}
        bottomOffset={spacing.xs}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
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
  titleBlock: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  headerSub: {
    ...typography.caption,
    color: colors.inkSecondary,
  },
  headerTitle: {
    ...typography.display,
    fontSize: 28,
    lineHeight: 34,
    color: colors.inkPrimary,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 15,
    minHeight: 44,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    flexShrink: 0,
  },
  addButtonText: {
    ...typography.bodySemiBold,
    fontSize: 13,
    color: colors.inkOnAccent,
  },
  pressed: {
    opacity: 0.8,
    transform: [{ scale: 0.97 }],
  },
  metricsStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.sm,
  },
  metricCell: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: spacing.xs,
  },
  metricDivider: {
    width: 1,
    height: 28,
    backgroundColor: colors.borderSubtle,
  },
  metricValue: {
    ...typography.price,
    fontSize: 18,
    lineHeight: 22,
    color: colors.inkPrimary,
  },
  metricValueActive: {
    color: colors.primaryInk,
  },
  metricLabel: {
    ...typography.micro,
    fontSize: 10,
    color: colors.inkMuted,
  },
  controlsBlock: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    gap: spacing.sm,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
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
  filterPills: {
    flexDirection: 'row',
    gap: spacing.xs,
    flexWrap: 'wrap',
  },
  pill: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    minHeight: 36,
    justifyContent: 'center',
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pillActive: {
    backgroundColor: colors.identity,
    borderColor: colors.identity,
  },
  pillText: {
    ...typography.tabularMicro,
    fontSize: 12,
    color: colors.inkSecondary,
  },
  pillTextActive: {
    color: colors.inkInverse,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxxl,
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
