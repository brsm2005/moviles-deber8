import { Image } from 'expo-image';
import { ChevronDown, Package, Tag } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  LinearTransition,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import type { ConversationProductSummary } from '@/domain/entities';
import {
  colors,
  motion,
  radii,
  shadows,
  spacing,
  typography,
} from '@/presentation/theme';
import { triggerSelectionHaptic } from '@/presentation/utils/haptics';
import { formatPrice } from '@/shared';

interface ProductHeaderCardProps {
  product?: ConversationProductSummary;
  counterpartyLabel?: string;
}

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

const CARD_ENTER = FadeInDown.duration(340)
  .springify()
  .damping(22)
  .stiffness(190)
  .reduceMotion(ReduceMotion.System);

const CARD_LAYOUT = LinearTransition.duration(220)
  .easing(EASE_OUT)
  .reduceMotion(ReduceMotion.System);

export function ProductHeaderCard({
  product,
  counterpartyLabel,
}: ProductHeaderCardProps) {
  const reducedMotion = useReducedMotion();
  const [collapsed, setCollapsed] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const chevronRotation = useSharedValue(0);

  const chevronStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${chevronRotation.get()}deg` }],
  }));

  if (!product) {
    return null;
  }

  const showImage = Boolean(product.imageUrl) && !imageFailed;

  const handleToggleCollapse = () => {
    const next = !collapsed;
    setCollapsed(next);
    triggerSelectionHaptic();
    chevronRotation.set(
      reducedMotion
        ? next
          ? 180
          : 0
        : withSpring(next ? 180 : 0, {
            ...motion.springSnappy,
            reduceMotion: ReduceMotion.System,
          })
    );
  };

  return (
    <Animated.View
      entering={CARD_ENTER}
      layout={CARD_LAYOUT}
      style={styles.outerWrap}
    >
      <Pressable
        onPress={handleToggleCollapse}
        accessibilityRole="button"
        accessibilityLabel={
          collapsed
            ? `Expandir detalles de ${product.name}`
            : `Contraer detalles de ${product.name}`
        }
        accessibilityState={{ expanded: !collapsed }}
        style={({ pressed }) => [
          styles.card,
          shadows.sm,
          collapsed ? styles.cardCollapsed : undefined,
          pressed ? styles.cardPressed : undefined,
        ]}
      >
        <View
          style={[
            styles.thumbWrapper,
            collapsed ? styles.thumbCompact : undefined,
          ]}
        >
          {showImage ? (
            <Image
              source={{ uri: product.imageUrl! }}
              style={styles.thumb}
              contentFit="cover"
              transition={200}
              onError={() => setImageFailed(true)}
            />
          ) : (
            <View style={styles.placeholder}>
              <Package
                size={collapsed ? 15 : 22}
                color={colors.inkMuted}
                strokeWidth={1.6}
              />
            </View>
          )}
        </View>

        <View style={styles.info}>
          {!collapsed ? (
            <View style={styles.topRow}>
              <View style={styles.categoryPill}>
                <Tag size={10} color={colors.primaryInk} />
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
          ) : null}

          <Text
            style={[
              styles.productName,
              collapsed ? styles.productNameCompact : undefined,
            ]}
            numberOfLines={collapsed ? 1 : 2}
          >
            {product.name}
          </Text>
        </View>

        <View style={styles.rightCluster}>
          <View style={styles.priceBadge}>
            <Text selectable style={styles.priceText}>
              {formatPrice(product.price, product.currency)}
            </Text>
          </View>
          <Animated.View style={[styles.chevronWrap, chevronStyle]}>
            <ChevronDown size={15} color={colors.inkMuted} />
          </Animated.View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  outerWrap: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
    paddingBottom: spacing.xs,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: spacing.sm,
    borderRadius: radii.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: colors.borderEditorial,
    gap: spacing.sm,
  },
  cardCollapsed: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
  cardPressed: {
    opacity: 0.92,
  },
  thumbWrapper: {
    width: 54,
    height: 54,
    borderRadius: radii.sm,
    borderCurve: 'continuous',
    overflow: 'hidden',
    backgroundColor: colors.surfaceMuted,
    flexShrink: 0,
  },
  thumbCompact: {
    width: 32,
    height: 32,
    borderRadius: radii.xs,
  },
  thumb: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceMuted,
  },
  info: {
    flex: 1,
    minWidth: 0,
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
    backgroundColor: colors.vendorSoft,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radii.pill,
    flexShrink: 0,
  },
  categoryText: {
    ...typography.micro,
    fontSize: 10,
    color: colors.primaryInk,
  },
  counterparty: {
    ...typography.micro,
    fontSize: 10,
    color: colors.inkMuted,
    flexShrink: 1,
  },
  productName: {
    ...typography.cardHeading,
    fontSize: 16,
    lineHeight: 21,
    color: colors.inkPrimary,
  },
  productNameCompact: {
    fontSize: 14,
    lineHeight: 19,
  },
  rightCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 0,
  },
  priceBadge: {
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: radii.xs,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: colors.border,
  },
  priceText: {
    ...typography.price,
    fontSize: 13,
    lineHeight: 17,
    color: colors.inkPrimary,
  },
  chevronWrap: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
