import { Image } from 'expo-image';
import { MessageCircle, Package, Store } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';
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

import { CustomButton } from './CustomButton';

interface ProductCardProps {
  product: Product;
  index: number;
  loading?: boolean;
  onStartChat: (product: Product) => void;
}

export function ProductCard({
  product,
  index,
  loading = false,
  onStartChat,
}: ProductCardProps) {
  return (
    <Animated.View
      entering={FadeInDown.delay(Math.min(index * 60, 300)).duration(320)}
      style={[styles.card, shadows.md]}
    >
      <View style={styles.imageContainer}>
        {product.imageUrl ? (
          <Image
            source={{ uri: product.imageUrl }}
            style={styles.image}
            contentFit="cover"
            transition={250}
          />
        ) : (
          <View style={styles.imageFallback}>
            <Package size={36} color={colors.primary} />
          </View>
        )}

        <View style={styles.categoryChip}>
          <Text style={styles.categoryText}>{product.category}</Text>
        </View>

        <View style={styles.stockChip}>
          <View
            style={[
              styles.stockDot,
              {
                backgroundColor:
                  product.stock > 0 ? colors.success : colors.danger,
              },
            ]}
          />
          <Text style={styles.stockText}>
            {product.stock > 0 ? `${product.stock} disp.` : 'Agotado'}
          </Text>
        </View>
      </View>

      <View style={styles.body}>
        <View style={styles.headerRow}>
          <Text style={styles.title} numberOfLines={2}>
            {product.name}
          </Text>
          <Text style={styles.price}>
            {formatPrice(product.price, product.currency)}
          </Text>
        </View>

        <Text style={styles.description} numberOfLines={2}>
          {product.description}
        </Text>

        <View style={styles.vendorRow}>
          <Store size={14} color={colors.vendorAccent} />
          <Text style={styles.vendorName} numberOfLines={1}>
            {product.vendorName}
          </Text>
        </View>

        <CustomButton
          title="Consultar en vivo"
          onPress={() => onStartChat(product)}
          loading={loading}
          size="sm"
          leftIcon={<MessageCircle size={16} color={colors.inkInverse} />}
        />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    marginBottom: spacing.md,
  },
  imageContainer: {
    height: 176,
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
    backgroundColor: colors.primarySoft,
  },
  categoryChip: {
    position: 'absolute',
    top: spacing.sm,
    left: spacing.sm,
    backgroundColor: 'rgba(15, 23, 42, 0.78)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.pill,
  },
  categoryText: {
    ...typography.micro,
    color: colors.inkInverse,
  },
  stockChip: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.pill,
  },
  stockDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  stockText: {
    ...typography.micro,
    color: colors.inkPrimary,
  },
  body: {
    padding: spacing.md,
    gap: spacing.xs,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  title: {
    flex: 1,
    ...typography.heading,
    color: colors.inkPrimary,
  },
  price: {
    ...typography.heading,
    color: colors.primary,
    fontWeight: '800',
  },
  description: {
    ...typography.caption,
    color: colors.inkSecondary,
    lineHeight: 19,
  },
  vendorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: spacing.xxs,
  },
  vendorName: {
    ...typography.caption,
    color: colors.vendorAccent,
    fontWeight: '600',
  },
});
