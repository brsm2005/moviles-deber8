import { Image } from 'expo-image';
import { MessageCircle, Package, Store } from 'lucide-react-native';
import { memo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { Product } from '@/domain/entities';
import {
  colors,
  radii,
  shadows,
  spacing,
  typography,
} from '@/presentation/theme';
import { formatPrice } from '@/shared';

import { CustomButton } from './CustomButton';

interface ProductCardProps {
  product: Product;
  index: number;
  loading?: boolean;
  onStartChat: (product: Product) => void;
}

export const ProductCard = memo(function ProductCard({
  product,
  loading = false,
  onStartChat,
}: ProductCardProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = Boolean(product.imageUrl) && !imageFailed;
  const isAvailable = product.stock > 0;

  return (
    <View style={[styles.card, shadows.md]}>
      <View style={styles.imageContainer}>
        {showImage ? (
          <Image
            source={{ uri: product.imageUrl! }}
            style={styles.image}
            contentFit="cover"
            transition={220}
            onError={() => setImageFailed(true)}
          />
        ) : (
          <View style={styles.imageFallback}>
            <Package size={34} color={colors.inkMuted} strokeWidth={1.6} />
            <Text style={styles.fallbackLabel}>Sin fotografía</Text>
          </View>
        )}

        <View style={styles.imageTopRow}>
          <View style={styles.categoryChip}>
            <Text style={styles.categoryText} numberOfLines={1}>
              {product.category}
            </Text>
          </View>

          <View
            style={[
              styles.availabilityBadge,
              isAvailable
                ? styles.availabilityBadgeActive
                : styles.availabilityBadgeEmpty,
            ]}
          >
            <View
              style={[
                styles.availabilityDot,
                {
                  backgroundColor: isAvailable
                    ? colors.inkOnAccent
                    : colors.danger,
                },
              ]}
            />
            <Text
              style={[
                styles.availabilityText,
                isAvailable
                  ? styles.availabilityTextActive
                  : styles.availabilityTextEmpty,
              ]}
              numberOfLines={1}
            >
              {isAvailable
                ? product.stock === 1
                  ? 'Disponible · 1 ud.'
                  : `Disponible · ${product.stock}`
                : 'Agotado'}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.body}>
        <View style={styles.headerRow}>
          <Text style={styles.title} numberOfLines={2}>
            {product.name}
          </Text>
          <Text selectable style={styles.price}>
            {formatPrice(product.price, product.currency)}
          </Text>
        </View>

        {product.description.trim().length > 0 ? (
          <Text style={styles.description} numberOfLines={2}>
            {product.description}
          </Text>
        ) : null}

        <View style={styles.divider} />

        <View style={styles.vendorRow}>
          <View style={styles.vendorIconWrap}>
            <Store size={13} color={colors.primaryInk} />
          </View>
          <Text style={styles.vendorPrefix}>Atelier ·</Text>
          <Text style={styles.vendorName} numberOfLines={1}>
            {product.vendorName}
          </Text>
        </View>

        <CustomButton
          title="Preguntar por este producto"
          onPress={() => onStartChat(product)}
          loading={loading}
          variant="primary"
          size="md"
          leftIcon={<MessageCircle size={17} color={colors.inkOnAccent} />}
        />
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderCurve: 'continuous',
    overflow: 'hidden',
    marginBottom: spacing.lg,
  },
  imageContainer: {
    height: 208,
    width: '100%',
    backgroundColor: colors.surfaceMuted,
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  imageFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.surfaceMuted,
  },
  fallbackLabel: {
    ...typography.micro,
    color: colors.inkMuted,
  },
  imageTopRow: {
    position: 'absolute',
    top: spacing.sm,
    left: spacing.sm,
    right: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  categoryChip: {
    backgroundColor: 'rgba(91, 58, 34, 0.88)',
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: radii.pill,
    maxWidth: '48%',
  },
  categoryText: {
    ...typography.micro,
    color: colors.inkInverse,
  },
  availabilityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.pill,
    flexShrink: 0,
  },
  availabilityBadgeActive: {
    backgroundColor: colors.primary,
  },
  availabilityBadgeEmpty: {
    backgroundColor: colors.dangerSoft,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
  },
  availabilityDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    flexShrink: 0,
  },
  availabilityText: {
    ...typography.tabularMicro,
  },
  availabilityTextActive: {
    color: colors.inkOnAccent,
  },
  availabilityTextEmpty: {
    color: colors.danger,
  },
  body: {
    padding: spacing.md,
    gap: spacing.sm,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  title: {
    flex: 1,
    minWidth: 0,
    ...typography.productTitle,
    color: colors.inkPrimary,
  },
  price: {
    ...typography.price,
    fontSize: 17,
    color: colors.inkPrimary,
    flexShrink: 0,
    paddingTop: 2,
  },
  description: {
    ...typography.caption,
    color: colors.inkSecondary,
  },
  divider: {
    height: 1,
    backgroundColor: colors.borderSubtle,
  },
  vendorRow: {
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
  vendorPrefix: {
    ...typography.micro,
    color: colors.inkMuted,
    flexShrink: 0,
  },
  vendorName: {
    ...typography.captionMedium,
    color: colors.inkPrimary,
    flex: 1,
    minWidth: 0,
  },
});
