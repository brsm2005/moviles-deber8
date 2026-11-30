import { Image } from 'expo-image';
import { Package, Tag } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import type { ConversationProductSummary } from '@/domain/entities';
import {
  colors,
  radii,
  shadows,
  spacing,
  typography,
} from '@/presentation/theme';
import { formatPrice } from '@/shared';

interface ProductHeaderCardProps {
  product?: ConversationProductSummary;
  counterpartyLabel?: string;
}

export function ProductHeaderCard({
  product,
  counterpartyLabel,
}: ProductHeaderCardProps) {
  if (!product) {
    return null;
  }

  return (
    <View style={[styles.card, shadows.sm]}>
      <View style={styles.thumbWrapper}>
        {product.imageUrl ? (
          <Image
            source={{ uri: product.imageUrl }}
            style={styles.thumb}
            contentFit="cover"
            transition={200}
          />
        ) : (
          <View style={styles.placeholder}>
            <Package size={22} color={colors.primary} />
          </View>
        )}
      </View>

      <View style={styles.info}>
        <View style={styles.topRow}>
          <View style={styles.categoryPill}>
            <Tag size={10} color={colors.primary} />
            <Text style={styles.categoryText} numberOfLines={1}>
              {product.category}
            </Text>
          </View>
          {counterpartyLabel ? (
            <Text style={styles.counterparty} numberOfLines={1}>
              {counterpartyLabel}
            </Text>
          ) : null}
        </View>

        <Text style={styles.productName} numberOfLines={1}>
          {product.name}
        </Text>
      </View>

      <View style={styles.priceBadge}>
        <Text style={styles.priceText}>
          {formatPrice(product.price, product.currency)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    marginHorizontal: spacing.md,
    marginTop: spacing.xs,
    marginBottom: spacing.xs,
    padding: spacing.xs,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    gap: spacing.sm,
  },
  thumbWrapper: {
    width: 48,
    height: 48,
    borderRadius: radii.sm,
    overflow: 'hidden',
    backgroundColor: colors.surfaceMuted,
  },
  thumb: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
  },
  info: {
    flex: 1,
    gap: 3,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  categoryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radii.pill,
  },
  categoryText: {
    ...typography.micro,
    fontSize: 10,
    color: colors.primary,
  },
  counterparty: {
    ...typography.micro,
    color: colors.inkMuted,
    flexShrink: 1,
  },
  productName: {
    ...typography.bodyMedium,
    fontSize: 14,
    lineHeight: 19,
    color: colors.inkPrimary,
  },
  priceBadge: {
    backgroundColor: colors.surfaceSubtle,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  priceText: {
    ...typography.caption,
    fontWeight: '800',
    color: colors.inkPrimary,
  },
});
