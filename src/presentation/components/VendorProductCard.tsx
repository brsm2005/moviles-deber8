import { Image } from 'expo-image';
import {
  Eye,
  EyeOff,
  Package,
  Pencil,
  Trash2,
} from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import type { Product } from '@/domain/entities';
import {
  colors,
  radii,
  shadows,
  spacing,
  typography,
} from '@/presentation/theme';
import { formatPrice } from '@/shared';

interface VendorProductCardProps {
  product: Product;
  index: number;
  disabled?: boolean;
  onEdit: (product: Product) => void;
  onToggleActive: (product: Product) => void;
  onDelete: (product: Product) => void;
}

export function VendorProductCard({
  product,
  index,
  disabled = false,
  onEdit,
  onToggleActive,
  onDelete,
}: VendorProductCardProps) {
  return (
    <Animated.View
      entering={FadeInDown.delay(Math.min(index * 45, 240)).duration(280)}
      style={[
        styles.card,
        shadows.md,
        !product.isActive ? styles.cardPaused : undefined,
      ]}
    >
      <View style={styles.topRow}>
        <View style={styles.thumbWrapper}>
          {product.imageUrl ? (
            <Image
              source={{ uri: product.imageUrl }}
              style={styles.thumb}
              contentFit="cover"
              transition={200}
            />
          ) : (
            <View style={styles.thumbFallback}>
              <Package size={24} color={colors.vendorAccent} />
            </View>
          )}
        </View>

        <View style={styles.infoCol}>
          <View style={styles.badgesRow}>
            <View style={styles.categoryChip}>
              <Text style={styles.categoryText} numberOfLines={1}>
                {product.category}
              </Text>
            </View>

            <View
              style={[
                styles.statusPill,
                product.isActive ? styles.statusActive : styles.statusPaused,
              ]}
            >
              <View
                style={[
                  styles.statusDot,
                  {
                    backgroundColor: product.isActive
                      ? colors.success
                      : colors.inkMuted,
                  },
                ]}
              />
              <Text
                style={[
                  styles.statusText,
                  product.isActive
                    ? styles.statusTextActive
                    : styles.statusTextPaused,
                ]}
              >
                {product.isActive ? 'Activo' : 'Pausado'}
              </Text>
            </View>
          </View>

          <Text style={styles.title} numberOfLines={2}>
            {product.name}
          </Text>

          <Text style={styles.description} numberOfLines={2}>
            {product.description}
          </Text>

          <View style={styles.metaRow}>
            <Text style={styles.price}>
              {formatPrice(product.price, product.currency)}
            </Text>
            <Text
              style={[
                styles.stock,
                product.stock === 0 ? styles.stockEmpty : undefined,
              ]}
            >
              {product.stock > 0
                ? `Stock: ${product.stock}`
                : 'Sin stock'}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.actionsRow}>
        <Pressable
          onPress={() => onEdit(product)}
          disabled={disabled}
          style={({ pressed }) => [
            styles.actionBtn,
            styles.editBtn,
            pressed ? styles.pressed : undefined,
          ]}
          accessibilityLabel={`Editar ${product.name}`}
        >
          <Pencil size={15} color={colors.vendorAccent} />
          <Text style={styles.editBtnText}>Editar</Text>
        </Pressable>

        <Pressable
          onPress={() => onToggleActive(product)}
          disabled={disabled}
          style={({ pressed }) => [
            styles.actionBtn,
            styles.toggleBtn,
            pressed ? styles.pressed : undefined,
          ]}
          accessibilityLabel={
            product.isActive
              ? `Pausar ${product.name}`
              : `Activar ${product.name}`
          }
        >
          {product.isActive ? (
            <>
              <EyeOff size={15} color={colors.inkSecondary} />
              <Text style={styles.toggleBtnText}>Pausar</Text>
            </>
          ) : (
            <>
              <Eye size={15} color={colors.vendorAccent} />
              <Text style={styles.editBtnText}>Activar</Text>
            </>
          )}
        </Pressable>

        <Pressable
          onPress={() => onDelete(product)}
          disabled={disabled}
          style={({ pressed }) => [
            styles.iconOnlyBtn,
            styles.deleteBtn,
            pressed ? styles.pressed : undefined,
          ]}
          accessibilityLabel={`Eliminar ${product.name}`}
        >
          <Trash2 size={16} color={colors.danger} />
        </Pressable>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    marginBottom: spacing.sm,
    gap: spacing.sm,
  },
  cardPaused: {
    opacity: 0.84,
    borderColor: colors.border,
  },
  topRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  thumbWrapper: {
    width: 86,
    height: 86,
    borderRadius: radii.md,
    overflow: 'hidden',
    backgroundColor: colors.surfaceMuted,
  },
  thumb: {
    width: '100%',
    height: '100%',
  },
  thumbFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.vendorSoft,
  },
  infoCol: {
    flex: 1,
    gap: 4,
  },
  badgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  categoryChip: {
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.pill,
    maxWidth: '58%',
  },
  categoryText: {
    ...typography.micro,
    fontSize: 10,
    color: colors.inkSecondary,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.pill,
  },
  statusActive: {
    backgroundColor: colors.successSoft,
  },
  statusPaused: {
    backgroundColor: colors.surfaceMuted,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    ...typography.micro,
    fontSize: 10,
  },
  statusTextActive: {
    color: colors.vendorAccent,
  },
  statusTextPaused: {
    color: colors.inkSecondary,
  },
  title: {
    ...typography.bodyMedium,
    color: colors.inkPrimary,
  },
  description: {
    ...typography.caption,
    fontSize: 12,
    color: colors.inkSecondary,
    lineHeight: 17,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  price: {
    ...typography.heading,
    fontSize: 16,
    color: colors.vendorAccent,
  },
  stock: {
    ...typography.micro,
    color: colors.inkSecondary,
  },
  stockEmpty: {
    color: colors.danger,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 38,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.sm,
  },
  editBtn: {
    backgroundColor: colors.vendorSoft,
  },
  editBtnText: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.vendorAccent,
  },
  toggleBtn: {
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
  },
  toggleBtnText: {
    ...typography.caption,
    fontWeight: '600',
    color: colors.inkSecondary,
  },
  iconOnlyBtn: {
    width: 38,
    height: 38,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteBtn: {
    backgroundColor: colors.dangerSoft,
  },
  pressed: {
    opacity: 0.72,
  },
});
