import { Image } from 'expo-image';
import {
  Eye,
  EyeOff,
  Package,
  Pencil,
  Trash2,
} from 'lucide-react-native';
import { memo, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  interpolateColor,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import type { Product } from '@/domain/entities';
import {
  colors,
  palette,
  radii,
  shadows,
  spacing,
  typography,
} from '@/presentation/theme';
import {
  triggerLightImpact,
  triggerMediumImpact,
  triggerSelectionHaptic,
} from '@/presentation/utils/haptics';
import { formatPrice } from '@/shared';

interface VendorProductCardProps {
  product: Product;
  index: number;
  disabled?: boolean;
  isHighlighted?: boolean;
  onEdit: (product: Product) => void;
  onToggleActive: (product: Product) => void;
  onDelete: (product: Product) => void;
}

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

export const VendorProductCard = memo(function VendorProductCard({
  product,
  disabled = false,
  isHighlighted = false,
  onEdit,
  onToggleActive,
  onDelete,
}: VendorProductCardProps) {
  const reducedMotion = useReducedMotion();
  const [imageFailed, setImageFailed] = useState(false);
  const highlightProgress = useSharedValue(0);

  useEffect(() => {
    if (!isHighlighted) {
      return;
    }
    if (reducedMotion) {
      highlightProgress.set(0);
      return;
    }

    highlightProgress.set(
      withSequence(
        withTiming(1, { duration: 220, easing: EASE_OUT }),
        withTiming(0, { duration: 680, easing: EASE_OUT })
      )
    );
  }, [highlightProgress, isHighlighted, reducedMotion]);

  const cardAnimatedStyle = useAnimatedStyle(() => ({
    borderColor: interpolateColor(
      highlightProgress.get(),
      [0, 1],
      [palette.sandDeep, palette.olive]
    ),
    backgroundColor: interpolateColor(
      highlightProgress.get(),
      [0, 1],
      [palette.cream, palette.oliveSoft]
    ),
  }));

  const showImage = Boolean(product.imageUrl) && !imageFailed;

  return (
    <Animated.View
      style={[
        styles.card,
        shadows.sm,
        cardAnimatedStyle,
        !product.isActive ? styles.cardPaused : undefined,
      ]}
    >
      <View style={styles.topRow}>
        <View style={styles.thumbWrapper}>
          {showImage ? (
            <Image
              source={{ uri: product.imageUrl! }}
              style={styles.thumb}
              contentFit="cover"
              transition={200}
              onError={() => setImageFailed(true)}
            />
          ) : (
            <View style={styles.thumbFallback}>
              <Package size={24} color={colors.inkMuted} strokeWidth={1.6} />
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
                      ? colors.primary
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
                numberOfLines={1}
              >
                {product.isActive ? 'Disponible' : 'Pausado'}
              </Text>
            </View>
          </View>

          <Text style={styles.title} numberOfLines={2}>
            {product.name}
          </Text>

          {product.description.trim().length > 0 ? (
            <Text style={styles.description} numberOfLines={2}>
              {product.description}
            </Text>
          ) : null}

          <View style={styles.metaRow}>
            <Text selectable style={styles.price}>
              {formatPrice(product.price, product.currency)}
            </Text>
            <Text
              style={[
                styles.stock,
                product.stock === 0 ? styles.stockEmpty : undefined,
              ]}
            >
              {product.stock > 0
                ? product.stock === 1
                  ? '1 disponible'
                  : `${product.stock} disponibles`
                : 'Sin stock'}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.actionsRow}>
        <Pressable
          onPress={() => {
            triggerLightImpact();
            onEdit(product);
          }}
          disabled={disabled}
          pressRetentionOffset={14}
          style={({ pressed }) => [
            styles.actionBtn,
            styles.editBtn,
            pressed ? styles.pressed : undefined,
          ]}
          accessibilityRole="button"
          accessibilityLabel={`Editar ${product.name}`}
        >
          <Pencil size={15} color={colors.primaryInk} />
          <Text style={styles.editBtnText} numberOfLines={1}>
            Editar
          </Text>
        </Pressable>

        <Pressable
          onPress={() => {
            triggerSelectionHaptic();
            onToggleActive(product);
          }}
          disabled={disabled}
          pressRetentionOffset={14}
          style={({ pressed }) => [
            styles.actionBtn,
            styles.toggleBtn,
            pressed ? styles.pressed : undefined,
          ]}
          accessibilityRole="button"
          accessibilityLabel={
            product.isActive
              ? `Pausar ${product.name}`
              : `Activar ${product.name}`
          }
        >
          {product.isActive ? (
            <>
              <EyeOff size={15} color={colors.inkPrimary} />
              <Text style={styles.toggleBtnText} numberOfLines={1}>
                Pausar
              </Text>
            </>
          ) : (
            <>
              <Eye size={15} color={colors.primaryInk} />
              <Text style={styles.editBtnText} numberOfLines={1}>
                Activar
              </Text>
            </>
          )}
        </Pressable>

        <Pressable
          onPress={() => {
            triggerMediumImpact();
            onDelete(product);
          }}
          disabled={disabled}
          pressRetentionOffset={14}
          style={({ pressed }) => [
            styles.iconOnlyBtn,
            styles.deleteBtn,
            pressed ? styles.pressed : undefined,
          ]}
          accessibilityRole="button"
          accessibilityLabel={`Eliminar ${product.name}`}
        >
          <Trash2 size={17} color={colors.danger} />
        </Pressable>
      </View>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderCurve: 'continuous',
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.sm,
    gap: spacing.sm,
  },
  cardPaused: {
    opacity: 0.78,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  thumbWrapper: {
    width: 88,
    height: 88,
    borderRadius: radii.sm,
    borderCurve: 'continuous',
    overflow: 'hidden',
    backgroundColor: colors.surfaceMuted,
    flexShrink: 0,
  },
  thumb: {
    width: '100%',
    height: '100%',
  },
  thumbFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceMuted,
  },
  infoCol: {
    flex: 1,
    minWidth: 0,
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
    maxWidth: '52%',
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
    flexShrink: 0,
  },
  statusActive: {
    backgroundColor: colors.vendorSoft,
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
    color: colors.vendorInk,
  },
  statusTextPaused: {
    color: colors.inkSecondary,
  },
  title: {
    ...typography.cardHeading,
    fontSize: 17,
    lineHeight: 22,
    color: colors.inkPrimary,
  },
  description: {
    ...typography.caption,
    fontSize: 12,
    lineHeight: 17,
    color: colors.inkSecondary,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
    marginTop: 2,
  },
  price: {
    ...typography.price,
    fontSize: 15,
    color: colors.inkPrimary,
    flexShrink: 0,
  },
  stock: {
    ...typography.tabularMicro,
    color: colors.inkSecondary,
    flexShrink: 0,
  },
  stockEmpty: {
    color: colors.danger,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 44,
    borderRadius: radii.sm,
    borderCurve: 'continuous',
    paddingHorizontal: spacing.sm,
  },
  editBtn: {
    backgroundColor: colors.vendorSoft,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
  },
  editBtnText: {
    ...typography.captionMedium,
    color: colors.vendorInk,
  },
  toggleBtn: {
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
  },
  toggleBtnText: {
    ...typography.captionMedium,
    color: colors.inkPrimary,
  },
  iconOnlyBtn: {
    width: 44,
    height: 44,
    borderRadius: radii.sm,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  deleteBtn: {
    backgroundColor: colors.dangerSoft,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
  },
  pressed: {
    opacity: 0.72,
    transform: [{ scale: 0.97 }],
  },
});
