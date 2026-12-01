import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import {
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  Package,
} from 'lucide-react-native';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  Extrapolation,
  ReduceMotion,
  cancelAnimation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import type { Product } from '@/domain/entities';
import {
  colors,
  motion,
  palette,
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

export interface SkewedProductCarouselProps {
  products: Product[];
  activeIndex: number;
  onActiveIndexChange: (index: number) => void;
  onSelectProduct?: (product: Product) => void;
  autoPlay?: boolean;
  interval?: number;
  loadingProductId?: string | null;
}

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
const SCRIM_COLORS = [
  'transparent',
  'rgba(67, 41, 23, 0.24)',
  'rgba(67, 41, 23, 0.90)',
] as const;

function getContinuousOffset(
  index: number,
  currentPos: number,
  total: number
): number {
  'worklet';
  if (total <= 1) return 0;
  let diff = (((index - currentPos) % total) + total) % total;
  if (diff > total / 2) {
    diff -= total;
  }
  return diff;
}

interface SkewedCardProps {
  product: Product;
  index: number;
  activeIndex: number;
  total: number;
  cardWidth: number;
  cardHeight: number;
  horizontalStep: number;
  position: SharedValue<number>;
  reducedMotion: boolean;
  isLoading: boolean;
  onFocusCard: (index: number) => void;
  onSelectProduct?: (product: Product) => void;
}

const SkewedCard = memo(function SkewedCard({
  product,
  index,
  activeIndex,
  total,
  cardWidth,
  cardHeight,
  horizontalStep,
  position,
  reducedMotion,
  isLoading,
  onFocusCard,
  onSelectProduct,
}: SkewedCardProps) {
  const [imageFailed, setImageFailed] = useState(false);

  const rawOffset = getContinuousOffset(index, activeIndex, total);
  const absOffset = Math.abs(rawOffset);
  const isCenter = rawOffset === 0;
  const isVisible = absOffset <= 3;

  const cardAnimatedStyle = useAnimatedStyle(() => {
    const effective = getContinuousOffset(index, position.get(), total);
    const absEff = Math.abs(effective);

    const translateX = effective * horizontalStep;
    const rotateDeg = reducedMotion
      ? 0
      : interpolate(
          effective,
          [-2, -1, 0, 1, 2],
          [32, 28, 0, -28, -32],
          Extrapolation.CLAMP
        );
    const scale = interpolate(
      absEff,
      [0, 1, 2, 3],
      [1, 0.88, 0.76, 0.68],
      Extrapolation.CLAMP
    );
    const opacity = interpolate(
      absEff,
      [0, 1, 2, 2.45],
      [1, 0.84, 0.45, 0],
      Extrapolation.CLAMP
    );

    return {
      opacity,
      zIndex: Math.round(30 - absEff * 10),
      transform: [
        { perspective: 1100 },
        { translateX },
        { rotateY: `${rotateDeg}deg` },
        { scale },
      ],
    };
  }, [horizontalStep, index, reducedMotion, total]);

  if (!isVisible) {
    return null;
  }

  const showImage = Boolean(product.imageUrl) && !imageFailed;
  const isAvailable = product.stock > 0;

  return (
    <Animated.View
      pointerEvents={absOffset <= 2 ? 'auto' : 'none'}
      style={[
        styles.cardWrap,
        shadows.lg,
        {
          width: cardWidth,
          height: cardHeight,
        },
        cardAnimatedStyle,
      ]}
    >
      <Pressable
        onPress={() => {
          if (isCenter) {
            triggerLightImpact();
            onSelectProduct?.(product);
          } else {
            triggerSelectionHaptic();
            onFocusCard(index);
          }
        }}
        disabled={isLoading}
        accessibilityRole="button"
        accessibilityLabel={
          isCenter
            ? `${product.name}, ${formatPrice(product.price, product.currency)}. Toca para preguntar por este producto.`
            : `Enfocar ${product.name}`
        }
        style={({ pressed }) => [
          styles.cardPressable,
          isCenter ? styles.cardPressableActive : undefined,
          pressed && isCenter ? styles.cardPressed : undefined,
        ]}
      >
        {showImage ? (
          <Image
            source={{ uri: product.imageUrl! }}
            style={styles.cardImage}
            contentFit="cover"
            transition={220}
            onError={() => setImageFailed(true)}
          />
        ) : (
          <View style={styles.imageFallback}>
            <Package size={38} color={colors.inkMuted} strokeWidth={1.5} />
            <Text style={styles.fallbackText}>Sin fotografía</Text>
          </View>
        )}

        {/* Warm Marrón Profundo editorial scrim for guaranteed text legibility */}
        <LinearGradient
          colors={SCRIM_COLORS}
          locations={[0.25, 0.58, 1]}
          style={StyleSheet.absoluteFill}
        />

        {/* Top badges: Category + Availability */}
        <View style={styles.topBadges}>
          <View style={styles.categoryPill}>
            <Text style={styles.categoryText} numberOfLines={1}>
              {product.category}
            </Text>
          </View>

          <View
            style={[
              styles.availabilityPill,
              isAvailable
                ? styles.availabilityAvailable
                : styles.availabilityEmpty,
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
              {isAvailable ? 'Disponible' : 'Agotado'}
            </Text>
          </View>
        </View>

        {/* Bottom editorial info: Product Name + Price + Action Pill */}
        <View style={styles.bottomInfo}>
          <Text style={styles.productName} numberOfLines={2}>
            {product.name}
          </Text>

          <View style={styles.priceActionRow}>
            <Text selectable style={styles.productPrice}>
              {formatPrice(product.price, product.currency)}
            </Text>

            {isCenter ? (
              <View style={styles.consultChip}>
                <MessageCircle size={12} color={colors.inkOnAccent} />
                <Text style={styles.consultChipText} numberOfLines={1}>
                  {isLoading ? 'Abriendo…' : 'Consultar'}
                </Text>
              </View>
            ) : null}
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
});

interface IndicatorLineProps {
  active: boolean;
  index: number;
  onPress: (index: number) => void;
}

const IndicatorLine = memo(function IndicatorLine({
  active,
  index,
  onPress,
}: IndicatorLineProps) {
  const width = useSharedValue(active ? 28 : 14);

  useEffect(() => {
    width.set(
      withTiming(active ? 28 : 14, {
        duration: motion.base,
        easing: EASE_OUT,
        reduceMotion: ReduceMotion.System,
      })
    );
  }, [active, width]);

  const lineStyle = useAnimatedStyle(() => ({
    width: width.get(),
  }));

  return (
    <Pressable
      onPress={() => {
        triggerSelectionHaptic();
        onPress(index);
      }}
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel={`Ir al producto ${index + 1}`}
      accessibilityState={{ selected: active }}
      style={styles.indicatorHit}
    >
      <Animated.View
        style={[
          styles.indicatorLine,
          active ? styles.indicatorLineActive : styles.indicatorLineInactive,
          lineStyle,
        ]}
      />
    </Pressable>
  );
});

export function SkewedProductCarousel({
  products,
  activeIndex,
  onActiveIndexChange,
  onSelectProduct,
  autoPlay = true,
  interval = 4500,
  loadingProductId = null,
}: SkewedProductCarouselProps) {
  const { width: screenWidth } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const [isInteracting, setIsInteracting] = useState(false);

  const total = products.length;
  const safeIndex = total > 0 ? ((activeIndex % total) + total) % total : 0;

  // Responsive card proportions tailored for mobile viewports
  const cardWidth = Math.min(256, Math.max(216, Math.round(screenWidth * 0.64)));
  const cardHeight = Math.round(cardWidth * 1.38);
  const horizontalStep = Math.round(cardWidth * 0.62);

  // Single continuous UI-thread position shared across all cards (eliminates snap-back on swipe release)
  const position = useSharedValue(safeIndex);
  const targetPosition = useSharedValue(safeIndex);
  const dragStartPos = useSharedValue(safeIndex);
  const dragBasePos = useSharedValue(safeIndex);
  const activeIndexShared = useSharedValue(safeIndex);
  const gestureDidEnd = useSharedValue(1);

  const prevTotalRef = useRef(total);

  const animateToPosition = useCallback(
    (nextPos: number, velocity = 0) => {
      if (reducedMotion) {
        position.set(
          withTiming(nextPos, {
            duration: motion.fast,
            easing: EASE_OUT,
            reduceMotion: ReduceMotion.System,
          })
        );
        return;
      }

      position.set(
        withSpring(nextPos, {
          duration: 380,
          dampingRatio: total <= 3 ? 0.96 : 0.86,
          overshootClamping: total <= 3,
          velocity,
          reduceMotion: ReduceMotion.System,
        })
      );
    },
    [position, reducedMotion, total]
  );

  // Sync external activeIndex / list-length changes without interrupting in-flight swipe springs
  useEffect(() => {
    activeIndexShared.set(safeIndex);

    if (prevTotalRef.current !== total) {
      prevTotalRef.current = total;
      targetPosition.set(safeIndex);
      position.set(safeIndex);
      return;
    }

    const currentTarget = targetPosition.get();
    const currentTargetIdx =
      total > 0 ? ((Math.round(currentTarget) % total) + total) % total : 0;
    if (currentTargetIdx === safeIndex) {
      return;
    }

    const delta = getContinuousOffset(safeIndex, currentTarget, total);
    const nextPos = currentTarget + delta;
    targetPosition.set(nextPos);
    animateToPosition(nextPos);
  }, [
    activeIndexShared,
    animateToPosition,
    position,
    safeIndex,
    targetPosition,
    total,
  ]);

  const handleNext = useCallback(() => {
    if (total <= 1) return;
    const nextPos = targetPosition.get() + 1;
    const nextIdx = ((nextPos % total) + total) % total;
    activeIndexShared.set(nextIdx);
    targetPosition.set(nextPos);
    animateToPosition(nextPos);
    onActiveIndexChange(nextIdx);
  }, [
    activeIndexShared,
    animateToPosition,
    onActiveIndexChange,
    targetPosition,
    total,
  ]);

  const handlePrev = useCallback(() => {
    if (total <= 1) return;
    const nextPos = targetPosition.get() - 1;
    const nextIdx = ((nextPos % total) + total) % total;
    activeIndexShared.set(nextIdx);
    targetPosition.set(nextPos);
    animateToPosition(nextPos);
    onActiveIndexChange(nextIdx);
  }, [
    activeIndexShared,
    animateToPosition,
    onActiveIndexChange,
    targetPosition,
    total,
  ]);

  const handleFocusCard = useCallback(
    (targetIdx: number) => {
      if (total <= 1) return;
      const safeTarget = ((targetIdx % total) + total) % total;
      const currentTarget = targetPosition.get();
      const delta = getContinuousOffset(safeTarget, currentTarget, total);
      if (delta === 0) return;
      const nextPos = currentTarget + delta;
      activeIndexShared.set(safeTarget);
      targetPosition.set(nextPos);
      animateToPosition(nextPos);
      onActiveIndexChange(safeTarget);
    },
    [
      activeIndexShared,
      animateToPosition,
      onActiveIndexChange,
      targetPosition,
      total,
    ]
  );

  // Pause autoplay while dragging, when reduced motion is on, or with <= 1 product; reset timer after manual navigation
  useEffect(() => {
    if (!autoPlay || isInteracting || reducedMotion || total <= 1) {
      return;
    }

    const timer = setInterval(handleNext, interval);
    return () => clearInterval(timer);
  }, [autoPlay, handleNext, interval, isInteracting, reducedMotion, safeIndex, total]);

  const commitSwipeIndex = useCallback(
    (nextIdx: number) => {
      triggerSelectionHaptic();
      onActiveIndexChange(nextIdx);
    },
    [onActiveIndexChange]
  );

  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .enabled(total > 1)
        .activeOffsetX([-8, 8])
        .failOffsetY([-16, 16])
        .onStart(() => {
          cancelAnimation(position);
          gestureDidEnd.set(0);
          const current = position.get();
          dragStartPos.set(current);
          dragBasePos.set(Math.round(current));
          scheduleOnRN(setIsInteracting, true);
        })
        .onUpdate((event) => {
          const rawDelta = -event.translationX / horizontalStep;
          const clampedDelta = Math.max(-1.25, Math.min(1.25, rawDelta));
          position.set(dragStartPos.get() + clampedDelta);
        })
        .onEnd((event) => {
          gestureDidEnd.set(1);
          const currentPos = position.get();
          const base = dragBasePos.get();
          const velocityCardsPerSec = -event.velocityX / horizontalStep;
          const projected = currentPos - base + velocityCardsPerSec * 0.14;

          let nextPos = base;
          if (projected > 0.25) {
            nextPos = base + 1;
          } else if (projected < -0.25) {
            nextPos = base - 1;
          }

          targetPosition.set(nextPos);
          const clampedVelocity = Math.max(
            -10,
            Math.min(10, velocityCardsPerSec)
          );

          if (reducedMotion) {
            position.set(
              withTiming(nextPos, {
                duration: motion.fast,
                easing: EASE_OUT,
                reduceMotion: ReduceMotion.System,
              })
            );
          } else {
            position.set(
              withSpring(nextPos, {
                duration: 380,
                dampingRatio: total <= 3 ? 0.96 : 0.86,
                overshootClamping: total <= 3,
                velocity: clampedVelocity,
                reduceMotion: ReduceMotion.System,
              })
            );
          }

          const nextIdx = ((nextPos % total) + total) % total;
          if (nextIdx !== activeIndexShared.get()) {
            activeIndexShared.set(nextIdx);
            scheduleOnRN(commitSwipeIndex, nextIdx);
          }
          scheduleOnRN(setIsInteracting, false);
        })
        .onFinalize(() => {
          if (gestureDidEnd.get() === 0) {
            const settlePos = Math.round(position.get());
            targetPosition.set(settlePos);
            position.set(
              withSpring(settlePos, {
                duration: 320,
                dampingRatio: 0.92,
                overshootClamping: total <= 3,
                reduceMotion: ReduceMotion.System,
              })
            );
            const settleIdx = ((settlePos % total) + total) % total;
            if (settleIdx !== activeIndexShared.get()) {
              activeIndexShared.set(settleIdx);
              scheduleOnRN(commitSwipeIndex, settleIdx);
            }
          }
          scheduleOnRN(setIsInteracting, false);
        }),
    [
      activeIndexShared,
      commitSwipeIndex,
      dragBasePos,
      dragStartPos,
      gestureDidEnd,
      horizontalStep,
      position,
      reducedMotion,
      targetPosition,
      total,
    ]
  );

  if (total === 0) {
    return null;
  }

  // Cap indicator dots visually when catalog is large while keeping counter clear
  const showLineIndicators = total <= 10;

  return (
    <View style={styles.container}>
      <GestureDetector gesture={panGesture}>
        <View style={[styles.stage, { height: cardHeight + 28 }]}>
          {products.map((product, index) => (
            <SkewedCard
              key={product.id}
              product={product}
              index={index}
              activeIndex={safeIndex}
              total={total}
              cardWidth={cardWidth}
              cardHeight={cardHeight}
              horizontalStep={horizontalStep}
              position={position}
              reducedMotion={reducedMotion}
              isLoading={loadingProductId === product.id}
              onFocusCard={handleFocusCard}
              onSelectProduct={onSelectProduct}
            />
          ))}
        </View>
      </GestureDetector>

      {/* Bottom Controls: Prev / Indicator Lines / Next */}
      {total > 1 ? (
        <View style={styles.controlsRow}>
          <Pressable
            onPress={() => {
              triggerSelectionHaptic();
              handlePrev();
            }}
            hitSlop={8}
            pressRetentionOffset={14}
            accessibilityRole="button"
            accessibilityLabel="Producto anterior"
            style={({ pressed }) => [
              styles.arrowButton,
              pressed ? styles.arrowPressed : undefined,
            ]}
          >
            <ChevronLeft size={19} color={colors.inkPrimary} />
          </Pressable>

          {showLineIndicators ? (
            <View style={styles.indicatorsRow}>
              {products.map((item, idx) => (
                <IndicatorLine
                  key={item.id}
                  index={idx}
                  active={idx === safeIndex}
                  onPress={handleFocusCard}
                />
              ))}
            </View>
          ) : (
            <Text style={styles.counterLabel}>
              {safeIndex + 1} / {total}
            </Text>
          )}

          <Pressable
            onPress={() => {
              triggerSelectionHaptic();
              handleNext();
            }}
            hitSlop={8}
            pressRetentionOffset={14}
            accessibilityRole="button"
            accessibilityLabel="Siguiente producto"
            style={({ pressed }) => [
              styles.arrowButton,
              pressed ? styles.arrowPressed : undefined,
            ]}
          >
            <ChevronRight size={19} color={colors.inkPrimary} />
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

export default SkewedProductCarousel;

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignItems: 'center',
    paddingTop: spacing.xs,
  },
  stage: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  cardWrap: {
    position: 'absolute',
    borderRadius: radii.xl,
    borderCurve: 'continuous',
  },
  cardPressable: {
    flex: 1,
    borderRadius: radii.xl,
    borderCurve: 'continuous',
    overflow: 'hidden',
    backgroundColor: colors.identity,
    borderWidth: 1,
    borderColor: 'rgba(233, 220, 195, 0.24)',
  },
  cardPressableActive: {
    borderColor: 'rgba(233, 220, 195, 0.48)',
  },
  cardPressed: {
    transform: [{ scale: 0.98 }],
  },
  cardImage: {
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
  fallbackText: {
    ...typography.micro,
    color: colors.inkMuted,
  },
  topBadges: {
    position: 'absolute',
    top: spacing.sm,
    left: spacing.sm,
    right: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  categoryPill: {
    backgroundColor: 'rgba(91, 58, 34, 0.84)',
    borderWidth: 1,
    borderColor: 'rgba(233, 220, 195, 0.25)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.pill,
    maxWidth: '52%',
  },
  categoryText: {
    ...typography.micro,
    fontSize: 10,
    color: colors.inkInverse,
  },
  availabilityPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: radii.pill,
    flexShrink: 0,
  },
  availabilityAvailable: {
    backgroundColor: colors.primary,
  },
  availabilityEmpty: {
    backgroundColor: colors.dangerSoft,
  },
  availabilityDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  availabilityText: {
    ...typography.micro,
    fontSize: 10,
  },
  availabilityTextActive: {
    color: colors.inkOnAccent,
  },
  availabilityTextEmpty: {
    color: colors.danger,
  },
  bottomInfo: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: spacing.md,
    gap: 8,
  },
  productName: {
    ...typography.productTitle,
    fontSize: 20,
    lineHeight: 25,
    color: palette.creamElevated,
  },
  priceActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  productPrice: {
    ...typography.price,
    fontSize: 17,
    lineHeight: 22,
    color: colors.inkInverse,
    flexShrink: 0,
  },
  consultChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.primary,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: radii.pill,
    flexShrink: 0,
  },
  consultChipText: {
    ...typography.micro,
    fontSize: 11,
    color: colors.inkOnAccent,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    marginTop: spacing.xs,
    paddingHorizontal: spacing.lg,
  },
  arrowButton: {
    width: 44,
    height: 44,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  arrowPressed: {
    opacity: 0.72,
    transform: [{ scale: 0.94 }],
  },
  indicatorsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    flexShrink: 1,
  },
  indicatorHit: {
    paddingVertical: 10,
    justifyContent: 'center',
  },
  indicatorLine: {
    height: 4,
    borderRadius: radii.pill,
  },
  indicatorLineActive: {
    backgroundColor: colors.primary,
  },
  indicatorLineInactive: {
    backgroundColor: colors.borderStrong,
  },
  counterLabel: {
    ...typography.tabularMicro,
    fontSize: 12,
    color: colors.inkPrimary,
    paddingHorizontal: spacing.sm,
  },
});
