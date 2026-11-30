import { LinearGradient } from 'expo-linear-gradient';
import {
  AlertCircle,
  Package,
  Plus,
  Search,
  X,
} from 'lucide-react-native';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Product } from '@/domain/entities';
import { DomainError } from '@/domain/errors';
import {
  EmptyState,
  ProductFormModal,
  RoleBadge,
  VendorProductCard,
} from '@/presentation/components';
import type {
  ProductFormValues,
  useVendorProducts,
} from '@/presentation/hooks';
import {
  colors,
  gradients,
  radii,
  shadows,
  spacing,
  typography,
} from '@/presentation/theme';

type VendorProductsState = ReturnType<typeof useVendorProducts>;

interface VendorProductsScreenProps {
  vendorProducts: VendorProductsState;
}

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

  const handleOpenCreate = () => {
    setEditingProduct(null);
    setModalVisible(true);
  };

  const handleOpenEdit = (product: Product) => {
    setEditingProduct(product);
    setModalVisible(true);
  };

  const handleSubmitForm = async (values: ProductFormValues) => {
    if (editingProduct) {
      await updateProduct(editingProduct.id, values);
    } else {
      await createProduct(values);
    }
  };

  const handleToggleActive = async (product: Product) => {
    try {
      await toggleProductActive(product);
    } catch (err) {
      const message =
        err instanceof DomainError
          ? err.message
          : 'No se pudo cambiar el estado del producto.';
      Alert.alert('Error', message);
    }
  };

  const confirmAndDelete = async (product: Product) => {
    const performDelete = async () => {
      try {
        await deleteProduct(product.id);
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
      'Eliminar producto',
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
  };

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={gradients.vendor}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.header, { paddingTop: insets.top + spacing.md }]}
      >
        <View style={styles.topBar}>
          <View style={styles.titleBlock}>
            <Text style={styles.headerSub}>Gestión de catálogo</Text>
            <Text style={styles.headerTitle}>Mis productos</Text>
          </View>

          <View style={styles.topActions}>
            <RoleBadge role="vendor" compact />
            <Pressable
              onPress={handleOpenCreate}
              style={({ pressed }) => [
                styles.addButton,
                pressed ? styles.pressed : undefined,
              ]}
              accessibilityLabel="Agregar nuevo producto"
            >
              <Plus size={16} color={colors.vendorAccent} />
              <Text style={styles.addButtonText}>Nuevo</Text>
            </Pressable>
          </View>
        </View>

        {/* Product metrics */}
        <View style={styles.metricsRow}>
          <View style={styles.metricCard}>
            <Text style={styles.metricValue}>{totalCount}</Text>
            <Text style={styles.metricLabel}>Total</Text>
          </View>
          <View style={styles.metricCard}>
            <Text style={styles.metricValue}>{activeCount}</Text>
            <Text style={styles.metricLabel}>Activos</Text>
          </View>
          <View style={styles.metricCard}>
            <Text style={styles.metricValue}>{pausedCount}</Text>
            <Text style={styles.metricLabel}>Pausados</Text>
          </View>
        </View>
      </LinearGradient>

      {/* Search + Status Filter Pills */}
      <View style={styles.controlsBlock}>
        <View style={[styles.searchBox, shadows.sm]}>
          <Search size={18} color={colors.inkMuted} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Buscar en mis productos..."
            placeholderTextColor={colors.inkMuted}
            style={styles.searchInput}
          />
          {searchQuery.length > 0 ? (
            <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
              <X size={16} color={colors.inkMuted} />
            </Pressable>
          ) : null}
        </View>

        <View style={styles.filterPills}>
          {(
            [
              { key: 'all', label: `Todos (${totalCount})` },
              { key: 'active', label: `Activos (${activeCount})` },
              { key: 'paused', label: `Pausados (${pausedCount})` },
            ] as const
          ).map((tab) => {
            const selected = statusFilter === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => setStatusFilter(tab.key)}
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
          <ActivityIndicator size="large" color={colors.vendorAccent} />
          <Text style={styles.loadingText}>Cargando tus productos...</Text>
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
        <FlatList
          data={products}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => void refresh()}
              tintColor={colors.vendorAccent}
              colors={[colors.vendorAccent]}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon={<Package size={28} color={colors.vendorAccent} />}
              title={
                totalCount === 0
                  ? 'Aún no tienes productos'
                  : 'Sin coincidencias'
              }
              description={
                totalCount === 0
                  ? 'Publica tu primer producto para que los clientes puedan consultarte en tiempo real.'
                  : 'Prueba cambiando el filtro o los términos de búsqueda.'
              }
              actionLabel={
                totalCount === 0 ? 'Crear producto' : 'Ver todos'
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
          renderItem={({ item, index }) => (
            <VendorProductCard
              product={item}
              index={index}
              disabled={isMutating}
              onEdit={handleOpenEdit}
              onToggleActive={(prod) => void handleToggleActive(prod)}
              onDelete={(prod) => void confirmAndDelete(prod)}
            />
          )}
        />
      )}

      <ProductFormModal
        visible={modalVisible}
        editingProduct={editingProduct}
        submitting={isMutating}
        onClose={() => setModalVisible(false)}
        onSubmit={handleSubmitForm}
      />
    </View>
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
  titleBlock: {
    flex: 1,
    gap: 2,
  },
  headerSub: {
    ...typography.caption,
    color: 'rgba(255, 255, 255, 0.85)',
  },
  headerTitle: {
    ...typography.title,
    color: colors.inkInverse,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.inkInverse,
  },
  addButtonText: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.vendorAccent,
  },
  pressed: {
    opacity: 0.78,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  metricCard: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderRadius: radii.md,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    gap: 2,
  },
  metricValue: {
    ...typography.heading,
    color: colors.inkInverse,
    fontWeight: '800',
  },
  metricLabel: {
    ...typography.micro,
    color: 'rgba(255, 255, 255, 0.82)',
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
  filterPills: {
    flexDirection: 'row',
    gap: spacing.xs,
    flexWrap: 'wrap',
  },
  pill: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pillActive: {
    backgroundColor: colors.vendorAccent,
    borderColor: colors.vendorAccent,
  },
  pillText: {
    ...typography.caption,
    fontSize: 12,
    color: colors.inkSecondary,
    fontWeight: '600',
  },
  pillTextActive: {
    color: colors.inkInverse,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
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
